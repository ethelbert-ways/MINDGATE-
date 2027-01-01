export type AnswerEvaluation = {
  observation: string;
  evidence_level: "limited" | "some" | "clear" | "strong";
  strengths: string[];
  development_opportunities: string[];
  evidence: string[];
  uncertainty: string;
};

export const GEMINI_MODEL_ID = "gemini-3.5-flash-lite";
const GEMINI_FALLBACK_MODEL_IDS = ["gemini-3.1-flash-lite"] as const;
const GEMINI_REQUEST_TIMEOUT_MS = 20_000;

const allowedEvidence = new Set(["limited", "some", "clear", "strong"]);

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && item.trim().length > 0);
}

export function parseAnswerEvaluation(value: unknown, submittedAnswer: string): AnswerEvaluation {
  if (!value || typeof value !== "object") throw new Error("AI response was not an object.");
  const result = value as Record<string, unknown>;
  if (typeof result.observation !== "string" || result.observation.length < 30 || result.observation.length > 900) {
    throw new Error("AI response contained an invalid observation.");
  }
  if (typeof result.evidence_level !== "string" || !allowedEvidence.has(result.evidence_level)) {
    throw new Error("AI response contained an invalid evidence level.");
  }
  if (!isStringArray(result.strengths) || result.strengths.length > 4) throw new Error("AI response contained invalid strengths.");
  if (!isStringArray(result.development_opportunities) || result.development_opportunities.length > 4) {
    throw new Error("AI response contained invalid development opportunities.");
  }
  if (!isStringArray(result.evidence) || result.evidence.length > 4) throw new Error("AI response contained invalid evidence.");
  if (result.evidence.some((excerpt) => !submittedAnswer.includes(excerpt))) {
    throw new Error("AI evidence did not match the submitted answer.");
  }
  if (typeof result.uncertainty !== "string" || result.uncertainty.length > 600) {
    throw new Error("AI response contained invalid uncertainty text.");
  }
  return result as AnswerEvaluation;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "AI_PROVIDER_UNKNOWN_ERROR";
}

function isRetryableModelError(error: unknown): boolean {
  const message = errorMessage(error).toUpperCase();
  return /AI_PROVIDER_HTTP_(404|408|429|500|502|503|504)|TIMEOUT|TIMED OUT|ABORT|ECONNRESET|ECONNREFUSED|EAI_AGAIN|FETCH FAILED/.test(message);
}

async function requestAnswerEvaluation(
  model: string,
  apiKey: string,
  prompt: string,
  submittedAnswer: string
): Promise<AnswerEvaluation> {
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey
    },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: "application/json",
        thinkingConfig: { thinkingLevel: "LOW" }
      }
    }),
    signal: AbortSignal.timeout(GEMINI_REQUEST_TIMEOUT_MS)
  });

  if (!response.ok) {
    let providerStatus = "";
    try {
      const errorPayload = await response.json() as { error?: { status?: unknown } };
      if (typeof errorPayload.error?.status === "string") {
        providerStatus = "_" + errorPayload.error.status.replace(/[^A-Za-z0-9_]/g, "").toUpperCase().slice(0, 40);
      }
    } catch {
      // Keep the HTTP status even if the provider returned a non-JSON error.
    }
    throw new Error(`AI_PROVIDER_HTTP_${response.status}${providerStatus}`);
  }

  const payload = await response.json() as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  };
  const responseText = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  if (!responseText) throw new Error("AI_PROVIDER_EMPTY_RESPONSE");

  let parsed: unknown;
  try { parsed = JSON.parse(responseText); } catch { throw new Error("AI_PROVIDER_INVALID_JSON"); }
  return parseAnswerEvaluation(parsed, submittedAnswer);
}

export async function evaluateWithGemini(input: {
  answer: string;
  question: string;
  dimension: { name: string; definition: string; boundaries: string; criteria: unknown };
}): Promise<{ result: AnswerEvaluation; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("AI_PROVIDER_NOT_CONFIGURED");

  const prompt = `You are MindGate's evidence-focused assessment evaluator.
Evaluate only the thinking demonstrated in the submitted answer, not the person's worth, intelligence, future success, employability, wealth, or identity.
Do not infer stable personality traits from one response. Do not reward agreement with a preferred opinion.
Use the dimension definition, boundaries and criteria. Explain uncertainty when evidence is thin.
Evidence excerpts MUST be exact, contiguous quotations copied from the submitted answer. If there is no useful exact excerpt, return an empty evidence array.
Return only JSON with: observation (30-900 chars), evidence_level (limited|some|clear|strong), strengths (1-4 short strings), development_opportunities (1-4 short strings), evidence (0-4 exact excerpts), uncertainty (short string).

DIMENSION: ${input.dimension.name}
DEFINITION: ${input.dimension.definition}
BOUNDARIES: ${input.dimension.boundaries}
CRITERIA: ${JSON.stringify(input.dimension.criteria)}
QUESTION: ${input.question}
SUBMITTED ANSWER:
${input.answer}`;

  const models = [GEMINI_MODEL_ID, ...GEMINI_FALLBACK_MODEL_IDS];
  let lastError: unknown;

  for (let index = 0; index < models.length; index += 1) {
    const model = models[index];
    try {
      const result = await requestAnswerEvaluation(model, apiKey, prompt, input.answer);
      return { result, model };
    } catch (error) {
      lastError = error;
      console.warn("[mindgate-gemini] model_attempt_failed", {
        model,
        code: errorMessage(error).slice(0, 80)
      });
      if (index === models.length - 1 || !isRetryableModelError(error)) throw error;
    }
  }

  throw new Error(`AI_PROVIDER_MODELS_EXHAUSTED_${errorMessage(lastError)}`);
}
