import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { notifyClubMembers } from "@/lib/notifyClubMembers";
import { Tables } from "@/integrations/supabase/types";

type Edition = Tables<'club_award_editions'>;
type Vote = Tables<'club_award_votes'>;

export interface ClubAwardMember {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
}

export const useClubAwards = (clubId: string, isCreator: boolean) => {
  const [edition, setEdition] = useState<Edition | null>(null);
  const [votes, setVotes] = useState<Vote[]>([]);
  const [members, setMembers] = useState<ClubAwardMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();

  // fetchEdition é chamado de novo a cada voto (e a cada evento realtime
  // de voto de outra integrante) pra manter a contagem atualizada. Se ele
  // ligasse "loading" de novo nesses recarregamentos, a tela trocaria pro
  // spinner por um instante, desmontando o Accordion - o que fazia as
  // categorias abertas fecharem sozinhas e a página "subir" (o conteúdo
  // encolhe pro tamanho do spinner). Só o primeiro carregamento (quando
  // ainda não há nada pra mostrar) deve passar por isso.
  const hasLoadedOnce = useRef(false);
  useEffect(() => {
    hasLoadedOnce.current = false;
  }, [clubId]);

  // O elenco de indicadas vem de club_members (aprovadas, agora) + a
  // criadora - mesmo padrão já usado em ClubSchedulesSection, pra não
  // deixar quem entrou recentemente de fora nem mostrar quem já saiu.
  const fetchMembers = useCallback(async () => {
    const [{ data: club }, { data: approved }] = await Promise.all([
      supabase.from('clubs').select('creator_id').eq('id', clubId).maybeSingle(),
      supabase.from('club_members').select('user_id').eq('club_id', clubId).eq('status', 'approved'),
    ]);

    const ids = new Set<string>((approved || []).map((m) => m.user_id));
    if (club?.creator_id) ids.add(club.creator_id);

    if (ids.size === 0) {
      setMembers([]);
      return;
    }

    const { data: profiles } = await supabase
      .from('profiles')
      .select('user_id, display_name, avatar_url')
      .in('user_id', Array.from(ids));

    setMembers((profiles as ClubAwardMember[]) || []);
  }, [clubId]);

  const fetchEdition = useCallback(async () => {
    if (!clubId || !user) return;
    if (!hasLoadedOnce.current) setLoading(true);
    try {
      const { data: editionData, error } = await supabase
        .from('club_award_editions')
        .select('*')
        .eq('club_id', clubId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (!editionData) {
        setEdition(null);
        setVotes([]);
        return;
      }

      setEdition(editionData);

      const { data: votesData } = await supabase
        .from('club_award_votes')
        .select('*')
        .eq('edition_id', editionData.id);

      setVotes((votesData as Vote[]) || []);
    } catch (error) {
      console.error('Error fetching club awards edition:', error);
    } finally {
      setLoading(false);
      hasLoadedOnce.current = true;
    }
  }, [clubId, user]);

  useEffect(() => {
    fetchMembers();
    fetchEdition();
  }, [fetchMembers, fetchEdition]);

  // Votos de outras integrantes na mesma edição atualizam a contagem
  // sozinhos, sem precisar recarregar a página (mesmo padrão do
  // useClubBookPoll).
  useEffect(() => {
    if (!edition?.id) return;

    const channel = supabase
      .channel(`club-award-votes-${edition.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'club_award_votes', filter: `edition_id=eq.${edition.id}` },
        () => {
          fetchEdition();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [edition?.id, fetchEdition]);

  const openEdition = async () => {
    if (!user || !isCreator) return;
    setActing(true);
    try {
      const { error } = await supabase
        .from('club_award_editions')
        .insert({ club_id: clubId, created_by: user.id });
      if (error) throw error;

      toast({ title: 'Oscar do clube aberto! 🏆', description: 'As integrantes já podem votar nas categorias.' });

      notifyClubMembers({
        clubId,
        excludeUserId: user.id,
        type: 'club_award',
        title: '🏆 Oscar do clube começou!',
        content: 'Vote nas categorias e escolha as vencedoras dessa edição.',
        relatedId: clubId,
      }).catch(() => {
        // Notificar é best-effort; a edição já foi criada.
      });

      await fetchEdition();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível abrir a votação.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setActing(false);
    }
  };

  const vote = async (categoryKey: string, nomineeId: string) => {
    if (!user || !edition) return;
    try {
      const existingVote = votes.find((v) => v.category_key === categoryKey && v.voter_id === user.id);

      if (existingVote?.nominee_id === nomineeId) {
        const { error } = await supabase.from('club_award_votes').delete().eq('id', existingVote.id);
        if (error) throw error;
      } else if (existingVote) {
        const { error } = await supabase
          .from('club_award_votes')
          .update({ nominee_id: nomineeId })
          .eq('id', existingVote.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('club_award_votes')
          .insert({ edition_id: edition.id, category_key: categoryKey, voter_id: user.id, nominee_id: nomineeId });
        if (error) throw error;
      }

      await fetchEdition();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível registrar seu voto.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    }
  };

  const closeEdition = async () => {
    if (!user || !edition || !isCreator) return;
    setActing(true);
    try {
      const { error } = await supabase
        .from('club_award_editions')
        .update({ status: 'closed', closed_at: new Date().toISOString() })
        .eq('id', edition.id);
      if (error) throw error;

      toast({ title: 'Votação encerrada! 🎉', description: 'As vencedoras de cada categoria já estão disponíveis.' });

      notifyClubMembers({
        clubId,
        excludeUserId: user.id,
        type: 'club_award',
        title: '🏆 Oscar do clube encerrado!',
        content: 'Confira as vencedoras de cada categoria dessa edição.',
        relatedId: clubId,
      }).catch(() => {
        // Notificar é best-effort; o encerramento já foi salvo.
      });

      await fetchEdition();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Não foi possível encerrar a votação.';
      toast({ title: 'Erro', description: message, variant: 'destructive' });
    } finally {
      setActing(false);
    }
  };

  const myVoteFor = useCallback(
    (categoryKey: string) =>
      user ? votes.find((v) => v.category_key === categoryKey && v.voter_id === user.id) || null : null,
    [votes, user]
  );

  const votesForCategory = useCallback(
    (categoryKey: string) => votes.filter((v) => v.category_key === categoryKey),
    [votes]
  );

  return {
    edition,
    members,
    loading,
    acting,
    openEdition,
    vote,
    closeEdition,
    myVoteFor,
    votesForCategory,
    refetch: fetchEdition,
  };
};
