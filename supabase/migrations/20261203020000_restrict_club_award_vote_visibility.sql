-- A integrante só deve conseguir ver o próprio voto em cada categoria do
-- Oscar do clube enquanto a votação está aberta - mostrar quantos votos as
-- outras já têm nessa hora incentiva voto em cardume (todo mundo acabar
-- votando em quem já está "ganhando"). Depois que a edição é encerrada, os
-- votos de todo mundo ficam visíveis pra calcular as vencedoras de cada
-- categoria.
alter policy "Club members can view award votes"
on public.club_award_votes
using (
  exists (
    select 1 from public.club_award_editions e
    where e.id = club_award_votes.edition_id
      and (
        exists (select 1 from public.clubs c where c.id = e.club_id and c.creator_id = (select auth.uid()))
        or exists (
          select 1 from public.club_members cm
          where cm.club_id = e.club_id and cm.user_id = (select auth.uid()) and cm.status = 'approved'
        )
      )
      and (e.status = 'closed' or club_award_votes.voter_id = (select auth.uid()))
  )
);
