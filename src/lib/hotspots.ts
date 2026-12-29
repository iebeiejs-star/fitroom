/**
 * 가구 핫스팟 기본 좌표 (클라이언트·서버 공용, 서버 전용 의존성 없음)
 *
 * - 라이브 변환에서는 AI가 After 이미지를 보고 실제 좌표를 뽑아 덮어씁니다.
 * - 데모/샘플 또는 AI 좌표 추출 실패 시에는 공간·예산 티어·카테고리 기반의
 *   자연스러운 기본 좌표로 UI가 항상 정상 동작하게 합니다.
 */
import type { Hotspot, RecommendedItem, Space } from "./types";

type Point = [number, number];

const CATEGORY_KEY_BY_LABEL: Record<string, string> = {
  // KR
  "핵심 가구": "furniture",
  "수납·정리": "storage",
  "데스크 장비": "desk",
  "조명": "lighting",
  "선 정리": "cable",
  "러그": "rug",
  "침구": "bedding",
  "커튼·패브릭": "curtain",
  "포스터·소품": "decor",
  "데스크매트": "deskmat",
  "플랜트·조화": "plant",
  // EN
  "Core furniture": "furniture",
  "Storage & organization": "storage",
  "Desk equipment": "desk",
  "Lighting": "lighting",
  "Cable management": "cable",
  "Rug": "rug",
  "Bedding": "bedding",
  "Curtain & fabric": "curtain",
  "Poster & decor": "decor",
  "Desk mat": "deskmat",
  "Plants & greenery": "plant",
};

const BASE_ANCHORS: Record<Space, Record<string, Point>> = {
  room: {
    furniture: [70, 62],
    storage: [72, 58],
    desk: [72, 56],
    lighting: [72, 45],
    cable: [72, 83],
    rug: [47, 76],
    bedding: [27, 66],
    curtain: [48, 34],
    decor: [16, 35],
    deskmat: [48, 75],
    plant: [66, 50],
  },
  desk: {
    furniture: [88, 66],
    storage: [86, 66],
    desk: [50, 62],
    lighting: [50, 43],
    cable: [76, 73],
    rug: [50, 86],
    bedding: [50, 80],
    curtain: [50, 18],
    decor: [50, 30],
    deskmat: [48, 70],
    plant: [16, 65],
  },
};

/** 샘플 After 사진(10만/30만/50만)의 실제 가구 위치에 맞춘 미세 조정 */
const BUDGET_ANCHORS: Record<Space, Partial<Record<number, Record<string, Point>>>> = {
  room: {
    0: {
      lighting: [72, 47],
      bedding: [27, 63],
      curtain: [49, 35],
      decor: [15, 35],
      plant: [67, 52],
      storage: [70, 60],
      rug: [48, 77],
      deskmat: [48, 77],
    },
    1: {
      storage: [55, 55],
      lighting: [72, 45],
      plant: [67, 50],
      rug: [47, 76],
      bedding: [27, 66],
      curtain: [48, 34],
      decor: [16, 35],
      deskmat: [48, 76],
    },
    2: {
      storage: [20, 73],
      furniture: [22, 72],
      lighting: [24, 43],
      rug: [47, 75],
      bedding: [27, 65],
      curtain: [48, 33],
      decor: [16, 34],
      plant: [66, 50],
      deskmat: [48, 75],
    },
  },
  desk: {
    0: {
      lighting: [50, 43],
      deskmat: [48, 70],
      desk: [50, 62],
      storage: [72, 61],
      plant: [26, 59],
      decor: [50, 30],
      cable: [76, 73],
    },
    1: {
      lighting: [50, 43],
      deskmat: [48, 70],
      desk: [50, 62],
      plant: [22, 59],
      storage: [74, 64],
      decor: [50, 30],
      cable: [76, 73],
    },
    2: {
      lighting: [50, 43],
      deskmat: [48, 70],
      desk: [50, 62],
      plant: [14, 70],
      storage: [88, 68],
      furniture: [88, 68],
      decor: [50, 32],
      cable: [80, 78],
    },
  },
};

const FALLBACK_GRID: Point[] = [
  [50, 46],
  [34, 58],
  [66, 58],
  [26, 72],
  [52, 76],
  [76, 72],
  [42, 30],
  [64, 34],
];

