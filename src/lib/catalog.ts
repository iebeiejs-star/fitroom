/**
 * RoomFit 카탈로그 헬퍼 — curated-items.json(131종 상품 + 96개 키트)을
 * 언어(KR/EN) 기준으로 조회·포맷·요약합니다.
 */
import rawCatalog from "@/data/curated-items.json";
import type {
  Catalog,
  CatalogItem,
  Kit,
  Lang,
  Mood,
  RecommendedItem,
  Region,
  Space,
} from "./types";

export const catalog = rawCatalog as unknown as Catalog;

export const REGION_BY_LANG: Record<Lang, Region> = { ko: "KR", en: "EN" };

/** 예산 티어 — KR: 10만/30만/50만/100만 원+, EN: $100/$250/$500/$1,000+ */
export const BUDGET_VALUES: Record<Lang, number[]> = {
  ko: [100000, 300000, 500000, 1000000],
  en: [100, 250, 500, 1000],
};

export const BUDGET_LABELS: Record<Lang, string[]> = {
  ko: ["10만 원", "30만 원", "50만 원", "100만 원+"],
  en: ["$100", "$250", "$500", "$1,000+"],
};

export const SPACES: Space[] = ["room", "desk"];
export const MOODS: Mood[] = [
  "warm",
  "minimal",
  "gaming",
  "midcentury",
  "planterior",
  "dark",
];

const itemMap: Map<string, CatalogItem> = new Map(
  catalog.items.map((item) => [item.id, item]),
);

export function getItemById(id: string): CatalogItem | undefined {
  return itemMap.get(id);
}

export function getItemsByRegion(region: Region): CatalogItem[] {
  return catalog.items.filter((item) => item.region === region);
}

export function getKit(
  lang: Lang,
  space: Space,
  budgetIdx: number,
  mood: Mood,
): Kit {
  const region = REGION_BY_LANG[lang];
  const budget = BUDGET_VALUES[lang][budgetIdx] ?? BUDGET_VALUES[lang][1];
  const regionKits = catalog.kits[region];
  const key = `${space}:${budget}:${mood}`;
  const kit = regionKits[key];
  if (kit) return kit;
  // fallback: 같은 공간·예산의 첫 번째 무드
  const fallbackKey = Object.keys(regionKits).find((k) =>
    k.startsWith(`${space}:${budget}:`),
  );
  return regionKits[fallbackKey ?? Object.keys(regionKits)[0]];
}

