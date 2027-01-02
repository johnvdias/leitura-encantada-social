import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { notifyClubMembers } from "@/lib/notifyClubMembers";
import { Tables } from "@/integrations/supabase/types";

type Poll = Tables<'club_book_polls'>;
type PollOption = Tables<'club_book_poll_options'>;
type PollVote = Tables<'club_book_poll_votes'>;
type PollMode = 'draw' | 'vote';

interface PollCandidate {
  title: string;
  author: string;
  cover_url?: string | null;
  pages?: number | null;
  genre?: string | null;
  description?: string | null;
}

export const useClubBookPoll = (clubId: string, isCreator: boolean, onResolved?: () => void) => {
  const [poll, setPoll] = useState<Poll | null>(null);
  const [options, setOptions] = useState<PollOption[]>([]);
  const [votes, setVotes] = useState<PollVote[]>([]);
  const [loading, setLoading] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchPoll = useCallback(async () => {
    if (!clubId || !user) return;
    setLoading(true);
    try {
      const { data: pollData, error: pollError } = await supabase
        .from('club_book_polls')
        .select('*')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (pollError) throw pollError;

      if (!pollData) {
        setPoll(null);
        setOptions([]);
        setVotes([]);
        return;
      }

      setPoll(pollData);

      const { data: optionsData } = await supabase
        .from('club_book_poll_options')
        .select('*')
        .eq('poll_id', pollData.id);

      setOptions((optionsData as PollOption[]) || []);

      const { data: votesData } = await supabase
        .from('club_book_poll_votes')
        .select('*')
        .eq('poll_id', pollData.id);

      setVotes((votesData as PollVote[]) || []);
    } catch (error) {
      console.error('Error fetching club book poll:', error);
    } finally {
      setLoading(false);
    }
  }, [clubId, user]);

  useEffect(() => {
    fetchPoll();
  }, [fetchPoll]);

  // Votos de outras membras no mesmo sorteio/votação atualizam a contagem
  // sozinhos, sem precisar recarregar a página.
  useEffect(() => {
    if (!poll?.id) return;

    const channel = supabase
      .channel(`club-book-poll-votes-${poll.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'club_book_poll_votes',
          filter: `poll_id=eq.${poll.id}`
        },
        () => {
          fetchPoll();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [poll?.id, fetchPoll]);

  const createPoll = async (
    candidates: PollCandidate[],
    mode: PollMode = 'draw'
  ) => {
    if (!user) return;
    try {
      const { data: newPoll, error } = await supabase
        .from('club_book_polls')
        .insert({ club_id: clubId, created_by: user.id, mode })
        .select('*')
        .single();

      if (error) throw error;

      const { error: optionsError } = await supabase.from('club_book_poll_options').insert(
        candidates.map((c) => ({
          poll_id: newPoll.id,
          title: c.title,
          author: c.author,
          cover_url: c.cover_url || null,
          pages: c.pages ?? null,
          genre: c.genre ?? null,
          description: c.description ?? null,
        }))
      );
      if (optionsError) throw optionsError;

      toast(
        mode === 'draw'
          ? { title: 'Sorteio criado!', description: 'Quando quiser, sorteie o próximo livro entre as opções.' }
          : { title: 'Votação criada!', description: 'As membras já podem votar na opção favorita.' }
      );

      notifyClubMembers({
        clubId,
        excludeUserId: user.id,
        type: 'club_poll',
        title: mode === 'draw' ? '🎲 Novo sorteio no clube!' : '🗳️ Nova votação no clube!',
        content: mode === 'draw'
          ? 'Confira as opções propostas pro próximo livro do clube.'
          : 'Vote na sua opção favorita pro próximo livro do clube.',
        relatedId: clubId,
      }).catch(() => {
        // Notificar é best-effort; o sorteio/votação já foi criado.
      });

      await fetchPoll();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível criar o sorteio.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    }
  };

  // A policy de RLS já libera a criadora do clube inserir opções novas
  // enquanto o sorteio/votação está aberto - só faltava essa ação no front.
  const addOption = async (candidate: PollCandidate) => {
    if (!user || !poll) return;
    try {
      const { error } = await supabase.from('club_book_poll_options').insert({
        poll_id: poll.id,
        title: candidate.title.trim(),
        author: candidate.author.trim(),
        cover_url: candidate.cover_url || null,
        pages: candidate.pages ?? null,
        genre: candidate.genre ?? null,
        description: candidate.description ?? null,
      });
      if (error) throw error;
      await fetchPoll();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível adicionar a opção.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    }
  };

  const removeOption = async (optionId: string) => {
    if (!user || !poll) return;
    try {
      const { error } = await supabase.from('club_book_poll_options').delete().eq('id', optionId);
      if (error) throw error;
      await fetchPoll();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível remover a opção.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    }
  };

  const deletePoll = async () => {
    if (!user || !poll) return;
    try {
      const { error } = await supabase.from('club_book_polls').delete().eq('id', poll.id);
      if (error) throw error;
      toast({ title: 'Sorteio excluído', description: 'O sorteio/votação foi removido.' });
      await fetchPoll();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível excluir o sorteio.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    }
  };

  // Acha (ou cria) a linha em `books` que representa essa opção pra um
  // usuário - usado tanto pro vencedor principal quanto pros que entram na
  // fila de leitura, já que os dois viram um livro "quero ler" na estante.
  const ensureBookForOption = async (option: PollOption): Promise<string> => {
    const { data: existingBook } = await supabase
      .from('books')
      .select('id')
      .eq('user_id', user!.id)
      .ilike('title', option.title)
      .ilike('author', option.author)
      .maybeSingle();

    if (existingBook?.id) return existingBook.id;

    const { data: newBook, error: bookError } = await supabase
      .from('books')
      .insert({
        user_id: user!.id,
        title: option.title,
        author: option.author,
        cover_url: option.cover_url,
        pages: option.pages,
        genre: option.genre,
        description: option.description,
        reading_status: 'want_to_read',
      })
      .select('id')
      .single();
    if (bookError) throw bookError;
    return newBook.id;
  };

  const resolvePoll = async (winner: PollOption) => {
    if (!user || !poll) return;

    const bookId = await ensureBookForOption(winner);

    const { error: clubError } = await supabase
      .from('clubs')
      .update({ current_book_id: bookId })
      .eq('id', clubId);
    if (clubError) throw clubError;

    const { error: pollError } = await supabase
      .from('club_book_polls')
      .update({
        status: 'closed',
        closed_at: new Date().toISOString(),
        claimed_by_current_book_id: bookId,
        winning_option_id: winner.id,
      })
      .eq('id', poll.id);
    if (pollError) throw pollError;

    notifyClubMembers({
      clubId,
      excludeUserId: user.id,
      type: 'club_poll',
      title: poll.mode === 'draw' ? '🎲 Sorteio feito!' : '🗳️ Votação encerrada!',
      content: `"${winner.title}" é a nova leitura do clube!`,
      relatedId: clubId,
    }).catch(() => {
      // Notificar é best-effort; o resultado já foi salvo.
    });

    await fetchPoll();
    onResolved?.();
  };

  // Sorteia `count` livros distintos de uma vez: todos viram leitura atual do
  // clube ao mesmo tempo, com o mesmo destaque - o primeiro fica em
  // clubs.current_book_id (igual drawWinner) e os demais em
  // club_reading_queue, que a UI mostra junto, sem distinção.
  const drawWinners = async (count: number): Promise<boolean> => {
    if (!user || !poll || options.length === 0 || !isCreator) return false;
    const n = Math.max(1, Math.min(count, options.length));

    setDrawing(true);
    try {
      const shuffled = [...options].sort(() => Math.random() - 0.5);
      const winners = shuffled.slice(0, n);
      const [first, ...rest] = winners;

      await resolvePoll(first);

      if (rest.length > 0) {
        const restBookIds = await Promise.all(rest.map((option) => ensureBookForOption(option)));
        const { error: queueError } = await supabase.from('club_reading_queue').insert(
          restBookIds.map((bookId, index) => ({
            club_id: clubId,
            book_id: bookId,
            position: index + 1,
          }))
        );
        if (queueError) throw queueError;

        notifyClubMembers({
          clubId,
          excludeUserId: user.id,
          type: 'club_poll',
          title: '🎲 Sorteio feito!',
          content: `${rest.map((w) => `"${w.title}"`).join(', ')} também ${rest.length === 1 ? 'é leitura atual' : 'são leituras atuais'} do clube!`,
          relatedId: clubId,
        }).catch(() => {
          // Notificar é best-effort; o resultado já foi salvo.
        });
      }

      const titles = winners.map((w) => `"${w.title}"`).join(', ');
      toast({
        title: n === 1 ? 'Sorteio feito! 🎉' : `Sorteio de ${n} livros feito! 🎉`,
        description: n === 1 ? `${titles} é a nova leitura do clube.` : `${titles} agora são as leituras atuais do clube.`,
      });
      await fetchPoll();
      return true;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível fazer o sorteio.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
      return false;
    } finally {
      setDrawing(false);
    }
  };

  const castVote = async (optionId: string) => {
    if (!user || !poll) return;
    try {
      const existingVote = votes.find((v) => v.user_id === user.id);

      if (existingVote?.option_id === optionId) {
        const { error } = await supabase
          .from('club_book_poll_votes')
          .delete()
          .eq('id', existingVote.id);
        if (error) throw error;
      } else if (existingVote) {
        const { error } = await supabase
          .from('club_book_poll_votes')
          .update({ option_id: optionId })
          .eq('id', existingVote.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('club_book_poll_votes')
          .insert({ poll_id: poll.id, option_id: optionId, user_id: user.id });
        if (error) throw error;
      }

      await fetchPoll();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível registrar seu voto.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    }
  };

  const finishVote = async () => {
    if (!user || !poll || options.length === 0 || !isCreator) return;

    setDrawing(true);
    try {
      const countsByOption = new Map<string, number>();
      for (const vote of votes) {
        countsByOption.set(vote.option_id, (countsByOption.get(vote.option_id) || 0) + 1);
      }

      const maxVotes = Math.max(0, ...options.map((o) => countsByOption.get(o.id) || 0));
      const tiedOptions = maxVotes > 0
        ? options.filter((o) => (countsByOption.get(o.id) || 0) === maxVotes)
        : options;

      const winner = tiedOptions[Math.floor(Math.random() * tiedOptions.length)];
      await resolvePoll(winner);
      toast({ title: 'Votação encerrada! 🎉', description: `"${winner.title}" é a nova leitura do clube.` });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível encerrar a votação.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setDrawing(false);
    }
  };

  const myVote = user ? votes.find((v) => v.user_id === user.id) || null : null;
  const voteCounts = options.reduce<Record<string, number>>((acc, option) => {
    acc[option.id] = votes.filter((v) => v.option_id === option.id).length;
    return acc;
  }, {});

  return {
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
    totalVotes: votes.length,
    refetch: fetchPoll,
  };
};
