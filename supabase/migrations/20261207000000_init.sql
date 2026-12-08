-- LockedIn initial schema: profiles, groups, memberships, commitments, check-ins
-- All tables have RLS enabled; access is scoped through group membership.

-- ---------------------------------------------------------------------------
-- Helper: is the current user an active member of a given group?
-- ---------------------------------------------------------------------------
create or replace function public.is_group_member(group_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = is_group_member.group_id
      and gm.user_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- profiles: mirrors auth.users (auth schema is not directly readable by clients)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Anonymous',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are readable by all authenticated users"
  on public.profiles for select
  to authenticated
  using (true);

create policy "users can insert their own profile"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());

create policy "users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Auto-create a profile row when a user signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, split_part(coalesce(new.email, 'Anonymous'), '@', 1))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- groups
-- ---------------------------------------------------------------------------
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

alter table public.groups enable row level security;

create policy "members can see their groups"
  on public.groups for select
  to authenticated
  using (is_group_member(id));

create policy "users can create groups"
  on public.groups for insert
  to authenticated
  with check (created_by = auth.uid());

create policy "owners can update their group"
  on public.groups for update
  to authenticated
  using (created_by = auth.uid())
  with check (created_by = auth.uid());

create policy "owners can delete their group"
  on public.groups for delete
  to authenticated
  using (created_by = auth.uid());

-- ---------------------------------------------------------------------------
-- group_members
-- ---------------------------------------------------------------------------
create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

alter table public.group_members enable row level security;

create policy "members can see who is in their group"
  on public.group_members for select
  to authenticated
  using (is_group_member(group_id));

-- Joining is done through join_group() below (which also handles the
-- owner's own membership at creation time via create_group()).
create policy "users can leave a group"
  on public.group_members for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- commitments
-- ---------------------------------------------------------------------------
create table public.commitments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  cadence text not null default 'daily' check (cadence in ('daily', 'weekly')),
  created_at timestamptz not null default now()
);

alter table public.commitments enable row level security;

create policy "members can see commitments in their group"
  on public.commitments for select
  to authenticated
  using (is_group_member(group_id));

create policy "users can add their own commitments to a group they belong to"
  on public.commitments for insert
  to authenticated
  with check (user_id = auth.uid() and is_group_member(group_id));

create policy "users can update their own commitments"
  on public.commitments for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "users can delete their own commitments"
  on public.commitments for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- check_ins
-- ---------------------------------------------------------------------------
create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  commitment_id uuid not null references public.commitments (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  note text check (note is null or char_length(note) <= 280),
  checked_at timestamptz not null default now()
);

alter table public.check_ins enable row level security;

create policy "members can see check-ins in their group"
  on public.check_ins for select
  to authenticated
  using (
    exists (
      select 1 from public.commitments c
      where c.id = commitment_id and is_group_member(c.group_id)
    )
  );

-- One check-in per commitment per UTC day.
create unique index check_ins_one_per_day
  on public.check_ins (commitment_id, (date_trunc('day', checked_at at time zone 'UTC')))
  where true;

create policy "users can check in to their own commitments"
  on public.check_ins for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.commitments c
      where c.id = commitment_id and c.user_id = auth.uid()
    )
  );

create policy "users can delete their own check-ins"
  on public.check_ins for delete
  to authenticated
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- RPC: create_group / join_group (security definer so non-members can join)
-- ---------------------------------------------------------------------------
create or replace function public.create_group(group_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
  code text;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  code := substr(encode(gen_random_bytes(6), 'hex'), 1, 6);

  insert into public.groups (name, invite_code, created_by)
  values (trim(group_name), code, auth.uid())
  returning id into new_id;

  insert into public.group_members (group_id, user_id, role)
  values (new_id, auth.uid(), 'owner');

  return new_id;
end;
$$;

create or replace function public.join_group(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  select id into target from public.groups
  where invite_code = lower(trim(code));

  if target is null then
    raise exception 'no group with that invite code';
  end if;

  insert into public.group_members (group_id, user_id)
  values (target, auth.uid())
  on conflict (group_id, user_id) do nothing;

  return target;
end;
$$;

revoke execute on function public.create_group(text) from anon;
revoke execute on function public.join_group(text) from anon;
