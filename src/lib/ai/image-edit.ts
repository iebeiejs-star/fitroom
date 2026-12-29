/**
 * Step 2 · AI 이미지 편집 (원래 방의 창문·벽·카메라 구도는 유지, 인테리어만 변경)
 *
 * 멀티 이미지 레퍼런스 모드:
 *   - 이미지 1 = 유저의 방 사진, 이미지 2..N = 추천 상품의 실제 제품 사진(최대 5장)
 *   - FAL_KEY        → Fal.ai FLUX Kontext Multi (fal-ai/flux-pro/kontext/multi, image_urls[])
 *                      실패 시 단일 이미지 엔드포인트(fal-ai/flux-pro/kontext)로 안전 폴백
 *   - GEMINI_API_KEY → Gemini image edit (기본 gemini-3.1-flash-image) parts[방, ...제품, 프롬프트]
 *   - OPENAI_API_KEY → OpenAI image edit (gpt-image-1, /v1/images/edits, image[] 멀티 파일)
 *   - 레퍼런스가 없으면 기존 단일 이미지 방식 그대로 동작
 */
import {
  IMAGE_TIMEOUT_MS,
  DEFAULT_GEMINI_IMAGE_MODEL,
  errorMessage,
  getFalKey,
  getGeminiApiKey,
  getOpenAiApiKey,
  shortError,
  type ImageProvider,
  type ParsedImage,
} from "./providers";

/** 멀티 레퍼런스로 함께 보낼 실제 제품 사진 (로컬 public/products/*.jpg → base64) */
export interface ReferenceImage {
  /** 카탈로그 상품 id */
  id: string;
  /** 상품명 (프롬프트의 레퍼런스 번호 설명에 사용) */
  name: string;
  mimeType: string;
  base64: string;
  dataUrl: string;
}

export interface ImageEditInput {
  image: ParsedImage;
  /** 멀티 레퍼런스용 프롬프트 (Image 1 = 방, Reference Images 2..N = 제품) */
  prompt: string;
  /** 실제 제품 사진 (방 사진 뒤에 붙는 레퍼런스, 최대 5장 권장) */
  references?: ReferenceImage[];
  /** 레퍼런스를 못 쓰는 단일 이미지 엔드포인트로 폴백할 때 쓸 프롬프트 */
  fallbackPrompt?: string;
}

export interface ImageEditOutput {
  provider: ImageProvider;
  model: string;
  /** data URL 또는 원격 URL */
  imageUrl: string;
  /** 실제로 사용된 방식 (멀티 레퍼런스 / 단일 이미지 폴백) */
  usedReferences: number;
}

export async function editRoomImage(
  input: ImageEditInput,
  provider: ImageProvider,
): Promise<ImageEditOutput> {
  const references = input.references ?? [];
  if (provider === "fal") return runFalKontext(input, references);
  if (provider === "gemini") return runGeminiImageEdit(input, references);
  return runOpenAiImageEdit(input, references);
}

/* ── Fal.ai · FLUX Kontext ─────────────────────────────── */

interface FalResponse {
  images?: Array<{ url?: string }>;
  image?: { url?: string };
  output?: { url?: string } | string;
  detail?: string;
}

/**
 * 멀티 레퍼런스가 있으면 `fal-ai/flux-pro/kontext/multi` (image_urls 배열)로 시도하고,
 * 엔드포인트가 막히거나 실패하면 단일 이미지 `fal-ai/flux-pro/kontext`(image_url)로 폴백합니다.
 */
async function runFalKontext(
  input: ImageEditInput,
  references: ReferenceImage[],
): Promise<ImageEditOutput> {
  const key = getFalKey();
  const singleModel =
    (process.env.FAL_MODEL ?? "").trim() || "fal-ai/flux-pro/kontext";

  if (references.length > 0) {
    const multiModel =
      (process.env.FAL_MULTI_MODEL ?? "").trim() ||
      "fal-ai/flux-pro/kontext/multi";
    try {
      const out = await requestFal(key, multiModel, {
        prompt: input.prompt,
        image_urls: [
          input.image.dataUrl,
          ...references.map((ref) => ref.dataUrl),
        ],
        num_images: 1,
        output_format: "jpeg",
        guidance_scale: 3.5,
        safety_tolerance: "2",
        // 프롬프트를 임의로 재작성하지 않게 해서 제품 레퍼런스를 그대로 따르게 함
        enhance_prompt: false,
      });
      return { ...out, provider: "fal", usedReferences: references.length };
    } catch (error) {
      if (!input.fallbackPrompt) throw error;
      // 단일 이미지 엔드포인트로 안전 폴백 (레퍼런스 사진 없이 기존 방식)
      try {
        const out = await requestFal(key, singleModel, {
          prompt: input.fallbackPrompt,
          image_url: input.image.dataUrl,
          num_images: 1,
          output_format: "jpeg",
          guidance_scale: 3.5,
          enhance_prompt: false,
        });
        return { ...out, provider: "fal", usedReferences: 0 };
      } catch {
        // 폴백도 실패하면 원래(멀티) 오류를 그대로 보고
        throw error;
      }
    }
  }

  const out = await requestFal(key, singleModel, {
    prompt: input.prompt,
    image_url: input.image.dataUrl,
    num_images: 1,
    output_format: "jpeg",
    guidance_scale: 3.5,
  });
  return { ...out, provider: "fal", usedReferences: 0 };
}

