-- Grandpal: initial schema
-- Seniors (or their family) post requests for help. Screened helpers accept them.
-- Matching by shared interests happens in the app (src/lib/matching.ts).

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- types
create type public.user_role as enum ('senior', 'family', 'helper', 'admin', 'org_admin');
create type public.screening_stage as enum
  ('applied', 'identity', 'background', 'references', 'interview', 'approved', 'rejected');
create type public.request_status as enum ('open', 'matched', 'completed', 'cancelled');
create type public.schedule_kind as enum ('once', 'routine');
create type public.visit_status as enum ('scheduled', 'completed', 'missed', 'cancelled');

-- ---------------------------------------------------------------- tables
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text,
  join_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  role public.user_role not null default 'senior',
  full_name text not null default '',
  city text,
  bio text,
  interests text[] not null default '{}',
  services text[] not null default '{}',          -- helpers: services offered
  org_id uuid references public.organizations on delete set null,
  screening_stage public.screening_stage,         -- helpers only
  created_at timestamptz not null default now()
);

create table public.caregiver_links (
  caregiver_id uuid not null references public.profiles on delete cascade,
  senior_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (caregiver_id, senior_id)
);

create table public.screening_events (
  id uuid primary key default gen_random_uuid(),
  helper_id uuid not null references public.profiles on delete cascade,
  stage public.screening_stage not null,
  note text,
  decided_by uuid references public.profiles,
  created_at timestamptz not null default now()
);

create table public.help_requests (
  id uuid primary key default gen_random_uuid(),
  senior_id uuid not null references public.profiles on delete cascade,
  created_by uuid not null references public.profiles,
  service text not null,
  details text not null default '',
  schedule public.schedule_kind not null default 'once',
  starts_on date not null,
  start_time time not null,
  duration_minutes int not null default 60 check (duration_minutes between 15 and 480),
  days_of_week int[] not null default '{}',       -- routine: 0 = Sunday … 6 = Saturday
  end_on date,                                    -- routine: last day (defaults to 8 weeks)
  timezone text not null default 'America/Chicago', -- the senior's zone; dates and times are local to it
  preferred_helper_id uuid references public.profiles,
  helper_id uuid references public.profiles,
  status public.request_status not null default 'open',
  created_at timestamptz not null default now(),
  constraint routine_has_days check (schedule = 'once' or cardinality(days_of_week) > 0)
);

create table public.visits (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.help_requests on delete cascade,
  senior_id uuid not null references public.profiles on delete cascade,
  helper_id uuid not null references public.profiles on delete cascade,
  starts_at timestamptz not null,
  duration_minutes int not null,
  status public.visit_status not null default 'scheduled',
  completed_at timestamptz
);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  visit_id uuid not null unique references public.visits on delete cascade,
  senior_id uuid not null references public.profiles on delete cascade,
  helper_id uuid not null references public.profiles on delete cascade,
  rated_by uuid not null references public.profiles,
  stars int not null check (stars between 1 and 5),
  tags text[] not null default '{}',
  comment text,
  flagged boolean generated always as (stars <= 2) stored,  -- low scores go to the admin queue
  created_at timestamptz not null default now()
);

create index on public.help_requests (status);
create index on public.help_requests (senior_id);
create index on public.visits (helper_id, starts_at);
create index on public.visits (senior_id, starts_at);
create index on public.ratings (helper_id);

-- ---------------------------------------------------------------- helpers
create function public.my_role() returns public.user_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = auth.uid()
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false)
$$;

create function public.is_approved_helper() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select role = 'helper' and screening_stage = 'approved'
                   from public.profiles where id = auth.uid()), false)
$$;

create function public.cares_for(senior uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.caregiver_links
                 where caregiver_id = auth.uid() and senior_id = senior)
$$;

-- an org admin can see members of their own organization
create function public.in_my_org(member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles me join public.profiles them on them.org_id = me.org_id
    where me.id = auth.uid() and me.role = 'org_admin' and them.id = member)
$$;

-- ---------------------------------------------------------------- signup
-- Self-signup can only pick senior, family or helper. Admin and org_admin are set by an admin.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := coalesce(new.raw_user_meta_data ->> 'role', 'senior');
  r public.user_role := case when wanted in ('senior', 'family', 'helper')
                             then wanted::public.user_role else 'senior' end;
