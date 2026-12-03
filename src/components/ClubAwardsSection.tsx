import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trophy, Loader2, Check, Award } from "lucide-react";
import { useClubAwards } from "@/hooks/useClubAwards";
import { CLUB_AWARD_CATEGORIES } from "@/lib/clubAwardCategories";
import { cn } from "@/lib/utils";

interface ClubAwardsSectionProps {
  clubId: string;
  isCreator: boolean;
}

export function ClubAwardsSection({ clubId, isCreator }: ClubAwardsSectionProps) {
  const { edition, members, loading, acting, openEdition, vote, closeEdition, myVoteFor, votesForCategory } =
    useClubAwards(clubId, isCreator);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!edition) {
    return (
      <Card className="text-center py-12">
        <CardContent className="space-y-4">
          <Trophy className="h-16 w-16 mx-auto text-muted-foreground/50" />
          <h3 className="text-lg font-semibold">Nenhum Oscar do clube em andamento</h3>
          <p className="text-muted-foreground">
            {isCreator
              ? 'Abra uma votação e deixe as integrantes eleitas nas categorias mais divertidas do clube.'
              : 'Quando a criadora abrir a votação, as categorias aparecem aqui.'}
          </p>
          {isCreator && (
            <Button onClick={openEdition} disabled={acting}>
              {acting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trophy className="h-4 w-4 mr-2" />}
              Abrir Oscar do clube
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  if (members.length === 0) {
    return (
      <Card className="text-center py-12">
        <CardContent>
          <Trophy className="h-16 w-16 mx-auto mb-4 text-muted-foreground/50" />
          <p className="text-muted-foreground">Nenhuma integrante disponível pra concorrer ainda.</p>
        </CardContent>
      </Card>
    );
  }

  const isOpen = edition.status === 'open';

  // Só usada depois de encerrada (categoryVotes já traz os votos de todo
  // mundo nessa hora - ver migration restrict_club_award_vote_visibility).
  const getCategoryResult = (categoryKey: string) => {
    const categoryVotes = votesForCategory(categoryKey);
    const countFor = (userId: string) => categoryVotes.filter((v) => v.nominee_id === userId).length;
    const maxVotes = Math.max(0, ...members.map((m) => countFor(m.user_id)));
    const winners = maxVotes > 0 ? members.filter((m) => countFor(m.user_id) === maxVotes) : [];
    return { countFor, maxVotes, winners, totalVotes: categoryVotes.length };
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-gradient-enchanted p-6 text-center text-foreground space-y-1">
        <h3 className="text-xl font-bold flex items-center justify-center gap-2">
          <Trophy className="h-6 w-6" /> Oscar do Clube
        </h3>
        <p className="text-sm opacity-80">
          {isOpen
            ? 'Vote nas categorias mais divertidas do clube - um voto por categoria, pode trocar quando quiser até encerrar. Só a sua votação fica visível até lá, pra ninguém influenciar ninguém.'
            : 'Votação encerrada - essas foram as vencedoras de cada categoria!'}
        </p>
      </div>

      {!isOpen && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CLUB_AWARD_CATEGORIES.map((category) => {
            const { winners } = getCategoryResult(category.key);
            return (
              <Card key={category.key}>
                <CardContent className="p-3 flex items-start gap-2">
                  <span className="text-xl shrink-0">{category.emoji}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-tight">{category.title}</p>
                    {winners.length === 0 ? (
                      <p className="text-xs text-muted-foreground mt-1.5">Ninguém votou nessa categoria.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2 mt-1.5">
                        {winners.map((w) => (
                          <Link
                            key={w.user_id}
                            to={`/perfil/${w.user_id}`}
                            className="flex items-center gap-1.5 hover:underline"
                          >
                            <Avatar className="h-6 w-6 shrink-0">
                              <AvatarImage src={w.avatar_url ?? undefined} />
                              <AvatarFallback>{w.display_name?.[0] || '?'}</AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium truncate">{w.display_name || 'Leitora'}</span>
                            <Award className="h-3.5 w-3.5 text-primary shrink-0" />
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!isOpen && (
        <h4 className="text-sm font-medium text-muted-foreground">Ranking completo por categoria</h4>
      )}

      <Accordion type="multiple" className="space-y-3">
        {CLUB_AWARD_CATEGORIES.map((category) => {
          // Enquanto a votação está aberta, a política de RLS só devolve o
          // próprio voto de quem está olhando (ver migration
          // restrict_club_award_vote_visibility) - então countFor/maxVotes
          // não refletem a contagem real das outras nesse período. Por
          // isso o ranking/contagem só é exibido depois de encerrada.
          const myVote = myVoteFor(category.key);
          const { countFor, maxVotes, totalVotes } = getCategoryResult(category.key);

          const rankedMembers = isOpen
            ? [...members].sort((a, b) => (a.display_name || '').localeCompare(b.display_name || ''))
            : [...members].sort((a, b) => countFor(b.user_id) - countFor(a.user_id));

          return (
            <AccordionItem key={category.key} value={category.key} className="border rounded-lg px-4">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-3 text-left">
                  <span className="text-2xl shrink-0">{category.emoji}</span>
                  <div>
                    <p className="font-semibold">{category.title}</p>
                    <p className="text-xs text-muted-foreground">{category.description}</p>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2 pt-1">
                  {rankedMembers.map((member) => {
                    const count = countFor(member.user_id);
                    const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                    const isMyVote = myVote?.nominee_id === member.user_id;
                    const isWinner = !isOpen && maxVotes > 0 && count === maxVotes;

                    return (
                      <div
                        key={member.user_id}
                        className={cn(
                          "rounded-md border p-2 flex items-center gap-3",
                          isWinner && "border-primary bg-primary/5"
                        )}
                      >
                        <Link
                          to={`/perfil/${member.user_id}`}
                          className="flex items-center gap-2 min-w-0 flex-1 hover:underline"
                        >
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage src={member.avatar_url ?? undefined} />
                            <AvatarFallback>{member.display_name?.[0] || '?'}</AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-medium truncate">{member.display_name || 'Leitora'}</span>
                          {isWinner && <Award className="h-4 w-4 text-primary shrink-0" />}
                        </Link>

                        {!isOpen && (
                          <div className="w-24 shrink-0 space-y-1">
                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            <p className="text-xs text-muted-foreground text-right">
                              {count} {count === 1 ? 'voto' : 'votos'}
                            </p>
                          </div>
                        )}

                        {isOpen && (
                          <Button
                            size="sm"
                            variant={isMyVote ? "default" : "outline"}
                            onClick={() => vote(category.key, member.user_id)}
                            className="shrink-0"
                          >
                            {isMyVote && <Check className="h-4 w-4 mr-1" />}
                            {isMyVote ? "Votado" : "Votar"}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>

      {isCreator && (
        <div className="flex justify-end">
          {isOpen ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={acting}>
                  {acting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trophy className="h-4 w-4 mr-2" />}
                  Encerrar votação
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Encerrar o Oscar do clube?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Depois de encerrada, ninguém mais poderá votar e as vencedoras de cada categoria ficam visíveis
                    pra todo mundo.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={closeEdition}>Sim, encerrar</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button onClick={openEdition} disabled={acting}>
              {acting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trophy className="h-4 w-4 mr-2" />}
              Abrir nova edição
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