const OFFSETS: Point[] = [
  [0, 0],
  [4.5, 3],
  [-4.5, 3],
  [5, -4],
  [-5, -4],
  [0, 7],
  [7.5, 0],
  [-7.5, 0],
];

function categoryKey(item: RecommendedItem): string {
  const exact = CATEGORY_KEY_BY_LABEL[item.category];
  if (exact) return exact;
  const lower = item.category.toLowerCase();
  if (lower.includes("furniture") || lower.includes("가구")) return "furniture";
  if (lower.includes("storage") || lower.includes("수납")) return "storage";
  if (lower.includes("light") || lower.includes("조명")) return "lighting";
  if (lower.includes("rug") || lower.includes("러그")) return "rug";
  if (lower.includes("bedding") || lower.includes("침구")) return "bedding";
  if (lower.includes("curtain") || lower.includes("커튼")) return "curtain";
  if (lower.includes("cable") || lower.includes("선 정리")) return "cable";
  if (lower.includes("mat") || lower.includes("매트")) return "deskmat";
  if (lower.includes("plant") || lower.includes("플랜트")) return "plant";
  if (lower.includes("desk") || lower.includes("데스크")) return "desk";
  if (lower.includes("decor") || lower.includes("소품")) return "decor";
  return "";
}

export function clampHotspot(x: number, y: number): Hotspot {
  const clamp = (value: number) => Math.round(Math.max(2, Math.min(98, value)) * 10) / 10;
  return { x: clamp(x), y: clamp(y) };
}

export function isValidHotspot(value: unknown): value is Hotspot {
  if (!value || typeof value !== "object") return false;
  const candidate = value as { x?: unknown; y?: unknown };
  return (
    typeof candidate.x === "number" &&
    Number.isFinite(candidate.x) &&
    typeof candidate.y === "number" &&
    Number.isFinite(candidate.y)
  );
}

export function normalizeHotspot(value: unknown): Hotspot | null {
  if (!isValidHotspot(value)) return null;
  return clampHotspot(value.x, value.y);
}

function anchorsFor(space: Space, budgetIdx?: number): Record<string, Point> {
  const base = BASE_ANCHORS[space];
  const override =
    typeof budgetIdx === "number" ? BUDGET_ANCHORS[space]?.[budgetIdx] : undefined;
  return override ? { ...base, ...override } : base;
}

function pointFor(
  item: RecommendedItem,
  index: number,
  occurrence: number,
  space: Space,
  budgetIdx?: number,
): Hotspot {
  const key = categoryKey(item);
  const anchors = anchorsFor(space, budgetIdx);
  const anchor = key ? anchors[key] : undefined;
  const offset = OFFSETS[(occurrence + index) % OFFSETS.length];
  if (anchor) {
    return clampHotspot(anchor[0] + offset[0], anchor[1] + offset[1]);
  }
  const grid = FALLBACK_GRID[index % FALLBACK_GRID.length];
  return clampHotspot(grid[0] + offset[0] * 0.4, grid[1] + offset[1] * 0.4);
}

/** 단일 아이템의 핫스팟(있으면 정규화, 없으면 기본 좌표) */
export function getItemHotspot(
  item: RecommendedItem,
  index: number,
  space: Space,
  budgetIdx?: number,
): Hotspot {
  const existing = normalizeHotspot(item.hotspot);
  if (existing) return existing;
  return pointFor(item, index, index, space, budgetIdx);
}

/**
 * 모든 추천 아이템에 hotspot을 보장합니다.
 * 우선순위: AI가 뽑은 overrides → 이미 있던 hotspot → 공간/카테고리 기본 좌표.
 */
export function applyFallbackHotspots(
  items: RecommendedItem[],
  space: Space,
  budgetIdx?: number,
  overrides?: Record<string, Hotspot>,
): RecommendedItem[] {
  const counts = new Map<string, number>();
  return items.map((item, index) => {
    const key = categoryKey(item);
    const occurrence = counts.get(key) ?? 0;
    if (key) counts.set(key, occurrence + 1);

    const override = normalizeHotspot(overrides?.[item.id]);
    const existing = normalizeHotspot(item.hotspot);
    const hotspot =
      override ?? existing ?? pointFor(item, index, occurrence, space, budgetIdx);
    return { ...item, hotspot };
  });
}
