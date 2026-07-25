create table public.schedule_blocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  task_id text not null,
  scheduled_date date not null,
  planned_minutes integer not null check (planned_minutes between 5 and 480),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  task_id text not null,
  session_date date not null,
  duration_minutes integer not null check (duration_minutes between 1 and 720),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  check (ended_at >= started_at)
);

create table public.task_notes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  task_id text not null,
  content text not null default '' check (char_length(content) <= 5000),
  updated_at timestamptz not null default now(),
  primary key (plan_id, task_id)
);

create table public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  week_number integer not null check (week_number > 0),
  energy integer not null check (energy between 1 and 5),
  wins text not null check (char_length(wins) between 2 and 2000),
  blockers text not null default '' check (char_length(blockers) <= 2000),
  next_constraint text not null default '' check (char_length(next_constraint) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (plan_id, week_number)
);

create table public.plan_adjustment_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  review_id uuid not null references public.weekly_reviews(id) on delete cascade,
  proposed_content jsonb not null,
  proposed_schedule jsonb not null default '[]'::jsonb,
  change_summary jsonb not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'dismissed')),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  created_at timestamptz not null default now()
);

create index schedule_blocks_user_date_idx on public.schedule_blocks(user_id, scheduled_date);
create index schedule_blocks_plan_task_idx on public.schedule_blocks(plan_id, task_id);
create index study_sessions_user_date_idx on public.study_sessions(user_id, session_date);
create index study_sessions_plan_task_idx on public.study_sessions(plan_id, task_id);
create index weekly_reviews_plan_week_idx on public.weekly_reviews(plan_id, week_number desc);
create index adjustment_drafts_plan_status_idx on public.plan_adjustment_drafts(plan_id, status, created_at desc);

alter table public.schedule_blocks enable row level security;
alter table public.study_sessions enable row level security;
alter table public.task_notes enable row level security;
alter table public.weekly_reviews enable row level security;
alter table public.plan_adjustment_drafts enable row level security;

create policy "users_manage_own_schedule" on public.schedule_blocks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.learning_plans lp
      where lp.id = schedule_blocks.plan_id and lp.user_id = (select auth.uid())
    )
  );

create policy "users_manage_own_sessions" on public.study_sessions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.learning_plans lp
      where lp.id = study_sessions.plan_id and lp.user_id = (select auth.uid())
    )
  );

create policy "users_manage_own_notes" on public.task_notes
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.learning_plans lp
      where lp.id = task_notes.plan_id and lp.user_id = (select auth.uid())
    )
  );

create policy "users_manage_own_reviews" on public.weekly_reviews
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.learning_plans lp
      where lp.id = weekly_reviews.plan_id and lp.user_id = (select auth.uid())
    )
  );

create policy "users_manage_own_adjustment_drafts" on public.plan_adjustment_drafts
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.learning_plans lp
      where lp.id = plan_adjustment_drafts.plan_id and lp.user_id = (select auth.uid())
    )
  );

grant select, insert, update, delete on public.schedule_blocks to authenticated;
grant select, insert, update, delete on public.study_sessions to authenticated;
grant select, insert, update, delete on public.task_notes to authenticated;
grant select, insert, update, delete on public.weekly_reviews to authenticated;
grant select, insert, update, delete on public.plan_adjustment_drafts to authenticated;

create or replace function public.create_learning_plan_with_schedule(
  p_input jsonb,
  p_content jsonb,
  p_schedule jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_plan_id uuid;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  insert into public.learning_plans(user_id, input, content)
    values (v_user_id, p_input, p_content) returning id into v_plan_id;
  insert into public.plan_revisions(plan_id, user_id, revision, content)
    values (v_plan_id, v_user_id, 1, p_content);
  insert into public.schedule_blocks(user_id, plan_id, task_id, scheduled_date, planned_minutes)
    select
      v_user_id,
      v_plan_id,
      item->>'taskId',
      (item->>'scheduledDate')::date,
      (item->>'plannedMinutes')::integer
    from jsonb_array_elements(p_schedule) as item;
  return v_plan_id;
end;
$$;

create or replace function public.confirm_plan_adjustment(p_draft_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_draft public.plan_adjustment_drafts%rowtype;
  v_revision integer;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  select * into v_draft from public.plan_adjustment_drafts
    where id = p_draft_id and user_id = v_user_id for update;
  if v_draft.id is null then raise exception 'draft not found'; end if;
  if v_draft.status <> 'pending' then raise exception 'draft already resolved'; end if;
  if v_draft.expires_at <= now() then raise exception 'draft expired'; end if;

  select current_revision + 1 into v_revision from public.learning_plans
    where id = v_draft.plan_id and user_id = v_user_id for update;
  if v_revision is null then raise exception 'plan not found'; end if;

  update public.learning_plans
    set content = v_draft.proposed_content, current_revision = v_revision, updated_at = now()
    where id = v_draft.plan_id and user_id = v_user_id;
  insert into public.plan_revisions(plan_id, user_id, revision, instruction, content)
    values (v_draft.plan_id, v_user_id, v_revision, '周复盘 AI 调整', v_draft.proposed_content);

  delete from public.schedule_blocks sb
    where sb.plan_id = v_draft.plan_id
      and sb.user_id = v_user_id
      and sb.scheduled_date >= current_date
      and not exists (
        select 1 from public.task_progress tp
        where tp.plan_id = sb.plan_id and tp.task_id = sb.task_id and tp.completed
      );
  insert into public.schedule_blocks(user_id, plan_id, task_id, scheduled_date, planned_minutes)
    select
      v_user_id,
      v_draft.plan_id,
      item->>'taskId',
      (item->>'scheduledDate')::date,
      (item->>'plannedMinutes')::integer
    from jsonb_array_elements(v_draft.proposed_schedule) as item
    where (item->>'scheduledDate')::date >= current_date
      and not exists (
        select 1 from public.task_progress tp
        where tp.plan_id = v_draft.plan_id and tp.task_id = item->>'taskId' and tp.completed
      );

  update public.plan_adjustment_drafts set status = 'confirmed' where id = p_draft_id;
  return v_revision;
end;
$$;

grant execute on function public.create_learning_plan_with_schedule(jsonb, jsonb, jsonb) to authenticated;
grant execute on function public.confirm_plan_adjustment(uuid) to authenticated;
