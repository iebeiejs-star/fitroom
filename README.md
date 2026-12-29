# RoomFit (룸핏) — 한·영 AI 방 꾸미기 견적 웹사이트

> **방 사진 한 장으로, 예산 안에 끝내는 방 꾸미기.**
> 사진을 올리고 예산·무드를 고르면 AI가 방을 진단해 **Before/After 이미지**와 **실제 구매 리스트(가격 · 배치 팁 · 효용성 · 구매 링크)** 를 만들어 줍니다.

- **스택**: Next.js 16 (App Router, Turbopack) · React 19 · TypeScript · Tailwind CSS v4
- **언어/통화**: `KR 🇰🇷` (₩, 10만/30만/50만/100만 원+, 한국 상품 68종) · `EN 🇺🇸` ($100/$250/$500/$1,000+, 글로벌 상품 63종) — 헤더 토글로 즉시 전환
- **무드 6종**: 웜톤 감성 · 미니멀 화이트·우드 · 데스크·게이밍 · 미드센추리 모던 · 플랜테리어·카페 · 모던 다크·호텔
- **데이터**: `src/data/curated-items.json` — 실제 판매 검증 상품 131종 + 미리 조합한 키트 96개(KR 48 · EN 48 = 공간 2 × 예산 4 × 무드 6), 각 상품에 실제 제품 사진 `imagePath`(`/products/{id}.jpg`) 포함
- **제품 레퍼런스 사진**: `public/products/` — 수집한 131종 실제 제품 이미지(640px JPEG)
- **샘플 이미지**: `public/samples/` — 원룸 자취방 / 컴퓨터 책상 Before·After 8장

---

## 1. 주요 기능

| 기능 | 설명 |
| --- | --- |
| Before / After 슬라이더 | 상단 태그 **왼쪽 `Before` · 오른쪽 `After`**, 처음에는 Before 전체(0%)에서 시작하고 손잡이를 **오른쪽으로 밀수록 After가 펼쳐지고** 왼쪽으로 밀수록 Before가 보입니다. 드래그(Pointer/Touch) + 키보드(←/→, Home/End) 지원 |
| 큰 화면 3D 입체 뷰어 | 사진을 클릭/탭(<5px 이동)하거나 **[크게 보기 · 입체 뷰]** 버튼으로 모달을 열어 Before/After 전환, 1~2x 확대, 마우스·드래그·터치 기반 `perspective(1100px)` 3D 틸트를 사용합니다. After에서 각 가구의 핫스팟 핀을 누르면 상품 정보 팝업과 아래 살 것 리스트가 연결됩니다 |
| 사진 업로드 | 드래그 & 드롭 / 파일 선택, 브라우저 캔버스로 최대 1280px JPEG 리사이즈 후 전송 |
| 샘플 방 체험 | 원룸 자취방 · 컴퓨터 책상 샘플과 예산 4단계 × 무드 6종(무드별 After 이미지 12장) 키트를 API 없이 즉시 미리보기 |
| AI 2단계 파이프라인 | `POST /api/transform` — ① 비전 분석(방 진단 + 아이템 4~8개 선별 + 맞춤 팁) → ② **멀티 이미지 레퍼런스 편집**(방 사진 + 실제 제품 사진 최대 5장을 한 번에 전달, 구조 유지·인테리어만 변경) → ②-B After 이미지에서 가구 핫스팟 좌표 추출 |
| 추천 결과 화면 | 「현재 방 진단 & 배치 핵심 전략」 카드(항상 펼침) + 아이템 아코디언 카드(접힘: **52×52 제품 썸네일**·체크박스·배지·상품명·한 줄 요약·가격 / 펼침: **어디에 둘까**·**기대 효과**·구매하기) + 실시간 총 견적·남은 예산 계산 |
| 데모 모드 | API 키가 없어도 사이트가 죽지 않음 — 안내 배너 + 샘플 분석 + 시뮬레이션 미리보기(무드별 필터, "데모 시뮬레이션" 배지) |
| 라이트/다크 | 시스템 설정 자동 + 헤더의 해/달 버튼으로 수동 전환(저장됨) |
| 제휴 확장 스텁 | `src/lib/affiliate-sync.ts` — 쿠팡 파트너스 / Amazon PA-API 승인 후 실시간 가격·할인율 연결용 인터페이스 |

---

## 2. 로컬 실행

**요구 사항**: Node.js 20.9 이상 (개발·빌드 검증은 Node 24.24 / npm 11.21 에서 진행)

```bash
cd work/roomfit-web
npm install
cp .env.example .env.local   # 선택: 키를 넣으면 실제 AI 변환 모드
npm run dev                  # http://localhost:3000
```

