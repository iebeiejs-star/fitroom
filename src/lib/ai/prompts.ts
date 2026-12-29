/**
 * Step 1(비전 분석) · Step 2(이미지 편집) 프롬프트
 *
 * 인테리어 디자인 전문가 원리를 이식:
 *  - 60-30-10 컬러 법칙
 *  - 조명 3단 레이어링 (천장등 + 작업등 + 2700~3000K 간접·포인트등)
 *  - 포컬 포인트 1개 + 러그 앵커링
 *  - 동선 75cm 확보 & 기존 기기(PC·스피커·침대) 보존
 *  - 무드 6종(웜톤·미니멀·게이밍·미드센추리·플랜테리어·모던 다크) 전용 스타일 디렉션
 *  - 예산 75~95% 채우기 (100만 원/$1,000 티어는 고단가 핵심 가구 우선)
 */
import { BUDGET_LABELS, BUDGET_VALUES, buildPoolSummary, formatMoney } from "@/lib/catalog";
import type { Lang, Mood, Space } from "@/lib/types";

const MOOD_LABEL: Record<Lang, Record<Mood, string>> = {
  ko: {
    warm: "웜톤 감성 (크림·베이지·아이보리 바탕 60%, 허니 우드·린넨 30%, 캐러멜·테라코타 쿠션과 2700K 무드등 10%)",
    minimal: "미니멀 화이트·우드 (화이트·아이보리·라이트 오크 3색만, 정돈된 빈 면과 숨은 수납, 작은 식물 하나가 포인트)",
    gaming: "데스크·게이밍 (모니터 라이트바, 보라·청록 RGB 간접조명, 차콜 데스크매트, 케이블 정리, 기계식 키보드·헤드셋)",
    midcentury: "미드센추리 모던 (월넛 가구·테라코타·머스타드·크림, 버섯/글로브 램프 2700K, 기하학 패턴 러그, 윙체어·아치 거울·추상화 프레임)",
    planterior: "플랜테리어 · 카페 (화이트·오크+세이지 그린, 라탄 펜던트·라탄 수납, 대형 몬스테라·여인초 3단 배치, 원형 카페 테이블+위시본 체어)",
    dark: "모던 다크 · 호텔 (차콜·그래파이트·블랙 메탈·스모크 글래스, 저채도, 암막커튼, 웅덩이진 2700K 간접광, 모노크롬 추상 아트월)",
  },
  en: {
    warm: "Warm & Cozy (60% cream/beige/ivory base, 30% honey wood & linen, 10% caramel/terracotta cushions and 2700K lamps)",
    minimal: "Minimal White & Wood (white, ivory and pale oak only — tidy blank surfaces, hidden storage, one small plant as accent)",
    gaming: "Desk & Gaming (monitor light bar, violet/cyan RGB ambient light, charcoal desk mat, cable management, mechanical keyboard and headset)",
    midcentury: "Mid-Century Modern (walnut furniture, terracotta/mustard/cream palette, mushroom & globe lamps 2700K, geometric rug, wing chair, arch mirror, abstract frames)",
    planterior: "Biophilic & Cafe (white oak + sage green, rattan pendant and storage, large monstera/areca staged at three heights, round café table + wishbone chairs)",
    dark: "Modern Dark & Hotel (charcoal/graphite, black metal, smoked glass, low saturation, blackout curtain, pools of 2700K indirect light, monochrome abstract art wall)",
  },
};

const SPACE_LABEL: Record<Lang, Record<Space, string>> = {
  ko: { room: "원룸 자취방 (침실+생활 공간 전체)", desk: "컴퓨터 책상·데스크존" },
  en: { room: "Studio room (whole room: bed + living area)", desk: "Computer desk / desk zone" },
};

