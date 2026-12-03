-- A política de insert de notifications (CASE por "type", ELSE false)
-- bloqueava silenciosamente qualquer notificação do tipo 'club_award' - o
-- tipo não estava na lista, então o insert do notifyClubMembers (chamado
-- ao abrir/encerrar uma edição do Oscar do clube) nunca criava a linha
-- pra nenhuma integrante. Mesma regra já usada pra 'club_poll'/
-- 'club_schedule': só a criadora do clube pode notificar, e só integrantes
-- (ou a própria criadora) do mesmo clube.
alter policy "Users can create legitimate notifications"
on public.notifications
with check (
  case type
    when 'achievement' then ((select auth.uid()) = user_id)
    when 'friend_request' then (exists (
      select 1 from friendships
      where friendships.requester_id = (select auth.uid())
        and friendships.addressee_id = notifications.user_id
        and friendships.status = 'pending'
    ))
    when 'friend_accepted' then (exists (
      select 1 from friendships
      where friendships.status = 'accepted'
        and ((friendships.requester_id = (select auth.uid()) and friendships.addressee_id = notifications.user_id)
          or (friendships.addressee_id = (select auth.uid()) and friendships.requester_id = notifications.user_id))
    ))
    when 'nudge' then (exists (
      select 1 from friendships
      where friendships.status = 'accepted'
        and ((friendships.requester_id = (select auth.uid()) and friendships.addressee_id = notifications.user_id)
          or (friendships.addressee_id = (select auth.uid()) and friendships.requester_id = notifications.user_id))
    ))
    when 'goal_reached' then (exists (
      select 1 from friendships
      where friendships.status = 'accepted'
        and ((friendships.requester_id = (select auth.uid()) and friendships.addressee_id = notifications.user_id)
          or (friendships.addressee_id = (select auth.uid()) and friendships.requester_id = notifications.user_id))
    ))
    when 'message' then (exists (
      select 1 from friendships
      where friendships.status = 'accepted'
        and ((friendships.requester_id = (select auth.uid()) and friendships.addressee_id = notifications.user_id)
          or (friendships.addressee_id = (select auth.uid()) and friendships.requester_id = notifications.user_id))
    ))
    when 'like' then (exists (
      select 1 from posts p join post_likes pl on pl.post_id = p.id
      where p.id = notifications.related_id and p.user_id = notifications.user_id and pl.user_id = (select auth.uid())
    ))
    when 'comment' then (exists (
      select 1 from posts p join post_comments pc on pc.post_id = p.id
      where p.id = notifications.related_id and p.user_id = notifications.user_id and pc.user_id = (select auth.uid())
    ))
    when 'comment_like' then (exists (
      select 1 from post_comments pc join comment_likes cl on cl.comment_id = pc.id
      where pc.post_id = notifications.related_id and pc.user_id = notifications.user_id and cl.user_id = (select auth.uid())
    ))
    when 'mention' then (exists (
      select 1 from post_comments pc
      where pc.post_id = notifications.related_id and pc.user_id = (select auth.uid())
    ))
    when 'club_post' then (exists (
      select 1 from posts p join clubs c on c.id = p.club_id
      where p.id = notifications.related_id and p.user_id = (select auth.uid())
        and (c.creator_id = notifications.user_id or exists (
          select 1 from club_members cm where cm.club_id = c.id and cm.user_id = notifications.user_id and cm.status = 'approved'
        ))
    ))
    when 'club_discussion' then (exists (
      select 1 from club_discussions d join clubs c on c.id = d.club_id
      where d.club_id = notifications.related_id and d.user_id = (select auth.uid())
        and (c.creator_id = notifications.user_id or exists (
          select 1 from club_members cm where cm.club_id = c.id and cm.user_id = notifications.user_id and cm.status = 'approved'
        ))
    ))
    when 'club_poll' then (exists (
      select 1 from clubs c
      where c.id = notifications.related_id and c.creator_id = (select auth.uid())
        and (c.creator_id = notifications.user_id or exists (
          select 1 from club_members cm where cm.club_id = c.id and cm.user_id = notifications.user_id and cm.status = 'approved'
        ))
    ))
    when 'club_award' then (exists (
      select 1 from clubs c
      where c.id = notifications.related_id and c.creator_id = (select auth.uid())
        and (c.creator_id = notifications.user_id or exists (
          select 1 from club_members cm where cm.club_id = c.id and cm.user_id = notifications.user_id and cm.status = 'approved'
        ))
    ))
    when 'club_schedule' then (exists (
      select 1 from clubs c
      where c.id = notifications.related_id and c.creator_id = (select auth.uid())
        and (c.creator_id = notifications.user_id or exists (
          select 1 from club_members cm where cm.club_id = c.id and cm.user_id = notifications.user_id and cm.status = 'approved'
        ))
    ))
    else false
  end
);
