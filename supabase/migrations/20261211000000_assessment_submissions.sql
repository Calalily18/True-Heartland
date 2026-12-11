-- Readiness Assessment submissions (docs/assessment/ASSESSMENT_RULES.md, "Data model").
--
-- Only the server reads and writes these tables, with the service role key.
-- Row-level security is on with no policies, and the anon and authenticated roles have no grants,
-- so the public (publishable) key cannot read or write a single row.
-- Dollar answers (EBITDA, revenue, debt, property) live only inside `answers`.

-- ------------------------------------------------------------------ submissions

create table public.assessment_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Random result-page token from the server, at least 128 bits (22+ base64url characters).
  token text not null unique check (char_length(token) >= 22),
  name text not null check (char_length(btrim(name)) >= 2),
  company text not null check (char_length(btrim(company)) >= 2),
  phone text not null check (phone ~ '^[0-9]{10}$'),
  email text not null check (position('@' in email) > 1),
  industry text,
  revenue_range text,
  exit_intent text,
  score smallint not null check (score between 0 and 100),
  tier smallint not null check (tier between 1 and 10),
  answers jsonb not null,
  result jsonb not null,
  consent_at timestamptz not null,
  -- Set when a follow-up step has failed five times, so a person can step in.
  needs_attention_at timestamptz,
  -- For the future client portal. Null until submissions belong to an organization.
  org_id uuid
);

comment on table public.assessment_submissions is
  'Readiness Assessment results. Server-only (service role). Dollar answers stay inside answers.';

create index assessment_submissions_created_at_idx on public.assessment_submissions (created_at desc);
create index assessment_submissions_org_id_idx on public.assessment_submissions (org_id) where org_id is not null;

-- ------------------------------------------------------------------ follow-up steps

create table public.submission_steps (
  id bigint generated always as identity primary key,
  submission_id uuid not null references public.assessment_submissions (id) on delete cascade,
  step text not null check (step in ('email_prospect', 'clickup_lead', 'notify_team')),
  status text not null default 'pending' check (status in ('pending', 'done', 'failed')),
  attempts smallint not null default 0 check (attempts >= 0),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  done_at timestamptz,
  unique (submission_id, step)
);

comment on table public.submission_steps is
  'Email and ClickUp steps queued after each submission; retried by the daily job up to 5 attempts.';

create index submission_steps_open_idx on public.submission_steps (status, attempts) where status <> 'done';

-- ------------------------------------------------------------------ rate limit

-- One row per hashed IP per window. The server hashes the IP with a secret before calling,
-- so no raw IP address is stored.
create table public.submission_rate_limits (
  ip_hash text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (ip_hash, window_start)
);

comment on table public.submission_rate_limits is
  'Submit attempts per hashed IP per window. Server-only. Old windows are deleted by the daily job.';

-- Counts one attempt and says whether it is within the limit. Atomic under concurrent requests.
create function public.record_submission_attempt(p_ip_hash text, p_limit integer, p_window_seconds integer)
returns boolean
language sql
set search_path = ''
as $$
  insert into public.submission_rate_limits as r (ip_hash, window_start, hits)
  values (
    p_ip_hash,
    to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds),
    1
  )
  on conflict (ip_hash, window_start) do update set hits = r.hits + 1
  returning hits <= p_limit;
$$;

-- ------------------------------------------------------------------ lock it down

alter table public.assessment_submissions enable row level security;
alter table public.submission_steps enable row level security;
alter table public.submission_rate_limits enable row level security;

-- No policies on purpose: nothing is readable or writable through the public API.
revoke all on public.assessment_submissions from anon, authenticated;
revoke all on public.submission_steps from anon, authenticated;
revoke all on public.submission_rate_limits from anon, authenticated;
revoke all on sequence public.submission_steps_id_seq from anon, authenticated;

revoke execute on function public.record_submission_attempt(text, integer, integer) from public, anon, authenticated;
grant execute on function public.record_submission_attempt(text, integer, integer) to service_role;