- `.env.local` 을 비워 두어도 **데모 모드**로 모든 화면이 동작합니다.
- 프로덕션 빌드 확인: `npm run build && npm run start`

---

## 3. 환경변수 · API 키 발급처

`.env.example` 을 복사해 `.env.local` 에 채웁니다. **하나만 있어도 동작**하며, 없으면 데모 폴백입니다.

| 변수 | 용도 | 발급처 |
| --- | --- | --- |
| `GEMINI_API_KEY` | Step 1 비전 분석 (기본 모델 `gemini-3.5-flash-lite`) + FAL_KEY가 없으면 Step 2 이미지 편집(`GEMINI_IMAGE_MODEL`, 기본 `gemini-3.1-flash-image`)도 담당 | https://aistudio.google.com/apikey (Google AI Studio, 무료 티어 있음) |
| `OPENAI_API_KEY` | Step 1 비전 분석 대체 (`OPENAI_MODEL`, 기본 `gpt-4o-mini`) + Step 2 대체(`OPENAI_IMAGE_MODEL`, 기본 `gpt-image-1`) | https://platform.openai.com/api-keys |
| `FAL_KEY` | Step 2 이미지 편집 — FLUX Kontext 멀티 레퍼런스 (`FAL_MULTI_MODEL`, 기본 `fal-ai/flux-pro/kontext/multi`) · 실패 시 단일 `FAL_MODEL`(기본 `fal-ai/flux-pro/kontext`)로 폴백 | https://fal.ai/dashboard/keys |

선택 변수

| 변수 | 설명 |
| --- | --- |
| `ANALYSIS_PROVIDER` | `auto`(기본: Gemini → OpenAI) / `gemini` / `openai` 강제 |
| `IMAGE_PROVIDER` | `auto`(기본: Fal → Gemini → OpenAI) / `fal` / `gemini` / `openai` 강제 |
| `COUPANG_PARTNERS_ACCESS_KEY`, `COUPANG_PARTNERS_SECRET_KEY` | 쿠팡 파트너스 Open API 승인 후 (현재 스텁) |
| `AMAZON_PAAPI_ACCESS_KEY`, `AMAZON_PAAPI_SECRET_KEY`, `AMAZON_PAAPI_PARTNER_TAG` | Amazon PA-API 5.0 승인 후 (현재 스텁) |

### 키 조합별 동작

| 설정 | Step 1 분석 | Step 2 이미지 |
| --- | --- | --- |
| 키 없음 | 데모 분석 (미리 작성한 진단 + 키트) | 시뮬레이션 미리보기(무드 필터) |
| `GEMINI_API_KEY` 만 | Gemini 비전 분석 | Gemini 이미지 편집 |
| `OPENAI_API_KEY` 만 | OpenAI 비전 분석 | OpenAI 이미지 편집 |
| `GEMINI_API_KEY` + `FAL_KEY` | Gemini 비전 분석 | Fal FLUX Kontext (품질 우선) |

---

## 4. Vercel 무료(Hobby) 배포 3단계

1. **GitHub 저장소에 올리기**
   ```bash
   cd work/roomfit-web
   git init && git add -A && git commit -m "feat: RoomFit website"
   git branch -M main
   git remote add origin https://github.com/<계정>/roomfit-web.git
   git push -u origin main
   ```
2. **Vercel에서 Import** — https://vercel.com/new 에서 방금 만든 저장소를 선택합니다. (Framework Preset: **Next.js** 자동 인식, Build Command `npm run build` 그대로)
3. **Environment Variables 입력 후 Deploy** — `GEMINI_API_KEY`(또는 `OPENAI_API_KEY`, 선택적으로 `FAL_KEY`)를 추가하고 **Deploy**. 키를 비워 두면 데모 모드로 바로 배포됩니다. 배포 후 나오는 `https://xxx.vercel.app` 주소가 한·영 RoomFit 사이트입니다.

> CLI로 한 번에: `npm i -g vercel && vercel` → 질문에 답하면 프리뷰 배포, `vercel --prod` 로 프로덕션 배포.
> `/api/transform` 은 `maxDuration = 60`초로 설정되어 있습니다. 더 여유 있게 쓰려면 Vercel 플랜·Fluid Compute 설정에 맞춰 `src/app/api/transform/route.ts` 의 값을 조정하세요.

---

## 5. API

### `POST /api/transform`

요청 (JSON)

