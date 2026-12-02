import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { CalendarClock, Trash2, Pencil, Flame, Snowflake, Target, CheckCircle2, Circle, TrendingUp, TrendingDown } from 'lucide-react';
import { formatDistanceToNow, isPast, format, differenceInCalendarDays, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { EditClubScheduleDialog } from '@/components/EditClubScheduleDialog';

interface StructuredGoal {
  unit: 'pages' | 'chapters';
  total: number;
  daily_target: number;
}

const UNIT_LABEL: Record<StructuredGoal['unit'], string> = {
  pages: 'páginas',
  chapters: 'capítulos',
};

// Cronogramas criados antes da meta estruturada guardam uma frase livre
// (ex: "Ler até o capítulo 03") no mesmo campo - mantém os dois formatos
// legíveis em vez de quebrar a exibição dos cronogramas antigos.
const isStructuredGoal = (goal: unknown): goal is StructuredGoal =>
  !!goal && typeof goal === 'object' && 'daily_target' in (goal as Record<string, unknown>);

// end_date guarda a meia-noite BRT do ÚLTIMO dia do cronograma (mesma
// convenção de "início do dia" usada em start_date) - esse dia inteiro
// ainda conta pra meta diária (ver dailyTarget = total/totalDays, que
// inclui o dia final). Comparar isPast direto contra end_date marcava o
// cronograma como terminado já na primeira hora do próprio último dia,
// escondendo a meta/ritmo de hoje bem no dia em que ela ainda vale.
const isScheduleOver = (endDateIso: string) => isPast(addDays(new Date(endDateIso), 1));

interface Schedule {
  id: string;
  name: string;
  reading_goal: string | StructuredGoal;
  start_date: string;
  end_date: string;
  current_streak: number;
  freezes_available: number;
  books: {
    title: string;
    author: string;
  };
}

interface MemberProgress {
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  hasStarted: boolean;
  overallProgress: number;
  metToday: boolean;
  completed: boolean;
  // Diferença entre quantas páginas já leu no total e quantas o ritmo da
  // meta diária esperava até hoje (dias decorridos x meta/dia). Só calculado
  // pra cronogramas em páginas - não tem como saber "capítulos lidos" sem
  // um registro próprio disso.
  paceDiff: number | null;
}

interface ScheduleProgress {
  members: MemberProgress[];
  met: number;
  total: number;
  // "target": comparou páginas lidas hoje com a meta diária (só dá pra medir
  // assim quando a unidade é páginas - não existe registro de "capítulo
  // lido" em reading_history). "participation": só sabe dizer quem leu
  // alguma coisa hoje, sem comparar com a meta exata. "result": cronograma
  // já terminou - mostra quem concluiu o livro, sem meta/ritmo do dia.
  mode: 'target' | 'participation' | 'result';
}

interface ClubSchedulesSectionProps {
  clubId: string;
  isCreator: boolean;
  onSchedulesUpdated: () => void;
}

export function ClubSchedulesSection({ clubId, isCreator }: ClubSchedulesSectionProps) {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [scheduleProgress, setScheduleProgress] = useState<Record<string, ScheduleProgress>>({});
  const [loading, setLoading] = useState(true);
  const [editingSchedule, setEditingSchedule] = useState<Schedule | null>(null);
  const { toast } = useToast();

  // Progresso de cada integrante no cronograma, calculado na hora (não
  // depende da rotina diária que atualiza fogo/gelinho uma vez por dia).
  // reading_history guarda o progresso no livro de CADA membra, que tem seu
  // próprio id de livro (não existe um livro compartilhado entre elas) - por
  // isso o casamento por título+autor normalizado, igual o cálculo de
  // "X de Y concluíram" já feito em ClubePage.
  //
  // O roster vem de club_members (aprovadas, agora) e não de
  // club_schedule_participants - essa tabela só é preenchida uma vez, na
  // criação do cronograma, e não acompanha quem entra ou sai do clube
  // depois. Usar club_members ao vivo evita esse descompasso dos dois lados
  // (integrante nova que não aparece, integrante removida que continuava
  // aparecendo).
  const fetchScheduleProgress = useCallback(async (list: Schedule[]) => {
    const now = new Date();
    const brtNow = new Date(now.getTime() - 3 * 60 * 60 * 1000);
    const todayBrt = brtNow.toISOString().slice(0, 10);
    const todayStartIso = `${todayBrt}T03:00:00.000Z`;

    const { data: approvedMembers } = await supabase
      .from('club_members')
      .select('user_id')
      .eq('club_id', clubId)
      .eq('status', 'approved');
    const participantIds = (approvedMembers || []).map((m) => m.user_id);

    const entries = await Promise.all(
      list
        .filter((s) => isStructuredGoal(s.reading_goal) && new Date(s.start_date) <= now)
        .map(async (schedule): Promise<[string, ScheduleProgress] | null> => {
          const goal = schedule.reading_goal as StructuredGoal;
          if (participantIds.length === 0) return null;
          const isFinished = isScheduleOver(schedule.end_date);

          const { data: profiles } = await supabase
            .from('profiles')
            .select('user_id, display_name, avatar_url')
            .in('user_id', participantIds);
          const profileById = new Map((profiles || []).map((p) => [p.user_id, p]));

          const { data: memberBooks } = await supabase
            .from('books')
            .select('id, user_id, title, author, reading_progress, current_page, reading_status')
            .in('user_id', participantIds);

          const normalize = (s: string) => s.trim().toLowerCase();
          const targetTitle = normalize(schedule.books.title);
          const targetAuthor = normalize(schedule.books.author || '');
          const bookIdToUser = new Map<string, string>();
          const bookByUser = new Map<string, { reading_progress: number; current_page: number }>();
          const bookPriorityByUser = new Map<string, number>();
          // Uma integrante pode ter mais de um livro na estante com o mesmo
          // título+autor (ex: releu o livro do clube depois de já ter uma
          // entrada "Lido" antiga, sem perder aquele registro do saldo de
          // leituras dela) - sem essa prioridade, qual das duas aparecia no
          // cronograma dependia só da ordem de retorno da consulta.
          const STATUS_PRIORITY: Record<string, number> = { reading: 0, want_to_read: 1, completed: 2 };
          for (const b of memberBooks || []) {
            if (normalize(b.title) === targetTitle && normalize(b.author || '') === targetAuthor) {
              bookIdToUser.set(b.id, b.user_id);
              const priority = STATUS_PRIORITY[b.reading_status] ?? 1;
              const existingPriority = bookPriorityByUser.get(b.user_id);
              if (existingPriority === undefined || priority < existingPriority) {
                bookByUser.set(b.user_id, { reading_progress: b.reading_progress || 0, current_page: b.current_page || 0 });
                bookPriorityByUser.set(b.user_id, priority);
              }
            }
          }
          const bookIds = Array.from(bookIdToUser.keys());

          // Cronograma já terminado: não faz sentido calcular meta/ritmo do
          // dia (não tem mais "hoje" dentro do período) - só mostra o
          // resultado final (quem concluiu o livro), sem gastar as consultas
          // de hoje à toa.
          if (isFinished) {
            const members: MemberProgress[] = participantIds.map((userId) => {
              const profile = profileById.get(userId);
              const book = bookByUser.get(userId);
              const overallProgress = book?.reading_progress || 0;
              return {
                userId,
                displayName: profile?.display_name || 'Integrante',
                avatarUrl: profile?.avatar_url || null,
                hasStarted: !!book,
                overallProgress,
                metToday: false,
                completed: overallProgress >= 100,
                paceDiff: null,
              };
            });
            const met = members.filter((m) => m.completed).length;
            return [schedule.id, { members, met, total: participantIds.length, mode: 'result' }];
          }

          // Quantas páginas o ritmo da meta diária já esperava até hoje -
          // compara com o que cada integrante já leu de verdade pra mostrar
          // quem está à frente ou atrás, não só se bateu o dia de hoje
          // isoladamente (quem lê mais que a meta num dia fica à frente do
          // ritmo nos dias seguintes, mesmo sem ler nada).
          const daysElapsed = Math.max(1, Math.min(
            differenceInCalendarDays(new Date(`${todayBrt}T12:00:00.000Z`), new Date(schedule.start_date)) + 1,
            differenceInCalendarDays(new Date(schedule.end_date), new Date(schedule.start_date)) + 1
          ));
          const expectedPages = goal.unit === 'pages' ? Math.min(daysElapsed * goal.daily_target, goal.total) : null;

          // reading_history só é visível pra quem é dona da linha (RLS
          // "Users can view their own reading history") - uma consulta
          // direta daqui só enxergaria a leitura de hoje da própria
          // visitante, fazendo o "bateu a meta" das outras integrantes
          // nunca aparecer pra ninguém além delas mesmas. A RPC
          // get_club_schedule_progress roda com privilégio elevado e
          // devolve só o agregado (soma de páginas, sem as anotações
          // pessoais de cada sessão), depois de confirmar que quem chamou é
          // integrante aprovada ou criadora do clube do cronograma.
          const pagesByUser = new Map<string, number>();
          const activeToday = new Set<string>();
          if (bookIds.length > 0) {
            const { data: progressToday } = await supabase.rpc('get_club_schedule_progress', {
              p_schedule_id: schedule.id,
            });

            for (const row of progressToday || []) {
              pagesByUser.set(row.user_id, row.pages_today || 0);
              if ((row.pages_today || 0) > 0) activeToday.add(row.user_id);
            }
          }

          const members: MemberProgress[] = participantIds.map((userId) => {
            const profile = profileById.get(userId);
            const book = bookByUser.get(userId);
            const metToday = goal.unit === 'pages'
              ? (pagesByUser.get(userId) || 0) >= goal.daily_target
              : activeToday.has(userId);
            const overallProgress = book?.reading_progress || 0;

            return {
              userId,
              displayName: profile?.display_name || 'Integrante',
              avatarUrl: profile?.avatar_url || null,
              hasStarted: !!book,
              overallProgress,
              metToday,
              completed: overallProgress >= 100,
              paceDiff: book && expectedPages !== null ? book.current_page - expectedPages : null,
            };
          });

          const met = members.filter((m) => m.metToday).length;
          return [schedule.id, { members, met, total: participantIds.length, mode: goal.unit === 'pages' ? 'target' : 'participation' }];
        })
    );

    setScheduleProgress(Object.fromEntries(entries.filter((e): e is [string, ScheduleProgress] => e !== null)));
  }, [clubId]);

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('club_reading_schedules')
        .select(`
          id, name, reading_goal, start_date, end_date, current_streak, freezes_available,
          books (title, author)
        `)
        .eq('club_id', clubId)
        .order('end_date', { ascending: false });

      if (error) throw error;
      const list = (data || []) as Schedule[];
      setSchedules(list);
      fetchScheduleProgress(list).catch((err) => console.error('Error computing schedule progress:', err));
    } catch (error) {
      console.error("Error fetching club schedules:", error);
      toast({ title: 'Erro ao buscar cronogramas do clube', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [clubId, toast, fetchScheduleProgress]);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const handleDeleteSchedule = async (scheduleId: string) => {
    try {
      const { error } = await supabase
        .from('club_reading_schedules')
        .delete()
        .eq('id', scheduleId);

      if (error) throw error;

      toast({ title: "Meta removida", description: "A meta de leitura foi removida."});
      fetchSchedules();

    } catch (error) {
      toast({ title: "Erro", description: "Não foi possível remover a meta.", variant: "destructive" });
    }
  }

  const renderScheduleCard = (schedule: Schedule) => {
    const isOverdue = isScheduleOver(schedule.end_date);
    const isUpcoming = new Date(schedule.start_date) > new Date();
    const progress = scheduleProgress[schedule.id];
    // Dentro do próprio último dia o cronograma ainda não terminou
    // (isOverdue só vira true no dia seguinte), mas o instante guardado em
    // end_date (meia-noite BRT desse dia) já ficou no passado - mostrar a
    // distância normal diria algo como "Termina há 3 horas", confuso.
    const isOnLastDay = !isOverdue && isPast(new Date(schedule.end_date));

    return (
        <Card key={schedule.id} className={isOverdue ? 'border-dashed' : ''}>
            <CardHeader>
                <CardTitle>{schedule.name}</CardTitle>
                <CardDescription>
                  Meta para: <span className="font-semibold">{schedule.books.title}</span>
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
                {isStructuredGoal(schedule.reading_goal) ? (
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <Target className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      <span className="font-medium text-foreground">{schedule.reading_goal.daily_target} {UNIT_LABEL[schedule.reading_goal.unit]}/dia</span>
                      {' '}({schedule.reading_goal.total} {UNIT_LABEL[schedule.reading_goal.unit]} no total)
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-muted-foreground">{schedule.reading_goal}</p>
                )}

                {isUpcoming && (
                  <p className="text-sm text-muted-foreground flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                    Começa {formatDistanceToNow(new Date(schedule.start_date), { addSuffix: true, locale: ptBR })}
                  </p>
                )}

                {!isUpcoming && progress && progress.total > 0 && (
                  <>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {progress.mode === 'result' ? 'Concluíram o livro' : progress.mode === 'target' ? 'Bateram a meta de hoje' : 'Leram hoje'}
                        </span>
                        <span>{progress.met} de {progress.total}</span>
                      </div>
                      <Progress value={(progress.met / progress.total) * 100} className="h-1.5" />
                    </div>

                    <div className="space-y-3 pt-1 border-t">
                      {progress.members.map((member) => {
                        const highlighted = progress.mode === 'result' ? member.completed : member.metToday;
                        return (
                        <div key={member.userId} className={cn(
                          "flex items-center gap-2 pt-2 rounded-md -mx-1 px-1",
                          highlighted && "bg-green-500/5"
                        )}>
                          <Avatar className="h-7 w-7 shrink-0">
                            <AvatarImage src={member.avatarUrl || undefined} />
                            <AvatarFallback className="text-xs">{member.displayName.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="truncate font-medium">{member.displayName}</span>
                              {progress.mode === 'result' ? (
                                member.completed ? (
                                  <Badge className="h-5 gap-1 bg-green-500/15 text-green-600 dark:text-green-400 hover:bg-green-500/15 shrink-0 text-[10px] px-1.5">
                                    <CheckCircle2 className="h-3 w-3" />
                                    Concluiu
                                  </Badge>
                                ) : (
                                  <span className="flex items-center gap-1 text-muted-foreground shrink-0">
                                    <Circle className="h-3 w-3" />
                                    Não concluiu
                                  </span>
                                )
                              ) : member.metToday ? (
                                <Badge className="h-5 gap-1 bg-green-500/15 text-green-600 dark:text-green-400 hover:bg-green-500/15 shrink-0 text-[10px] px-1.5">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Meta batida hoje
                                </Badge>
                              ) : (
                                <span className="flex items-center gap-1 text-muted-foreground shrink-0">
                                  <Circle className="h-3 w-3" />
                                  {progress.mode === 'target' ? 'Ainda não bateu hoje' : 'Ainda não leu hoje'}
                                </span>
                              )}
                            </div>
                            <Progress value={member.overallProgress} className="h-1" />
                            {member.paceDiff !== null && member.hasStarted && (
                              <p className={cn(
                                "flex items-center gap-1 text-[11px]",
                                member.paceDiff >= 0 ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"
                              )}>
                                {member.paceDiff >= 0 ? (
                                  <>
                                    <TrendingUp className="h-3 w-3" />
                                    {member.paceDiff === 0 ? 'No ritmo da meta' : `${member.paceDiff} páginas à frente do ritmo`}
                                  </>
                                ) : (
                                  <>
                                    <TrendingDown className="h-3 w-3" />
                                    {Math.abs(member.paceDiff)} páginas atrás do ritmo
                                  </>
                                )}
                              </p>
                            )}
                          </div>
                          <span className="text-xs text-muted-foreground w-9 text-right shrink-0">
                            {member.hasStarted ? `${member.overallProgress}%` : '-'}
                          </span>
                        </div>
                        );
                      })}
                    </div>
                  </>
                )}
            </CardContent>
            <CardFooter className="flex justify-between items-center text-sm">
                 <div className="flex flex-wrap gap-1">
                   <Badge variant={isOverdue ? 'outline' : 'default'}>
                      <CalendarClock className="h-3 w-3 mr-1" />
                      {isOverdue
                        ? `Terminou ${formatDistanceToNow(new Date(schedule.end_date), { addSuffix: true, locale: ptBR })}`
                        : isOnLastDay
                          ? 'Termina hoje'
                          : `Termina ${formatDistanceToNow(new Date(schedule.end_date), { addSuffix: true, locale: ptBR })}`}
                  </Badge>
                  {schedule.current_streak > 0 && (
                    <Badge variant="secondary" className="gap-1">
                      <Flame className="h-3 w-3 text-orange-500" />
                      {schedule.current_streak} {schedule.current_streak === 1 ? 'dia' : 'dias'}
                    </Badge>
                  )}
                  {schedule.freezes_available > 0 && (
                    <Badge variant="outline" className="gap-1">
                      <Snowflake className="h-3 w-3 text-blue-400" />
                      {schedule.freezes_available}
                    </Badge>
                  )}
                 </div>
                {isCreator && (
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => setEditingSchedule(schedule)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDeleteSchedule(schedule.id)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                )}
            </CardFooter>
        </Card>
    );
  }

  if (loading) return <p>Carregando cronogramas do clube...</p>;

  return (
    <div className="space-y-4">
      {schedules.length === 0 ? (
        <div className="text-center text-muted-foreground py-10">
            <p>Nenhuma meta de leitura definida para o clube ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {schedules.map(renderScheduleCard)}
        </div>
      )}
      <EditClubScheduleDialog
        schedule={editingSchedule && {
          id: editingSchedule.id,
          clubId,
          bookTitle: editingSchedule.books.title,
          readingGoal: editingSchedule.reading_goal,
          startDate: editingSchedule.start_date,
          endDate: editingSchedule.end_date,
        }}
        onOpenChange={(open) => !open && setEditingSchedule(null)}
        onScheduleUpdated={fetchSchedules}
      />
    </div>
  );
}
