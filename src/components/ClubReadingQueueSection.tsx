import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface QueueItem {
  id: string;
  position: number;
  book_id: string;
  books: {
    title: string;
    author: string;
    cover_url: string | null;
  } | null;
}

interface ClubReadingQueueSectionProps {
  clubId: string;
  isCreator: boolean;
}

// Quando o sorteio do clube escolhe mais de um livro, o primeiro vira
// clubs.current_book_id e os demais ficam aqui - mas todos contam igualmente
// como "leitura atual" do clube, sem distinção de destaque nem fila/promoção.
export function ClubReadingQueueSection({ clubId, isCreator }: ClubReadingQueueSectionProps) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('club_reading_queue')
        .select('id, position, book_id, books(title, author, cover_url)')
        .eq('club_id', clubId)
        .order('position', { ascending: true });
      if (error) throw error;
      setItems((data as unknown as QueueItem[]) || []);
    } catch (error) {
      console.error('Error fetching club reading queue:', error);
    } finally {
      setLoading(false);
    }
  }, [clubId]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  const removeItem = async (item: QueueItem) => {
    setBusyId(item.id);
    try {
      const { error } = await supabase.from('club_reading_queue').delete().eq('id', item.id);
      if (error) throw error;
      await fetchQueue();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível remover essa leitura.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  if (loading || items.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Também em leitura no clube</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-center gap-3">
            {item.books?.cover_url ? (
              <img
                src={item.books.cover_url}
                alt={item.books.title}
                className="h-16 w-11 object-cover rounded shrink-0"
              />
            ) : (
              <div className="h-16 w-11 rounded bg-muted shrink-0 flex items-center justify-center">
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{item.books?.title}</p>
              <p className="text-xs text-muted-foreground truncate">{item.books?.author}</p>
            </div>
            {isCreator && (
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                disabled={busyId === item.id}
                onClick={() => removeItem(item)}
                aria-label={`Remover "${item.books?.title}" da leitura atual`}
              >
                {busyId === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
              </Button>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