async function requestFal(
  key: string,
  model: string,
  body: Record<string, unknown>,
): Promise<{ model: string; imageUrl: string }> {
  const endpoint = `https://fal.run/${model.replace(/^\/+/, "")}`;

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Key ${key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`Fal image edit request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`Fal image edit failed: ${await shortError(res)}`);
  }

  const json = (await res.json()) as FalResponse;
  const outputUrl =
    json.images?.[0]?.url ??
    json.image?.url ??
    (typeof json.output === "string" ? json.output : json.output?.url);

  if (!outputUrl) throw new Error("Fal returned no image URL");
  return { model, imageUrl: outputUrl };
}

/* ── Gemini 이미지 편집 ─────────────────────────────────── */

interface GeminiPart {
  text?: string;
  thought?: boolean;
  inlineData?: { mimeType?: string; data?: string };
  inline_data?: { mime_type?: string; data?: string };
}

async function runGeminiImageEdit(
  input: ImageEditInput,
  references: ReferenceImage[],
): Promise<ImageEditOutput> {
  const key = getGeminiApiKey();
  const model =
    (process.env.GEMINI_IMAGE_MODEL ?? "").trim() || DEFAULT_GEMINI_IMAGE_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent`;

  // parts 순서: [방 사진(Image 1), ...제품 레퍼런스(Image 2..N), 프롬프트 텍스트]
  const parts: GeminiPart[] = [
    {
      inlineData: {
        mimeType: input.image.mimeType,
        data: input.image.base64,
      },
    },
    ...references.map((ref) => ({
      inlineData: { mimeType: ref.mimeType, data: ref.base64 },
    })),
    { text: input.prompt },
  ];

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-goog-api-key": key,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts,
          },
        ],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`Gemini image edit request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`Gemini image edit failed: ${await shortError(res)}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: GeminiPart[] } }>;
  };
  const outParts = json.candidates?.[0]?.content?.parts ?? [];
  for (const part of outParts) {
    const inline = part.inlineData ?? part.inline_data;
    const data = inline?.data;
    if (!data) continue;
    const mime =
      inline && "mimeType" in inline && inline.mimeType
        ? inline.mimeType
        : inline && "mime_type" in inline && inline.mime_type
          ? inline.mime_type
          : "image/png";
    return {
      provider: "gemini",
      model,
      imageUrl: `data:${mime};base64,${data}`,
      usedReferences: references.length,
    };
  }
  throw new Error("Gemini returned no image part");
}

/* ── OpenAI 이미지 편집 ─────────────────────────────────── */

function fileExtension(mimeType: string): string {
  return mimeType === "image/png"
    ? "png"
    : mimeType === "image/webp"
      ? "webp"
      : "jpg";
}

async function runOpenAiImageEdit(
  input: ImageEditInput,
  references: ReferenceImage[],
): Promise<ImageEditOutput> {
  const key = getOpenAiApiKey();
  const model = (process.env.OPENAI_IMAGE_MODEL ?? "").trim() || "gpt-image-1";

  const roomBytes = Uint8Array.from(Buffer.from(input.image.base64, "base64"));
  const roomBlob = new Blob([roomBytes], { type: input.image.mimeType });

  const form = new FormData();
  form.append("model", model);
  if (references.length > 0) {
    // gpt-image-1: image[] 로 최대 16장까지 멀티 레퍼런스 전달 (첫 장 = 편집 대상 방 사진)
    form.append(
      "image[]",
      roomBlob,
      `room.${fileExtension(input.image.mimeType)}`,
    );
    references.forEach((ref, index) => {
      const bytes = Uint8Array.from(Buffer.from(ref.base64, "base64"));
      const blob = new Blob([bytes], { type: ref.mimeType });
      form.append(
        "image[]",
        blob,
        `ref-${index + 2}-${ref.id}.${fileExtension(ref.mimeType)}`,
      );
    });
  } else {
    form.append(
      "image",
      roomBlob,
      `room.${fileExtension(input.image.mimeType)}`,
    );
  }
  form.append("prompt", input.prompt);
  form.append("size", "auto");
  if (model.includes("gpt-image-1")) {
    // 방 구조를 최대한 유지하려면 원본 디테일을 높게 보존
    form.append("input_fidelity", "high");
  }

  let res: Response;
  try {
    res = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { authorization: `Bearer ${key}` },
      body: form,
      signal: AbortSignal.timeout(IMAGE_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`OpenAI image edit request failed: ${errorMessage(error)}`);
  }

  if (!res.ok) {
    throw new Error(`OpenAI image edit failed: ${await shortError(res)}`);
  }

  const json = (await res.json()) as {
    data?: Array<{ b64_json?: string; url?: string }>;
  };
  const first = json.data?.[0];
  if (first?.b64_json) {
    return {
      provider: "openai",
      model,
      imageUrl: `data:image/png;base64,${first.b64_json}`,
      usedReferences: references.length,
    };
  }
  if (first?.url) {
    return {
      provider: "openai",
      model,
      imageUrl: first.url,
      usedReferences: references.length,
    };
  }
  throw new Error("OpenAI returned no image");
}
