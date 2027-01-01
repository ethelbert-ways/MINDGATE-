"use client";

import { useState } from "react";

type Props = {
  id: string;
  initialStatus: string;
  initialResponse: string | null;
  onSaved?: (status: string, response: string) => void;
};

export function AssessmentReviewControls({ id, initialStatus, initialResponse, onSaved }: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [response, setResponse] = useState(initialResponse || "");
  const [internalNote, setInternalNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  async function save() {
    setBusy(true); setNotice(""); setError("");
    try {
      const result = await fetch(`/api/admin/assessment-reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, staffResponse: response, internalNote })
      });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error || "Unable to save this review.");
      setInternalNote("");
      setNotice("Review updated.");
      onSaved?.(status, response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save this review.");
    } finally { setBusy(false); }
  }

  return <div className="mt-6 border-t border-ink/10 pt-5">
    <div className="grid min-w-0 gap-4 md:grid-cols-2">
      <label className="text-xs font-semibold text-ink/60">Review status
        <select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-2 w-full rounded-xl border border-ink/15 bg-mist px-3 py-3 text-sm font-normal text-ink">
          <option value="submitted">Submitted</option>
          <option value="in_review">Under review</option>
          <option value="needs_information">Needs information</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>
      </label>
      <label className="text-xs font-semibold text-ink/60">User-visible response
        <textarea value={response} onChange={(event) => setResponse(event.target.value)} maxLength={4000} rows={3} placeholder="Write the response the user will see..." className="mt-2 w-full rounded-xl border border-ink/15 bg-mist px-3 py-3 text-sm font-normal text-ink" />
      </label>
      <label className="text-xs font-semibold text-ink/60 md:col-span-2">Internal staff note (not visible to the user)
        <textarea value={internalNote} onChange={(event) => setInternalNote(event.target.value)} maxLength={4000} rows={2} placeholder="Optional internal handoff or investigation note..." className="mt-2 w-full rounded-xl border border-ink/15 bg-mist px-3 py-3 text-sm font-normal text-ink" />
      </label>
    </div>
    {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    {notice && <p role="status" className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    <button type="button" disabled={busy} onClick={save} className="mt-4 w-full rounded-xl bg-ink px-5 py-3 text-xs font-semibold text-white hover:bg-violet disabled:opacity-50 sm:w-auto sm:rounded-full">{busy ? "Saving…" : "Save review update ↗"}</button>
  </div>;
}