/** KRW(정수 원) / USD(센트 단위) 표기 */
export function formatMoney(lang: Lang, value: number): string {
  if (lang === "ko") {
    return `₩${Math.round(value).toLocaleString("en-US")}`;
  }
  return `$${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function itemName(item: CatalogItem, lang: Lang): string {
  return lang === "ko" ? item.name_ko : item.name_en;
}

export function itemCategory(item: CatalogItem, lang: Lang): string {
  return lang === "ko" ? item.category_ko : item.category_en;
}

export function itemReason(item: CatalogItem, lang: Lang): string {
  return lang === "ko" ? item.reason_ko : item.reason_en;
}

export function itemPlacementTip(item: CatalogItem, lang: Lang): string {
  return lang === "ko" ? item.placement_tip_ko : item.placement_tip_en;
}

export function itemUtilityNote(item: CatalogItem, lang: Lang): string {
  return lang === "ko" ? item.utility_note_ko : item.utility_note_en;
}

export function kitRationale(kit: Kit, lang: Lang): string {
  return lang === "ko" ? kit.rationale_ko : kit.rationale_en;
}

/** 카탈로그 상품 → 기본 추천 아이템(카탈로그 자체 팁 사용) */
export function localizeCatalogItem(
  item: CatalogItem,
  lang: Lang,
): RecommendedItem {
  return {
    id: item.id,
    name: itemName(item, lang),
    category: itemCategory(item, lang),
    platform: item.platform,
    price: item.price,
    priceDisplay: item.price_display,
    url: item.url,
    placementTip: itemPlacementTip(item, lang),
    utilityNote: itemUtilityNote(item, lang),
    reason: itemReason(item, lang),
    rating: item.rating,
    reviews: item.reviews,
    imagePath: item.imagePath ?? null,
  };
}

/** 키트(미리 조합된 구성) → 추천 아이템 리스트 */
export function kitToRecommendedItems(kit: Kit, lang: Lang): RecommendedItem[] {
  const out: RecommendedItem[] = [];
  for (const ref of kit.items) {
    const full = getItemById(ref.id);
    if (full) {
      out.push(localizeCatalogItem(full, lang));
    } else {
      out.push({
        id: ref.id,
        name: lang === "ko" ? ref.name_ko : ref.name_en,
        category: "",
        platform: "",
        price: ref.price,
        priceDisplay: ref.price_display,
        url: "#",
        placementTip: "",
        utilityNote: "",
        reason: "",
        rating: null,
        reviews: null,
        imagePath: null,
      });
    }
  }
  return out;
}

/** 판매처 배지 메타 (라벨 + 브랜드 색) */
export interface PlatformMeta {
  label: string;
  color: string;
}

const PLATFORM_META: Record<string, PlatformMeta> = {
  "이케아 코리아": { label: "이케아", color: "#0058A3" },
  "IKEA (US)": { label: "IKEA", color: "#0058A3" },
  다이소: { label: "다이소", color: "#D7192D" },
  오늘의집: { label: "오늘의집", color: "#0B9DBB" },
  쿠팡: { label: "쿠팡", color: "#D6342C" },
  알리익스프레스: { label: "알리", color: "#E8590C" },
  AliExpress: { label: "AliExpress", color: "#E8590C" },
  Amazon: { label: "Amazon", color: "#B26A00" },
  Etsy: { label: "Etsy", color: "#C2410C" },
};

export function platformMeta(platform: string): PlatformMeta {
  return PLATFORM_META[platform] ?? { label: platform || "Shop", color: "#6B665C" };
}

/** 판매처 배지를 색상 토큰으로 변환 (bg = color + alpha) */
export function platformBadgeStyle(platform: string): {
  label: string;
  color: string;
  bg: string;
  border: string;
} {
  const meta = platformMeta(platform);
  return {
    label: meta.label,
    color: meta.color,
    bg: `${meta.color}14`,
    border: `${meta.color}33`,
  };
}

/**
 * Step 1(AI 비전 분석) 프롬프트에 넣을 "해당 언어 상품 풀 요약".
 * 한 줄에 하나의 상품: id | 이름 | 카테고리 | 가격 | 판매처 | 공간태그 | 무드태그 | 예산태그 | 한 줄 이유
 */
export function buildPoolSummary(
  lang: Lang,
  space: Space,
  budgetIdx: number,
  mood: Mood,
): string {
  const region = REGION_BY_LANG[lang];
  const items = getItemsByRegion(region);
  const lines = items.map((item) => {
    const name = itemName(item, lang);
    const category = itemCategory(item, lang);
    const reason = itemReason(item, lang);
    const tags = item.tags;
    return [
      item.id,
      name,
      category,
      item.price_display,
      item.platform,
      `space:${tags.space.join("/")}`,
      `mood:${tags.mood.join("/")}`,
      `budget:${tags.budget.join("/")}`,
      reason,
    ].join(" | ");
  });
  return [
    `# Region: ${region} · Currency: ${region === "KR" ? "KRW (₩)" : "USD ($)"} · Items: ${items.length}`,
    `# User focus: space=${space}, mood=${mood}, budget=${formatMoney(lang, BUDGET_VALUES[lang][budgetIdx])}`,
    `# Columns: id | name | category | price | platform | tags | one-line reason`,
    ...lines,
  ].join("\n");
}
