create table public.assessment_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  evaluation_id uuid not null references public.evaluations(id) on delete cascade,
  category text not null check (category in ('accuracy','missing_context','technical_issue','other')),
  message text not null check (char_length(btrim(message)) between 20 and 4000),
  status text not null default 'submitted' check (status in ('submitted','in_review','needs_information','resolved','closed')),
  staff_response text check (staff_response is null or char_length(staff_response) <= 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index assessment_reviews_status_created_idx on public.assessment_reviews(status, created_at desc);
create index assessment_reviews_user_created_idx on public.assessment_reviews(user_id, created_at desc);

create table public.assessment_review_internal_notes (
  id uuid primary key default gen_random_uuid(),
  review_id uuid not null references public.assessment_reviews(id) on delete cascade,
  staff_user_id uuid not null references auth.users(id),
  note text not null check (char_length(btrim(note)) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index assessment_review_internal_notes_review_idx on public.assessment_review_internal_notes(review_id, created_at desc);

alter table public.assessment_reviews enable row level security;
alter table public.assessment_review_internal_notes enable row level security;
revoke all on public.assessment_reviews from anon, authenticated;
grant select, insert on public.assessment_reviews to authenticated;
grant update (status, staff_response, updated_at, resolved_at) on public.assessment_reviews to authenticated;

create policy "Users and staff can view assessment reviews"
  on public.assessment_reviews for select to authenticated
  using ((select auth.uid()) = user_id or public.is_mindgate_staff());

create policy "Users can request review of their completed assessment"
  on public.assessment_reviews for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and status = 'submitted'
    and staff_response is null
    and resolved_at is null
    and exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id and a.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.evaluations e
      where e.id = evaluation_id and e.attempt_id = assessment_reviews.attempt_id
        and e.user_id = (select auth.uid()) and e.status = 'succeeded' and e.is_current = true
    )
  );

create policy "Staff can update assessment reviews"
  on public.assessment_reviews for update to authenticated
  using (public.is_mindgate_staff())
  with check (public.is_mindgate_staff());

revoke all on public.assessment_review_internal_notes from anon, authenticated;
grant select, insert on public.assessment_review_internal_notes to authenticated;
create policy "Staff can view internal assessment review notes"
  on public.assessment_review_internal_notes for select to authenticated
  using (public.is_mindgate_staff());
create policy "Staff can add internal assessment review notes"
  on public.assessment_review_internal_notes for insert to authenticated
  with check (public.is_mindgate_staff() and staff_user_id = (select auth.uid()));