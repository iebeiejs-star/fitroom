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
A. Read the photo carefully FIRST, before choosing anything. List what furniture/objects already exist (3-5) and the top visible problems (3-5): clutter, exposed cables, cold or single light source, bare walls, mismatched colours, lack of storage, messy bedding or desktop, etc. Also identify every door and walking path visible in THIS photo — the room door, wardrobe/closet/cabinet/fridge doors, windows (including their opening/swing space), doorways, door swing zones and walkways — and treat them as strictly off-limits. Be concrete and refer to what is actually visible in THIS photo.
B. Pick 4 to 8 item IDs from the catalog that best solve those problems for the chosen space and mood. Rules:
   - Use ONLY ids that appear in the provided catalog. Never invent or modify an id.
   - DOOR & WALKWAY RULE (highest priority): NEVER choose a placement that puts any furniture, storage cabinet, trolley, shelf, box or other item in front of a door, doorway, door swing path, window opening space, or walking lane. Doors must stay completely clear and unobstructed and walkways must remain passable. If an item would block a door or path in its natural spot, place it beside/away from the door or path, or choose a different item.
   - KEEP EXISTING DEVICES RULE: The user's existing electronics and furniture (PC case/tower, monitors, speakers, keyboard, mouse, chair, desk, fridge, bed, etc.) stay intact in their original design and position unless a matching replacement item is explicitly selected from the catalog. Speakers and devices are NOT clutter — never plan to remove, hide or swap them.
   - Budget utilisation: The sum of the chosen items' prices MUST be <= the budget, and the 4-8 chosen items should total about 75-95% of the chosen budget tier — a full, balanced makeover, not a cheap token selection. Do NOT drastically underspend (for example, never return only ~30% of the budget — such as 90,000 won for a 300,000 won tier — when suitable catalog items exist). Cover the room evenly across categories: a core furniture/storage piece, lighting, storage/organisation, and desk/fabric/soft items (for desk space: desk gear, lighting, mat/fabric, organisation).
   - HIGH-BUDGET CORE FURNITURE RULE: For the 300,000 KRW / $250 and 500,000 KRW / $500 tiers (30만/50만 원), do NOT pick only small accessories or cheap lights. You MUST include 1-3 higher-priced core furniture/storage pieces first — such as a drawer unit, desk, shelving unit, chair, large rug or bedding set — and build the rest of the list around them so the total reaches 75-95% of the budget (for 500,000 KRW aim for 375,000-475,000 KRW; for $500 aim for $375-$475). If one core piece still leaves the total too low, add another fitting core piece while staying <= budget.
   - Only if the catalog genuinely cannot reach 75% within budget, get as close as possible with the best 2-8 items while staying <= budget.
   - Prefer items tagged for the same space and mood, but use judgement: the set should feel coherent (e.g. lighting + storage + fabric/surface, or desk gear for desk space).
   - If the catalog genuinely has fewer than 4 suitable items within this budget, pick the best 2-4.
C. For each chosen item write:
   - placement_tip: exactly where to put it in THIS photo, referencing visible landmarks (e.g. "on the floor beside the bed under the window", "to the right of the monitor on the desk"). It MUST be a spot that keeps every door, doorway, door swing path, window opening and walking lane completely clear — say explicitly what it sits beside or away from, never "in front of the door". Never place an item on top of, or instead of, an existing electronic device or piece of furniture that is not being replaced.
   - utility_note: the practical benefit for this room (storage, light quality, cable hiding, comfort, ...).
   - why: one sentence on which visible problem it solves.
