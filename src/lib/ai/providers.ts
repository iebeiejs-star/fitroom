/**
 * AI 공급자 선택 · 환경변수 · 공통 유틸
 *
 * Step 1 (비전 분석) : GEMINI_API_KEY → gemini (기본 gemini-3.5-flash-lite)  /  OPENAI_API_KEY → openai  (auto: gemini 우선)
 * Step 2 (이미지 편집): FAL_KEY → fal (FLUX Kontext)  /  GEMINI_API_KEY → gemini image (기본 gemini-3.1-flash-image)  /  OPENAI_API_KEY → openai image
 * ANALYSIS_PROVIDER / IMAGE_PROVIDER 로 강제 지정 가능. 키가 없으면 각각 null → 데모 폴백.
 */

export type AnalysisProvider = "gemini" | "openai";
export type ImageProvider = "fal" | "gemini" | "openai";

export interface ServerAiConfig {
  analysis: AnalysisProvider | null;
  image: ImageProvider | null;
}

export interface ParsedImage {
  dataUrl: string;
  mimeType: string;
  base64: string;
  /** 대략적인 원본 바이트 수 */
  bytes: number;
}

export const ANALYSIS_TIMEOUT_MS = 25_000;
export const IMAGE_TIMEOUT_MS = 40_000;

/** Gemini 최신 모델 기본값 — 신규 API 키에서 gemini-2.5 계열은 404(no longer available)를 반환해 교체 */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const DEFAULT_GEMINI_IMAGE_MODEL = "gemini-3.1-flash-image";

/** data:image/(png|jpeg|webp);base64,... 만 허용 */
const DATA_URL_RE = /^data:(image\/(?:png|jpe?g|webp));base64,([A-Za-z0-9+/=\s]+)$/;

export function parseImageDataUrl(value: unknown): ParsedImage | null {
  if (typeof value !== "string") return null;
  const match = DATA_URL_RE.exec(value.trim());
  if (!match) return null;
  const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  const base64 = match[2].replace(/\s+/g, "");
  if (base64.length < 32) return null;
  return {
    dataUrl: `data:${mimeType};base64,${base64}`,
    mimeType,
    base64,
    bytes: Math.floor((base64.length * 3) / 4),
  };
}

function readEnv(name: string): string {
  return (process.env[name] ?? "").trim();
}

export function getServerAiConfig(): ServerAiConfig {
  const gemini = Boolean(readEnv("GEMINI_API_KEY"));
  const openai = Boolean(readEnv("OPENAI_API_KEY"));
  const fal = Boolean(readEnv("FAL_KEY"));

  const wantAnalysis = readEnv("ANALYSIS_PROVIDER").toLowerCase();
  let analysis: AnalysisProvider | null = null;
  if (wantAnalysis === "gemini") analysis = gemini ? "gemini" : null;
  else if (wantAnalysis === "openai") analysis = openai ? "openai" : null;
  else if (gemini) analysis = "gemini";
  else if (openai) analysis = "openai";

  const wantImage = readEnv("IMAGE_PROVIDER").toLowerCase();
  let image: ImageProvider | null = null;
  if (wantImage === "fal") image = fal ? "fal" : null;
  else if (wantImage === "gemini") image = gemini ? "gemini" : null;
  else if (wantImage === "openai") image = openai ? "openai" : null;
  else if (fal) image = "fal";
  else if (gemini) image = "gemini";
  else if (openai) image = "openai";

  return { analysis, image };
}

export function getGeminiApiKey(): string {
  const key = readEnv("GEMINI_API_KEY");
  if (!key) throw new Error("GEMINI_API_KEY is not set");
  return key;
}

export function getOpenAiApiKey(): string {
  const key = readEnv("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY is not set");
  return key;
}

export function getFalKey(): string {
  const key = readEnv("FAL_KEY");
  if (!key) throw new Error("FAL_KEY is not set");
  return key;
}

/** ```json ... ``` 펜스가 섞여 와도 JSON 객체만 뽑아내 파싱 */
export function parseJsonLoose<T>(text: string): T {
  const cleaned = text
    .replace(/^\uFEFF/, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error("Model response was not valid JSON");
  }
}

/** 공급자 오류 본문을 짧게 잘라 디버그용 메시지로 */
export async function shortError(res: Response): Promise<string> {
  let body = "";
  try {
    body = (await res.text()).replace(/\s+/g, " ").trim();
  } catch {
    body = "";
  }
  return `HTTP ${res.status}${body ? ` — ${body.slice(0, 240)}` : ""}`;
}

export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return "Request timed out";
    }
    return error.message.slice(0, 300);
  }
  return String(error).slice(0, 300);
}
