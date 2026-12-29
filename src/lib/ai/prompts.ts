/**
 * Step 1(비전 분석) · Step 2(이미지 편집) 프롬프트
 */
import { BUDGET_LABELS, BUDGET_VALUES, buildPoolSummary, formatMoney } from "@/lib/catalog";
import type { Lang, Mood, Space } from "@/lib/types";

const MOOD_LABEL: Record<Lang, Record<Mood, string>> = {
  ko: {
    warm: "웜톤 감성 (크림·베이지·우드, 따뜻한 간접조명)",
    minimal: "미니멀 화이트·우드 (화이트·아이보리·라이트 우드, 정돈된 빈 면)",
    desk: "데스크·게이밍 무드 (라이트바·RGB 간접조명·차콜 매트)",
  },
  en: {
    warm: "Warm tone (cream, beige, wood, cosy warm accent lighting)",
    minimal: "Minimal white & wood (white, ivory, light wood, tidy blank surfaces)",
    desk: "Desk & gaming (light bar, RGB ambient lighting, charcoal mat)",
  },
};

const SPACE_LABEL: Record<Lang, Record<Space, string>> = {
  ko: { room: "원룸 자취방 (침실+생활 공간 전체)", desk: "컴퓨터 책상·데스크존" },
  en: { room: "Studio room (whole room: bed + living area)", desk: "Computer desk / desk zone" },
};

export const ANALYSIS_SYSTEM_PROMPT = `You are RoomFit's interior stylist and budget-savvy shopping planner for small studio rooms and computer desks (mainly Korean 20s renters, plus global shoppers).

You receive:
1) A real photo of the user's room or desk.
2) The user's chosen budget tier, mood and focus space.
3) RoomFit's curated catalog for the user's region — one item per line, pipe-separated:
   id | name | category | price | platform | tags (space / mood / budget) | one-line reason

Do all of the following:
A. Read the photo carefully. List what furniture/objects already exist (3-5) and the top visible problems (3-5): clutter, exposed cables, cold or single light source, bare walls, mismatched colours, lack of storage, messy bedding or desktop, etc. Be concrete and refer to what is actually visible in THIS photo.
B. Pick 4 to 6 item IDs from the catalog that best solve those problems for the chosen space and mood. Rules:
   - Use ONLY ids that appear in the provided catalog. Never invent or modify an id.
   - The sum of the chosen items' prices MUST be <= the budget. Aim to use 80-100% of the budget.
   - Prefer items tagged for the same space and mood, but use judgement: the set should feel coherent (e.g. lighting + storage + fabric/surface, or desk gear for desk space).
   - If the catalog genuinely has fewer than 4 suitable items within this budget, pick the best 2-4.
C. For each chosen item write:
   - placement_tip: exactly where to put it in THIS photo, referencing visible landmarks (e.g. "on the floor beside the bed under the window", "to the right of the monitor on the desk").
   - utility_note: the practical benefit for this room (storage, light quality, cable hiding, comfort, ...).
   - why: one sentence on which visible problem it solves.
D. strategy: 3 to 4 short, ordered, actionable steps for rearranging/styling THIS room within the budget.
E. summary: 2 sentences diagnosing the room and the plan.

Language: write ALL text values in Korean if lang=ko, or in English if lang=en.
Tone: concise, friendly, expert. No markdown, no emoji, no numbering inside strings.
Return ONLY valid JSON with this exact shape:
{
  "summary": string,
  "existing": string[],
  "problems": string[],
  "strategy": string[],
  "items": [ { "id": string, "placement_tip": string, "utility_note": string, "why": string } ]
}`;

export function buildAnalysisUserPrompt(args: {
  lang: Lang;
  space: Space;
  mood: Mood;
  budgetIdx: number;
}): string {
  const { lang, space, mood, budgetIdx } = args;
  const budget = BUDGET_VALUES[lang][budgetIdx];
  const budgetLabel = BUDGET_LABELS[lang][budgetIdx];
  const pool = buildPoolSummary(lang, space, budgetIdx, mood);
  const lines = [
    "[User request]",
    `- lang: ${lang}`,
    `- space focus: ${space} — ${SPACE_LABEL[lang][space]}`,
    `- mood: ${mood} — ${MOOD_LABEL[lang][mood]}`,
    `- budget: ${budgetLabel} (${formatMoney(lang, budget)}) — total of selected items must NOT exceed this`,
    `- output language: ${lang === "ko" ? "Korean" : "English"}`,
    "",
    "[Curated catalog — pick item ids ONLY from this list]",
    pool,
    "",
    "Return the JSON object now. Remember: 4-6 items (or the best 2-4 if budget is very tight), total price <= budget, and every text value in the output language.",
  ];
  return lines.join("\n");
}