begin
  insert into public.profiles (id, role, full_name, city, screening_stage)
  values (new.id, r,
          coalesce(new.raw_user_meta_data ->> 'full_name', ''),
          new.raw_user_meta_data ->> 'city',
          case when r = 'helper' then 'applied'::public.screening_stage end);
  if r = 'helper' then
    insert into public.screening_events (helper_id, stage, note)
    values (new.id, 'applied', 'Application received');
  end if;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Users can edit their own profile, but only an admin can change role, screening or org.
create function public.guard_profile_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() and (
       new.role is distinct from old.role or
       new.screening_stage is distinct from old.screening_stage or
       new.org_id is distinct from old.org_id) then
    raise exception 'Only an admin can change role, screening stage or organization';
  end if;
  return new;
end;
$$;

create trigger guard_profile_update before update on public.profiles
  for each row execute procedure public.guard_profile_update();

-- ---------------------------------------------------------------- RPCs
-- Accept an open request and lay out its visits (one, or every chosen weekday up to end_on).
create function public.accept_request(req uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.help_requests;
  last_day date;
begin
  if not public.is_approved_helper() then
    raise exception 'Only screened, approved helpers can accept requests';
  end if;
  select * into r from public.help_requests where id = req for update;
  if r.status <> 'open' then raise exception 'This request is no longer open'; end if;
  if r.preferred_helper_id is not null and r.preferred_helper_id <> auth.uid() then
    raise exception 'This request was sent to a different helper';
  end if;

  update public.help_requests set helper_id = auth.uid(), status = 'matched' where id = req;

  last_day := case when r.schedule = 'once' then r.starts_on
                   else coalesce(r.end_on, r.starts_on + 55) end;
  insert into public.visits (request_id, senior_id, helper_id, starts_at, duration_minutes)
  select r.id, r.senior_id, auth.uid(), (g.ts::date + r.start_time) at time zone r.timezone, r.duration_minutes
  from generate_series(r.starts_on::timestamp, last_day::timestamp, interval '1 day') as g(ts)
  where r.schedule = 'once' or extract(dow from g.ts)::int = any (r.days_of_week);
end;
$$;

create function public.complete_visit(v uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.visits set status = 'completed', completed_at = now()
  where id = v and status = 'scheduled'
    and (helper_id = auth.uid() or senior_id = auth.uid() or public.cares_for(senior_id));
  if not found then raise exception 'Visit not found or already closed'; end if;
  -- a request is complete once none of its visits are still scheduled
  update public.help_requests hr set status = 'completed'
  where hr.id = (select request_id from public.visits where id = v)
    and not exists (select 1 from public.visits where request_id = hr.id and status = 'scheduled');
end;
$$;

-- Cancelling a request cancels its visits that haven't happened yet.
create function public.cancel_open_visits() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'cancelled' and old.status <> 'cancelled' then
    update public.visits set status = 'cancelled'
    where request_id = new.id and status = 'scheduled';
  end if;
  return new;
end;
$$;

create trigger cancel_open_visits after update of status on public.help_requests
  for each row execute procedure public.cancel_open_visits();

create function public.advance_screening(helper uuid, stage public.screening_stage, note text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can screen helpers'; end if;
  update public.profiles set screening_stage = stage where id = helper and role = 'helper';
  if not found then raise exception 'Helper not found'; end if;
  insert into public.screening_events (helper_id, stage, note, decided_by)
  values (helper, stage, note, auth.uid());
end;
$$;

create function public.link_senior(senior_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare s uuid;
begin
  if public.my_role() <> 'family' then raise exception 'Only family accounts can link a senior'; end if;
  select p.id into s from auth.users u join public.profiles p on p.id = u.id
  where lower(u.email) = lower(senior_email) and p.role = 'senior';
  if s is null then raise exception 'No senior account with that email'; end if;
  insert into public.caregiver_links (caregiver_id, senior_id) values (auth.uid(), s)
  on conflict do nothing;
  return s;
end;
$$;

create function public.join_org(code text) returns void
language plpgsql security definer set search_path = '' as $$
declare o uuid;
begin
  select id into o from public.organizations where join_code = upper(code);
  if o is null then raise exception 'No organization with that code'; end if;
  update public.profiles set org_id = o where id = auth.uid();
end;
$$;

-- Average rating per helper, readable by everyone signed in (individual ratings stay private).
create function public.helper_stats()
returns table (helper_id uuid, avg_stars numeric, rating_count bigint, visit_count bigint)
language sql stable security definer set search_path = '' as $$
  select p.id,
         round(avg(r.stars)::numeric, 2),
         count(distinct r.id),
         count(distinct v.id) filter (where v.status = 'completed')
  from public.profiles p
  left join public.ratings r on r.helper_id = p.id
  left join public.visits v on v.helper_id = p.id
  where p.role = 'helper'
  group by p.id
$$;

-- ---------------------------------------------------------------- RLS
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.caregiver_links enable row level security;
alter table public.screening_events enable row level security;
alter table public.help_requests enable row level security;
alter table public.visits enable row level security;
alter table public.ratings enable row level security;

-- Supabase grants anon and authenticated full rights on new tables by default; start from nothing.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from anon, public;

grant usage on schema public to authenticated;
grant select on all tables in schema public to authenticated;
grant insert on public.help_requests, public.ratings to authenticated;
-- column-level: people edit only their own descriptive fields; seniors can only change a request's status
grant update (full_name, city, bio, interests, services) on public.profiles to authenticated;
grant update (status) on public.help_requests to authenticated;
grant execute on all functions in schema public to authenticated;

create policy "orgs: members and admins read" on public.organizations for select
  using (public.is_admin() or id = (select org_id from public.profiles where id = auth.uid()));

-- Approved helpers are visible to everyone signed in (that's how matching works).
-- Anyone else is visible only to people with a reason: themselves, admins, their family,
-- their organization, and the helpers on their requests (or approved helpers, for open ones).
create policy "profiles: read with a reason" on public.profiles for select using (
  id = auth.uid() or public.is_admin()
  or (role = 'helper' and screening_stage = 'approved')
  or public.cares_for(id) or public.in_my_org(id)
  or exists (select 1 from public.caregiver_links l
             where l.senior_id = auth.uid() and l.caregiver_id = profiles.id)
  or exists (select 1 from public.help_requests r
             where r.senior_id = profiles.id
               and (r.helper_id = auth.uid() or (r.status = 'open' and public.is_approved_helper())))
  or exists (select 1 from public.help_requests r
             where r.helper_id = profiles.id
               and (r.senior_id = auth.uid() or public.cares_for(r.senior_id))));
create policy "profiles: edit own" on public.profiles for update
  using (id = auth.uid() or public.is_admin());

create policy "links: own" on public.caregiver_links for select
  using (caregiver_id = auth.uid() or senior_id = auth.uid() or public.is_admin());

create policy "screening: own or admin" on public.screening_events for select
  using (helper_id = auth.uid() or public.is_admin());

create policy "requests: parties read" on public.help_requests for select using (
  senior_id = auth.uid() or created_by = auth.uid() or helper_id = auth.uid()
  or public.cares_for(senior_id) or public.is_admin() or public.in_my_org(senior_id)
  or (status = 'open' and public.is_approved_helper()
      and (preferred_helper_id is null or preferred_helper_id = auth.uid())));
create policy "requests: senior or family posts" on public.help_requests for insert with check (
  created_by = auth.uid() and (senior_id = auth.uid() or public.cares_for(senior_id)));
create policy "requests: senior or family cancels" on public.help_requests for update
  using (senior_id = auth.uid() or public.cares_for(senior_id) or public.is_admin())
  with check (status = 'cancelled');

create policy "visits: parties read" on public.visits for select using (
  senior_id = auth.uid() or helper_id = auth.uid() or public.cares_for(senior_id)
  or public.is_admin() or public.in_my_org(senior_id));

create policy "ratings: parties read" on public.ratings for select using (
  senior_id = auth.uid() or helper_id = auth.uid() or rated_by = auth.uid()
  or public.cares_for(senior_id) or public.is_admin());
create policy "ratings: senior or family rates a completed visit" on public.ratings for insert
with check (
  rated_by = auth.uid()
  and (senior_id = auth.uid() or public.cares_for(senior_id))
  and exists (select 1 from public.visits v where v.id = visit_id and v.status = 'completed'
              and v.senior_id = ratings.senior_id and v.helper_id = ratings.helper_id));
