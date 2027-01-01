"use client";

import { FormEvent, useState } from "react";

type FeedbackFormProps = { source?: "landing" | "assessment_results" };

export function FeedbackForm({ source = "landing" }: FeedbackFormProps) {
  const [category, setCategory] = useState("general");
  const [rating, setRating] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category, rating: rating ? Number(rating) : null, message, source })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to submit feedback.");
      setMessage("");
      setRating("");
      setCategory("general");
      setNotice(result.notificationSent
        ? "Thank you. Your feedback has been received and sent to the MindGate team."
        : "Thank you. Your feedback has been securely recorded for the MindGate team. Email notifications are being configured.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit feedback. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section id="feedback" className="rounded-[1.7rem] border border-ink/10 bg-white p-5 sm:p-9">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold tracking-[.18em] text-violet">YOUR VOICE MATTERS</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight">Help us make MindGate better.</h2>
        <p className="mt-3 text-sm leading-7 text-ink/60">Share a review, report a problem, suggest an improvement, or correct something in an assessment. Your verified account email will be attached so our team can follow up.</p>
      </div>
      <form onSubmit={submit} className="mt-7 grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-ink">
          Feedback category
          <select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-2 w-full rounded-xl border border-ink/15 bg-mist px-4 py-3 outline-none focus:border-violet">
            <option value="general">General feedback / review</option>
            <option value="bug">Report a bug</option>
            <option value="assessment_correction">Assessment correction</option>
            <option value="suggestion">Feature suggestion</option>
            <option value="other">Other</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-ink">
          Optional rating
          <select value={rating} onChange={(event) => setRating(event.target.value)} className="mt-2 w-full rounded-xl border border-ink/15 bg-mist px-4 py-3 outline-none focus:border-violet">
            <option value="">No rating</option>
            <option value="5">5 — Excellent</option>
            <option value="4">4 — Good</option>
            <option value="3">3 — Okay</option>
            <option value="2">2 — Needs work</option>
            <option value="1">1 — Poor</option>
          </select>
        </label>
        <label className="block text-sm font-medium text-ink sm:col-span-2">
          Your feedback
          <textarea value={message} onChange={(event) => setMessage(event.target.value)} required minLength={10} maxLength={5000} rows={5} placeholder="Tell us what worked, what needs correcting, or what you would like to see…" className="mt-2 w-full resize-y rounded-xl border border-ink/15 bg-mist px-4 py-3 outline-none focus:border-violet" />
          <span className="mt-1 block text-right text-[11px] font-normal text-ink/40">{message.length}/5000</span>
        </label>
        {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="sm:col-span-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
        <div className="flex flex-col justify-between gap-3 sm:col-span-2 sm:flex-row sm:items-center">
          <p className="text-[11px] leading-5 text-ink/45">Only authorised MindGate staff can view submitted feedback. Please do not include passwords or sensitive personal information.</p>
          <button type="submit" disabled={busy || message.trim().length < 10} className="shrink-0 rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Sending…" : "Submit feedback ↗"}</button>
        </div>
      </form>
    </section>
  );
}