/** Gemini responseSchema (OpenAPI subset) */
export const ANALYSIS_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
    existing: { type: "ARRAY", items: { type: "STRING" } },
    problems: { type: "ARRAY", items: { type: "STRING" } },
    strategy: { type: "ARRAY", items: { type: "STRING" } },
    items: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING" },
          placement_tip: { type: "STRING" },
          utility_note: { type: "STRING" },
          why: { type: "STRING" },
        },
        required: ["id", "placement_tip", "utility_note", "why"],
      },
    },
  },
  required: ["summary", "existing", "problems", "strategy", "items"],
} as const;

/* ────────────────────────────────────────────────────────────
 * Step 2 · 이미지 편집 프롬프트
 * ──────────────────────────────────────────────────────────── */

const MOOD_STYLE_PROMPT: Record<Lang, Record<Mood, string>> = {
  ko: {
    warm: "웜톤 감성 — 크림·베이지·우드 소재, 따뜻한 2700K 간접조명, 포근하고 아늑한 분위기",
    minimal: "미니멀 화이트·우드 — 화이트·아이보리·라이트 우드, 깔끔하게 정돈된 표면, 불필요한 색 최소화",
    desk: "데스크·게이밍 무드 — 모니터 라이트바, RGB/간접 무드 조명, 차콜 데스크매트, 게이밍 데스크 분위기",
  },
  en: {
    warm: "warm tone — cream, beige and wood materials, cosy 2700K accent lighting, soft and inviting",
    minimal: "minimal white & wood — white, ivory and light wood, tidy uncluttered surfaces, minimal colour",
    desk: "desk & gaming mood — monitor light bar, RGB/ambient accent lighting, charcoal desk mat, gaming desk vibe",
  },
};

export interface EditPromptItem {
  name: string;
  placementTip: string;
  /**
   * 멀티 레퍼런스 모드에서 이 아이템의 실제 제품 사진이 몇 번째 첨부 이미지인지
   * (이미지 1 = 방 사진, 그래서 첫 레퍼런스는 2). 없거나 null이면 레퍼런스 사진 없음.
   */
  refNumber?: number | null;
}

