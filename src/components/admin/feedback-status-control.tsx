"use client";

import { useState } from "react";

export function FeedbackStatusControl({ id, initialStatus }: { id: string; initialStatus: string }) {
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function update() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Update failed.");
      setMessage("Saved");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Update failed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="mt-5 flex flex-wrap items-center gap-2">
    <label className="text-xs font-medium text-ink/55">Review status
      <select value={status} onChange={(event) => { setStatus(event.target.value); setMessage(""); }} className="ml-2 rounded-lg border border-ink/15 bg-mist px-3 py-2 text-xs">
        <option value="new">New</option>
        <option value="in_review">In review</option>
        <option value="resolved">Resolved</option>
      </select>
    </label>
    <button type="button" onClick={update} disabled={busy || status === initialStatus} className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white disabled:opacity-40">{busy ? "Saving…" : "Save status"}</button>
    {message && <span role="status" className="text-xs text-ink/50">{message}</span>}
  </div>;
}