```jsonc
{
  "image": "data:image/jpeg;base64,/9j/4AAQ...", // 브라우저에서 리사이즈된 사진 (png/jpeg/webp)
  "lang": "ko",              // "ko" | "en"
  "space": "room",           // "room" | "desk"
  "budgetIdx": 1,            // 0 | 1 | 2 | 3  → ko: 10만/30만/50만/100만 원+, en: $100/$250/$500/$1,000+
  "mood": "midcentury"       // "warm" | "minimal" | "gaming" | "midcentury" | "planterior" | "dark"
}
```

응답 (`TransformResult`)

```jsonc
{
  "mode": "live",            // "live" | "demo"
  "analysisProvider": "gemini",
  "imageProvider": "fal",    // null 이면 시뮬레이션 표시
  "analysis": {
    "summary": "…",          // 2문장 진단
    "existing": ["…"],       // 지금 방에 있는 것
    "problems": ["…"],       // 개선 포인트
    "strategy": ["…"]        // 배치 핵심 전략
  },
  "items": [
    {
      "id": "kr-ikea-tarnaby", "name": "…", "category": "조명",
      "platform": "이케아 코리아", "price": 29900, "priceDisplay": "₩29,900",
      "url": "https://…",
      "placementTip": "…",   // 이 사진 기준 어디에 둘지
      "utilityNote": "…",    // 기대 효과
      "reason": "…",         // 한 줄 핵심 요약(선택 이유)
      "rating": 4.8, "reviews": 421,
      "hotspot": { "x": 72.5, "y": 44.0 } // After 이미지 내 위치(0~100 %, 실패 시 기본 좌표)
    }
  ],
  "afterImage": "https://… 또는 data:image/…", // null 이면 클라이언트가 시뮬레이션
  "total": 144400, "remaining": 5600, "withinBudget": true,
  "notice": "demo-no-key | no-image-key | image-failed | analysis-failed"
}
```

- **Step 1** (`src/lib/ai/analyze.ts`): 사진 + 예산·무드 + 해당 언어 상품 풀 요약(`buildPoolSummary`)을 Gemini/OpenAI 비전 모델에 전달 → JSON `{summary, existing[], problems[], strategy[], items[{id, placement_tip, utility_note, why}]}`.
  - 결과 ID는 반드시 카탈로그에 존재하는 해당 지역 상품만 채택(`resolveRecommendations`), 4~8개·예산 이내로 보정(`fitToBudget`) — 넘치면 비싼 것부터 제외, 너무 적으면 키트로 대체.
  - 합계가 목표 예산의 65% 미만이면 같은 언어/공간/무드 풀에서 고단가 핵심 가구를 중복 없이 추가합니다(`topUpToBudget`, 최대 8개·예산 이내·75% 이상 목표).
  - 30만/50만/100만 원($250/$500/$1,000+) 티어는 프롬프트에서 고단가 핵심 가구(모션·스탠딩 데스크, 인체공학 의자, 윙체어, 호텔 침구 등) 1~3개를 우선 포함하고 총합 75~95%를 맞추도록 지시합니다.
  - 프롬프트에 인테리어 전문가 원리(60-30-10 컬러, 조명 3단 레이어링, 포컬 포인트 1개+러그 앵커링, 동선 75cm·기존 기기 보존, 무드 6종 전용 스타일)를 내장합니다.
- **Step 2** (`src/lib/ai/image-edit.ts`): 선별 아이템·배치 팁·무드로 편집 프롬프트(`buildEditPrompt`)를 만들고, 실제 제품 사진 레퍼런스를 함께 보내 "창문·벽·카메라 구도 유지, 인테리어만 변경" After 이미지를 생성.
  - **멀티 이미지 레퍼런스**: `loadReferenceImages`(`src/lib/ai/reference-images.ts`)가 추천 아이템의 `imagePath` 중 실제 파일이 있는 것을 최대 5장까지 읽어 base64 로 첨부합니다. **이미지 1 = 유저 방 사진, 이미지 2..N = 실제 제품 사진**.
  - **Gemini** (`gemini-3.1-flash-image`): `contents[0].parts = [방 사진 inlineData, ...제품 사진 inlineData, 프롬프트]`.
  - **OpenAI** (`gpt-image-1` `/v1/images/edits`): `image[]` 멀티 파일 파라미터(방 사진 + 레퍼런스 제품 사진들) + `input_fidelity: high`.
  - **Fal.ai**: `fal-ai/flux-pro/kontext/multi`에 `image_urls: [방 사진, ...제품 사진]` 전달(`enhance_prompt: false`). 멀티 호출이 실패하면 같은 키로 단일 `fal-ai/flux-pro/kontext`(`image_url`, 레퍼런스 없는 기존 프롬프트)에 안전 폴백합니다.
  - 프롬프트에는 `Image 1 is the user's room (keep walls, windows, floor, camera angle unchanged). Reference Images 2..N are the exact products to place: [2] 상품명 — 배치 위치 ...` 형식과 "레퍼런스 사진의 배경·사람·로고는 무시하고 제품 자체만 참고" 규칙이 들어갑니다. 레퍼런스가 없으면 기존 단일 이미지 프롬프트 그대로 동작합니다.
