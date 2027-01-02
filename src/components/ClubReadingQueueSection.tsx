import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, ArrowUpCircle, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { notifyClubMembers } from "@/lib/notifyClubMembers";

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
  onPromoted?: () => void;
}

export function ClubReadingQueueSection({ clubId, isCreator, onPromoted }: ClubReadingQueueSectionProps) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { user } = useAuth();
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

  const promoteItem = async (item: QueueItem) => {
    if (!user || !item.books) return;
    setBusyId(item.id);
    try {
      const { error: clubError } = await supabase
        .from('clubs')
        .update({ current_book_id: item.book_id })
        .eq('id', clubId);
      if (clubError) throw clubError;

      const { error: deleteError } = await supabase.from('club_reading_queue').delete().eq('id', item.id);
      if (deleteError) throw deleteError;

      notifyClubMembers({
        clubId,
        excludeUserId: user.id,
        type: 'club_poll',
        title: '📖 Nova leitura do clube!',
        content: `"${item.books.title}" é a nova leitura do clube!`,
        relatedId: clubId,
      }).catch(() => {
        // Notificar é best-effort.
      });

      await fetchQueue();
      onPromoted?.();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível atualizar a leitura atual.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  const removeItem = async (item: QueueItem) => {
    setBusyId(item.id);
    try {
      const { error } = await supabase.from('club_reading_queue').delete().eq('id', item.id);
      if (error) throw error;
      await fetchQueue();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível remover da fila.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setBusyId(null);
    }
  };

  if (loading || items.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Próximos na fila</CardTitle>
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
              <div className="flex items-center gap-1 shrink-0">
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8"
                  disabled={busyId === item.id}
                  onClick={() => promoteItem(item)}
                  aria-label={`Tornar "${item.books?.title}" a leitura atual`}
                >
                  {busyId === item.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowUpCircle className="h-4 w-4" />}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  disabled={busyId === item.id}
                  onClick={() => removeItem(item)}
                  aria-label={`Remover "${item.books?.title}" da fila`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
