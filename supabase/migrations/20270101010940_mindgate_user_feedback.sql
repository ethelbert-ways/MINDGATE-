create table if not exists public.user_feedback (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    user_email text not null,
    category text not null check (category in ('general','bug','assessment_correction','suggestion','other')),
    rating smallint check (rating between 1 and 5),
    message text not null check (char_length(message) between 10 and 5000),
    source text not null default 'landing' check (source in ('landing','assessment_results')),
    status text not null default 'new' check (status in ('new','in_review','resolved')),
    admin_notes text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );

  create index if not exists user_feedback_created_at_idx on public.user_feedback(created_at desc);
  create index if not exists user_feedback_user_id_idx on public.user_feedback(user_id);

  alter table public.user_feedback enable row level security;

  drop policy if exists "Users submit their own verified feedback" on public.user_feedback;
  create policy "Users submit their own verified feedback"
    on public.user_feedback for insert to authenticated
    with check (
      user_id = (select auth.uid())
      and lower(user_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    );

  drop policy if exists "Staff read feedback" on public.user_feedback;
  create policy "Staff read feedback"
    on public.user_feedback for select to authenticated
    using ((select public.is_mindgate_staff()));

  drop policy if exists "Staff update feedback" on public.user_feedback;
  create policy "Staff update feedback"
    on public.user_feedback for update to authenticated
    using ((select public.is_mindgate_staff()))
    with check ((select public.is_mindgate_staff()));

  revoke all on public.user_feedback from anon, public;
  grant insert on public.user_feedback to authenticated;
  grant select, update on public.user_feedback to authenticated;