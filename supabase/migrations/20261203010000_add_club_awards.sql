-- "Oscar do clube": votação por categorias de prêmios de personalidade
-- entre as integrantes (ex: "Doutora em 'Só Mais Um Capítulo'"). As
-- categorias são fixas e vivem no código (src/lib/clubAwardCategories.ts),
-- não no banco - cada "edição" é só um contêiner de votos com status
-- aberto/encerrado, no mesmo padrão já usado em club_book_polls.
create table if not exists public.club_award_editions (
  id uuid primary key default gen_random_uuid(),
  club_id uuid not null references public.clubs(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create unique index if not exists club_award_editions_one_open_per_club
  on public.club_award_editions(club_id) where status = 'open';

create table if not exists public.club_award_votes (
  id uuid primary key default gen_random_uuid(),
  edition_id uuid not null references public.club_award_editions(id) on delete cascade,
  category_key text not null,
  voter_id uuid not null references auth.users(id) on delete cascade,
  nominee_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  -- Um voto por categoria por votante por edição; votar de novo na mesma
  -- categoria troca a indicada (ver política de update abaixo).
  unique (edition_id, category_key, voter_id)
);

create index if not exists club_award_votes_edition_id_idx on public.club_award_votes(edition_id);
create index if not exists club_award_votes_nominee_id_idx on public.club_award_votes(nominee_id);

alter table public.club_award_editions enable row level security;
alter table public.club_award_votes enable row level security;

create policy "Club members can view award editions"
on public.club_award_editions for select
using (
  exists (select 1 from public.clubs c where c.id = club_award_editions.club_id and c.creator_id = (select auth.uid()))
  or exists (
    select 1 from public.club_members cm
    where cm.club_id = club_award_editions.club_id and cm.user_id = (select auth.uid()) and cm.status = 'approved'
  )
);

create policy "Club creator can create award editions"
on public.club_award_editions for insert
with check (
  (select auth.uid()) = created_by
  and exists (select 1 from public.clubs c where c.id = club_id and c.creator_id = (select auth.uid()))
);

create policy "Club creator can update award editions"
on public.club_award_editions for update
using (exists (select 1 from public.clubs c where c.id = club_award_editions.club_id and c.creator_id = (select auth.uid())))
with check (exists (select 1 from public.clubs c where c.id = club_award_editions.club_id and c.creator_id = (select auth.uid())));

create policy "Club members can view award votes"
on public.club_award_votes for select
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
  )
);

-- Só vota quem é integrante aprovada (ou a criadora) do clube, só enquanto
-- a edição está aberta, e só em alguém que também é integrante (ou
-- criadora) do mesmo clube.
create policy "Approved members can vote while edition is open"
on public.club_award_votes for insert
with check (
  (select auth.uid()) = voter_id
  and exists (
    select 1 from public.club_award_editions e
    where e.id = edition_id and e.status = 'open'
      and (
        exists (select 1 from public.clubs c where c.id = e.club_id and c.creator_id = (select auth.uid()))
        or exists (
          select 1 from public.club_members cm
          where cm.club_id = e.club_id and cm.user_id = (select auth.uid()) and cm.status = 'approved'
        )
      )
      and (
        exists (select 1 from public.clubs c where c.id = e.club_id and c.creator_id = nominee_id)
        or exists (
          select 1 from public.club_members cm
          where cm.club_id = e.club_id and cm.user_id = nominee_id and cm.status = 'approved'
        )
      )
  )
);

create policy "Voters can change their own vote while edition is open"
on public.club_award_votes for update
using ((select auth.uid()) = voter_id)
with check (
  (select auth.uid()) = voter_id
  and exists (select 1 from public.club_award_editions e where e.id = edition_id and e.status = 'open')
);

create policy "Voters can remove their own vote"
on public.club_award_votes for delete
using ((select auth.uid()) = voter_id);
