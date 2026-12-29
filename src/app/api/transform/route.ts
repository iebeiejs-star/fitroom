/**
 * POST /api/transform — RoomFit 2단계 AI 파이프라인
 *
 * 요청(JSON):
 *   { image: "data:image/jpeg;base64,...", lang: "ko"|"en", space: "room"|"desk",
 *     budgetIdx: 0|1|2|3, mood: "warm"|"minimal"|"gaming"|"midcentury"|"planterior"|"dark" }
 *
 * 응답(JSON) — TransformResult:
 *   { mode, analysisProvider, imageProvider, analysis, items, afterImage, total, remaining, ... }
 *
 * Step 1 (runVisionAnalysis): 사진 + 예산·무드 + 상품 풀 요약 → 방 진단 + 아이템 4~8개 + 맞춤 팁
 * Step 2 (editRoomImage)    : 선별 아이템·배치 지시 + 실제 제품 레퍼런스 사진(최대 5장)을
 *                             멀티 이미지로 함께 보내 구조 유지 After 이미지 생성
 *                             (이미지 1 = 방 사진, 이미지 2..N = public/products/*.jpg)
 * Step 2-B (detectItemHotspots): After 이미지에서 각 추천 아이템의 실제 위치(0~100 %)를
 *                             가벼운 비전 호출로 추출해 hotspot에 붙임 (실패 시 기본 좌표로 폴백)
 *
 * API 키가 없거나 호출이 실패하면 데모 결과(mode: "demo", afterImage: null)로 폴백해
 * 사이트가 절대 죽지 않게 합니다.
 */
