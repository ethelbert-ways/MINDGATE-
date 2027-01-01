import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createUserNotification } from "@/lib/notifications";

export const runtime = "nodejs";
export const maxDuration = 30;

type Job = {
  id: string;
  payload: { attempt_id?: string; user_id?: string };
  attempt_count: number;
  max_attempts: number;
};

type AnswerResult = {
  observation: string;
  evidence_level: "limited" | "some" | "clear" | "strong";
  strengths: string[];
  development_opportunities: string[];
  evidence: string[];
  uncertainty: string;
};

function safeError(error: unknown) {
  const code = error instanceof Error ? error.message : "REPORT_WORKER_UNKNOWN_ERROR";
  const normalized = code.toUpperCase();
  const transient = ["TEMPORARILY", "TIMEOUT", "TIMED OUT", "FETCH", "NETWORK", "ECONNRESET", "ECONNREFUSED", "EAI_AGAIN", "ABORT", "BACKGROUND_JOB_COMPLETION_FAILED"].some((marker) => normalized.includes(marker));
  return { code: code.slice(0, 80), transient };
}

function unique(items: string[]) {
  return [...new Set(items.map((item) => item.trim()).filter(Boolean))].slice(0, 8);
}

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Report worker database credentials are not configured." }, { status: 503 });
  }

  let supabase;
  try { supabase = createAdminClient(); }
  catch { return NextResponse.json({ error: "Report worker database is not configured." }, { status: 503 }); }

  const cutoff=new Date(Date.now()-10*60_000).toISOString();
  const {data:delayed}=await supabase.from("assessment_attempts").select("id,user_id").in("status",["submitted","evaluating"]).lt("submitted_at",cutoff).limit(30);
  for(const attempt of delayed||[]) await createUserNotification({userId:attempt.user_id,type:"assessment_delayed",title:"Your assessment is taking a little longer",body:"Your responses are still being processed. You do not need to submit them again; we will notify you when your report is ready.",href:"/dashboard/assessment/"+attempt.id+"/results",dedupeKey:"assessment-delayed:"+attempt.id,metadata:{attempt_id:attempt.id}});
  const workerId = "report-" + crypto.randomUUID();
  const { data: jobs, error: claimError } = await supabase.rpc("claim_attempt_report_jobs", {
    p_worker_id: workerId,
    p_limit: 2
  });
  if (claimError) return NextResponse.json({ error: "Unable to claim report jobs." }, { status: 500 });

  const outcomes: Array<{ jobId: string; status: string }> = [];
  for (const job of (jobs || []) as Job[]) {
    let evaluationId: string | null = null;
    try {
      const attemptId = job.payload.attempt_id;
      const userId = job.payload.user_id;
      if (!attemptId || !userId) throw new Error("INVALID_REPORT_JOB_PAYLOAD");

      const { data: attempt, error: attemptError } = await supabase.from("assessment_attempts")
        .select("id,status,framework_version,submitted_at").eq("id", attemptId).eq("user_id", userId).maybeSingle();
      if (attemptError || !attempt || !attempt.submitted_at || attempt.status === "draft") {
        throw new Error("SUBMITTED_ATTEMPT_NOT_FOUND");
      }

      const { data: answers, error: answerError } = await supabase.from("answers")
        .select("id,assessment_question_id").eq("attempt_id", attemptId).eq("user_id", userId);
      if (answerError || !answers || answers.length !== 5) throw new Error("ASSESSMENT_ANSWERS_INCOMPLETE");

      const answerIds = answers.map((answer) => answer.id);
      const { data: answerEvaluations, error: evaluationError } = await supabase.from("answer_evaluations")
        .select("answer_id,result,status,is_current").in("answer_id", answerIds).eq("user_id", userId)
        .eq("status", "succeeded").eq("is_current", true);
      if (evaluationError || !answerEvaluations || answerEvaluations.length !== 5) {
        throw new Error("ANSWER_EVALUATIONS_NOT_READY");
      }

      const { data: questions, error: questionError } = await supabase.from("assessment_questions")
        .select("id,dimension_id,dimension_slug,dimension_name,position")
        .eq("attempt_id", attemptId).eq("user_id", userId).order("position");
      if (questionError || !questions || questions.length !== 5) throw new Error("QUESTION_SNAPSHOTS_INCOMPLETE");

      const evaluationByAnswer = new Map(answerEvaluations.map((item) => [item.answer_id, item.result as AnswerResult]));
      const answerByQuestion = new Map(answers.map((item) => [item.assessment_question_id, item.id]));
      const observations = questions.map((question) => {
        const answerId = answerByQuestion.get(question.id);
        const result = answerId ? evaluationByAnswer.get(answerId) : undefined;
        if (!result) throw new Error("DIMENSION_EVALUATION_MISSING");
        return { question, answerId, result };
      });

      const { data: version, error: versionError } = await supabase.from("evaluation_versions")
        .select("id,version,rubric_version").eq("kind", "evaluation").eq("version", "attempt-report-1.0").single();
      if (versionError || !version) throw new Error("REPORT_VERSION_NOT_FOUND");

      const { data: prior } = await supabase.from("evaluations")
        .select("run_number").eq("attempt_id", attemptId).order("run_number", { ascending: false }).limit(1);
      const runNumber = (prior?.[0]?.run_number || 0) + 1;
      const { data: evaluation, error: insertError } = await supabase.from("evaluations").insert({
        attempt_id: attemptId, user_id: userId, evaluation_version_id: version.id,
        prompt_version: "deterministic-report-composer-1.0", rubric_version: version.rubric_version,
        provider: "mindgate", model: "report-composer-1.0", status: "running",
        run_number: runNumber, triggered_by: "submission", is_current: false,
        started_at: new Date().toISOString()
      }).select("id").single();
      if (insertError || !evaluation) throw new Error("REPORT_RECORD_CREATE_FAILED");
      evaluationId = evaluation.id;

      const strengths = unique(observations.flatMap((item) => item.result.strengths));
      const development = unique(observations.flatMap((item) => item.result.development_opportunities));
      const evidenceLevels = observations.map((item) => item.result.evidence_level);
      const evidenceCount = evidenceLevels.filter((level) => level === "clear" || level === "strong").length;
      const summary = evidenceCount >= 4
        ? "Across this assessment, your responses provided several clear examples of the thinking behaviours explored. The observations below identify patterns worth building on and areas to explore further."
        : "Your responses provide an initial set of observations across five dimensions. Some areas have clearer supporting evidence than others; use the notes below as prompts for reflection rather than fixed conclusions.";

      const report = {
        schema_version: "attempt-report-schema-1.0",
        title: "Your MindGate assessment",
        summary,
        dimensions_assessed: observations.map((item) => item.question.dimension_name),
        strengths,
        development_opportunities: development,
        recommendations: [
          "Review the evidence and consider whether each observation reflects how you approach situations in everyday life.",
          "Choose one development opportunity and practise it in a real, low-stakes situation.",
          "On a future attempt, explain not only what you would do but why, what evidence you would use, and what might change your decision."
        ],
        limitations: [
          "This report reflects five written responses from one assessment attempt, not a complete picture of you.",
          "The observations are not an IQ score, diagnosis, personality label, or prediction of success, wealth, or employability.",
          "Evidence levels describe the clarity of support in these responses, not your overall ability or worth."
        ],
        evidence_note: "Each dimension observation is based on the submitted response and includes the evaluator's stated uncertainty.",
        framework_version: attempt.framework_version
      };

      const { error: observationError } = await supabase.from("dimension_observations").insert(
        observations.map((item) => ({
          evaluation_id: evaluationId, attempt_id: attemptId, user_id: userId,
          dimension_id: item.question.dimension_id,
          evidence_level: item.result.evidence_level,
          observation: item.result.observation
        }))
      );
      if (observationError) throw new Error("DIMENSION_OBSERVATIONS_SAVE_FAILED");

      await supabase.from("evaluations").update({ is_current: false }).eq("attempt_id", attemptId).neq("id", evaluationId);
      const { error: reportSaveError } = await supabase.from("evaluations").update({
        status: "succeeded", report, completed_at: new Date().toISOString(),
        latency_ms: 0, is_current: true, error_code: null, error_message: null
      }).eq("id", evaluationId);
      if (reportSaveError) throw new Error("REPORT_SAVE_FAILED");

      const { error: attemptUpdateError } = await supabase.from("assessment_attempts")
        .update({ status: "evaluated", evaluated_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("id", attemptId).eq("user_id", userId);
      if (attemptUpdateError) throw new Error("ATTEMPT_STATUS_UPDATE_FAILED");

      const { error: completionError } = await supabase.from("background_jobs").update({
        status: "completed", completed_at: new Date().toISOString(), locked_at: null, locked_by: null,
        last_error: null, updated_at: new Date().toISOString()
      }).eq("id", job.id).eq("locked_by", workerId);
      if (completionError) throw new Error("BACKGROUND_JOB_COMPLETION_FAILED");
      await createUserNotification({userId,type:"assessment_ready",title:"Your MindGate report is ready",body:"Your assessment has finished processing. Your report is ready to review.",href:"/dashboard/assessment/"+attemptId+"/results",dedupeKey:"assessment-ready:"+attemptId,metadata:{attempt_id:attemptId,evaluation_id:evaluationId}});
      outcomes.push({ jobId: job.id, status: "completed" });
    } catch (error) {
      const failure = safeError(error);
      if (evaluationId) {
        await supabase.from("evaluations").update({
          status: "failed", error_code: failure.code, error_message: "The combined report could not be completed.",
          completed_at: new Date().toISOString(), is_current: false
        }).eq("id", evaluationId);
      }
      const exhausted = job.attempt_count >= job.max_attempts || (!failure.transient && failure.code !== "ANSWER_EVALUATIONS_NOT_READY");
      await supabase.from("background_jobs").update({
        status: exhausted ? "dead" : "retry_wait",
        available_at: new Date(Date.now() + (failure.code === "ANSWER_EVALUATIONS_NOT_READY" ? 2 : Math.min(60, 2 ** job.attempt_count)) * 60_000).toISOString(),
        locked_at: null, locked_by: null, last_error: failure.code, updated_at: new Date().toISOString()
      }).eq("id", job.id).eq("locked_by", workerId);
      if (exhausted && typeof job.payload.attempt_id === "string") {
        if(typeof job.payload.user_id==="string") await createUserNotification({userId:job.payload.user_id,type:"assessment_failed",title:"We could not finish your assessment",body:"Your submitted responses remain saved, but processing needs attention. Please contact MindGate support.",href:"/dashboard/assessment/"+job.payload.attempt_id+"/results",dedupeKey:"assessment-failed:"+job.payload.attempt_id,metadata:{attempt_id:job.payload.attempt_id}});
        await supabase.from("assessment_attempts").update({
          status: "evaluation_failed", updated_at: new Date().toISOString()
        }).eq("id", job.payload.attempt_id);
      }
      outcomes.push({ jobId: job.id, status: exhausted ? "dead" : "retry_wait" });
    }
  }

  return NextResponse.json({ processed: outcomes.length, outcomes });
}
