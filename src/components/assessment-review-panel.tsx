"use client";

import { FormEvent, useState } from "react";

type Review = {
  id: string;
  category: string;
  message: string;
  status: string;
  staff_response: string | null;
  created_at: string;
  updated_at: string;
};

type Props = { attemptId: string; evaluationId: string; initialReviews: Review[] };

const categoryLabels: Record<string, string> = {
  accuracy: "Something in my report seems inaccurate",
  missing_context: "Important context was missed",
  technical_issue: "A technical or processing issue",
  other: "Another concern"
};
const statusLabels: Record<string, string> = {
  submitted: "Submitted",
  in_review: "Under review",
  needs_information: "More information requested",
  resolved: "Resolved",
  closed: "Closed"
};

export function AssessmentReviewPanel({ attemptId, evaluationId, initialReviews }: Props) {
  const [reviews, setReviews] = useState(initialReviews);
  const [category, setCategory] = useState("accuracy");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const active = reviews.some((review) => ["submitted", "in_review", "needs_information"].includes(review.status));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/assessment-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, evaluationId, category, message })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit your review request.");
      setReviews((current) => [{ ...result.review, category, message, staff_response: null, updated_at: result.review.created_at }, ...current]);
      setMessage("");
      setNotice("Your review request has been submitted. You can follow its progress here.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit your request.");
    } finally { setBusy(false); }
  }

  return <section className="mt-10 rounded-[1.7rem] border border-ink/10 bg-white p-7 sm:p-9">
    <p className="text-xs font-semibold tracking-[.18em] text-violet">ASSESSMENT REVIEW</p>
    <h2 className="mt-3 text-2xl font-semibold tracking-tight">Would you like us to review something?</h2>
    <p className="mt-3 max-w-2xl text-sm leading-7 text-ink/60">If you believe your report missed important context, contains an inaccurate observation, or encountered a technical issue, you can request a human review. This does not automatically change your assessment or guarantee a different outcome.</p>
    {reviews.length > 0 && <div className="mt-6 space-y-3">
      {reviews.map((review) => <article key={review.id} className="rounded-2xl border border-ink/10 bg-mist/60 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">{categoryLabels[review.category] || "Assessment review"}</p>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-violet">{statusLabels[review.status] || review.status}</span>
        </div>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-ink/65">{review.message}</p>
        {review.staff_response && <div className="mt-4 rounded-xl border border-violet/10 bg-white p-4"><p className="text-[10px] font-semibold tracking-[.14em] text-violet">MINDGATE TEAM RESPONSE</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink/70">{review.staff_response}</p></div>}
        <p className="mt-3 text-[10px] text-ink/40">Submitted {new Date(review.created_at).toLocaleString()} · Updated {new Date(review.updated_at).toLocaleString()}</p>
      </article>)}
    </div>}
    {active ? <p className="mt-5 rounded-xl bg-mist px-4 py-3 text-sm text-ink/60">You already have an open review request for this assessment. Its progress will appear above.</p> : <form onSubmit={submit} className="mt-6 grid gap-4">
      <label className="text-sm font-medium">What should we review?
        <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 w-full rounded-xl border border-ink/15 bg-mist px-4 py-3">
          {Object.entries(categoryLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <label className="text-sm font-medium">Explain your concern
        <textarea value={message} onChange={(event) => setMessage(event.target.value)} minLength={20} maxLength={4000} required rows={5} placeholder="Tell us which part of the report you would like reviewed and any context that may help..." className="mt-2 w-full resize-y rounded-xl border border-ink/15 bg-mist px-4 py-3" />
        <span className="mt-1 block text-right text-[11px] font-normal text-ink/40">{message.length}/4000</span>
      </label>
      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <p className="max-w-xl text-[11px] leading-5 text-ink/45">Your request and the relevant report version are shared with authorised MindGate reviewers only.</p>
        <button type="submit" disabled={busy || message.trim().length < 20} className="rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Submitting…" : "Request human review ↗"}</button>
      </div>
    </form>}
  </section>;
}