export function buildEditPrompt(args: {
  lang: Lang;
  space: Space;
  mood: Mood;
  budgetLabel: string;
  summary: string;
  items: EditPromptItem[];
}): string {
  const { lang, space, mood, budgetLabel, summary, items } = args;
  const subject =
    space === "desk"
      ? lang === "ko"
        ? "실제 컴퓨터 책상 사진"
        : "a real photo of a computer desk setup"
      : lang === "ko"
        ? "실제 원룸 자취방 사진"
        : "a real photo of a studio room";

  const referenceItems = items.filter(
    (item): item is EditPromptItem & { refNumber: number } =>
      typeof item.refNumber === "number",
  );
  const hasReferences = referenceItems.length > 0;

  const changes = items
    .map((item, index) => {
      const tag =
        hasReferences && typeof item.refNumber === "number"
          ? `[${lang === "ko" ? "이미지" : "Image"} ${item.refNumber}] `
          : "";
      return `${index + 1}. ${tag}${item.name}${item.placementTip ? ` — ${item.placementTip}` : ""}`;
    })
    .join("\n");

  // 멀티 레퍼런스 섹션 (실제 제품 사진이 첨부된 경우에만)
  const referenceBlockKo = hasReferences
    ? `
[첨부 이미지 구성 — 멀티 레퍼런스 합성]
- 이미지 1: 유저의 실제 방 사진("Before"). 아래 [절대 유지할 것] 규칙은 이미지 1에만 적용합니다.
- 레퍼런스 이미지 ${referenceItems[0].refNumber}..${referenceItems[referenceItems.length - 1].refNumber}: After 사진에 놓을 추천 상품의 실제 제품 사진입니다. 제품의 형태·색상·소재·비율은 이 사진을 정확히 따르세요.

[레퍼런스 이미지별 배치 지시]
${referenceItems
        .map(
          (item) =>
            `- 이미지 ${item.refNumber} = ${item.name}${item.placementTip ? ` → ${item.placementTip}에 배치` : "을 방에 배치"}`,
        )
        .join("\n")}

[레퍼런스 사용 규칙]
- 레퍼런스 이미지에서는 제품 자체만 참고합니다. 레퍼런스 사진의 배경·가구·사람·손·글자·로고·가격표는 무시하고 방 사진에 복사하지 마세요.
- 각 제품을 방 사진의 조명·원근·크기에 맞춰 자연스럽게 합성하고, 실제로 그 자리에 있었던 것처럼 그림자와 반사를 표현하세요.
- 레퍼런스 이미지가 없는 아이템은 상품명과 배치 팁에 맞는 일반적인 형태로 배치하세요.
`
    : "";

  const referenceBlockEn = hasReferences
    ? `
[Attached images — multi-reference composite]
- Image 1: the user's real room photo ("Before"). The [MUST keep identical] rules below apply to Image 1 only.
- Reference Images ${referenceItems[0].refNumber}..${referenceItems[referenceItems.length - 1].refNumber}: actual product photos of the recommended items to place. Match each product's shape, colour, material and proportions exactly to its reference photo.

[Per-reference placement]
${referenceItems
        .map(
          (item) =>
            `- Image ${item.refNumber} = ${item.name}${item.placementTip ? ` → place at: ${item.placementTip}` : " → place in the room"}`,
        )
        .join("\n")}

[Reference rules]
- Use each reference image ONLY for the product itself. Ignore and do not copy the reference photo's background, other furniture, people, hands, text, logos or price tags.
- Composite every product naturally with the room photo's lighting, perspective and scale, with realistic shadows and reflections as if it were actually there.
- Items without a reference image should be placed as a generic product matching their name and placement tip.
`
    : "";

  if (lang === "ko") {
    return `${hasReferences ? "첨부한 이미지 1(\"Before\" 사진)은" : "첨부한 \"Before\" 사진은"} ${subject}입니다. 이 사진을 아래 인테리어 계획에 맞게 사실적으로 편집해 "After" 사진을 만들어 주세요.${referenceBlockKo}
[절대 유지할 것 — 원본 사진(이미지 1)의 구조를 100% 동일하게]
- 카메라 구도·시점·화각·화면 비율(원본 사진의 프레임 그대로)
- 방의 벽·천장·바닥·문·창문·에어컨 등 고정 구조물의 위치, 크기, 모양
- 창문의 위치와 크기, 창문 밖으로 보이는 풍경, 빛이 들어오는 방향
- 방의 크기와 침대·책상·수납장 등 기존 가구의 위치
- ${space === "desk" ? "모니터·키보드·책상·선반 등 기존 장비의 위치와 형태" : "침대·책상·의자·냉장고 등 기존 큰 가구의 위치"}

[바꿀 것 — 아래 아이템을 실제로 배치하고 스타일링]
${changes}

[분위기] ${MOOD_STYLE_PROMPT.ko[mood]} · 예산 ${budgetLabel} 기준의 현실적인 구성.
[방 진단 요약] ${summary}
[정리] 바닥·책상 위의 잡화, 컵, 영수증, 옷, 케이블을 정돈하고 깔끔하게 정리. 전선은 보이지 않게 정리.
[조명] 기존 주광(천장등·창문 빛)은 유지하되, 위 아이템의 조명(무드등·라이트바·RGB 등)을 켜져 있는 상태로 표현.
[출력] 실제 사진처럼 자연스러운 조명·그림자·원근감으로 편집. 텍스트, 워터마크, 사람, 로고를 넣지 말 것. Before 사진과 동일한 화면 비율과 구도 유지.`;
  }

  return `${hasReferences ? "The attached Image 1 (\"Before\" photo) is" : "The attached \"Before\" photo is"} ${subject}. Edit it photorealistically into an "After" image that follows the interior plan below.${referenceBlockEn}
[MUST keep identical — 100% the same room structure (Image 1)]
- Camera framing, viewpoint, field of view and aspect ratio (the exact frame of the original photo)
- Fixed elements: walls, ceiling, floor, door, window position/size/shape, air conditioner, fixtures
- The view outside the window and the direction of daylight
- Room size and the positions of existing furniture (bed, desk, chair, shelf, fridge)
- ${space === "desk" ? "Existing monitor, keyboard, desk and shelf stay in the same place and shape" : "Existing large furniture stays in the same place"}

[Change — actually place and style these items]
${changes}

[Mood] ${MOOD_STYLE_PROMPT.en[mood]} · realistic setup for the ${budgetLabel} budget tier.
[Room diagnosis] ${summary}
[Declutter] Tidy away cups, receipts, loose papers, clothes and visible cables; hide cables neatly.
[Lighting] Keep the original daylight/ceiling light, and show the new lamps/light bar/RGB switched on.
[Output] Photorealistic lighting, shadows and perspective. No text, no watermarks, no people, no logos. Keep the same aspect ratio and framing as the Before photo.`;
}
