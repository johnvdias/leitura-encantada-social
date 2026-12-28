import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Loader2, BookOpen, User, Hash, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { isValidIsbn } from "@/lib/isbn";

export interface PickedBook {
  title: string;
  author: string;
  cover_url: string | null;
  pages: number | null;
  genre: string | null;
  description: string | null;
}

interface BookSearchResult extends PickedBook {
  id: string;
  source: "catalog" | "ai_search";
}

const SOURCE_LABEL: Record<BookSearchResult["source"], string> = {
  catalog: "Catálogo Leitura Encantada",
  ai_search: "Pesquisa com IA",
};

interface BookSearchPickerProps {
  onPick: (book: PickedBook) => void | Promise<void>;
  picking?: boolean;
  placeholder?: string;
}

// Busca livros no mesmo catálogo/APIs externas do AddBookDialog e devolve o
// livro escolhido já com capa, páginas, gênero e descrição preenchidos -
// pra não precisar digitar tudo à mão de novo num sorteio/votação do clube.
// Quando nada é encontrado, cai pro cadastro manual (só título + autora).
export function BookSearchPicker({ onPick, picking, placeholder }: BookSearchPickerProps) {
  const [query, setQuery] = useState("");
  const [author, setAuthor] = useState("");
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualTitle, setManualTitle] = useState("");
  const [manualAuthor, setManualAuthor] = useState("");
  const [failedCovers, setFailedCovers] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  const isDirectLookup = isValidIsbn(query.trim()) ||
    /^https?:\/\/(www\.)?(amazon\.[a-z.]+|a\.co)\//i.test(query.trim());

  const search = async () => {
    if (!query.trim()) return;
    if (!isDirectLookup && !author.trim()) return;
    setSearching(true);
    try {
      const combinedQuery = isDirectLookup ? query.trim() : `${query.trim()} ${author.trim()}`;
      const response = await supabase.functions.invoke("search-books", { body: { query: combinedQuery } });
      if (response.error) throw response.error;
      setResults(response.data.books || []);
      setHasSearched(true);
    } catch (error) {
      toast({ title: "Erro na busca", description: "Não foi possível buscar livros.", variant: "destructive" });
    } finally {
      setSearching(false);
    }
  };

  const pick = async (book: BookSearchResult) => {
    await onPick({
      title: book.title,
      author: book.author,
      cover_url: book.cover_url,
      pages: book.pages,
      genre: book.genre,
      description: book.description,
    });
    setQuery("");
    setAuthor("");
    setResults([]);
    setHasSearched(false);
  };

  const handleManualAdd = async () => {
    if (!manualTitle.trim() || !manualAuthor.trim()) return;
    await onPick({
      title: manualTitle.trim(),
      author: manualAuthor.trim(),
      cover_url: null,
      pages: null,
      genre: null,
      description: null,
    });
    setManualTitle("");
    setManualAuthor("");
    setManualOpen(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2">
        <div className="flex gap-2">
          <Input
            placeholder={placeholder || "Título do livro, ISBN ou link da Amazon..."}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHasSearched(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                search();
              }
            }}
          />
          {!isDirectLookup && (
            <Input
              placeholder="Autora/autor *"
              value={author}
              onChange={(e) => {
                setAuthor(e.target.value);
                setHasSearched(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  search();
                }
              }}
            />
          )}
          <Button
            type="button"
            onClick={search}
            disabled={searching || !query.trim() || (!isDirectLookup && !author.trim())}
            size="icon"
            variant="outline"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          </Button>
        </div>
        {!isDirectLookup && (
          <p className="text-xs text-muted-foreground">A pesquisa com IA precisa do título e da autora.</p>
        )}
      </div>

      {results.length > 0 && (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {results.map((book) => (
            <Card key={book.id} className="overflow-hidden">
              <CardContent className="p-3 flex gap-3 items-center">
                {book.cover_url && !failedCovers.has(book.id) ? (
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="w-10 h-14 object-cover rounded shrink-0"
                    onError={() => setFailedCovers((prev) => new Set(prev).add(book.id))}
                  />
                ) : (
                  <div className="w-10 h-14 rounded bg-muted shrink-0 flex items-center justify-center">
                    <BookOpen className="h-4 w-4 text-muted-foreground" />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-sm font-medium truncate">{book.title}</p>
                  <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
                    <User className="h-3 w-3 shrink-0" />
                    {book.author}
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    {book.pages && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Hash className="h-3 w-3" />
                        {book.pages} pág.
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground/70">{SOURCE_LABEL[book.source]}</span>
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => pick(book)}
                  disabled={picking}
                  className="shrink-0"
                >
                  Usar
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!searching && hasSearched && results.length === 0 && (
        <p className="text-xs text-muted-foreground">Nenhum livro encontrado. Pode cadastrar manualmente abaixo.</p>
      )}

      {!manualOpen ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setManualOpen(true)}
          className="text-xs text-muted-foreground h-auto py-1"
        >
          Não achou o livro? Adicionar manualmente
        </Button>
      ) : (
        <div className="flex items-end gap-2">
          <div className="flex-1 space-y-2">
            <Input placeholder="Título" value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} />
            <Input placeholder="Autora" value={manualAuthor} onChange={(e) => setManualAuthor(e.target.value)} />
          </div>
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={handleManualAdd}
            disabled={picking || !manualTitle.trim() || !manualAuthor.trim()}
          >
            {picking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
          </Button>
        </div>
      )}
    </div>
  );
}
