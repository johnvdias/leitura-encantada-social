import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Dices, Vote, X, Loader2, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { BookSearchPicker, PickedBook } from "@/components/BookSearchPicker";

type Candidate = PickedBook;

type PollMode = "draw" | "vote";

interface CreatePollDialogProps {
  onCreate: (candidates: Candidate[], mode: PollMode) => Promise<void>;
}

const MIN_OPTIONS = 2;

export function CreatePollDialog({ onCreate }: CreatePollDialogProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<PollMode>("draw");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [saving, setSaving] = useState(false);

  const addCandidate = (book: PickedBook) => {
    setCandidates((prev) => [...prev, book]);
  };

  const removeCandidate = (index: number) => {
    setCandidates((prev) => prev.filter((_, i) => i !== index));
  };

  const isValid = candidates.length >= MIN_OPTIONS;

  const handleSubmit = async () => {
    if (!isValid) return;
    setSaving(true);
    try {
      await onCreate(candidates, mode);
      setOpen(false);
      setMode("draw");
      setCandidates([]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Dices className="h-4 w-4 mr-2" />
          Escolher próximo livro
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[450px] max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{mode === "draw" ? "Sorteio do próximo livro" : "Votação do próximo livro"}</DialogTitle>
          <DialogDescription>
            {mode === "draw"
              ? "Proponha 2 ou mais opções pra sortear entre elas."
              : "Proponha 2 ou mais opções pra membras votarem na favorita."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setMode("draw")}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border p-3 text-sm transition-colors",
                mode === "draw" ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"
              )}
            >
              <Dices className="h-5 w-5" />
              Sorteio
            </button>
            <button
              type="button"
              onClick={() => setMode("vote")}
              className={cn(
                "flex flex-col items-center gap-1 rounded-lg border p-3 text-sm transition-colors",
                mode === "vote" ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"
              )}
            >
              <Vote className="h-5 w-5" />
              Votação
            </button>
          </div>

          {candidates.length > 0 && (
            <div className="space-y-2">
              {candidates.map((candidate, index) => (
                <Card key={index}>
                  <CardContent className="p-3 flex items-center gap-3">
                    {candidate.cover_url ? (
                      <img
                        src={candidate.cover_url}
                        alt={candidate.title}
                        className="w-9 h-12 object-cover rounded shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-12 rounded bg-muted shrink-0 flex items-center justify-center">
                        <BookOpen className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{candidate.title}</p>
                      <p className="text-xs text-muted-foreground truncate">{candidate.author}</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removeCandidate(index)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-sm font-medium">
              {candidates.length === 0 ? "Adicionar opções" : "Adicionar mais uma opção"}
            </p>
            <BookSearchPicker onPick={addCandidate} />
          </div>

          <Button onClick={handleSubmit} disabled={!isValid || saving} className="w-full">
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === "draw" ? "Criar sorteio" : "Criar votação"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
