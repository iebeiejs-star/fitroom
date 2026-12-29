/**
 * Step 1 · AI 비전 분석
 *  - 방 사진 + 예산·무드 + 해당 언어 상품 풀 요약 → 방 진단 + 아이템 4~8개 선별 + 맞춤 팁(JSON)
 *  - GEMINI_API_KEY → Gemini (generateContent, responseSchema JSON)
 *  - OPENAI_API_KEY → OpenAI Chat Completions (vision + json_object)
 */
import {
  ANALYSIS_RESPONSE_SCHEMA,
  ANALYSIS_SYSTEM_PROMPT,
  buildAnalysisUserPrompt,
} from "./prompts";
import {
  ANALYSIS_TIMEOUT_MS,
  DEFAULT_GEMINI_MODEL,
  errorMessage,
  getGeminiApiKey,
  getOpenAiApiKey,
  parseJsonLoose,
  shortError,
  type AnalysisProvider,
  type ParsedImage,
} from "./providers";
import type { Analysis, Lang, Mood, Space } from "@/lib/types";

export interface RawSelection {
  id: string;
  placement_tip?: string;
  utility_note?: string;
  why?: string;
}

export interface AnalysisStepInput {
  image: ParsedImage;
  lang: Lang;
  space: Space;
  mood: Mood;
  budgetIdx: number;
}

export interface AnalysisStepOutput {
  provider: AnalysisProvider;
  model: string;
  analysis: Analysis;
  items: RawSelection[];
}

interface RawAnalysis {
  summary?: unknown;
  existing?: unknown;
  problems?: unknown;
  strategy?: unknown;
  items?: unknown;
}

function toStringArray(value: unknown, fallback: string[], max = 6): string[] {
  if (!Array.isArray(value)) return fallback;
  const out = value
    .map((v) => (typeof v === "string" ? v.trim() : ""))
    .filter(Boolean)
    .map((v) => v.slice(0, 260));
  return out.length > 0 ? out.slice(0, max) : fallback;
}

export function normalizeAnalysis(raw: RawAnalysis): Analysis {
  const summary = typeof raw.summary === "string" ? raw.summary.trim().slice(0, 600) : "";
  if (!summary) throw new Error("AI response is missing 'summary'");
  return {
    summary,
    existing: toStringArray(raw.existing, []),
    problems: toStringArray(raw.problems, []),
    strategy: toStringArray(raw.strategy, [], 6),
  };
}

export function normalizeSelection(value: unknown): RawSelection[] {
  if (!Array.isArray(value)) return [];
  const out: RawSelection[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    if (typeof rec.id !== "string") continue;
    out.push({
      id: rec.id.trim(),
      placement_tip: typeof rec.placement_tip === "string" ? rec.placement_tip.trim() : "",
      utility_note: typeof rec.utility_note === "string" ? rec.utility_note.trim() : "",
      why: typeof rec.why === "string" ? rec.why.trim() : "",
    });
  }
  return out.slice(0, 8);
}

export async function runVisionAnalysis(
  input: AnalysisStepInput,
): Promise<AnalysisStepOutput> {
  const provider = (process.env.ANALYSIS_PROVIDER ?? "").trim().toLowerCase();
  const hasGemini = Boolean((process.env.GEMINI_API_KEY ?? "").trim());
  const hasOpenAi = Boolean((process.env.OPENAI_API_KEY ?? "").trim());

  if (provider === "openai" && hasOpenAi) return runOpenAiAnalysis(input);
  if (provider === "gemini" && hasGemini) return runGeminiAnalysis(input);
  if (hasGemini) return runGeminiAnalysis(input);
  if (hasOpenAi) return runOpenAiAnalysis(input);
  throw new Error("No analysis provider configured");
}

/* ── Gemini ────────────────────────────────────────────── */

function extractGeminiText(json: unknown): string {
  const root = json as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      finishReason?: string;
    }>;
    promptFeedback?: { blockReason?: string };
  };
  const parts = root.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
    .trim();
}

async function runGeminiAnalysis(
  input: AnalysisStepInput,
): Promise<AnalysisStepOutput> {
  const key = getGeminiApiKey();
  const model = (process.env.GEMINI_MODEL ?? "").trim() || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: ANALYSIS_SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: input.image.mimeType,
                  data: input.image.base64,
                },
              },
              { text: buildAnalysisUserPrompt(input) },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.5,
          responseMimeType: "application/json",
          responseSchema: ANALYSIS_RESPONSE_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(ANALYSIS_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`Gemini analysis request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`Gemini analysis failed: ${await shortError(res)}`);
  }

  const json = (await res.json()) as unknown;
  const text = extractGeminiText(json);
  if (!text) throw new Error("Gemini returned an empty response");

  const raw = parseJsonLoose<RawAnalysis>(text);
  return {
    provider: "gemini",
    model,
    analysis: normalizeAnalysis(raw),
    items: normalizeSelection(raw.items),
  };
}

/* ── OpenAI ────────────────────────────────────────────── */

async function runOpenAiAnalysis(
  input: AnalysisStepInput,
): Promise<AnalysisStepOutput> {
  const key = getOpenAiApiKey();
  const model = (process.env.OPENAI_MODEL ?? "").trim() || "gpt-4o-mini";

  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.5,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: ANALYSIS_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: buildAnalysisUserPrompt(input) },
              { type: "image_url", image_url: { url: input.image.dataUrl } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(ANALYSIS_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`OpenAI analysis request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`OpenAI analysis failed: ${await shortError(res)}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("OpenAI returned an empty response");

  const raw = parseJsonLoose<RawAnalysis>(text);
  return {
    provider: "openai",
    model,
    analysis: normalizeAnalysis(raw),
    items: normalizeSelection(raw.items),
  };
}
