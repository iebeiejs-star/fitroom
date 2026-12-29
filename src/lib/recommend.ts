/**
 * Step 1 결과(아이템 ID + 맞춤 팁)를 카탈로그와 합치고,
 * 예산·개수 규칙(4~6개 / 예산 이내)을 지키도록 보정합니다.
 */
import {
  BUDGET_VALUES,
  REGION_BY_LANG,
  getItemById,
  getKit,
  kitToRecommendedItems,
  localizeCatalogItem,
  roundMoney,
} from "./catalog";
import type { Lang, Mood, RecommendedItem, Space } from "./types";
import type { RawSelection } from "./ai/analyze";

function clean(value: unknown, max = 420): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** AI가 고른 ID 를 해당 언어·지역 카탈로그 아이템으로 변환 (없는 ID·중복 제거, 최대 6개) */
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
    if (out.length >= 6) break;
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

  let list = items.slice(0, 6);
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