D. strategy: 3 to 4 short, ordered, actionable steps for rearranging/styling THIS room within the budget. Every step must respect doors and walkways and keep existing electronics/furniture intact.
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
  const targetLow = budget * 0.75;
  const targetHigh = budget * 0.95;
  const highBudget = budgetIdx >= 1;
  const lines = [
    "[User request]",
    `- lang: ${lang}`,
    `- space focus: ${space} — ${SPACE_LABEL[lang][space]}`,
    `- mood: ${mood} — ${MOOD_LABEL[lang][mood]}`,
    `- budget: ${budgetLabel} (${formatMoney(lang, budget)}) — total of selected items must NOT exceed this, and MUST use about 75-95% of it (${formatMoney(lang, targetLow)}-${formatMoney(lang, targetHigh)})`,
    `- output language: ${lang === "ko" ? "Korean" : "English"}`,
    "",
    ...(highBudget
      ? [
          "[High-budget rule]",
          "This is a 30만/50만 원 ($250/$500) tier. Include 1-3 higher-priced core furniture/storage pieces FIRST (drawer unit, desk, shelving unit, chair, large rug, bedding set, etc.), not only small accessories or cheap lights. Then add supporting items without exceeding the budget, so the total lands in the 75-95% range.",
          "",
        ]
      : []),
    "[Curated catalog — pick item ids ONLY from this list]",
    pool,
    "",
    "Return the JSON object now. Remember: 4-8 items (or the best 2-4 if budget is very tight) totalling about 75-95% of the budget and never above it, high-budget tiers must lead with 1-3 core furniture/storage pieces, balanced across categories, every placement_tip away from doors/doorways/door swing paths/walkways, existing electronics/furniture kept intact, and every text value in the output language.",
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
[최우선 규칙 — 어떤 경우에도 절대 위반 금지]
- 문·동선: 문, 출입구, 문이 열리는 경로, 보행 동선 앞에는 어떤 가구·트롤리·선반·박스도 절대 배치하지 마세요. 문은 완전히 비워 두고 장애물이 없어야 합니다.
- 기존 기기 보존: 아래 [바꿀 것] 목록에 일치하는 교체 아이템이 명시적으로 있는 경우가 아니면, 유저의 기존 전자기기와 가구(PC 본체/타워, 모니터, 스피커, 키보드, 마우스, 의자, 책상)를 원래 디자인과 위치 그대로 유지하세요. 진짜 어수선한 물건/쓰레기(박스, 병, 느슨한 케이블)만 치우고, 스피커는 절대 지우지 말고 PC 본체를 바꾸지 마세요.
- 새로 추가·배치하는 것은 아래 [바꿀 것] 목록의 추천 아이템뿐입니다. 목록에 없는 가구·전자기기를 만들어 내거나, 기존 기기를 다른 모델로 바꾸거나, 추천 목록에 없는 기존 가구를 옮기지 마세요.

[절대 유지할 것 — 원본 사진(이미지 1)의 구조를 100% 동일하게]
- 카메라 구도·시점·화각·화면 비율(원본 사진의 프레임 그대로)
- 방의 벽·천장·바닥·문·창문·에어컨 등 고정 구조물의 위치, 크기, 모양
- 창문의 위치와 크기, 창문 밖으로 보이는 풍경, 빛이 들어오는 방향
- 방의 크기와 기존 가구·전자기기의 위치와 디자인(침대, 책상, 의자, 수납장, 냉장고, PC 본체/타워, 스피커, 모니터)
- ${space === "desk" ? "모니터·PC 본체/타워·스피커·키보드·마우스·책상·선반·의자 등 기존 장비의 위치와 형태(디자인 변경 금지)" : "침대·책상·의자·냉장고·수납장·PC 본체/타워·스피커 등 기존 가구와 전자기기의 위치와 디자인(디자인 변경 금지)"}

[바꿀 것 — 아래 아이템을 실제로 배치하고 스타일링]
${changes}

[분위기] ${MOOD_STYLE_PROMPT.ko[mood]} · 예산 ${budgetLabel} 기준의 현실적인 구성.
[방 진단 요약] ${summary}
[정리] 바닥·책상 위의 진짜 잡화(박스, 병, 컵, 영수증, 옷)와 느슨한 케이블만 정리. 스피커·PC 본체·모니터·키보드·마우스·의자·책상 등 기존 전자기기와 가구는 절대 치우거나 바꾸지 말 것. 케이블은 보이지 않게 정리하되 연결된 기기는 건드리지 마세요.
[조명] 기존 주광(천장등·창문 빛)은 유지하되, 위 아이템의 조명(무드등·라이트바·RGB 등)을 켜져 있는 상태로 표현.
[출력] 실제 사진처럼 자연스러운 조명·그림자·원근감으로 편집. 텍스트, 워터마크, 사람, 로고를 넣지 말 것. Before 사진과 동일한 화면 비율과 구도 유지.`;
  }

  return `${hasReferences ? "The attached Image 1 (\"Before\" photo) is" : "The attached \"Before\" photo is"} ${subject}. Edit it photorealistically into an "After" image that follows the interior plan below.${referenceBlockEn}
[TOP PRIORITY RULES — NEVER VIOLATE]
- Doors & walkways: NEVER place any furniture, trolley, shelf, or box in front of a door, doorway, door swing path, or walking lane. Keep doors completely clear and unobstructed.
- Keep existing devices: Keep the user's existing electronics and furniture (PC case/tower, monitors, speakers, keyboard, mouse, chair, desk) intact in their original design and position unless a matching replacement item is explicitly listed below. Only remove genuine clutter/trash (boxes, bottles, loose cables), NEVER delete speakers or alter the PC case.
- Only add or place the recommended items listed in [Change] below. Never invent furniture or electronics that are not listed, never replace an existing device with a different model, and never move existing furniture that is not listed.

[MUST keep identical — 100% the same room structure (Image 1)]
- Camera framing, viewpoint, field of view and aspect ratio (the exact frame of the original photo)
- Fixed elements: walls, ceiling, floor, door, window position/size/shape, air conditioner, fixtures
- The view outside the window and the direction of daylight
- Room size and the positions and designs of existing furniture and electronics (bed, desk, chair, shelf, fridge, PC case/tower, speakers, monitors)
- ${space === "desk" ? "Existing monitor, PC case/tower, speakers, keyboard, mouse, desk, shelf and chair stay in the same place and shape (no redesign)" : "Existing large furniture and electronics stay in the same place and shape (no redesign)"}

[Change — actually place and style these items]
${changes}

[Mood] ${MOOD_STYLE_PROMPT.en[mood]} · realistic setup for the ${budgetLabel} budget tier.
[Room diagnosis] ${summary}
[Declutter] Only tidy away genuine clutter — boxes, bottles, cups, receipts, loose papers, clothes — and loose cables; hide cables neatly. NEVER remove or alter speakers, the PC case, monitors, keyboard, mouse, or any existing electronics/furniture.
[Lighting] Keep the original daylight/ceiling light, and show the new lamps/light bar/RGB switched on.
[Output] Photorealistic lighting, shadows and perspective. No text, no watermarks, no people, no logos. Keep the same aspect ratio and framing as the Before photo.`;
}
