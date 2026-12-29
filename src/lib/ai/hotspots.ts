/**
 * Step 2-B · After 이미지 가구 핫스팟 좌표 추출 (가벼운 비전 호출)
 *
 * After 이미지와 선정 아이템 목록(id, name)을 넘겨
 * 실제 배치된 각 아이템의 화면 내 중심 위치 { id, x, y } (0~100 %)를 JSON으로 받습니다.
 * 실패하면 빈 객체를 돌려주고, 호출부에서 기본 좌표(applyFallbackHotspots)로 안전하게 채웁니다.
 */
import { isValidHotspot, normalizeHotspot } from "@/lib/hotspots";
import type { Hotspot, RecommendedItem } from "@/lib/types";
import {
  DEFAULT_GEMINI_MODEL,
  errorMessage,
  getGeminiApiKey,
  getOpenAiApiKey,
  parseImageDataUrl,
  parseJsonLoose,
  shortError,
} from "./providers";

const HOTSPOT_TIMEOUT_MS = 12_000;

interface HotspotImage {
  mimeType: string;
  base64: string;
  dataUrl: string;
}

interface HotspotItemRef {
  id: string;
  name: string;
}

type HotspotProvider = "gemini" | "openai";

const HOTSPOT_SYSTEM_PROMPT =
  "You locate furniture and decor items in an edited room photo. You receive one After image and a list of selected items (id, name). For each item that is visibly placed in the image, return the approximate visual center of that item as a percentage of the image: x = 0 at the left edge to 100 at the right edge, y = 0 at the top edge to 100 at the bottom edge. Use ONLY ids from the provided list and return at most one entry per id. If an item is not visible, omit it. Do not explain. Return ONLY valid JSON with this shape: {\"hotspots\":[{\"id\":\"item id\",\"x\":0,\"y\":0}]}";

function buildHotspotPrompt(items: HotspotItemRef[]): string {
  return [
    "[Selected items placed in this After image]",
    ...items.map((item) => `- id: ${item.id} | name: ${item.name}`),
    "",
    "Return the JSON object {\"hotspots\":[{\"id\":\"...\",\"x\":number,\"y\":number}]} now. Coordinates are 0-100 percentages from the top-left, pointing to where each item is actually visible in the image.",
  ].join("\n");
}

export const HOTSPOT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    hotspots: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          x: { type: "NUMBER" },
          y: { type: "NUMBER" },
        },
        required: ["id", "x", "y"],
      },
    },
  },
  required: ["hotspots"],
} as const;

function chooseProvider(): HotspotProvider | null {
  const want = (
    process.env.HOTSPOT_PROVIDER ??
    process.env.ANALYSIS_PROVIDER ??
    ""
  )
    .trim()
    .toLowerCase();
  const hasGemini = Boolean((process.env.GEMINI_API_KEY ?? "").trim());
  const hasOpenAi = Boolean((process.env.OPENAI_API_KEY ?? "").trim());

  if (want === "openai" && hasOpenAi) return "openai";
  if (want === "gemini" && hasGemini) return "gemini";
  if (hasGemini) return "gemini";
  if (hasOpenAi) return "openai";
  return null;
}

async function loadImageForVision(imageUrl: string): Promise<HotspotImage> {
  const dataUrl = parseImageDataUrl(imageUrl);
  if (dataUrl) {
    return {
      mimeType: dataUrl.mimeType,
      base64: dataUrl.base64,
      dataUrl: dataUrl.dataUrl,
    };
  }

  if (!/^https?:\/\//i.test(imageUrl)) {
    throw new Error("Unsupported After image URL for hotspot detection");
  }

  const res = await fetch(imageUrl, {
    signal: AbortSignal.timeout(HOTSPOT_TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`After image fetch failed: HTTP ${res.status}`);

  const contentType = (res.headers.get("content-type") ?? "image/jpeg")
    .split(";")[0]
    .trim()
    .toLowerCase();
  const mimeType = contentType.startsWith("image/") ? contentType : "image/jpeg";
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length === 0) throw new Error("After image is empty");

  const base64 = buffer.toString("base64");
  return {
    mimeType,
    base64,
    dataUrl: `data:${mimeType};base64,${base64}`,
  };
}

function extractGeminiText(json: unknown): string {
  const root = json as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };
  const parts = root.candidates?.[0]?.content?.parts ?? [];
  return parts
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("")
    .trim();
}