import { NextResponse } from "next/server";
import {
  BUDGET_LABELS,
  BUDGET_VALUES,
  roundMoney,
} from "@/lib/catalog";
import { buildDemoResult } from "@/lib/demo";
import {
  fitToBudget,
  resolveRecommendations,
  sumItems,
  topUpToBudget,
} from "@/lib/recommend";
import { applyFallbackHotspots } from "@/lib/hotspots";
import type {
  Hotspot,
  Lang,
  Mood,
  NoticeCode,
  Space,
  TransformResult,
} from "@/lib/types";
import { runVisionAnalysis } from "@/lib/ai/analyze";
import { detectItemHotspots } from "@/lib/ai/hotspots";
import { editRoomImage, type ReferenceImage } from "@/lib/ai/image-edit";
import { buildEditPrompt } from "@/lib/ai/prompts";
import {
  MAX_REFERENCE_IMAGES,
  loadReferenceImages,
} from "@/lib/ai/reference-images";
import {
  errorMessage,
  getServerAiConfig,
  parseImageDataUrl,
} from "@/lib/ai/providers";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const LANGS: Lang[] = ["ko", "en"];
const SPACES: Space[] = ["room", "desk"];
const MOODS: Mood[] = ["warm", "minimal", "gaming", "midcentury", "planterior", "dark"];

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Request body must be valid JSON.");
  }
  if (!body || typeof body !== "object") {
    return badRequest("Request body must be a JSON object.");
  }
  const rec = body as Record<string, unknown>;

  const image = parseImageDataUrl(rec.image);
  if (!image) {
    return badRequest(
      "image must be a data URL like data:image/jpeg;base64,... (png, jpeg or webp).",
    );
  }
  if (image.bytes > MAX_IMAGE_BYTES) {
    return badRequest("image is too large (max 8 MB).");
  }

  const lang = LANGS.includes(rec.lang as Lang) ? (rec.lang as Lang) : null;
  const space = SPACES.includes(rec.space as Space) ? (rec.space as Space) : null;
  const mood = MOODS.includes(rec.mood as Mood) ? (rec.mood as Mood) : null;
  const budgetIdx =
    typeof rec.budgetIdx === "number" &&
    Number.isInteger(rec.budgetIdx) &&
    rec.budgetIdx >= 0 &&
    rec.budgetIdx < BUDGET_VALUES[lang ?? "ko"].length
      ? rec.budgetIdx
      : null;

  if (!lang) return badRequest("lang must be 'ko' or 'en'.");
  if (!space) return badRequest("space must be 'room' or 'desk'.");
  if (!mood) return badRequest("mood must be one of 'warm', 'minimal', 'gaming', 'midcentury', 'planterior' or 'dark'.");
  if (budgetIdx === null) return badRequest("budgetIdx must be 0, 1, 2 or 3.");

  const demo = () => buildDemoResult(lang, space, budgetIdx, mood);
  const config = getServerAiConfig();

  // ── 키 없음 → 데모 모드 ─────────────────────────────────
  if (!config.analysis) {
    const result: TransformResult = { ...demo(), notice: "demo-no-key" };
    return NextResponse.json(result);
  }

  // ── Step 1 · AI 비전 분석 ───────────────────────────────
  let step1;
  try {
    step1 = await runVisionAnalysis({ image, lang, space, mood, budgetIdx });
  } catch (error) {
    const result: TransformResult = {
      ...demo(),
      notice: "analysis-failed",
      debugError: errorMessage(error),
    };
    return NextResponse.json(result);
  }

  const analysis = step1.analysis;
  let items = resolveRecommendations(step1.items, lang);
  items = fitToBudget(items, lang, space, budgetIdx, mood);
  items = topUpToBudget(items, lang, space, budgetIdx, mood);

  // ── Step 2 · AI 이미지 편집 ─────────────────────────────
  let afterImage: string | null = null;
  let imageProvider: TransformResult["imageProvider"] = null;
  let notice: NoticeCode | undefined;
  let debugError: string | undefined;

  if (!config.image) {
    notice = "no-image-key";
  } else {
    try {
      // 선별된 추천 아이템 중 실제 제품 사진(imagePath)이 있는 것을 최대 5장 로드
      const references: ReferenceImage[] = await loadReferenceImages(
        items,
        MAX_REFERENCE_IMAGES,
      );
      // 아이템 id → 첨부 이미지 번호 (이미지 1은 방 사진이므로 레퍼런스는 2부터)
      const refNumberById = new Map<string, number>();
      references.forEach((ref, index) => {
        refNumberById.set(ref.id, index + 2);
      });

      const basePromptArgs = {
        lang,
        space,
        mood,
        budgetLabel: BUDGET_LABELS[lang][budgetIdx],
        summary: analysis.summary,
      };

      const prompt = buildEditPrompt({
        ...basePromptArgs,
        items: items.map((item) => ({
          name: item.name,
          placementTip: item.placementTip,
          refNumber: refNumberById.get(item.id) ?? null,
        })),
      });
      // Fal 멀티 엔드포인트 실패 시 레퍼런스 없는 기존 단일 이미지 프롬프트로 폴백
      const fallbackPrompt =
        references.length > 0
          ? buildEditPrompt({
              ...basePromptArgs,
              items: items.map((item) => ({
                name: item.name,
                placementTip: item.placementTip,
              })),
            })
          : undefined;

      const edited = await editRoomImage(
        { image, prompt, references, fallbackPrompt },
        config.image,
      );
      afterImage = edited.imageUrl;
      imageProvider = edited.provider;
    } catch (error) {
      notice = "image-failed";
      debugError = errorMessage(error);
    }
  }

  // After 이미지가 있으면 실제 배치 위치를 AI로 한 번 더 읽어 hotspot에 붙이고,
  // 실패하거나 이미지가 없는 경우(데모/시뮬레이션)에는 기본 좌표로 안전하게 채웁니다.
  let hotspotOverrides: Record<string, Hotspot> = {};
  if (afterImage && items.length > 0) {
    try {
      hotspotOverrides = await detectItemHotspots(afterImage, items);
    } catch {
      hotspotOverrides = {};
    }
  }
  items = applyFallbackHotspots(items, space, mood, hotspotOverrides);

  const budget = BUDGET_VALUES[lang][budgetIdx];
  const total = sumItems(items);
  const result: TransformResult = {
    mode: "live",
    analysisProvider: step1.provider,
    imageProvider,
    analysis,
    items,
    afterImage,
    space,
    mood,
    lang,
    budget,
    budgetIdx,
    total,
    remaining: roundMoney(budget - total),
    withinBudget: total <= budget + 1e-6,
    notice,
    debugError,
  };
  return NextResponse.json(result);
}
