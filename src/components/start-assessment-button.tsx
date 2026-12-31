"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function StartAssessmentButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { data, error: createError } = await supabase.rpc("create_assessment_attempt");
      if (createError) throw createError;
      if (typeof data !== "string") throw new Error("The assessment could not be created. Please try again.");
      router.push(`/dashboard/assessment/${data}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start an assessment.");
      setBusy(false);
    }
  }

  return (
    <div className="mt-8">
      <button type="button" onClick={start} disabled={busy} className="rounded-full bg-signal px-6 py-3.5 text-sm font-semibold text-ink transition hover:-translate-y-0.5 hover:bg-white disabled:cursor-wait disabled:opacity-60">
        {busy ? "Preparing your questions…" : "Begin assessment"} <span aria-hidden="true">↗</span>
      </button>
      {error && <p role="alert" className="mt-3 max-w-md text-xs leading-5 text-red-300">{error}</p>}
    </div>
  );
}