async function runGeminiHotspots(
  image: HotspotImage,
  items: HotspotItemRef[],
): Promise<unknown> {
  const key = getGeminiApiKey();
  const model =
    (process.env.HOTSPOT_MODEL ?? "").trim() || DEFAULT_GEMINI_MODEL;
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
        systemInstruction: { parts: [{ text: HOTSPOT_SYSTEM_PROMPT }] },
        contents: [
          {
            role: "user",
            parts: [
              {
                inlineData: {
                  mimeType: image.mimeType,
                  data: image.base64,
                },
              },
              { text: buildHotspotPrompt(items) },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
          responseSchema: HOTSPOT_RESPONSE_SCHEMA,
        },
      }),
      signal: AbortSignal.timeout(HOTSPOT_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`Gemini hotspot request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`Gemini hotspot failed: ${await shortError(res)}`);
  }
  const json = (await res.json()) as unknown;
  const text = extractGeminiText(json);
  if (!text) throw new Error("Gemini returned no hotspot response");
  return parseJsonLoose<unknown>(text);
}

async function runOpenAiHotspots(
  image: HotspotImage,
  items: HotspotItemRef[],
): Promise<unknown> {
  const key = getOpenAiApiKey();
  const model =
    (process.env.HOTSPOT_MODEL ?? "").trim() || "gpt-4o-mini";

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
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: HOTSPOT_SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              { type: "text", text: buildHotspotPrompt(items) },
              { type: "image_url", image_url: { url: image.dataUrl } },
            ],
          },
        ],
      }),
      signal: AbortSignal.timeout(HOTSPOT_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`OpenAI hotspot request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`OpenAI hotspot failed: ${await shortError(res)}`);
  }
  const json = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = json.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error("OpenAI returned no hotspot response");
  return parseJsonLoose<unknown>(text);
}

function normalizeHotspotPayload(
  payload: unknown,
  allowedIds: Set<string>,
): Record<string, Hotspot> {
  const entries: unknown[] = [];
  if (Array.isArray(payload)) {
    entries.push(...payload);
  } else if (payload && typeof payload === "object") {
    const rec = payload as Record<string, unknown>;
    const list = rec.hotspots ?? rec.items ?? rec.positions;
    if (Array.isArray(list)) {
      entries.push(...list);
    } else {
      // { "item-id": { x, y } } 형태도 허용
      for (const [id, value] of Object.entries(rec)) {
        if (isValidHotspot(value)) entries.push({ id, ...value });
      }
    }
  }

  const out: Record<string, Hotspot> = {};
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const id = typeof rec.id === "string" ? rec.id.trim() : "";
    if (!id || !allowedIds.has(id) || out[id]) continue;
    const hotspot = normalizeHotspot({ x: rec.x, y: rec.y });
    if (hotspot) out[id] = hotspot;
  }
  return out;
}

/**
 * After 이미지에서 선정 아이템들의 실제 위치를 추출합니다.
 * 공급자 키가 없거나 실패하면 예외를 던집니다(호출부에서 기본 좌표로 폴백).
 */
export async function detectItemHotspots(
  afterImage: string,
  items: Pick<RecommendedItem, "id" | "name">[],
): Promise<Record<string, Hotspot>> {
  if (items.length === 0) return {};
  const provider = chooseProvider();
  if (!provider) return {};

  const image = await loadImageForVision(afterImage);
  const refs: HotspotItemRef[] = items.map((item) => ({
    id: item.id,
    name: item.name,
  }));
  const payload =
    provider === "gemini"
      ? await runGeminiHotspots(image, refs)
      : await runOpenAiHotspots(image, refs);
  return normalizeHotspotPayload(payload, new Set(refs.map((item) => item.id)));
}
