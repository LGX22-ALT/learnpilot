create extension if not exists pgcrypto;

create table public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  input jsonb not null,
  content jsonb not null,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  current_revision integer not null default 1 check (current_revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.plan_revisions (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  revision integer not null check (revision > 0),
  instruction text,
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (plan_id, revision)
);

create table public.task_progress (
  plan_id uuid not null references public.learning_plans(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  task_id text not null,
  completed boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (plan_id, task_id)
);

create table public.generation_quotas (
  user_id uuid not null references auth.users(id) on delete cascade,
  quota_date date not null default current_date,
  request_count integer not null default 0,
  last_request_at timestamptz,
  primary key (user_id, quota_date)
);

create index learning_plans_user_updated_idx on public.learning_plans(user_id, updated_at desc);
create index plan_revisions_plan_revision_idx on public.plan_revisions(plan_id, revision desc);

alter table public.learning_plans enable row level security;
alter table public.plan_revisions enable row level security;
alter table public.task_progress enable row level security;
alter table public.generation_quotas enable row level security;

create policy "users_read_own_plans" on public.learning_plans
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "users_delete_own_plans" on public.learning_plans
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "users_read_own_revisions" on public.plan_revisions
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "users_read_own_progress" on public.task_progress
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "users_insert_own_progress" on public.task_progress
  for insert to authenticated
  with check (
    (select auth.uid()) = user_id and
    exists (
      select 1 from public.learning_plans lp
      where lp.id = task_progress.plan_id and lp.user_id = (select auth.uid())
    )
  );

create policy "users_update_own_progress" on public.task_progress
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id and
    exists (
      select 1 from public.learning_plans lp
      where lp.id = task_progress.plan_id and lp.user_id = (select auth.uid())
    )
  );

create policy "users_delete_own_progress" on public.task_progress
  for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.generation_quotas from anon, authenticated;

create or replace function public.create_learning_plan(p_input jsonb, p_content jsonb)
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
  return v_plan_id;
end;
$$;

create or replace function public.revise_learning_plan(p_plan_id uuid, p_instruction text, p_content jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_revision integer;
begin
  select current_revision + 1 into v_revision
  from public.learning_plans
  where id = p_plan_id and user_id = v_user_id
  for update;
  if v_revision is null then raise exception 'plan not found'; end if;
  update public.learning_plans
    set content = p_content, current_revision = v_revision, updated_at = now()
    where id = p_plan_id and user_id = v_user_id;
  insert into public.plan_revisions(plan_id, user_id, revision, instruction, content)
    values (p_plan_id, v_user_id, v_revision, p_instruction, p_content);
  return v_revision;
end;
$$;

create or replace function public.restore_plan_revision(p_plan_id uuid, p_revision integer)
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_content jsonb;
  v_next integer;
begin
  select content into v_content from public.plan_revisions
    where plan_id = p_plan_id and user_id = v_user_id and revision = p_revision;
  if v_content is null then raise exception 'revision not found'; end if;
  select current_revision + 1 into v_next from public.learning_plans
    where id = p_plan_id and user_id = v_user_id for update;
  update public.learning_plans set content = v_content, current_revision = v_next, updated_at = now()
    where id = p_plan_id and user_id = v_user_id;
  insert into public.plan_revisions(plan_id, user_id, revision, instruction, content)
    values (p_plan_id, v_user_id, v_next, '恢复版本 ' || p_revision, v_content);
  return v_next;
end;
$$;

create or replace function public.consume_generation_quota(
  p_daily_limit integer default 10,
  p_min_interval_seconds integer default 15
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user_id uuid := auth.uid();
  v_row public.generation_quotas%rowtype;
  v_retry integer;
begin
  if v_user_id is null then raise exception 'authentication required'; end if;
  insert into public.generation_quotas(user_id, quota_date, request_count)
    values (v_user_id, current_date, 0)
    on conflict (user_id, quota_date) do nothing;
  select * into v_row from public.generation_quotas
    where user_id = v_user_id and quota_date = current_date for update;
  if v_row.request_count >= p_daily_limit then
    return jsonb_build_object('allowed', false, 'remaining', 0);
  end if;
  if v_row.last_request_at is not null and
     v_row.last_request_at > now() - make_interval(secs => p_min_interval_seconds) then
    v_retry := greatest(1, ceil(extract(epoch from (v_row.last_request_at + make_interval(secs => p_min_interval_seconds) - now())))::integer);
    return jsonb_build_object('allowed', false, 'remaining', p_daily_limit - v_row.request_count, 'retry_after', v_retry);
  end if;
  update public.generation_quotas set request_count = request_count + 1, last_request_at = now()
    where user_id = v_user_id and quota_date = current_date;
  return jsonb_build_object('allowed', true, 'remaining', p_daily_limit - v_row.request_count - 1);
end;
$$;

grant execute on function public.create_learning_plan(jsonb, jsonb) to authenticated;
grant execute on function public.revise_learning_plan(uuid, text, jsonb) to authenticated;
grant execute on function public.restore_plan_revision(uuid, integer) to authenticated;
grant execute on function public.consume_generation_quota(integer, integer) to authenticated;
