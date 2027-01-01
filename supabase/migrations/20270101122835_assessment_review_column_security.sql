drop policy if exists "Users can request review of their completed assessment" on public.assessment_reviews;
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
revoke update on public.assessment_reviews from authenticated;
grant update (status, staff_response, updated_at, resolved_at) on public.assessment_reviews to authenticated;