- **Step 2-B** (`src/lib/ai/hotspots.ts`): After 이미지 생성 직후 `gemini-3.5-flash-lite`(또는 OpenAI)로 After 이미지와 선정 아이템(`id`, `name`)을 넘겨 각 아이템의 실제 화면 위치 `{ id, x, y }`(0~100 %)를 경량 추출합니다. 실패하거나 데모/시뮬레이션 모드이면 `src/lib/hotspots.ts`의 공간·예산 티어·카테고리 기반 기본 좌표로 폴백합니다.
- 어떤 단계가 실패해도 **200 + 데모 결과 + `notice` 코드**로 폴백해 화면이 깨지지 않습니다.

### `GET /api/config`

`{ "analysis": "gemini" | "openai" | null, "image": "fal" | "gemini" | "openai" | null, "demo": boolean }`
— 키 값은 내려보내지 않고, 데모 배너·CTA 문구를 고르는 데만 사용합니다.

---

## 6. 프로젝트 구조

```
work/roomfit-web/
├─ public/products/              # 실제 제품 레퍼런스 사진 131종 ({id}.jpg, 640px JPEG)
├─ public/samples/               # 샘플 Before 2장 + 무드별 After 12장 (원룸·책상 × 무드 6종)
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx              # 메타데이터·Pretendard·테마 초기화 스크립트
│  │  ├─ page.tsx                # <RoomFitApp />
│  │  ├─ globals.css             # 디자인 토큰(라이트/다크) + 비교 슬라이더 CSS
│  │  ├─ icon.svg                # 파비콘
│  │  └─ api/
│  │     ├─ config/route.ts      # 공개 설정(데모 여부)
│  │     └─ transform/route.ts   # 2단계 파이프라인 엔드포인트
│  ├─ components/
│  │  ├─ RoomFitApp.tsx          # 상태·업로드·변환·언어·테마 오케스트레이션
│  │  ├─ Header.tsx              # 로고 · KR 🇰🇷 / EN 🇺🇸 토글 · 다크모드 버튼
│  │  ├─ Controls.tsx            # 공간/예산/무드 칩
│  │  ├─ PhotoCard.tsx           # 사진 카드(슬라이더·드롭존·진행률·오류·CTA·입체 뷰어 버튼)
│  │  ├─ CompareSlider.tsx       # Before/After 슬라이더 (확정 방향 사양, 클릭 시 뷰어 열기)
│  │  ├─ RoomViewerModal.tsx     # 큰 화면 3D 입체 뷰어 · 가구 핫스팟 핀 · 상품 팝업
│  │  ├─ PendingAnalysisCard.tsx # 업로드 후 변환 전/설정 변경 대기 안내 카드
│  │  ├─ UploadDropzone.tsx      # 드래그&드롭 업로드 영역
│  │  ├─ DemoBanner.tsx          # 데모 모드 안내 배너
│  │  ├─ AnalysisCard.tsx        # 현재 방 진단 & 배치 핵심 전략 (항상 펼침)
│  │  ├─ ItemList.tsx            # 총 견적·예산 바 + 아코디언 아이템 카드
│  │  ├─ HowItWorks.tsx          # 3단계 안내 + 푸터
│  │  └─ icons.tsx               # 인라인 SVG 아이콘
│  ├─ data/curated-items.json    # 상품 DB (KR 37 · EN 26 · 키트 36, 각 상품 imagePath 포함)
│  └─ lib/
│     ├─ types.ts                # 공용 타입
│     ├─ catalog.ts              # 카탈로그 조회·통화 포맷·판매처 배지·프롬프트용 풀 요약
│     ├─ demo.ts                 # 데모/샘플 분석(진단·전략) + 키트 → 결과
│     ├─ i18n.ts                 # 한·영 UI 문구 사전 (키 누락 시 TS가 잡음)
│     ├─ hotspots.ts             # 가구 핫스팟 기본 좌표(공간·예산·카테고리) · 폴백 유틸
│     ├─ recommend.ts            # AI 선택 → 카탈로그 병합 + 예산·개수 보정 + 고예산대 보충
│     ├─ image-client.ts         # 브라우저 캔버스 리사이즈·data URL 변환
│     ├─ sim.ts                  # 데모 시뮬레이션 필터(무드별)
│     ├─ samples.ts              # 샘플 이미지 경로
│     ├─ affiliate-sync.ts       # 제휴 가격 동기화 인터페이스/스텁
│     └─ ai/
│        ├─ providers.ts         # 공급자 선택·타임아웃·data URL 검증·JSON 파싱
│        ├─ prompts.ts           # Step 1/2 프롬프트 + Gemini responseSchema
│        ├─ analyze.ts           # Step 1 (Gemini / OpenAI 비전)
│        ├─ hotspots.ts          # Step 2-B After 이미지 가구 핫스팟 좌표 추출
│        ├─ reference-images.ts  # 실제 제품 사진 → base64 레퍼런스 로더 (최대 5장)
│        └─ image-edit.ts        # Step 2 멀티 레퍼런스 편집 (Fal Kontext multi / Gemini / OpenAI image[])
├─ .env.example
├─ next.config.ts
├─ tsconfig.json
└─ eslint.config.mjs
```

