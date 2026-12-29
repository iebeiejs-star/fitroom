/**
 * 제휴(어필리에이트) 실시간 가격·할인율 동기화 — 확장용 인터페이스/스텁
 * ---------------------------------------------------------------------
 * 지금은 curated-items.json 의 "조회 시점 가격"을 그대로 씁니다.
 * 아래 두 제휴 API 승인이 끝나면 이 파일의 provider 구현만 채우면 됩니다.
 *
 *  · 쿠팡 파트너스 Open API (KR)  — 승인 후 Access Key / Secret Key 발급
 *      https://partners.coupang.com
 *      - 인증: HMAC-SHA256 서명 (Authorization: CEAM ...)
 *      - 상품 검색: GET /v2/providers/affiliate_open_api/apis/openapi/v1/products/search?keyword=...
 *      - 딥링크: POST /v1/deeplinks (쿠팡 상품 URL → 제휴 단축 URL)
 *  · Amazon Product Advertising API 5.0 (EN) — Associates 승인 + 판매 실적 요건
 *      https://webservices.amazon.com/paapi5/documentation/
 *      - 인증: AWS Signature V4 (Access Key / Secret Key / Partner Tag)
 *      - SearchItems / GetItems → Offers.Listings.Price, Savings
 *
 * 사용 예 (승인 후):
 *   const { offers } = await syncAffiliatePrices(items, { region: "KR" });
 *   const synced = applyOffersToRecommended(recommended, offers);
 *   → 가격·할인율·제휴 링크가 실시간 값으로 바뀝니다.
 */
import type { CatalogItem, Lang, RecommendedItem, Region } from "./types";

export type AffiliateNetwork = "coupang-partners" | "amazon-paapi";

export interface AffiliateOffer {
  itemId: string;
  network: AffiliateNetwork;
  /** 실시간 판매가 (쿠폰·옵션 반영) */
  price: number;
  currency: "KRW" | "USD";
  /** 정가(할인 전) — 있으면 할인율 계산에 사용 */
  listPrice?: number;
  /** 0~100 (%) */
  discountRate?: number;
  inStock?: boolean;
  /** 제휴 추적 파라미터가 붙은 구매 링크 */
  affiliateUrl?: string;
  fetchedAt: string;
}

export interface PriceSyncResult {
  syncedAt: string;
  offers: Record<string, AffiliateOffer>;
  /** 실제로 조회를 시도한 네트워크 */
  queried: AffiliateNetwork[];
  /** 키가 없어 건너뛴 네트워크 */
  skipped: AffiliateNetwork[];
  errors: string[];
}

export interface AffiliateProvider {
  network: AffiliateNetwork;
  /** 이 지역(언어) 상품을 담당하는지 */
  regions: Region[];
  /** 필요한 환경변수가 모두 설정돼 있는지 */
  isConfigured(): boolean;
  /** 상품 배치 조회 — 실패한 상품은 결과에서 빼고 계속 진행 */
  fetchOffers(items: CatalogItem[]): Promise<AffiliateOffer[]>;
}

function env(name: string): string {
  return (process.env[name] ?? "").trim();
}

/* ────────────────────────────────────────────────────────────
 * 쿠팡 파트너스 (KR)
 * ──────────────────────────────────────────────────────────── */
export const coupangPartnersProvider: AffiliateProvider = {
  network: "coupang-partners",
  regions: ["KR"],
  isConfigured() {
    return Boolean(
      env("COUPANG_PARTNERS_ACCESS_KEY") && env("COUPANG_PARTNERS_SECRET_KEY"),
    );
  },
  async fetchOffers() {
    // TODO(승인 후): HMAC 서명 생성 → products/search 로 상품 매칭 →
    //   deeplinks 로 제휴 링크 생성 → AffiliateOffer[] 반환.
    //   지금은 스텁이므로 빈 배열을 돌려주고 카탈로그 가격을 유지합니다.
    return [];
  },
};

/* ────────────────────────────────────────────────────────────
 * Amazon PA-API 5.0 (EN)
 * ──────────────────────────────────────────────────────────── */
export const amazonPaapiProvider: AffiliateProvider = {
  network: "amazon-paapi",
  regions: ["EN"],
  isConfigured() {
    return Boolean(
      env("AMAZON_PAAPI_ACCESS_KEY") &&
        env("AMAZON_PAAPI_SECRET_KEY") &&
        env("AMAZON_PAAPI_PARTNER_TAG"),
    );
  },
  async fetchOffers() {
    // TODO(승인 후): AWS SigV4 서명 → GetItems(ASIN 목록) →
    //   Offers.Listings.Price·Savings 파싱 → AffiliateOffer[] 반환.
    return [];
  },
};

export const AFFILIATE_PROVIDERS: AffiliateProvider[] = [
  coupangPartnersProvider,
  amazonPaapiProvider,
];

/** 할인 전 가격 대비 할인율(%) 계산 */
export function computeDiscountRate(
  price: number,
  listPrice?: number,
): number | undefined {
  if (!listPrice || listPrice <= price) return undefined;
  return Math.round((1 - price / listPrice) * 100);
}

/**
 * 승인된 제휴 네트워크에서 실시간 가격·할인율·제휴 링크를 가져옵니다.
 * 어떤 실패가 있어도 throw 하지 않고, 받은 것만 offers 에 담아 돌려줍니다.
 */
export async function syncAffiliatePrices(
  items: CatalogItem[],
  opts: { region?: Region; now?: Date } = {},
): Promise<PriceSyncResult> {
  const result: PriceSyncResult = {
    syncedAt: (opts.now ?? new Date()).toISOString(),
    offers: {},
    queried: [],
    skipped: [],
    errors: [],
  };

  for (const provider of AFFILIATE_PROVIDERS) {
    const scoped = opts.region
      ? items.filter((item) => item.region === opts.region)
      : items.filter((item) => provider.regions.includes(item.region));

    const targets = scoped.filter((item) =>
      provider.regions.includes(item.region),
    );
    if (targets.length === 0) continue;

    if (!provider.isConfigured()) {
      result.skipped.push(provider.network);
      continue;
    }

    result.queried.push(provider.network);
    try {
      const offers = await provider.fetchOffers(targets);
      for (const offer of offers) {
        result.offers[offer.itemId] = {
          ...offer,
          discountRate:
            offer.discountRate ??
            computeDiscountRate(offer.price, offer.listPrice),
        };
      }
    } catch (error) {
      result.errors.push(
        `${provider.network}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  return result;
}

/** 추천 아이템 리스트에 실시간 제휴 정보를 덮어씌웁니다. */
export function applyOffersToRecommended(
  items: RecommendedItem[],
  offers: Record<string, AffiliateOffer>,
  lang: Lang,
): RecommendedItem[] {
  return items.map((item) => {
    const offer = offers[item.id];
    if (!offer) return item;
    return {
      ...item,
      price: offer.price,
      priceDisplay:
        lang === "ko"
          ? `₩${Math.round(offer.price).toLocaleString("en-US")}`
          : `$${offer.price.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}`,
      url: offer.affiliateUrl ?? item.url,
    };
  });
}
