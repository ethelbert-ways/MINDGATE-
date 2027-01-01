-- MindGate Stage One — core schema
-- Migration 0001. Creates all application tables, enums, constraints and indexes.
-- Authentication identities live in auth.users (managed by Supabase Auth); no credentials are stored here.

create extension if not exists pgcrypto;

create schema if not exists app_private;
revoke all on schema app_private from public;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.difficulty_level as enum ('foundation', 'applied', 'advanced');
create type public.attempt_status as enum ('draft', 'submitted', 'evaluating', 'evaluated', 'evaluation_failed');
create type public.question_status as enum ('pending_review', 'approved', 'auto_approved', 'rejected', 'deactivated');
create type public.question_source as enum ('seed', 'ai_pool', 'ai_on_demand', 'admin');
create type public.evaluation_status as enum ('pending', 'running', 'succeeded', 'failed');
create type public.staff_role as enum ('admin', 'reviewer');
create type public.consent_kind as enum ('terms', 'privacy', 'ai_processing', 'marketing');
create type public.activity_kind as enum ('reasoning', 'problem_solving', 'reflection', 'financial_literacy', 'leadership', 'collaboration', 'resource');
create type public.activity_status as enum ('started', 'completed');
create type public.evidence_level as enum ('limited', 'some', 'clear', 'strong');

-- ---------------------------------------------------------------------------
-- Shared trigger: updated_at
-- ---------------------------------------------------------------------------
create or replace function app_private.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (display_name is null or char_length(display_name) between 1 and 60),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function app_private.touch_updated_at();

create or replace function app_private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  dn text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(dn, 60))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function app_private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Staff roles & audit trail
-- ---------------------------------------------------------------------------
create table public.admin_roles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null,
  granted_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users (id) on delete set null,
  actor_role text,
  action text not null check (char_length(action) between 1 and 80),
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_action_idx on public.audit_logs (action, created_at desc);

-- ---------------------------------------------------------------------------
-- Consent (append-only; latest row per kind is the current state)
-- ---------------------------------------------------------------------------
create table public.consent_records (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind public.consent_kind not null,
  granted boolean not null,
  policy_version text not null,
  source text not null check (source in ('registration', 'settings', 'system')),
  created_at timestamptz not null default now()
);
create index consent_records_user_idx on public.consent_records (user_id, kind, created_at desc);

-- ---------------------------------------------------------------------------
-- Dimension framework (configurable at runtime, versioned by revision)
-- ---------------------------------------------------------------------------
create table public.dimensions (
  id smallint primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  sort_order smallint not null unique,
  summary text not null,
  definition text not null,
  boundaries text not null,
  question_guidance text not null,
  evaluation_criteria jsonb not null default '[]'::jsonb check (jsonb_typeof(evaluation_criteria) = 'array'),
  framework_version text not null,
  revision integer not null default 1 check (revision >= 1),
  active boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger dimensions_touch before update on public.dimensions
  for each row execute function app_private.touch_updated_at();

create table public.dimension_subskills (
  id integer generated always as identity primary key,
  dimension_id smallint not null references public.dimensions (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null,
  active boolean not null default true,
  unique (dimension_id, slug)
);

-- Versioned AI configuration (prompt + rubric + output schema versions)
create table public.evaluation_versions (
  id integer generated always as identity primary key,
  kind text not null check (kind in ('generation', 'evaluation')),
  version text not null,
  rubric_version text not null,
  schema_version text not null,
  description text not null,
  created_at timestamptz not null default now(),
  unique (kind, version)
);

-- ---------------------------------------------------------------------------
-- Question generation & managed pool
-- ---------------------------------------------------------------------------
create table public.question_generation_logs (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (purpose in ('pool', 'on_demand')),
  triggered_by uuid references auth.users (id) on delete set null,
  provider text not null,
  model text not null,
  prompt_version text not null,
  dimension_id smallint references public.dimensions (id),
  difficulty public.difficulty_level,
  requested_count integer not null default 0,
  accepted_count integer not null default 0,
  rejected_count integer not null default 0,
  status text not null check (status in ('success', 'partial', 'invalid_output', 'provider_error', 'timeout', 'rate_limited', 'unavailable', 'all_rejected')),
  error_message text,
  rejection_reasons jsonb not null default '[]'::jsonb,
  latency_ms integer,
  input_tokens integer,
  output_tokens integer,
  estimated_cost_usd numeric(12, 6),
  created_at timestamptz not null default now()
);
create index qgl_created_idx on public.question_generation_logs (created_at desc);
create index qgl_status_idx on public.question_generation_logs (status, created_at desc);

create table public.generated_questions (
  id uuid primary key default gen_random_uuid(),
  dimension_id smallint not null references public.dimensions (id),
  subskill_id integer references public.dimension_subskills (id) on delete set null,
  difficulty public.difficulty_level not null,
  text text not null check (char_length(text) between 60 and 1200),
  normalized_text text not null,
  context_type text,
  rationale text,
  status public.question_status not null,
  source public.question_source not null,
  generation_log_id uuid references public.question_generation_logs (id) on delete set null,
  framework_version text not null,
  prompt_version text,
  times_served integer not null default 0,
  last_served_at timestamptz,
  review_note text,
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (normalized_text)
);
create index gq_select_idx on public.generated_questions (dimension_id, difficulty, status);
create index gq_status_idx on public.generated_questions (status, created_at desc);
create trigger generated_questions_touch before update on public.generated_questions
  for each row execute function app_private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Assessment attempts, frozen questions and answers
-- ---------------------------------------------------------------------------
create table public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  status public.attempt_status not null default 'draft',
  framework_version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_activity_at timestamptz not null default now(),
  submitted_at timestamptz,
  evaluated_at timestamptz,
  constraint submitted_has_time check (status = 'draft' or submitted_at is not null)
);
create index attempts_user_idx on public.assessment_attempts (user_id, created_at desc);
create index attempts_status_idx on public.assessment_attempts (status, created_at desc);
create trigger attempts_touch before update on public.assessment_attempts
  for each row execute function app_private.touch_updated_at();

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  position smallint not null check (position between 1 and 5),
  dimension_id smallint not null references public.dimensions (id),
  dimension_slug text not null,
  dimension_name text not null,
  dimension_revision integer not null,
  subskill_slug text,
  difficulty public.difficulty_level not null,
  question_text text not null,
  generated_question_id uuid references public.generated_questions (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (attempt_id, position),
  unique (attempt_id, dimension_id)
);
create index aq_user_idx on public.assessment_questions (user_id);
create index aq_gq_idx on public.assessment_questions (generated_question_id);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  assessment_question_id uuid not null unique references public.assessment_questions (id) on delete cascade,
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  draft_text text not null default '' check (char_length(draft_text) <= 12000),
  draft_updated_at timestamptz,
  submitted_text text check (submitted_text is null or char_length(submitted_text) <= 12000),
  submitted_at timestamptz,
  created_at timestamptz not null default now()
);
create index answers_attempt_idx on public.answers (attempt_id);
create index answers_user_idx on public.answers (user_id);

