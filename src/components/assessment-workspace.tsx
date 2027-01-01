"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Question = {
  id: string;
  position: number;
  dimension_name: string;
  question_text: string;
  draft_text: string;
};

type AssessmentWorkspaceProps = {
  attemptId: string;
  questions: Question[];
};

export function AssessmentWorkspace({ attemptId, questions }: AssessmentWorkspaceProps) {
  const router = useRouter();
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [answers, setAnswers] = useState<Record<string, string>>(
    Object.fromEntries(questions.map((question) => [question.id, question.draft_text || ""]))
  );
  const [saveState, setSaveState] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => {
    Object.values(timers.current).forEach((timer) => clearTimeout(timer));
  }, []);

  function queueSave(questionId: string, value: string) {
    setSaveState((current) => ({ ...current, [questionId]: "Saving…" }));
    const existing = timers.current[questionId];
    if (existing) clearTimeout(existing);
    timers.current[questionId] = setTimeout(async () => {
      const supabase = createClient();
      const { error: saveError } = await supabase.rpc("save_assessment_answer", {
        p_attempt_id: attemptId,
        p_assessment_question_id: questionId,
        p_draft_text: value
      });
      setSaveState((current) => ({
        ...current,
        [questionId]: saveError ? "Save failed — retry by editing this response" : "Saved"
      }));
    }, 700);
  }

  function updateAnswer(questionId: string, value: string) {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    queueSave(questionId, value);
  }

  async function submitAssessment() {
    setError("");
    const unanswered = questions.filter((question) => !(answers[question.id] || "").trim());
    if (unanswered.length) {
      setError(`Please complete all five responses. ${unanswered.length} remaining.`);
      return;
    }

    setSubmitting(true);
    Object.values(timers.current).forEach((timer) => clearTimeout(timer));
    try {
      const supabase = createClient();
      const saves = await Promise.all(questions.map((question) =>
        supabase.rpc("save_assessment_answer", {
          p_attempt_id: attemptId,
          p_assessment_question_id: question.id,
          p_draft_text: answers[question.id]
        })
      ));
      const failedSave = saves.find((result) => result.error);
      if (failedSave?.error) throw failedSave.error;

      const { error: submitError } = await supabase.rpc("submit_assessment_attempt", {
        p_attempt_id: attemptId
      });
      if (submitError) throw submitError;
      router.replace("/dashboard?submitted=1");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your assessment could not be submitted. Your saved responses remain available.");
      setSubmitting(false);
    }
  }

  const completed = questions.filter((question) => (answers[question.id] || "").trim().length > 0).length;

  return (
    <div>
      <div className="sticky top-0 z-20 border-b border-ink/10 bg-mist/95 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 sm:px-5">
          <div><p className="text-[10px] font-semibold tracking-[.18em] text-violet">YOUR PROGRESS</p><p className="mt-1 text-xs text-ink/55">{completed} of 5 responses started</p></div>
          <div className="h-2 w-full max-w-32 overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-violet transition-all" style={{ width: `${completed * 20}%` }} /></div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-5 pb-24 pt-10">
        <div className="mb-10"><p className="text-xs font-semibold tracking-[.2em] text-violet">MINDGATE / PERSONAL ASSESSMENT</p><h1 className="mt-3 text-4xl font-semibold tracking-[-.05em] sm:text-5xl">Show us how you think.</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-ink/60">There are five open-ended questions, each exploring a different dimension. Take your time. There is no timer and no single preferred answer. Explain your reasoning as clearly as you can.</p></div>

        <div className="space-y-5">
          {questions.map((question) => (
            <section key={question.id} className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-start justify-between gap-3"><p className="text-xs font-semibold tracking-[.16em] text-violet">QUESTION {String(question.position).padStart(2, "0")}</p><span className="max-w-full break-words rounded-full bg-mist px-3 py-1.5 text-[10px] font-semibold text-ink/55">{question.dimension_name}</span></div>
              <h2 className="mt-6 text-lg font-medium leading-8 text-ink sm:text-xl">{question.question_text}</h2>
              <label className="mt-7 block"><span className="sr-only">Your response to question {question.position}</span><textarea value={answers[question.id] || ""} onChange={(event) => updateAnswer(question.id, event.target.value)} maxLength={12000} rows={7} placeholder="Take a moment to think, then write your response…" className="w-full resize-y rounded-2xl border border-ink/10 bg-mist/55 p-4 text-sm leading-7 text-ink outline-none transition placeholder:text-ink/30 focus:border-violet focus:ring-4 focus:ring-violet/10" /></label>
              <div className="mt-3 flex items-center justify-between text-[11px] text-ink/40"><span aria-live="polite">{saveState[question.id] || "Your response saves automatically"}</span><span>{(answers[question.id] || "").length.toLocaleString()} / 12,000</span></div>
            </section>
          ))}
        </div>

        {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
        <div className="mt-8 flex flex-col items-stretch justify-between gap-5 rounded-3xl bg-ink p-5 text-white sm:flex-row sm:items-center sm:p-8">
          <div><h2 className="text-lg font-semibold">Ready to submit?</h2><p className="mt-2 max-w-lg text-xs leading-6 text-white/55">Review your responses first. Submission locks this attempt and starts the evaluation process.</p></div>
          <button type="button" onClick={submitAssessment} disabled={submitting || completed !== 5} className="w-full shrink-0 rounded-full bg-signal px-6 py-3.5 text-sm font-semibold text-ink transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">{submitting ? "Submitting…" : "Submit assessment"} ↗</button>
        </div>
      </div>
    </div>
  );
}