---

## 7. 제휴(어필리에이트) 실시간 가격 연동 — 승인 후 붙이는 곳

`src/lib/affiliate-sync.ts` 에 인터페이스와 스텁이 준비되어 있습니다.

```ts
import { syncAffiliatePrices, applyOffersToRecommended } from "@/lib/affiliate-sync";

const { offers } = await syncAffiliatePrices(catalogItems, { region: "KR" });
const synced = applyOffersToRecommended(recommendedItems, offers, "ko");
```

- **쿠팡 파트너스 Open API** (KR): `COUPANG_PARTNERS_ACCESS_KEY` / `COUPANG_PARTNERS_SECRET_KEY` — HMAC 서명 → 상품 검색 → `deeplinks` 로 제휴 URL 생성 후 `coupangPartnersProvider.fetchOffers` 구현.
- **Amazon PA-API 5.0** (EN): `AMAZON_PAAPI_*` — AWS SigV4 서명 → `GetItems` 의 `Offers.Listings.Price`·`Savings` 를 `amazonPaapiProvider.fetchOffers` 에서 파싱.
- 키가 없으면 `skipped` 로 남고 카탈로그 가격을 그대로 유지하므로, 승인 전에도 안전하게 배포할 수 있습니다.
- 제휴 링크를 켠 뒤에는 푸터/아이템 하단에 어필리에이트 고지 문구를 강화하세요 (현재 문구: `i18n.ts` 의 `disclaimer`).

---

## 8. 데이터 · 가격 안내

- 가격·재고는 2026-12-28~29 조회 기준의 대략적인 값이며 쿠폰·옵션·환율·재고에 따라 달라집니다.
- 상품 갱신은 `src/data/curated-items.json` 의 `verified_at`·`price`·`price_display` 를 수정하면 사이트에 바로 반영됩니다 (`work/roomfit/curated-items.md` 에 표 형태 요약).
- 구매 링크는 각 판매처의 실제 상품 페이지(또는 검색 페이지)로 연결됩니다. 지금은 제휴 링크가 붙어 있지 않습니다.
- 제품 레퍼런스 사진은 각 상품의 공식 상품 페이지·공식 판매처 대표 이미지에서 수집해 640px JPEG 로 저장했습니다. 상품별 원본 출처는 `work/roomfit/product-images.md` 에 정리되어 있습니다. 판매처 이미지의 저작권은 각 판매처·브랜드에 있습니다.

---

## 9. 트러블슈팅

| 증상 | 확인할 것 |
| --- | --- |
| 업로드 후 "분석 요청에 실패…" | `.env.local` 의 키 오타·잔액/쿼터 · 모델명(`GEMINI_MODEL`, `OPENAI_MODEL`)을 확인하고 다시 시도. 신규 Gemini 키는 `gemini-2.5-*` 모델이 404(no longer available)를 반환하므로 기본값(`gemini-3.5-flash-lite` / `gemini-3.1-flash-image`)을 사용하세요 |
| 분석은 되는데 After 가 시뮬레이션 | `FAL_KEY` 또는 이미지 모델 키(`GEMINI_IMAGE_MODEL`/`OPENAI_IMAGE_MODEL`) 확인. `notice: "no-image-key" \| "image-failed"` |
| 항상 데모 배너가 보임 | `.env.local` 을 바꾼 뒤 `npm run dev`(또는 Vercel 재배포)를 다시 시작해야 환경변수가 반영됩니다 |
| 슬라이더가 안 움직임 | 사진이 아직 변환 전이면 After 레이어가 없어 슬라이더가 비활성(자동 안내 문구) 상태입니다 — 샘플을 선택하거나 사진을 변환해 주세요 |
