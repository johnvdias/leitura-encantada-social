-- Bug real: o progresso individual de cada integrante no cronograma do
-- clube (barra de %, "páginas à frente/atrás do ritmo", "concluiu" no
-- resultado final) era montado no FRONTEND com uma consulta direta à
-- tabela `books` de todas as participantes. Mas a política de RLS de
-- `books` só libera ver o livro de alguém pra quem é dona, amiga aceita
-- dela, ou se for o livro "oficial" do clube (clubs.current_book_id) - o
-- exemplar PRÓPRIO de cada integrante (cópia dela na estante, usada pra
-- registrar o progresso) nunca é o current_book_id, então ficava
-- invisível pra qualquer colega de clube que não fosse amiga dela.
-- Resultado: a integrante aparecia com "-"/0%/sem ritmo mesmo tendo
-- terminado o livro, enquanto "bateu a meta hoje" (que já vinha dessa
-- mesma RPC, com SECURITY DEFINER) continuava certo - foi exatamente
-- essa inconsistência que expôs o bug.
--
-- Agora a RPC (que já bypassa RLS e já confirma que quem chama é
-- integrante aprovada/criadora do clube) também devolve current_page/
-- reading_progress/has_book de cada participante, escolhendo - quando
-- a integrante tem mais de um livro com o mesmo título+autor (ex:
-- releitura) - o mesmo critério de prioridade já usado no frontend
-- (reading > want_to_read > completed).
drop function public.get_club_schedule_progress(uuid);

create function public.get_club_schedule_progress(p_schedule_id uuid)
returns table(
  user_id uuid,
  pages_today integer,
  current_page integer,
  reading_progress integer,
  has_book boolean
)
language plpgsql
stable security definer
set search_path to 'public', 'pg_temp'
as $function$
declare
  v_club_id uuid;
  v_book_title text;
  v_book_author text;
  v_today_start timestamptz;
begin
  select crs.club_id, b.title, b.author
    into v_club_id, v_book_title, v_book_author
  from public.club_reading_schedules crs
  join public.books b on b.id = crs.book_id
  where crs.id = p_schedule_id;

  if v_club_id is null then
    return;
  end if;

  if not (
    exists (select 1 from public.clubs c where c.id = v_club_id and c.creator_id = auth.uid())
    or exists (select 1 from public.club_members cm where cm.club_id = v_club_id and cm.user_id = auth.uid() and cm.status = 'approved')
  ) then
    return;
  end if;

  v_today_start := (date_trunc('day', (now() - interval '3 hours')) + interval '3 hours');

  return query
  with matching_books as (
    select
      b.user_id,
      b.current_page,
      b.reading_progress,
      row_number() over (
        partition by b.user_id
        order by case b.reading_status
          when 'reading' then 0
          when 'want_to_read' then 1
          when 'completed' then 2
          else 1
        end
      ) as rn
    from public.books b
    where lower(trim(b.title)) = lower(trim(v_book_title))
      and lower(trim(b.author)) = lower(trim(v_book_author))
  ),
  best_book as (
    select matching_books.user_id, matching_books.current_page, matching_books.reading_progress
    from matching_books
    where rn = 1
  ),
  today_pages as (
    select rh.user_id, coalesce(sum(rh.pages_read), 0)::integer as pages_today
    from public.reading_history rh
    join public.books b on b.id = rh.book_id
    where lower(trim(b.title)) = lower(trim(v_book_title))
      and lower(trim(b.author)) = lower(trim(v_book_author))
      and rh.created_at >= v_today_start
    group by rh.user_id
  )
  select
    coalesce(bb.user_id, tp.user_id) as user_id,
    coalesce(tp.pages_today, 0) as pages_today,
    coalesce(bb.current_page, 0) as current_page,
    coalesce(bb.reading_progress, 0) as reading_progress,
    (bb.user_id is not null) as has_book
  from best_book bb
  full outer join today_pages tp on tp.user_id = bb.user_id;
end;
$function$;
