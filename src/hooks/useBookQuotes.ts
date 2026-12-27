import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Tables } from "@/integrations/supabase/types";

export type BookQuote = Tables<'book_quotes'> & {
  books: { title: string; author: string; cover_url: string | null } | null;
};

// `enabled` deixa a busca sob demanda (ex: só quando o diálogo de citações
// de um livro é aberto) - sem isso, cada BookCard renderizado na estante
// monta seu próprio QuotesDialog e dispara uma requisição de citações na
// hora, mesmo sem o usuário nunca abrir o diálogo. Numa estante grande
// (100+ livros) isso significa uma enxurrada de requisições simultâneas no
// carregamento da página, sobrecarregando a API e derrubando até a busca
// da lista de livros em si.
export const useBookQuotes = (bookId?: string, enabled = true) => {
  const [quotes, setQuotes] = useState<BookQuote[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchQuotes = useCallback(async () => {
    if (!user || !enabled) return;

    setLoading(true);
    try {
      let query = supabase
        .from('book_quotes')
        .select('*, books(title, author, cover_url)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (bookId) query = query.eq('book_id', bookId);

      const { data, error } = await query;
      if (error) throw error;
      setQuotes((data as BookQuote[]) || []);
    } catch (error) {
      console.error('Error fetching quotes:', error);
    } finally {
      setLoading(false);
    }
  }, [user, bookId, enabled]);

  useEffect(() => {
    fetchQuotes();
  }, [fetchQuotes]);

  const addQuote = async (content: string, pageNumber?: number, targetBookId?: string) => {
    const finalBookId = targetBookId || bookId;
    if (!user || !finalBookId || !content.trim()) return;

    try {
      const { error } = await supabase.from('book_quotes').insert({
        book_id: finalBookId,
        user_id: user.id,
        content: content.trim(),
        page_number: pageNumber || null,
      });
      if (error) throw error;
      toast({ title: 'Citação salva! ✨' });
      await fetchQuotes();
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível salvar a citação.', variant: 'destructive' });
    }
  };

  const removeQuote = async (quoteId: string) => {
    try {
      const { error } = await supabase.from('book_quotes').delete().eq('id', quoteId);
      if (error) throw error;
      await fetchQuotes();
    } catch (error) {
      toast({ title: 'Erro', description: 'Não foi possível remover a citação.', variant: 'destructive' });
    }
  };

  return { quotes, loading, addQuote, removeQuote, refetch: fetchQuotes };
};