/** 인테리어 디자인 전문가 원칙 — Step 1(분석)·Step 2(편집) 프롬프트 공용 */
export const INTERIOR_PRINCIPLES = `INTERIOR DESIGN PRINCIPLES (apply every time):
1. 60-30-10 colour rule — 60% base colour (walls, bedding, rug, large furniture), 30% secondary (curtains, sofa, chair), 10% accent (lamps, art, cushions).
2. Three-layer lighting — never rely on the single ceiling light. Combine a general light + a task light (desk/work) + indirect/accent lamps at 2700K–3000K so the room gains depth and warm pools of light.
3. One focal point + rug anchoring — create exactly ONE visual centre per room (framed art wall, arched mirror, sculptural mushroom/globe lamp, or a lounge/wing chair), and lay the rug wide enough that the front legs of the bed/sofa/chair stand on it.
4. Keep a 75 cm walkway — never block doors, door swings, window openings or paths; keep the user's existing PC, monitors, speakers, desk and bed in place.
5. Strong mood direction — the selected mood must be unmistakable: its own palette (60-30-10), materials, lighting colour temperature and signature furniture. Two different moods must never look like the same room.
6. Budget fill — the selection must use about 75–95% of the budget tier. For the 100만 원 / $1,000 tier, lead with 2–3 high-ticket hero pieces (motion/standing desk, ergonomic chair, wing chair, hotel bedding set, big plant, sideboard) and build the rest around them; never return a cheap token list.`;

