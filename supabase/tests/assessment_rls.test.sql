-- Access tests for the assessment tables. Run with `supabase test db` (pgTAP), or paste into the
-- SQL editor of the staging project. Everything runs in a transaction and is rolled back.
--
-- Shows that the public key (anon) and signed-in users (authenticated) cannot read or write any row,
-- and that a user from one organization cannot read another organization's submissions.

begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;

select plan(12);

-- Two submissions from two different organizations, written as the owner (like the server would).
insert into public.assessment_submissions
  (id, token, name, company, phone, email, score, tier, answers, result, consent_at, org_id)
values
  ('00000000-0000-0000-0000-00000000000a', 'test-token-aaaaaaaaaaaaaaaa', 'Test A', 'Org A Co', '5550000001',
   'a@example.com', 50, 6, '{}', '{}', now(), '00000000-0000-0000-0000-0000000000a1'),
  ('00000000-0000-0000-0000-00000000000b', 'test-token-bbbbbbbbbbbbbbbb', 'Test B', 'Org B Co', '5550000002',
   'b@example.com', 70, 8, '{}', '{}', now(), '00000000-0000-0000-0000-0000000000b1');

select ok((select relrowsecurity from pg_class where oid = 'public.assessment_submissions'::regclass),
  'RLS is on for assessment_submissions');
select ok((select relrowsecurity from pg_class where oid = 'public.submission_steps'::regclass),
  'RLS is on for submission_steps');
select ok((select relrowsecurity from pg_class where oid = 'public.submission_rate_limits'::regclass),
  'RLS is on for submission_rate_limits');

-- The public (publishable / anon) key.
set local role anon;
select throws_ok('select count(*) from public.assessment_submissions', '42501', null,
  'anon cannot read submissions');
select throws_ok($$insert into public.assessment_submissions (token, name, company, phone, email, score, tier, answers, result, consent_at)
  values ('x-xxxxxxxxxxxxxxxxxxxxxxx', 'Xx', 'Xx', '5550000000', 'x@example.com', 1, 1, '{}', '{}', now())$$, '42501', null,
  'anon cannot insert submissions');
select throws_ok('select count(*) from public.submission_steps', '42501', null,
  'anon cannot read steps');
select throws_ok($$select public.record_submission_attempt('h', 5, 60)$$, '42501', null,
  'anon cannot call the rate-limit function');
reset role;

-- A signed-in user who belongs to organization A.
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated","org_id":"00000000-0000-0000-0000-0000000000a1"}', true);
select throws_ok($$select count(*) from public.assessment_submissions where org_id = '00000000-0000-0000-0000-0000000000b1'$$,
  '42501', null, 'a user in organization A cannot read organization B''s submissions');
select throws_ok($$select count(*) from public.assessment_submissions where org_id = '00000000-0000-0000-0000-0000000000a1'$$,
  '42501', null, 'nor their own organization''s, until a portal policy is added on purpose');
select throws_ok('select count(*) from public.submission_rate_limits', '42501', null,
  'authenticated cannot read the rate-limit table');
reset role;

-- The rate limit itself, as the server (service role) would call it: 2 allowed per window, the 3rd refused.
select public.record_submission_attempt('test-ip-hash', 2, 3600);
select is(public.record_submission_attempt('test-ip-hash', 2, 3600), true, 'second attempt in the window is allowed');
select is(public.record_submission_attempt('test-ip-hash', 2, 3600), false, 'third attempt in the window is refused');

select * from finish();
rollback;
