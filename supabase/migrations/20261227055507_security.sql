-- MindGate Stage One — security foundation
-- Migration 0002. Row-level security, least-privilege grants, and privileged helper functions.
--
-- Access model:
--   anon / authenticated  -> Supabase Data API (PostgREST) with the publishable key. Deny by default;
--                            only explicit grants + RLS policies below are allowed.
--   mindgate_server       -> dedicated login role used ONLY by the Next.js server (never the browser).
--                            Performs trusted writes (assessment creation, evaluation storage, admin
--                            operations). Authorization is enforced in server code before every call.

-- ---------------------------------------------------------------------------
-- 1. Deny by default for Data API roles
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke all on all functions in schema public from anon, authenticated, public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated, public;

do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format('alter table public.%I force row level security', t.tablename);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Public reference data (read-only)
-- ---------------------------------------------------------------------------
grant select on public.dimensions to anon, authenticated;
grant select on public.dimension_subskills to anon, authenticated;
grant select on public.development_activities to anon, authenticated;
grant select on public.faq_items to anon, authenticated;

create policy dimensions_public_read on public.dimensions for select to anon, authenticated using (active);
create policy subskills_public_read on public.dimension_subskills for select to anon, authenticated using (active);
create policy activities_public_read on public.development_activities for select to anon, authenticated using (active);
create policy faq_public_read on public.faq_items for select to anon, authenticated using (published);

-- ---------------------------------------------------------------------------
-- 3. Private per-user data (owner-only)
-- ---------------------------------------------------------------------------
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
create policy profiles_own_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_own_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select on public.assessment_attempts to authenticated;
create policy attempts_own_read on public.assessment_attempts for select to authenticated using (user_id = (select auth.uid()));

grant select on public.assessment_questions to authenticated;
create policy aq_own_read on public.assessment_questions for select to authenticated using (user_id = (select auth.uid()));

-- Answers: owner may read; owner may update ONLY the draft columns, ONLY while the attempt is a draft.
grant select on public.answers to authenticated;
grant update (draft_text, draft_updated_at) on public.answers to authenticated;
create policy answers_own_read on public.answers for select to authenticated using (user_id = (select auth.uid()));
create policy answers_own_draft_update on public.answers for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (select 1 from public.assessment_attempts a
                where a.id = answers.attempt_id and a.user_id = (select auth.uid()) and a.status = 'draft')
  )
  with check (user_id = (select auth.uid()));

-- Evaluations: owner may read status + validated report; internal diagnostics columns are not granted.
grant select (id, attempt_id, user_id, status, run_number, report, is_current, created_at, completed_at, prompt_version, rubric_version)
  on public.evaluations to authenticated;
create policy evaluations_own_read on public.evaluations for select to authenticated using (user_id = (select auth.uid()));

grant select on public.dimension_observations to authenticated;
create policy dim_obs_own_read on public.dimension_observations for select to authenticated using (user_id = (select auth.uid()));

grant select on public.activity_history to authenticated;
create policy activity_history_own_read on public.activity_history for select to authenticated using (user_id = (select auth.uid()));

grant select on public.consent_records to authenticated;
create policy consent_own_read on public.consent_records for select to authenticated using (user_id = (select auth.uid()));

-- Tables with NO Data API access at all (RLS enabled, no grants, no policies):
--   admin_roles, audit_logs, evaluation_versions, question_generation_logs, generated_questions,
--   site_settings, contact_messages, rate_limit_events, product_events.

-- ---------------------------------------------------------------------------
-- 4. Server role (mindgate_server). The role itself is created out-of-band with a generated password
--    (see docs/DATABASE.md) so no secret is committed. It bypasses RLS by design; every query it runs
--    is preceded by server-side authentication and authorization checks.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'mindgate_server') then
    execute 'grant usage on schema public to mindgate_server';
    execute 'grant select, insert, update, delete on all tables in schema public to mindgate_server';
    execute 'grant usage, select on all sequences in schema public to mindgate_server';
    execute 'alter default privileges in schema public grant select, insert, update, delete on tables to mindgate_server';
    execute 'alter default privileges in schema public grant usage, select on sequences to mindgate_server';
    execute 'grant usage on schema app_private to mindgate_server';
    execute 'alter role mindgate_server set statement_timeout = ''20s''';
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 5. Privileged helpers (SECURITY DEFINER, callable only by mindgate_server)
-- ---------------------------------------------------------------------------

-- Admin user directory: exposes only the fields support needs from auth.users.
create or replace function app_private.user_directory(p_search text default null, p_limit int default 50, p_offset int default 0)
returns table (id uuid, email text, created_at timestamptz, email_confirmed_at timestamptz, last_sign_in_at timestamptz, total bigint)
language sql security definer set search_path = '' stable as $$
  select u.id, u.email::text, u.created_at, u.email_confirmed_at, u.last_sign_in_at, count(*) over () as total
  from auth.users u
  where p_search is null or p_search = '' or u.email ilike '%' || p_search || '%' or u.id::text = p_search
  order by u.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
$$;

create or replace function app_private.user_email(p_user_id uuid)
returns text language sql security definer set search_path = '' stable as $$
  select u.email::text from auth.users u where u.id = p_user_id;
$$;

create or replace function app_private.auth_user_stats()
returns table (total bigint, confirmed bigint, signed_in_30d bigint)
language sql security definer set search_path = '' stable as $$
  select count(*), count(*) filter (where email_confirmed_at is not null),
         count(*) filter (where last_sign_in_at > now() - interval '30 days')
  from auth.users;
$$;

-- Account deletion: removes the auth identity; all personal rows cascade (see docs/PRIVACY_AND_RETENTION.md).
create or replace function app_private.delete_user_account(p_user_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from auth.users where id = p_user_id;
  get diagnostics n = row_count;
  return n = 1;
end $$;

revoke all on all functions in schema app_private from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'mindgate_server') then
    execute 'grant execute on function app_private.user_directory(text, int, int) to mindgate_server';
    execute 'grant execute on function app_private.user_email(uuid) to mindgate_server';
    execute 'grant execute on function app_private.auth_user_stats() to mindgate_server';
    execute 'grant execute on function app_private.delete_user_account(uuid) to mindgate_server';
  end if;
end $$;
