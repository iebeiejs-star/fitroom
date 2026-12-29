/**
 * Step 1 결과(아이템 ID + 맞춤 팁)를 카탈로그와 합치고,
 * 예산·개수 규칙(4~8개 / 예산 이내 / 고예산대 보충)을 지키도록 보정합니다.
 */
import {
  BUDGET_VALUES,
  REGION_BY_LANG,
  getItemById,
  getItemsByRegion,
  getKit,
  kitToRecommendedItems,
  localizeCatalogItem,
  roundMoney,
} from "./catalog";
import type { CatalogItem, Lang, Mood, RecommendedItem, Space } from "./types";
import type { RawSelection } from "./ai/analyze";

const MAX_RECOMMENDATIONS = 8;

/** 고단가 핵심 가구로 우선 보충할 카테고리 */
const CORE_CATEGORIES = new Set([
  "furniture",
  "storage",
  "desk",
  "bedding",
  "rug",
  "lighting",
]);

function clean(value: unknown, max = 420): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** AI가 고른 ID 를 해당 언어·지역 카탈로그 아이템으로 변환 (없는 ID·중복 제거, 최대 8개) */
export function resolveRecommendations(
  selection: RawSelection[],
  lang: Lang,
): RecommendedItem[] {
  const region = REGION_BY_LANG[lang];
  const seen = new Set<string>();
  const out: RecommendedItem[] = [];

  for (const sel of selection) {
    if (!sel || typeof sel.id !== "string") continue;
    const id = sel.id.trim();
    if (!id || seen.has(id)) continue;
    const item = getItemById(id);
    if (!item || item.region !== region) continue;
    seen.add(id);

    const base = localizeCatalogItem(item, lang);
    out.push({
      ...base,
      placementTip: clean(sel.placement_tip) || base.placementTip,
      utilityNote: clean(sel.utility_note) || base.utilityNote,
      reason: clean(sel.why) || base.reason,
    });
    if (out.length >= MAX_RECOMMENDATIONS) break;
  }
  return out;
}

export function sumItems(items: RecommendedItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + item.price, 0));
}

/**
 * 예산·개수 보정:
 *   - 선택이 비었으면 해당 언어/공간/예산/무드의 키트로 대체
 *   - 합계가 예산을 넘으면 비싼 것부터 빼서 예산 안으로
 *   - 보정 후 아이템이 너무 적으면(키트보다 적으면) 키트로 대체
 */
export function fitToBudget(
  items: RecommendedItem[],
  lang: Lang,
  space: Space,
  budgetIdx: number,
  mood: Mood,
): RecommendedItem[] {
  const budget = BUDGET_VALUES[lang][budgetIdx];
  const kitItems = kitToRecommendedItems(getKit(lang, space, budgetIdx, mood), lang);
  if (items.length === 0) return kitItems;

  let list = items.slice(0, MAX_RECOMMENDATIONS);
  while (sumItems(list) > budget + 1e-6 && list.length > 1) {
    let maxIdx = 0;
    for (let i = 1; i < list.length; i += 1) {
      if (list[i].price > list[maxIdx].price) maxIdx = i;
    }
    list = list.filter((_, i) => i !== maxIdx);
  }

  if (sumItems(list) > budget + 1e-6) return kitItems;
  if (list.length < Math.min(3, kitItems.length)) return kitItems;
  return list;
}

/**
 * 예산 보충(fitToBudget 과 별도 단계):
 *   - AI가 고른 아이템 합계가 목표 예산의 70% 미만이면
 *   - 같은 언어/지역·공간·무드 카탈로그 풀에서, 남은 예산 안에 들어가는
 *     고단가 핵심 가구(가구·수납·책상·침구·러그)를 가격 높은 순으로 중복 없이 추가합니다.
 *   - 최대 8개까지 허용하며, 예산의 85% 이상에 도달하거나 더 넣을 아이템이 없을 때 멈춥니다.
 */
export function topUpToBudget(
  items: RecommendedItem[],
  lang: Lang,
  space: Space,
  budgetIdx: number,
  mood: Mood,
  maxItems: number = MAX_RECOMMENDATIONS,
): RecommendedItem[] {
  const budget = BUDGET_VALUES[lang][budgetIdx];
  if (!budget || budget <= 0) return items;

  let list = items.slice();
  let total = sumItems(list);
  if (total >= budget * 0.70 - 1e-6 || list.length >= maxItems) return list;

  const region = REGION_BY_LANG[lang];
  const seen = new Set(list.map((item) => item.id));
  const pool = getItemsByRegion(region).filter(
    (item) =>
      !seen.has(item.id) &&
      item.price > 0 &&
      item.tags.space.includes(space) &&
      item.tags.mood.includes(mood),
  );

  const isCore = (item: CatalogItem) => CORE_CATEGORIES.has(item.category);
  const core = pool.filter(isCore).sort((a, b) => b.price - a.price);
  const secondary = pool
    .filter((item) => !isCore(item))
    .sort((a, b) => b.price - a.price);
  const target = budget * 0.85;

  for (const candidate of [...core, ...secondary]) {
    if (list.length >= maxItems || total >= target - 1e-6) break;
    if (total + candidate.price > budget + 1e-6) continue;
    if (list.some((item) => item.id === candidate.id)) continue;
    list = [...list, localizeCatalogItem(candidate, lang)];
    total = roundMoney(total + candidate.price);
  }

  return list;
}