-- ---------------------------------------------------------------------------
-- Evaluations (stored separately from answers; re-runnable)
-- ---------------------------------------------------------------------------
create table public.evaluations (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  evaluation_version_id integer references public.evaluation_versions (id),
  prompt_version text not null,
  rubric_version text not null,
  provider text,
  model text,
  status public.evaluation_status not null default 'pending',
  run_number integer not null default 1,
  triggered_by text not null check (triggered_by in ('submission', 'user_retry', 'admin_retry', 'system')),
  error_code text,
  error_message text,
  report jsonb,
  latency_ms integer,
  input_tokens integer,
  output_tokens integer,
  estimated_cost_usd numeric(12, 6),
  is_current boolean not null default false,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint succeeded_has_report check (status <> 'succeeded' or report is not null)
);
create index evaluations_attempt_idx on public.evaluations (attempt_id, created_at desc);
create index evaluations_status_idx on public.evaluations (status, created_at desc);
create unique index evaluations_one_current on public.evaluations (attempt_id) where is_current;
create unique index evaluations_one_active on public.evaluations (attempt_id) where status in ('pending', 'running');

create table public.dimension_observations (
  id uuid primary key default gen_random_uuid(),
  evaluation_id uuid not null references public.evaluations (id) on delete cascade,
  attempt_id uuid not null references public.assessment_attempts (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  dimension_id smallint not null references public.dimensions (id),
  evidence_level public.evidence_level not null,
  observation text not null,
  created_at timestamptz not null default now(),
  unique (evaluation_id, dimension_id)
);
create index dim_obs_user_idx on public.dimension_observations (user_id, dimension_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Development centre
-- ---------------------------------------------------------------------------
create table public.development_activities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  kind public.activity_kind not null,
  summary text not null,
  body jsonb not null check (jsonb_typeof(body) = 'object'),
  dimension_slugs text[] not null default '{}',
  difficulty public.difficulty_level not null default 'foundation',
  duration_minutes smallint not null check (duration_minutes between 1 and 120),
  resource_url text,
  resource_source text,
  active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger activities_touch before update on public.development_activities
  for each row execute function app_private.touch_updated_at();

create table public.activity_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  activity_id uuid not null references public.development_activities (id) on delete cascade,
  status public.activity_status not null default 'started',
  reflection text check (reflection is null or char_length(reflection) <= 6000),
  times_completed integer not null default 0,
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, activity_id)
);
create index activity_history_user_idx on public.activity_history (user_id, updated_at desc);
create trigger activity_history_touch before update on public.activity_history
  for each row execute function app_private.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Public content, settings, contact, rate limits, product events
-- ---------------------------------------------------------------------------
create table public.faq_items (
  id integer generated always as identity primary key,
  question text not null check (char_length(question) between 5 and 300),
  answer text not null check (char_length(answer) between 5 and 4000),
  sort_order integer not null default 100,
  published boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger faq_touch before update on public.faq_items
  for each row execute function app_private.touch_updated_at();

create table public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null
);
create trigger site_settings_touch before update on public.site_settings
  for each row execute function app_private.touch_updated_at();

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 254),
  topic text not null check (topic in ('general', 'support', 'privacy', 'feedback')),
  message text not null check (char_length(message) between 10 and 5000),
  status text not null default 'new' check (status in ('new', 'handled')),
  client_hash text,
  created_at timestamptz not null default now()
);
create index contact_created_idx on public.contact_messages (created_at desc);

create table public.rate_limit_events (
  id bigint generated always as identity primary key,
  bucket text not null,
  subject text not null,
  created_at timestamptz not null default now()
);
create index rate_limit_lookup_idx on public.rate_limit_events (bucket, subject, created_at desc);

create table public.product_events (
  id bigint generated always as identity primary key,
  name text not null check (name ~ '^[a-z0-9_.]+$'),
  user_id uuid references auth.users (id) on delete cascade,
  properties jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index product_events_name_idx on public.product_events (name, created_at desc);
create index product_events_user_idx on public.product_events (user_id, created_at desc);
