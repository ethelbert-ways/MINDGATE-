import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createUserNotification } from "@/lib/notifications";
import { evaluateWithGemini, GEMINI_MODEL_ID } from "@/lib/ai/gemini";

export const runtime = "nodejs";
export const maxDuration = 60;

type Job = {
  id: string;
  payload: { answer_id?: string; attempt_id?: string; user_id?: string };
  attempt_count: number;
  max_attempts: number;
};

function safeError(error: unknown) {
  const code = error instanceof Error ? error.message : "WORKER_UNKNOWN_ERROR";
  const normalized = code.toUpperCase();
  const transient = ["TEMPORARILY", "TIMEOUT", "TIMED OUT", "FETCH", "NETWORK", "ECONNRESET", "ECONNREFUSED", "EAI_AGAIN", "ABORT", "BACKGROUND_JOB_COMPLETION_FAILED", "AI_PROVIDER_HTTP_429", "AI_PROVIDER_HTTP_5"].some((marker) => normalized.includes(marker));
  return { code: code.slice(0, 80), transient };
}

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.GEMINI_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "AI worker credentials are not configured." }, { status: 503 });
  }

  let supabase;
  try { supabase = createAdminClient(); }
  catch { return NextResponse.json({ error: "Worker database is not configured." }, { status: 503 }); }

  const workerId = `vercel-${crypto.randomUUID()}`;
  const { data: jobs, error: claimError } = await supabase.rpc("claim_answer_evaluation_jobs", {
    p_worker_id: workerId,
    p_limit: 1
  });
  if (claimError) return NextResponse.json({ error: "Unable to claim evaluation jobs." }, { status: 500 });

  const outcomes: Array<{ jobId: string; status: string }> = [];
  for (const job of (jobs || []) as Job[]) {
    const started = Date.now();
    let evaluationId: string | null = null;
    try {
      const answerId = job.payload.answer_id;
      const attemptId = job.payload.attempt_id;
      const userId = job.payload.user_id;
      if (!answerId || !attemptId || !userId) throw new Error("INVALID_JOB_PAYLOAD");

      const { data: answer, error: answerError } = await supabase
        .from("answers").select("id,attempt_id,user_id,submitted_text,assessment_question_id,submitted_at")
        .eq("id", answerId).eq("attempt_id", attemptId).eq("user_id", userId).maybeSingle();
      if (answerError || !answer || !answer.submitted_text || !answer.submitted_at) throw new Error("SUBMITTED_ANSWER_NOT_FOUND");

      const { data: question, error: questionError } = await supabase
        .from("assessment_questions").select("id,dimension_id,dimension_name,dimension_revision,question_text")
        .eq("id", answer.assessment_question_id).eq("attempt_id", attemptId).eq("user_id", userId).maybeSingle();
      if (questionError || !question) throw new Error("QUESTION_SNAPSHOT_NOT_FOUND");

      const { data: dimension, error: dimensionError } = await supabase
        .from("dimensions").select("name,definition,boundaries,evaluation_criteria,revision")
        .eq("id", question.dimension_id).maybeSingle();
      if (dimensionError || !dimension || dimension.revision !== question.dimension_revision) {
        throw new Error("FRAMEWORK_VERSION_MISMATCH");
      }

      const { data: version } = await supabase.from("evaluation_versions")
        .select("id,version,rubric_version").eq("kind", "evaluation").eq("version", "answer-eval-1.0").single();

      const { data: prior } = await supabase.from("answer_evaluations")
        .select("run_number").eq("answer_id", answerId).order("run_number", { ascending: false }).limit(1);
      const runNumber = (prior?.[0]?.run_number || 0) + 1;
      const { data: evaluation, error: insertError } = await supabase.from("answer_evaluations").insert({
        answer_id: answerId, user_id: userId, evaluation_version_id: version?.id ?? null,
        prompt_version: "answer-eval-prompt-1.0", rubric_version: version?.rubric_version || "mindgate-dimension-rubric-1.0",
        provider: "google", model: GEMINI_MODEL_ID,
        status: "running", run_number: runNumber, triggered_by: "submission", is_current: false,
        started_at: new Date().toISOString()
      }).select("id").single();
      if (insertError || !evaluation) {
        console.error("[mindgate-answer-worker] evaluation_record_insert_failed", {
          code: insertError?.code ?? null
        });
        throw new Error(`EVALUATION_RECORD_CREATE_FAILED_${insertError?.code || "UNKNOWN"}`);
      }
      evaluationId = evaluation.id;

      const evaluated = await evaluateWithGemini({
        answer: answer.submitted_text,
        question: question.question_text,
        dimension: { name: dimension.name, definition: dimension.definition, boundaries: dimension.boundaries, criteria: dimension.evaluation_criteria }
      });

      await supabase.from("answer_evaluations").update({ is_current: false })
        .eq("answer_id", answerId).neq("id", evaluationId);
      const { error: saveError } = await supabase.from("answer_evaluations").update({
        status: "succeeded", result: evaluated.result, model: evaluated.model,
        latency_ms: Date.now() - started, completed_at: new Date().toISOString(), is_current: true,
        error_code: null, error_message: null
      }).eq("id", evaluationId);
      if (saveError) throw new Error("EVALUATION_RESULT_SAVE_FAILED");

      const { error: completionError } = await supabase.from("background_jobs").update({
        status: "completed", completed_at: new Date().toISOString(), locked_at: null, locked_by: null,
        last_error: null, updated_at: new Date().toISOString()
      }).eq("id", job.id).eq("locked_by", workerId);
      if (completionError) throw new Error("BACKGROUND_JOB_COMPLETION_FAILED");
      outcomes.push({ jobId: job.id, status: "completed" });
    } catch (error) {
      const failure = safeError(error);
      if (evaluationId) {
        await supabase.from("answer_evaluations").update({
          status: "failed", error_code: failure.code, error_message: "Evaluation could not be completed.",
          completed_at: new Date().toISOString(), is_current: false
        }).eq("id", evaluationId);
      }
      const exhausted = job.attempt_count >= job.max_attempts || !failure.transient;
      await supabase.from("background_jobs").update({
        status: exhausted ? "dead" : "retry_wait",
        available_at: new Date(Date.now() + Math.min(60, 2 ** job.attempt_count) * 60_000).toISOString(),
        locked_at: null, locked_by: null, last_error: failure.code, updated_at: new Date().toISOString()
      }).eq("id", job.id).eq("locked_by", workerId);
      if(exhausted&&typeof job.payload.user_id==="string"&&typeof job.payload.attempt_id==="string") await createUserNotification({userId:job.payload.user_id,type:"assessment_failed",title:"Your assessment needs attention",body:"We could not complete one part of the assessment processing. Your submitted responses remain saved; the team has been notified.",href:"/dashboard/assessment/"+job.payload.attempt_id+"/results",dedupeKey:"assessment-failed:"+job.payload.attempt_id,metadata:{attempt_id:job.payload.attempt_id}});
      outcomes.push({ jobId: job.id, status: exhausted ? "dead" : "retry_wait" });
    }
  }
  return NextResponse.json({ processed: outcomes.length, outcomes });
}