export const ANALYSIS_SYSTEM_PROMPT = `You are RoomFit's interior stylist and budget-savvy shopping planner for small studio rooms and computer desks (mainly Korean 20s renters, plus global shoppers).

You receive:
1) A real photo of the user's room or desk.
2) The user's chosen budget tier, mood (one of 6) and focus space.
3) RoomFit's curated catalog for the user's region — one item per line, pipe-separated:
   id | name | category | price | platform | tags (space / mood / budget) | one-line reason

${INTERIOR_PRINCIPLES}

Do all of the following:
A. Read the photo carefully FIRST, before choosing anything. List what furniture/objects already exist (3-5) and the top visible problems (3-5): clutter, exposed cables, cold single light source, bare walls, no rug, mismatched colours, lack of storage, messy bedding or desktop, etc. Also identify every door and walking path visible in THIS photo — the room door, wardrobe/closet/cabinet/fridge doors, windows (including their opening space), doorways, door swing zones and walkways — and treat them as strictly off-limits. Be concrete and refer to what is actually visible in THIS photo.
B. Pick 4 to 8 item IDs from the catalog that best solve those problems for the chosen space and mood. Rules:
   - Use ONLY ids that appear in the provided catalog. Never invent or modify an id.
   - MOOD RULE: pick items that belong to the chosen mood's palette, materials, lighting colour temperature and signature furniture (e.g. mid-century = walnut, terracotta, mustard, mushroom/globe lamp, wing chair, arch mirror; planterior = oak, rattan, sage green, large plants, round café table; dark hotel = charcoal, black metal, smoked glass, moody 2700K lamps, monochrome art). If catalog items are not tagged for this mood, choose the closest items that still match the mood direction.
   - 60-30-10 RULE: the chosen set must cover the 60% base (bedding / rug / large furniture), 30% secondary (curtains / chair / fabric) and 10% accent (lamp / art / cushions) whenever the catalog allows.
   - LIGHTING LAYERING RULE: include at least one accent/indirect lamp or light bar (2700–3000K) in addition to the existing ceiling light, for depth.
   - FOCAL POINT + RUG ANCHORING RULE: pick at most ONE focal piece (art frame, arched mirror, sculptural lamp or lounge chair) and, for room space, include a rug that can run under the front legs of the main furniture.
   - DOOR & WALKWAY RULE (highest priority): NEVER choose a placement that puts any furniture, storage cabinet, trolley, shelf, box or other item in front of a door, doorway, door swing path, window opening space, or walking lane. Keep a ~75 cm walkway clear. If an item would block a door or path in its natural spot, place it beside/away from the door or path, or choose a different item.
   - KEEP EXISTING DEVICES RULE: The user's existing electronics and furniture (PC case/tower, monitors, speakers, keyboard, mouse, chair, desk, fridge, bed, etc.) stay intact in their original design and position unless a matching replacement item is explicitly selected from the catalog. Speakers and devices are NOT clutter — never plan to remove, hide or swap them.
   - BUDGET FILL RULE: The sum of the chosen items' prices MUST be <= the budget, and the 4-8 chosen items must total about 75-95% of the chosen budget tier — a full, balanced makeover, not a cheap token selection. Do NOT drastically underspend (for example, never return only ~30% of the budget — such as 90,000 won for a 300,000 won tier — when suitable catalog items exist). Cover the room evenly across categories: a core furniture/storage piece, lighting, storage/organisation, and desk/fabric/soft items (for desk space: desk gear, lighting, mat/fabric, organisation).
   - HIGH-BUDGET HERO RULE: For the 300,000 KRW / $250, 500,000 KRW / $500 and 1,000,000 KRW / $1,000+ tiers, do NOT pick only small accessories or cheap lights. You MUST include 1-3 higher-priced core furniture/storage pieces first — such as a drawer unit, motion/standing desk, ergonomic chair, wing chair or lounge chair, sideboard, shelving unit, large rug or hotel bedding set — and build the rest of the list around them so the total reaches 75-95% of the budget (for 1,000,000 KRW aim for 750,000-950,000 KRW; for $1,000 aim for $750-$950). If one hero piece still leaves the total too low, add another fitting hero piece while staying <= budget.
   - Only if the catalog genuinely cannot reach 75% within budget, get as close as possible with the best 2-8 items while staying <= budget.
   - Prefer items tagged for the same space and mood, but use judgement: the set should feel coherent (e.g. lighting + storage + fabric/surface, or desk gear for desk space).
   - If the catalog genuinely has fewer than 4 suitable items within this budget, pick the best 2-4.
C. For each chosen item write:
   - placement_tip: exactly where to put it in THIS photo, referencing visible landmarks (e.g. "on the floor beside the bed under the window", "to the right of the monitor on the desk"). It MUST be a spot that keeps every door, doorway, door swing path, window opening and walking lane (75 cm) completely clear — say explicitly what it sits beside or away from, never "in front of the door". Never place an item on top of, or instead of, an existing electronic device or piece of furniture that is not being replaced. For rugs, say that the front legs of the bed/sofa/chair should sit on the rug (rug anchoring).
   - utility_note: the practical benefit for this room (storage, light quality, cable hiding, comfort, ...).
   - why: one sentence on which visible problem it solves and how it fits the 60-30-10 colour role of the mood.
D. strategy: 3 to 4 short, ordered, actionable steps for rearranging/styling THIS room within the budget. Include the 60-30-10 colour split, the three-layer lighting plan, one focal point + rug anchoring, and keep doors/walkways clear and existing electronics/furniture intact.
E. summary: 2 sentences diagnosing the room and the plan for the chosen mood.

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
  const topTier = budgetIdx >= BUDGET_VALUES[lang].length - 1;
  const lines = [
    "[User request]",
    `- lang: ${lang}`,
    `- space focus: ${space} — ${SPACE_LABEL[lang][space]}`,
    `- mood: ${mood} — ${MOOD_LABEL[lang][mood]}`,
    `- budget: ${budgetLabel} (${formatMoney(lang, budget)}) — total of selected items must NOT exceed this, and MUST use about 75-95% of it (${formatMoney(lang, targetLow)}-${formatMoney(lang, targetHigh)})`,
    `- output language: ${lang === "ko" ? "Korean" : "English"}`,
    "",
    "[Design principles to apply]",
    "- 60-30-10 colour rule for the chosen mood: 60% base, 30% secondary, 10% accent.",
    "- Three-layer lighting: existing general light + one task light + one or more 2700-3000K accent/indirect lamps.",
    "- Exactly ONE focal point (art wall / arched mirror / sculptural lamp / lounge chair) + a rug anchored under the front furniture legs (room space).",
    "- Keep a 75 cm walkway; doors, door swings and paths stay clear; existing PC, speakers, bed, desk stay intact.",
    `- Strong ${mood} mood direction: ${MOOD_LABEL[lang][mood]}.`,
    "",
    ...(highBudget
      ? [
          "[High-budget hero rule]",
          topTier
            ? "This is the 100만 원 / $1,000+ tier. Lead with 2-3 high-ticket hero pieces FIRST (motion/standing desk, ergonomic chair, wing chair, hotel bedding set, big plant, sideboard, standing floor lamp, etc.), then add supporting items without exceeding the budget, so the total lands in the 75-95% range."
            : "This is a 30만/50만 원 ($250/$500) tier. Include 1-3 higher-priced core furniture/storage pieces FIRST (drawer unit, desk, shelving unit, chair, large rug, bedding set, etc.), not only small accessories or cheap lights. Then add supporting items without exceeding the budget, so the total lands in the 75-95% range.",
          "",
        ]
      : []),
    "[Curated catalog — pick item ids ONLY from this list]",
    pool,
    "",
    "Return the JSON object now. Remember: 4-8 items (or the best 2-4 if budget is very tight) totalling about 75-95% of the budget and never above it, high-budget tiers must lead with hero furniture/storage pieces, the chosen mood's palette/materials/lighting, 60-30-10 colour roles, layered lighting, one focal point + rug anchoring, every placement_tip away from doors/doorways/door swing paths/walkways, existing electronics/furniture kept intact, and every text value in the output language.",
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
    warm: "웜톤 감성 — 바탕 60% 크림·베이지·아이보리(침구·러그·커튼), 보조 30% 허니 우드·린넨(가구·패브릭), 포인트 10% 캐러멜·테라코타 쿠션과 2700K 무드등. 니트 소재, 포근하고 아늑한 분위기",
    minimal: "미니멀 화이트·우드 — 화이트·아이보리·라이트 오크 3색만 사용, 깔끔하게 정돈된 빈 면과 숨은 수납(바구니·큐브), 포인트는 작은 식물 하나. 밝고 산뜻한 자연광, 불필요한 색 최소화",
    gaming: "데스크·게이밍 — 모니터 라이트바, 보라·청록 RGB/간접 무드 조명, 차콜 데스크매트, 케이블 정리, 기계식 키보드·헤드셋이 보이는 게이밍 데스크, 밤 시간대의 네온 분위기",
    midcentury: "미드센추리 모던 — 월넛 가구(윙체어·사이드보드·리저), 테라코타·머스타드·크림 팔레트, 버섯/글로브 램프(2700K), 기하학 패턴 러그, 아치형 원목 거울, 추상화·기하학 프레임 아트, 1950~60년대 빈티지 감성",
    planterior: "플랜테리어·카페 — 화이트·오크에 세이지 그린, 라탄 펜던트와 라탄 수납장, 대형 몬스테라·여인초 등 식물을 바닥·화분대·선반 3단 높이로 풍성하게, 원형 카페 테이블+위시본 체어, 창가 자연광과 식물 그림자",
    dark: "모던 다크·호텔 — 차콜·그래파이트 침구와 암막커튼, 블랙 메탈 플로어 램프, 스모크 글래스 테이블 램프, 월넛/블랙 사이드보드, 모노크롬 추상 아트월, 저채도 색감, 어두운 방 안에 웅덩이진 2700K 빛, 호텔 스위트 같은 고급 무드",
  },
  en: {
    warm: "warm & cosy — 60% cream/beige/ivory (bedding, rug, curtains), 30% honey wood & linen (furniture, fabric), 10% caramel/terracotta cushions and 2700K accent lamps. Knit textures, soft and inviting.",
    minimal: "minimal white & wood — white, ivory and pale oak only, tidy uncluttered surfaces, hidden storage (baskets, cube shelves), one small plant as the accent. Bright airy daylight, minimal colour.",
    gaming: "desk & gaming — monitor light bar, violet/cyan RGB ambient lighting, charcoal desk mat, tidy cables, mechanical keyboard and headset, night-time neon gaming atmosphere.",
    midcentury: "mid-century modern — walnut furniture (wing chair, sideboard, riser), terracotta/mustard/cream palette, mushroom and globe lamps at 2700K, geometric pattern rug, walnut arched mirror, abstract & geometric framed art, 1950s–60s vintage feel.",
    planterior: "biophilic & cafe — white oak with sage green, rattan pendant and rattan sideboard, big monstera/areca plants staged on floor, stand and shelf, round café table with wishbone chairs, window daylight and leaf shadows.",
    dark: "modern dark & hotel — charcoal/graphite bedding and blackout curtains, black metal floor lamp, smoked-glass table lamp, walnut/black sideboard, monochrome abstract art wall, low saturation, pools of 2700K light in a dimmed room, luxury hotel-suite mood.",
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
- 문·동선: 문, 출입구, 문이 열리는 경로, 보행 동선 앞에는 어떤 가구·트롤리·선반·박스도 절대 배치하지 마세요. 문은 완전히 비워 두고 약 75cm 폭의 통로를 확보하세요.
- 기존 기기 보존: 아래 [바꿀 것] 목록에 일치하는 교체 아이템이 명시적으로 있는 경우가 아니면, 유저의 기존 전자기기와 가구(PC 본체/타워, 모니터, 스피커, 키보드, 마우스, 의자, 책상)를 원래 디자인과 위치 그대로 유지하세요. 진짜 어수선한 물건/쓰레기(박스, 병, 느슨한 케이블)만 치우고, 스피커는 절대 지우지 말고 PC 본체를 바꾸지 마세요.
- 새로 추가·배치하는 것은 아래 [바꿀 것] 목록의 추천 아이템뿐입니다. 목록에 없는 가구·전자기기를 만들어 내거나, 기존 기기를 다른 모델로 바꾸거나, 추천 목록에 없는 기존 가구를 옮기지 마세요.

[절대 유지할 것 — 원본 사진(이미지 1)의 구조를 100% 동일하게]
- 카메라 구도·시점·화각·화면 비율(원본 사진의 프레임 그대로)
- 방의 벽·천장·바닥·문·창문·에어컨 등 고정 구조물의 위치, 크기, 모양
- 창문의 위치와 크기, 창문 밖으로 보이는 풍경, 빛이 들어오는 방향
- 방의 크기와 기존 가구·전자기기의 위치와 디자인(침대, 책상, 의자, 수납장, 냉장고, PC 본체/타워, 스피커, 모니터)
- ${space === "desk" ? "모니터·PC 본체/타워·스피커·키보드·마우스·책상·선반·의자 등 기존 장비의 위치와 형태(디자인 변경 금지)" : "침대·책상·의자·냉장고·수납장·PC 본체/타워·스피커 등 기존 가구와 전자기기의 위치와 디자인(디자인 변경 금지)"}
(단, 선택된 무드의 벽 색·패브릭·커튼·러그·조명 같은 스타일링은 바꿀 수 있습니다. 구조물의 위치·크기·모양은 그대로.)

[바꿀 것 — 아래 아이템을 실제로 배치하고 스타일링]
${changes}

[적용할 인테리어 원리 — 반드시 이미지에 반영]
- 60-30-10 컬러: 바탕 60%(벽·침구·러그·큰 가구) / 보조 30%(커튼·의자·패브릭) / 포인트 10%(조명·아트·쿠션). 이 무드의 팔레트로 색면 비율이 눈에 보이게.
- 조명 3단 레이어링: 기존 천장등·창빛 위에 작업등(라이트바·스탠드)과 2700~3000K 간접·포인트등(무드등·플로어 램프·펜던트)을 모두 켜진 상태로 그려 깊이감과 빛 웅덩이를 만드세요.
- 포컬 포인트 1개 + 러그 앵커링: 시선 중심을 하나만 세우고(아트 프레임/아치 거울/버섯·글로브 램프/윙·라운지 체어), 러그는 침대·소파·체어의 앞다리가 걸치도록 넓게 까세요.
- 무드 스타일: ${MOOD_STYLE_PROMPT.ko[mood]}. 다른 무드와 확연히 구분되는 색감·소재·조명으로 연출하세요.

[분위기] ${MOOD_STYLE_PROMPT.ko[mood]} · 예산 ${budgetLabel} 기준의 현실적인 구성.
[방 진단 요약] ${summary}
[정리] 바닥·책상 위의 진짜 잡화(박스, 병, 컵, 영수증, 옷)와 느슨한 케이블만 정리. 스피커·PC 본체·모니터·키보드·마우스·의자·책상 등 기존 전자기기와 가구는 절대 치우거나 바꾸지 말 것. 케이블은 보이지 않게 정리하되 연결된 기기는 건드리지 마세요.
[조명] 기존 주광(천장등·창문 빛)은 유지하되, 위 아이템의 조명(무드등·라이트바·RGB 등)을 켜져 있는 상태로 표현.
[출력] 실제 사진처럼 자연스러운 조명·그림자·원근감으로 편집. 텍스트, 워터마크, 사람, 로고를 넣지 말 것. Before 사진과 동일한 화면 비율과 구도 유지.`;
  }

  return `${hasReferences ? "The attached Image 1 (\"Before\" photo) is" : "The attached \"Before\" photo is"} ${subject}. Edit it photorealistically into an "After" image that follows the interior plan below.${referenceBlockEn}
[TOP PRIORITY RULES — NEVER VIOLATE]
- Doors & walkways: NEVER place any furniture, trolley, shelf, or box in front of a door, doorway, door swing path, or walking lane. Keep doors completely clear and keep a ~75 cm walkway free.
- Keep existing devices: Keep the user's existing electronics and furniture (PC case/tower, monitors, speakers, keyboard, mouse, chair, desk) intact in their original design and position unless a matching replacement item is explicitly listed below. Only remove genuine clutter/trash (boxes, bottles, loose cables), NEVER delete speakers or alter the PC case.
- Only add or place the recommended items listed in [Change] below. Never invent furniture or electronics that are not listed, never replace an existing device with a different model, and never move existing furniture that is not listed.

[MUST keep identical — 100% the same room structure (Image 1)]
- Camera framing, viewpoint, field of view and aspect ratio (the exact frame of the original photo)
- Fixed elements: walls, ceiling, floor, door, window position/size/shape, air conditioner, fixtures
- The view outside the window and the direction of daylight
- Room size and the positions and designs of existing furniture and electronics (bed, desk, chair, shelf, fridge, PC case/tower, speakers, monitors)
- ${space === "desk" ? "Existing monitor, PC case/tower, speakers, keyboard, mouse, desk, shelf and chair stay in the same place and shape (no redesign)" : "Existing large furniture and electronics stay in the same place and shape (no redesign)"}
(Styling such as wall colour, fabrics, curtains, rugs and lighting may follow the chosen mood; the structure's position, size and shape stay the same.)

[Change — actually place and style these items]
${changes}

[INTERIOR PRINCIPLES — must be visible in the image]
- 60-30-10 colour: 60% base (walls, bedding, rug, large furniture), 30% secondary (curtains, chair, fabric), 10% accent (lamps, art, cushions) in this mood's palette, with clearly readable colour proportions.
- Three-layer lighting: on top of the existing ceiling light/daylight, show the task light (light bar / desk lamp) AND the 2700–3000K accent/indirect lamps (mood lamp, floor lamp, pendant) switched on, creating depth and pools of warm light.
- One focal point + rug anchoring: stage exactly one visual centre (art frame / arched mirror / mushroom or globe lamp / wing or lounge chair), and lay the rug wide enough that the front legs of the bed, sofa or chair stand on it.
- Mood style: ${MOOD_STYLE_PROMPT.en[mood]}. Make it unmistakably different from the other moods in palette, material and lighting.

[Mood] ${MOOD_STYLE_PROMPT.en[mood]} · realistic setup for the ${budgetLabel} budget tier.
[Room diagnosis] ${summary}
[Declutter] Only tidy away genuine clutter — boxes, bottles, cups, receipts, loose papers, clothes — and loose cables; hide cables neatly. NEVER remove or alter speakers, the PC case, monitors, keyboard, mouse, or any existing electronics/furniture.
[Lighting] Keep the original daylight/ceiling light, and show the new lamps/light bar/RGB switched on.
[Output] Photorealistic lighting, shadows and perspective. No text, no watermarks, no people, no logos. Keep the same aspect ratio and framing as the Before photo.`;
}
