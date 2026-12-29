/**
 * RoomFit 공용 타입 — 클라이언트와 API 라우트가 함께 사용합니다.
 */

export type Lang = "ko" | "en";
export type Region = "KR" | "EN";
export type Space = "room" | "desk";
export type Mood =
  | "warm"
  | "minimal"
  | "gaming"
  | "midcentury"
  | "planterior"
  | "dark";
/** 무드 식별자 별칭 */
export type MoodId = Mood;
/** 예산 티어 — KR: 10만/30만/50만/100만 원+, EN: $100/$250/$500/$1,000+ */
export type BudgetTier = 100000 | 300000 | 500000 | 1000000 | 100 | 250 | 500 | 1000;

/** curated-items.json 의 개별 상품 */
export interface CatalogItem {
  id: string;
  pair_id: string;
  region: Region;
  currency: "KRW" | "USD";
  category: string;
  category_ko: string;
  category_en: string;
  name_ko: string;
  name_en: string;
  brand: string;
  platform: string;
  price: number;
  price_display: string;
  price_note_ko: string;
  price_note_en: string;
  rating: number | null;
  reviews: number | null;
  review_note: string;
  reason_ko: string;
  reason_en: string;
  placement_tip_ko: string;
  placement_tip_en: string;
  utility_note_ko: string;
  utility_note_en: string;
  tags: {
    space: string[];
    mood: string[];
    budget: string[];
  };
  url: string;
  url_type: "product" | "search" | "brand_listing" | string;
  evidence_url: string | null;
  verified_at: string;
  /** public/ 기준 실제 제품 레퍼런스 사진 경로 (예: "/products/kr-ikea-raskog.jpg") */
  imagePath?: string | null;
}

/** 예산 티어별 미리 조합된 키트 (18개 × KR/EN = 36개) */
export interface KitItemRef {
  id: string;
  name_ko: string;
  name_en: string;
  price: number;
  price_display: string;
}

export interface Kit {
  key: string;
  region: Region;
  space: Space;
  budget: number;
  mood: Mood;
  currency: "KRW" | "USD";
  item_count: number;
  items: KitItemRef[];
  total: number;
  remaining: number;
  within_budget: boolean;
  budget_display: string;
  total_display: string;
  remaining_display: string;
  rationale_ko: string;
  rationale_en: string;
}

export interface Catalog {
  meta: {
    name: string;
    title_ko: string;
    title_en: string;
    version: string;
    generated_at: string;
    currency_note: string;
    taxonomy: {
      spaces: Record<Space, [string, string]>;
      moods: Record<Mood, [string, string]>;
      budgets: Record<Region, number[]>;
      categories: Record<string, [string, string]>;
      url_types: Record<string, string>;
    };
    counts: { total: number; KR: number; EN: number; kits: number };
    refresh_note: string;
  };
  items: CatalogItem[];
  kits: Record<Region, Record<string, Kit>>;
  index: Record<
    Region,
    {
      total_items: number;
      by_category: Record<string, string[]>;
      by_platform: Record<string, string[]>;
      by_space: Record<string, string[]>;
    }
  >;
}

/** AI 방 진단 요약 */
export interface Analysis {
  summary: string;
  existing: string[];
  problems: string[];
  strategy: string[];
}

/** After 이미지 위 가구 위치 핫스팟 (0~100 퍼센트 좌표) */
export interface Hotspot {
  x: number;
  y: number;
}

/** 화면에 표시할 추천 아이템 (카탈로그 정보 + AI 맞춤 팁) */
export interface RecommendedItem {
  id: string;
  name: string;
  category: string;
  platform: string;
  price: number;
  priceDisplay: string;
  url: string;
  placementTip: string;
  utilityNote: string;
  reason: string;
  rating: number | null;
  reviews: number | null;
  /** 실제 제품 사진 경로 — 썸네일 표시 및 멀티 레퍼런스 합성에 사용 */
  imagePath?: string | null;
  /** After 이미지 안에서 이 아이템이 배치된 위치 (0~100 %) */
  hotspot?: Hotspot;
}

export type NoticeCode =
  | "demo-no-key"
  | "no-image-key"
  | "image-failed"
  | "analysis-failed";

/** POST /api/transform 응답 (클라이언트가 샘플 미리보기에도 같은 모양을 재사용) */
export interface TransformResult {
  mode: "live" | "demo";
  analysisProvider: "gemini" | "openai" | null;
  imageProvider: "fal" | "gemini" | "openai" | null;
  analysis: Analysis;
  items: RecommendedItem[];
  /** After 이미지 (data URL 또는 원격 URL). null 이면 클라이언트가 시뮬레이션 미리보기를 표시 */
  afterImage: string | null;
  space: Space;
  mood: Mood;
  lang: Lang;
  budget: number;
  budgetIdx: number;
  total: number;
  remaining: number;
  withinBudget: boolean;
  notice?: NoticeCode;
  /** 개발자 확인용 짧은 오류 메시지 (키 등 민감 정보는 포함하지 않음) */
  debugError?: string;
}

/** GET /api/config 응답 */
export interface ClientConfig {
  analysis: "gemini" | "openai" | null;
  image: "fal" | "gemini" | "openai" | null;
  demo: boolean;
}
