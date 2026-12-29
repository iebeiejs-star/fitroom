/**
 * 가구 핫스팟 기본 좌표 (클라이언트·서버 공용, 서버 전용 의존성 없음)
 *
 * - 라이브 변환에서는 AI가 After 이미지를 보고 실제 좌표를 뽑아 덮어씁니다.
 * - 데모/샘플 또는 AI 좌표 추출 실패 시에는 공간·무드(샘플 이미지)·카테고리 기반의
 *   자연스러운 기본 좌표로 UI가 항상 정상 동작하게 합니다.
 */
import type { Hotspot, Mood, RecommendedItem, Space } from "./types";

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

/** 무드별 샘플 After 사진(public/samples/{space}-after-{mood}.jpg)의 실제 가구 위치에 맞춘 앵커 */
const MOOD_ANCHORS: Record<Space, Record<Mood, Record<string, Point>>> = {
  room: {
    warm: {
      furniture: [61, 57],
      storage: [61, 58],
      desk: [72, 55],
      lighting: [76, 50],
      cable: [72, 83],
      rug: [45, 78],
      bedding: [27, 62],
      curtain: [50, 38],
      decor: [10, 35],
      deskmat: [45, 78],
      plant: [80, 46],
    },
    minimal: {
      furniture: [57, 56],
      storage: [57, 56],
      desk: [72, 55],
      lighting: [58, 55],
      cable: [72, 83],
      rug: [45, 78],
      bedding: [27, 62],
      curtain: [50, 38],
      decor: [10, 32],
      deskmat: [45, 78],
      plant: [72, 46],
    },
    gaming: {
      furniture: [72, 60],
      storage: [82, 55],
      desk: [74, 55],
      lighting: [72, 46],
      cable: [72, 83],
      rug: [32, 76],
      bedding: [27, 65],
      curtain: [47, 38],
      decor: [60, 45],
      deskmat: [32, 76],
      plant: [80, 50],
    },
    midcentury: {
      furniture: [56, 56],
      storage: [56, 56],
      desk: [72, 55],
      lighting: [27, 45],
      cable: [72, 83],
      rug: [44, 76],
      bedding: [26, 60],
      curtain: [48, 38],
      decor: [11, 35],
      deskmat: [44, 76],
      plant: [63, 50],
    },
    planterior: {
      furniture: [42, 56],
      storage: [66, 40],
      desk: [74, 55],
      lighting: [52, 30],
      cable: [74, 80],
      rug: [45, 80],
      bedding: [24, 65],
      curtain: [48, 38],
      decor: [22, 33],
      deskmat: [45, 80],
      plant: [70, 50],
    },
    dark: {
      furniture: [56, 55],
      storage: [56, 56],
      desk: [74, 55],
      lighting: [27, 44],
      cable: [74, 80],
      rug: [47, 78],
      bedding: [27, 65],
      curtain: [48, 36],
      decor: [14, 32],
      deskmat: [47, 78],
      plant: [77, 51],
    },
  },
  desk: {
    warm: {
      furniture: [50, 90],
      storage: [70, 60],
      desk: [50, 56],
      lighting: [11, 46],
      cable: [75, 78],
      rug: [50, 86],
      bedding: [50, 80],
      curtain: [50, 18],
      decor: [45, 33],
      deskmat: [45, 66],
      plant: [46, 44],
    },
    minimal: {
      furniture: [50, 90],
      storage: [62, 36],
      desk: [52, 56],
      lighting: [29, 52],
      cable: [75, 78],
      rug: [50, 86],
      bedding: [50, 80],
      curtain: [50, 18],
      decor: [46, 30],
      deskmat: [50, 70],
      plant: [65, 34],
    },
    gaming: {
      furniture: [50, 85],
      storage: [50, 37],
      desk: [50, 60],
      lighting: [50, 37],
      cable: [30, 55],
      rug: [50, 86],
      bedding: [50, 80],
      curtain: [50, 18],
      decor: [50, 37],
      deskmat: [50, 73],
      plant: [36, 37],
    },
    midcentury: {
      furniture: [50, 90],
      storage: [72, 60],
      desk: [50, 58],
      lighting: [29, 50],
      cable: [75, 78],
      rug: [50, 86],
      bedding: [50, 80],
      curtain: [50, 18],
      decor: [44, 30],
      deskmat: [50, 70],
      plant: [44, 56],
    },
    planterior: {
      furniture: [50, 90],
      storage: [58, 36],
      desk: [50, 58],
      lighting: [52, 20],
      cable: [75, 78],
      rug: [50, 86],
      bedding: [50, 80],
      curtain: [50, 18],
      decor: [76, 32],
      deskmat: [50, 72],
      plant: [16, 62],
    },
    dark: {
      furniture: [50, 90],
      storage: [72, 62],
      desk: [50, 60],
      lighting: [25, 54],
      cable: [70, 80],
      rug: [50, 86],
      bedding: [50, 80],
      curtain: [50, 18],
      decor: [48, 30],
      deskmat: [50, 72],
      plant: [74, 58],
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

function anchorsFor(space: Space, mood?: Mood): Record<string, Point> {
  const base = BASE_ANCHORS[space];
  const override = mood ? MOOD_ANCHORS[space]?.[mood] : undefined;
  return override ? { ...base, ...override } : base;
}

function pointFor(
  item: RecommendedItem,
  index: number,
  occurrence: number,
  space: Space,
  mood?: Mood,
): Hotspot {
  const key = categoryKey(item);
  const anchors = anchorsFor(space, mood);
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
  mood?: Mood,
): Hotspot {
  const existing = normalizeHotspot(item.hotspot);
  if (existing) return existing;
  return pointFor(item, index, index, space, mood);
}

/**
 * 모든 추천 아이템에 hotspot을 보장합니다.
 * 우선순위: AI가 뽑은 overrides → 이미 있던 hotspot → 공간/카테고리 기본 좌표.
 */
export function applyFallbackHotspots(
  items: RecommendedItem[],
  space: Space,
  mood?: Mood,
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
      override ?? existing ?? pointFor(item, index, occurrence, space, mood);
    return { ...item, hotspot };
  });
}
