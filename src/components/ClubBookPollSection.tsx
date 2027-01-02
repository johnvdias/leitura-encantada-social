import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dices, Vote, Loader2, Check, BookOpen, Trash2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useClubBookPoll } from "@/hooks/useClubBookPoll";
import { CreatePollDialog } from "@/components/CreatePollDialog";
import { BookSearchPicker, PickedBook } from "@/components/BookSearchPicker";
import { cn } from "@/lib/utils";

// Dois estouros, um de cada canto inferior, nas cores do app (roxo/dourado/
// rosa) - usado quando o sorteio do clube revela os livros escolhidos.
const fireConfetti = () => {
  const colors = ['#8b5cf6', '#6d28d9', '#f5b800', '#ff8fb8'];
  confetti({ particleCount: 90, spread: 70, origin: { x: 0.2, y: 0.6 }, colors });
  confetti({ particleCount: 90, spread: 70, origin: { x: 0.8, y: 0.6 }, colors });
};

interface ClubBookPollSectionProps {
  clubId: string;
  isCreator: boolean;
  onResolved?: () => void;
}

export function ClubBookPollSection({ clubId, isCreator, onResolved }: ClubBookPollSectionProps) {
  const {
    poll,
    options,
    loading,
    drawing,
    createPoll,
    addOption,
    removeOption,
    deletePoll,
    drawWinners,
    castVote,
    finishVote,
    myVote,
    voteCounts,
    totalVotes,
  } = useClubBookPoll(clubId, isCreator, onResolved);

  const [addingOption, setAddingOption] = useState(false);
  const [failedCovers, setFailedCovers] = useState<Set<string>>(new Set());
  const [drawCount, setDrawCount] = useState(1);

  const handleAddOption = async (book: PickedBook) => {
    setAddingOption(true);
    try {
      await addOption(book);
    } finally {
      setAddingOption(false);
    }
  };

  const handleDraw = async () => {
    const success = await drawWinners(drawCount);
    if (success) fireConfetti();
  };

  if (loading) {
    return <p className="text-center text-muted-foreground py-6">Carregando...</p>;
  }

  if (!poll) {
    return (
      <Card className="text-center py-10">
        <CardContent className="space-y-4">
          <Dices className="h-12 w-12 mx-auto text-muted-foreground/50" />
          <p className="text-muted-foreground">Nenhum sorteio ou votação em andamento.</p>
          {isCreator && <CreatePollDialog onCreate={createPoll} />}
        </CardContent>
      </Card>
    );
  }

  const isOpen = poll.status === 'open';
  const isVoteMode = poll.mode === 'vote';
  const winner = !isOpen ? options.find((o) => o.id === poll.winning_option_id) : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isOpen
            ? isVoteMode ? 'Votação do próximo livro' : 'Sorteio do próximo livro'
            : isVoteMode ? 'Votação encerrada' : 'Sorteio encerrado'}
        </CardTitle>
        <CardDescription>
          {isOpen
            ? isVoteMode
              ? 'Vote na opção favorita - quem tiver mais votos será a próxima leitura'
              : 'Opções propostas - o próximo livro é sorteado entre elas'
            : winner
              ? isVoteMode ? `Escolhida: "${winner.title}"` : `Sorteada: "${winner.title}"`
              : ''}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {options.map((option) => {
          const count = voteCounts[option.id] || 0;
          const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
          const isMyVote = myVote?.option_id === option.id;

          return (
            <div
              key={option.id}
              className={cn(
                "rounded-md border p-3 space-y-2",
                option.id === poll.winning_option_id && "border-primary bg-primary/5"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {option.cover_url && !failedCovers.has(option.id) ? (
                    <img
                      src={option.cover_url}
                      alt={option.title}
                      className="w-8 h-12 object-cover rounded shrink-0"
                      onError={() => setFailedCovers((prev) => new Set(prev).add(option.id))}
                    />
                  ) : (
                    <div className="w-8 h-12 rounded bg-muted shrink-0 flex items-center justify-center">
                      <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-medium truncate">{option.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{option.author}</p>
                    {option.pages && (
                      <p className="text-xs text-muted-foreground/70">{option.pages} pág.</p>
                    )}
                  </div>
                </div>
                {option.id === poll.winning_option_id && (
                  <span className="text-xs font-medium text-primary shrink-0">
                    {isVoteMode ? 'Escolhida 🎉' : 'Sorteada 🎉'}
                  </span>
                )}
                {isVoteMode && isOpen && (
                  <Button
                    size="sm"
                    variant={isMyVote ? "default" : "outline"}
                    onClick={() => castVote(option.id)}
                    className="shrink-0"
                  >
                    {isMyVote && <Check className="h-4 w-4 mr-1" />}
                    {isMyVote ? "Votado" : "Votar"}
                  </Button>
                )}
                {isOpen && isCreator && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive"
                        aria-label={`Remover "${option.title}" do sorteio`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remover "{option.title}"?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Essa opção sai {isVoteMode ? 'da votação' : 'do sorteio'} - se for engano, dá pra
                          adicionar de novo depois pela busca.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => removeOption(option.id)}>
                          Sim, remover
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
              </div>

              {isVoteMode && (
                <div className="space-y-1">
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {count} {count === 1 ? 'voto' : 'votos'}
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {isOpen && isCreator && (
          <div className="pt-2 border-t space-y-2">
            <p className="text-sm font-medium">Adicionar mais um livro</p>
            <BookSearchPicker onPick={handleAddOption} picking={addingOption} />
          </div>
        )}

        {isOpen && isCreator && !isVoteMode && (
          <div className="space-y-2">
            {options.length > 1 && (
              <div className="flex items-center gap-2">
                <p className="text-sm text-muted-foreground shrink-0">Sortear quantos livros?</p>
                <Select value={String(drawCount)} onValueChange={(v) => setDrawCount(Number(v))}>
                  <SelectTrigger className="w-20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: Math.min(options.length, 5) }, (_, i) => i + 1).map((n) => (
                      <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" disabled={drawing} className="w-full">
                  {drawing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Dices className="h-4 w-4 mr-2" />}
                  {drawCount > 1 ? `Sortear ${drawCount} livros` : 'Sortear próximo livro'}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Sortear agora?</AlertDialogTitle>
                  <AlertDialogDescription>
                    {drawCount > 1
                      ? `Isso vai sortear ${drawCount} livros entre as ${options.length} opções atuais e encerrar o sorteio - não dá pra adicionar mais livros depois. O primeiro sorteado vira a leitura atual do clube, os outros ${drawCount - 1} entram na fila de leitura. Confirma?`
                      : `Isso vai sortear entre as ${options.length} opções atuais e encerrar o sorteio - não dá pra adicionar mais livros depois. Confirma que já pode sortear?`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDraw}>Sim, sortear</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}

        {isOpen && isCreator && isVoteMode && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" disabled={drawing} className="w-full">
                {drawing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Vote className="h-4 w-4 mr-2" />}
                Encerrar votação
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Encerrar a votação agora?</AlertDialogTitle>
                <AlertDialogDescription>
                  Isso encerra a votação com as {options.length} opções atuais e escolhe quem tem mais votos -
                  não dá pra adicionar mais livros depois. Confirma?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={finishVote}>Sim, encerrar</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {!isOpen && isCreator && (
          <div className="pt-2">
            <CreatePollDialog onCreate={createPoll} />
          </div>
        )}

        {isCreator && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" className="w-full text-muted-foreground hover:text-destructive">
                <Trash2 className="h-4 w-4 mr-2" />
                Excluir {isVoteMode ? 'votação' : 'sorteio'}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir {isVoteMode ? 'esta votação' : 'este sorteio'}?</AlertDialogTitle>
                <AlertDialogDescription>
                  Isso apaga {isOpen ? 'as opções e os votos atuais' : 'o resultado'} pra sempre - não dá pra
                  desfazer. Depois disso não vai ter mais nenhum sorteio/votação em andamento no clube.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={deletePoll}>Sim, excluir</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </CardContent>
    </Card>
  );
}
