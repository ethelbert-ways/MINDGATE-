export type AnswerEvaluation = {
  observation: string;
  evidence_level: "limited" | "some" | "clear" | "strong";
  strengths: string[];
  development_opportunities: string[];
  evidence: string[];
  uncertainty: string;
};

export const GEMINI_MODEL_ID = "gemini-3.8-flash";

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

export async function evaluateWithGemini(input: {
  answer: string;
  question: string;
  dimension: { name: string; definition: string; boundaries: string; criteria: unknown };
}): Promise<{ result: AnswerEvaluation; model: string }> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("AI_PROVIDER_NOT_CONFIGURED");
  const model = GEMINI_MODEL_ID;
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

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", thinkingConfig: { thinkingLevel: "LOW" } }
    }),
    signal: AbortSignal.timeout(38_000)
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
  const text = payload.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("");
  if (!text) throw new Error("AI_PROVIDER_EMPTY_RESPONSE");
  let parsed: unknown;
  try { parsed = JSON.parse(text); } catch { throw new Error("AI_PROVIDER_INVALID_JSON"); }
  return { result: parseAnswerEvaluation(parsed, input.answer), model };
}
