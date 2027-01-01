import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { AssessmentReviewControls } from "@/components/admin/assessment-review-controls";

type Review = {
  id: string; user_id: string; attempt_id: string; evaluation_id: string;
  category: string; message: string; status: string; staff_response: string | null;
  created_at: string; updated_at: string;
};
type Note = { id: string; review_id: string; note: string; created_at: string };

const categories: Record<string, string> = {
  accuracy: "Report accuracy", missing_context: "Missing context",
  technical_issue: "Technical issue", other: "Other concern"
};

export default async function AdminAssessmentReviewsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: staff } = await supabase.rpc("is_mindgate_staff");
  if (!staff) redirect("/dashboard");

  const { data, error } = await supabase.from("assessment_reviews")
    .select("id,user_id,attempt_id,evaluation_id,category,message,status,staff_response,created_at,updated_at")
    .order("created_at", { ascending: false }).limit(200);
  const reviews = (data || []) as Review[];
  const userIds = [...new Set(reviews.map((review) => review.user_id))];
  const reviewIds = reviews.map((review) => review.id);
  const [{ data: profiles }, { data: notes }] = await Promise.all([
    userIds.length ? supabase.from("profiles").select("id,display_name").in("id", userIds) : Promise.resolve({ data: [] }),
    reviewIds.length ? supabase.from("assessment_review_internal_notes").select("id,review_id,note,created_at").in("review_id", reviewIds).order("created_at", { ascending: false }) : Promise.resolve({ data: [] })
  ]);
  const nameById = new Map((profiles || []).map((profile) => [profile.id, profile.display_name]));
  const notesByReview = new Map<string, Note[]>();
  for (const note of (notes || []) as Note[]) notesByReview.set(note.review_id, [...(notesByReview.get(note.review_id) || []), note]);

  const openCount = reviews.filter((review) => ["submitted", "in_review", "needs_information"].includes(review.status)).length;

  return <main className="min-h-screen bg-mist text-ink">
    <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 sm:px-6 sm:py-6">
      <Link href="/admin" className="text-sm font-semibold text-violet">← Admin board</Link>
      <span className="text-sm font-semibold">MindGate / Assessment reviews</span>
    </nav>
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-8 sm:px-6">
      <p className="text-xs font-semibold tracking-[.2em] text-violet">USER SUPPORT / HUMAN REVIEW</p>
      <h1 className="mt-3 break-words text-3xl font-semibold tracking-tight sm:text-4xl">Assessment review inbox</h1>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-ink/60">Review requests tied to a specific completed report. Reviewers can request context, provide a user-visible response, and record private handoff notes. The original AI report remains immutable; any formal correction should be recorded as a separate, versioned outcome.</p>
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold text-ink/45">OPEN REQUESTS</p><p className="mt-2 text-3xl font-semibold">{openCount}</p></article>
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold text-ink/45">TOTAL LOADED</p><p className="mt-2 text-3xl font-semibold">{reviews.length}</p></article>
        <article className="rounded-2xl border border-ink/10 bg-white p-5"><p className="text-xs font-semibold text-ink/45">ACCESS</p><p className="mt-2 text-xl font-semibold">Authorised staff</p></article>
      </div>
      {error ? <p className="mt-8 rounded-2xl bg-white p-6 text-sm text-red-700">Unable to load review requests. Check staff access and try again.</p> : !reviews.length ? <p className="mt-8 rounded-2xl border border-ink/10 bg-white p-8 text-sm text-ink/55">No assessment review requests have been submitted.</p> : <div className="mt-8 space-y-5">
        {reviews.map((review) => <article key={review.id} className="rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-semibold">{categories[review.category] || review.category}</p>
              <Link href={`/admin/users/${review.user_id}`} className="mt-1 inline-block text-sm text-violet hover:underline">{nameById.get(review.user_id) || "View user account"} ↗</Link>
              <p className="mt-1 text-[11px] text-ink/40">Submitted {new Date(review.created_at).toLocaleString()} · Updated {new Date(review.updated_at).toLocaleString()}</p>
            </div>
            <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold capitalize text-ink/60">{review.status.replaceAll("_", " ")}</span>
          </div>
          <div className="mt-5 grid min-w-0 gap-2 rounded-xl bg-mist/70 p-4 text-[11px] text-ink/50 sm:grid-cols-2">
            <p className="min-w-0 break-all">Attempt: <span className="font-mono">{review.attempt_id}</span></p>
            <p className="min-w-0 break-all">Evaluation snapshot: <span className="font-mono">{review.evaluation_id}</span></p>
          </div>
          <p className="mt-5 whitespace-pre-wrap text-sm leading-7 text-ink/75">{review.message}</p>
          {(notesByReview.get(review.id) || []).length > 0 && <div className="mt-5 rounded-xl bg-amber-50/70 p-4"><p className="text-[10px] font-semibold tracking-[.14em] text-amber-800">PRIVATE STAFF NOTES</p>{(notesByReview.get(review.id) || []).map((note) => <p key={note.id} className="mt-2 whitespace-pre-wrap text-xs leading-6 text-ink/65">{note.note}<span className="ml-2 text-[10px] text-ink/35">{new Date(note.created_at).toLocaleString()}</span></p>)}</div>}
          <AssessmentReviewControls id={review.id} initialStatus={review.status} initialResponse={review.staff_response} />
        </article>)}
      </div>}
      <p className="mt-6 text-[11px] text-ink/40">Showing the latest 200 requests. Private notes are visible only to authorised staff; users see status and the user-visible response only.</p>
    </section>
  </main>;
}
