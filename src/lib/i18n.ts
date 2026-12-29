import type { Lang, Mood, NoticeCode } from "./types";

/**
 * 한·영 UI 문구 사전.
 * ko 를 기준 타입으로 잡아 en 의 키가 빠지면 TypeScript 가 빌드 단계에서 잡아냅니다.
 */
export interface Dict {
  brandSub: string;
  themeToDark: string;
  themeToLight: string;
  langAria: string;

  heroBadge: string;
  heroSub: string;
  heroPoint1: string;
  heroPoint2: string;
  heroPoint3: string;

  controlsAria: string;
  labelSpace: string;
  labelBudget: string;
  labelMood: string;
  spaceRoom: string;
  spaceDesk: string;
  uploadChip: string;
  moods: Record<Mood, string>;
  moodShort: Record<Mood, string>;

  before: string;
  after: string;
  capAfterSample: string;
  capAfterLive: string;
  capAfterSim: string;
  capOwnPending: string;
  sampleNote: string;
  compareHint: string;
  compareAria: string;
  compareSoloHint: string;
  sliderSimBadge: string;

  viewerHint: string;
  viewerOpenCta: string;
  viewerTitle: string;
  viewerClose: string;
  viewerPinToggle: string;
  viewerZoomLabel: string;
  viewerZoomIn: string;
  viewerZoomOut: string;
  viewerResetView: string;
  viewerTiltHint: string;
  viewerPopupHint: string;
  viewerListLinked: (n: number) => string;
  viewerPinAria: (name: string) => string;
  viewerStageAria: string;

  pendingBadge: string;
  pendingNoPhotoTitle: string;
  pendingNoPhotoBody: string;
  pendingUploadTitle: string;
  pendingUploadBody: string;
  pendingStaleTitle: string;
  pendingStaleBody: string;

  dropTitle: string;
  dropSub: string;
  dropCta: string;
  dropAria: string;
  dragActive: string;

  replacePhoto: string;
  ctaTransform: string;
  ctaRetransform: string;
  ctaSampleTest: string;
  ctaDemoSim: string;

  busyAnalyze: string;
  busyRender: string;
  busySub: string;
  staleHint: string;

  errorTitle: string;
  retry: string;
  errType: string;
  errSize: string;
  errRead: string;

  demoTitleNoKey: string;
  demoBodyNoKey: string;
  demoTitleNoImage: string;
  demoBodyNoImage: string;
  demoReadmeNote: string;
  dismiss: string;

  analysisTitle: string;
  tagAi: string;
  tagSample: string;
  tagDemo: string;
  lblExisting: string;
  lblProblems: string;
  lblStrategy: string;

  listTitle: string;
  totalLabel: string;
  selectedCount: (n: number) => string;
  budgetOf: (budget: string) => string;
  remainOf: (amount: string) => string;
  overOf: (amount: string) => string;
  myPhotoBasis: string;

  placementLabel: string;
  utilityLabel: string;
  buyLabel: string;
  buyAria: (name: string) => string;
  ratingReviews: (rating: number, reviews: number | null) => string;
  priceNote: string;
  disclaimer: string;

  howTitle: string;
  howSub: string;
  howStep1Title: string;
  howStep1Body: string;
  howStep2Title: string;
  howStep2Body: string;
  howStep3Title: string;
  howStep3Body: string;

  footerTitle: string;
  footerNote: string;
  footerData: string;

  notices: Record<NoticeCode, string>;
}

const ko: Dict = {
  brandSub: "룸핏",
  themeToDark: "다크 모드로 전환",
  themeToLight: "라이트 모드로 전환",
  langAria: "언어 선택",

  heroBadge: "Interior Styling · 예산 맞춤 견적",
  heroSub:
    "방·책상 사진 한 장을 올리고 예산과 무드를 고르면, 공간을 분석해 Before/After 이미지와 실제 구매 리스트(가격·배치 팁·구매 링크)를 만들어 드려요.",
  heroPoint1: "실제 상품 DB · KR 68종 / EN 63종 · 키트 96개",
  heroPoint2: "10만 · 30만 · 50만 · 100만 원+ (또는 $100 · $250 · $500 · $1,000+)",
  heroPoint3: "창문·벽·구도는 그대로, 인테리어만 스타일링",

  controlsAria: "공간·예산·무드 선택",
  labelSpace: "공간",
  labelBudget: "예산",
  labelMood: "무드",
  spaceRoom: "원룸 자취방",
  spaceDesk: "컴퓨터 책상",
  uploadChip: "내 방 사진 올리기",
  moods: {
    warm: "웜톤 감성",
    minimal: "미니멀 화이트·우드",
    gaming: "데스크·게이밍",
    midcentury: "미드센추리 모던",
    planterior: "플랜테리어 · 카페",
    dark: "모던 다크 · 호텔",
  },
  moodShort: {
    warm: "웜톤",
    minimal: "미니멀",
    gaming: "게이밍",
    midcentury: "미드센추리",
    planterior: "플랜테리어",
    dark: "모던 다크",
  },

  before: "Before",
  after: "After",
  capAfterSample: "After 예시",
  capAfterLive: "After · 스타일링 결과",
  capAfterSim: "After · 시뮬레이션",
  capOwnPending: "내 사진 · 아직 변환 전",
  sampleNote:
    "샘플은 미리 만들어 둔 예시예요. 내 사진으로 변환하려면 위의 '내 방 사진 올리기'를 눌러주세요.",
  compareHint: "← Before · After →",
  compareAria:
    "Before와 After 비교 슬라이더 — 오른쪽으로 밀면 After가 펼쳐지고 왼쪽으로 밀면 Before가 보입니다",
  compareSoloHint: "스타일링 후 여기에 After가 표시돼요",
  sliderSimBadge: "데모 시뮬레이션",

  viewerHint:
    "사진을 클릭하면 큰 화면에서 입체로 둘러보고, 가구를 눌러 정보를 확인할 수 있어요",
  viewerOpenCta: "크게 보기 · 입체 뷰",
  viewerTitle: "큰 화면 입체 뷰어",
  viewerClose: "뷰어 닫기",
  viewerPinToggle: "가구 핀",
  viewerZoomLabel: "확대/축소",
  viewerZoomIn: "확대",
  viewerZoomOut: "축소",
  viewerResetView: "시점 초기화",
  viewerTiltHint: "마우스를 움직이거나 드래그해 공간을 입체적으로 둘러보세요",
  viewerPopupHint: "핀을 눌러 가구 정보를 확인하세요",
  viewerListLinked: (n) => `살 것 리스트 #${n}에 연결됨`,
  viewerPinAria: (name) => `${name} 위치 핀`,
  viewerStageAria: "After 공간 입체 뷰 — 마우스나 터치로 시점을 움직일 수 있습니다",

  pendingBadge: "스타일링 대기 중",
  pendingNoPhotoTitle: "사진을 올려주세요",
  pendingNoPhotoBody:
    "왼쪽 업로드 영역에 방 사진을 끌어다 놓거나 클릭해서 선택해 주세요.",
  pendingUploadTitle: "사진이 준비되었어요",
  pendingUploadBody:
    "[스타일링 시작]을 누르면 이 공간에 맞춘 진단과 추천 리스트가 생성됩니다.",
  pendingStaleTitle: "설정이 변경되었어요",
  pendingStaleBody: "[새 설정으로 다시 변환]을 눌러 주세요.",

  dropTitle: "사진을 여기로 끌어다 놓으세요",
  dropSub:
    "또는 클릭해서 파일 선택 · JPG·PNG·WebP · 브라우저에서 최대 1280px로 자동 리사이즈",
  dropCta: "사진 선택",
  dropAria: "방 사진 업로드 영역 — 클릭하거나 이미지를 끌어다 놓으세요",
  dragActive: "여기에 놓으면 바로 올라가요!",

  replacePhoto: "다른 사진",
  ctaTransform: "스타일링 시작",
  ctaRetransform: "새 설정으로 다시 변환",
  ctaSampleTest: "이 샘플로 스타일링 테스트",
  ctaDemoSim: "변환 시뮬레이션 보기",

  busyAnalyze: "방 사진을 분석하고 있어요…",
  busyRender: "After 이미지를 만들고 있어요…",
  busySub: "보통 20~60초 걸려요. 이 화면을 닫지 마세요.",
  staleHint:
    "설정이 바뀌어 예시 구성으로 다시 계산했어요. 스타일링을 다시 실행하면 새 설정으로 만들어 드려요.",

  errorTitle: "변환에 실패했어요",
  retry: "다시 시도",
  errType: "이미지 파일(JPG·PNG·WebP)만 올릴 수 있어요.",
  errSize: "25MB 이하의 이미지를 올려주세요.",
  errRead: "사진을 읽지 못했어요. 다른 이미지로 다시 시도해 주세요.",

  demoTitleNoKey: "데모 모드로 실행 중이에요",
  demoBodyNoKey:
    "지금은 미리 준비한 샘플 데이터로 체험 중이에요. .env.local 에 GEMINI_API_KEY(또는 OPENAI_API_KEY)를 넣으면 내 방 사진을 실제로 분석하고 After 이미지까지 만들어 드려요.",
  demoTitleNoImage: "공간 분석은 연결됨 · 이미지 변환은 데모",
  demoBodyNoImage:
    "텍스트 분석과 아이템 선별은 실제 모델이 하고 있어요. FAL_KEY 또는 GEMINI_API_KEY(이미지 모델)를 추가하면 After 사진도 실제로 생성됩니다.",
  demoReadmeNote: "키 발급처와 설정법은 README.md 참고",
  dismiss: "안내 닫기",

  analysisTitle: "공간 진단 & 배치 전략",
  tagAi: "공간 분석",
  tagSample: "샘플 분석",
  tagDemo: "데모 분석 예시",
  lblExisting: "지금 방에 있는 것",
  lblProblems: "개선 포인트",
  lblStrategy: "배치 핵심 전략",

  listTitle: "살 것 리스트",
  totalLabel: "총 견적",
  selectedCount: (n) => `${n}개 선택`,
  budgetOf: (budget) => `예산 ${budget}`,
  remainOf: (amount) => `남은 ${amount}`,
  overOf: (amount) => `${amount} 초과`,
  myPhotoBasis: "내 사진 기준",

  placementLabel: "어디에 둘까",
  utilityLabel: "기대 효과",
  buyLabel: "구매하기",
  buyAria: (name) => `${name} 구매 페이지 열기`,
  ratingReviews: (rating, reviews) =>
    reviews ? `★ ${rating} · 리뷰 ${reviews.toLocaleString("ko-KR")}` : `★ ${rating}`,
  priceNote:
    "가격은 2026-12-28~30 조회 기준이며 쿠폰·옵션·환율에 따라 달라질 수 있어요.",
  disclaimer:
    "구매 링크는 각 판매처의 상품 페이지로 바로 연결되며, 일부 링크는 향후 제휴 링크로 교체될 수 있어요.",

  howTitle: "어떻게 동작하나요?",
  howSub: "사진 한 장에서 구매 리스트까지, 2단계 스타일링 과정으로 처리해요.",
  howStep1Title: "사진 한 장 올리기",
  howStep1Body:
    "내 방·책상 사진을 끌어다 놓거나 파일을 고르면 브라우저에서 자동으로 리사이즈돼요. 아래 샘플로 먼저 체험해 봐도 좋아요.",
  howStep2Title: "예산·무드 고르기",
  howStep2Body:
    "예산 4단계와 무드 6종(웜톤·미니멀·게이밍·미드센추리·플랜테리어·모던 다크)을 고르면 방 사진을 분석해 진단하고, 그 구조에 맞는 핵심 아이템 4~8개를 예산 안에서 선별해요.",
  howStep3Title: "Before/After 비교 & 구매",
  howStep3Body:
    "창문·벽·구도는 그대로 두고 인테리어만 바뀐 After를 슬라이더로 비교하고, 체크박스로 총 견적을 조절한 뒤 바로 구매하세요.",

  footerTitle: "RoomFit · 룸핏",
  footerNote:
    "방 사진 한 장으로 끝내는 예산 맞춤 방 꾸미기 — 1인 개발 사이드 프로젝트",
  footerData: "상품·가격 데이터 기준일 2026-12-30 · 가격 및 재고는 변동될 수 있습니다.",

  notices: {
    "demo-no-key":
      "데모 모드예요 — .env.local 에 GEMINI_API_KEY(또는 OPENAI_API_KEY)를 넣으면 실제 사진으로 공간 분석·스타일링이 동작합니다.",
    "no-image-key":
      "공간 분석은 끝났어요. 이미지 변환 키(FAL_KEY 또는 GEMINI_API_KEY)가 없어 After 사진은 시뮬레이션으로 보여드려요.",
    "image-failed":
      "After 이미지 생성에 실패해 시뮬레이션으로 대신 보여드려요. 잠시 후 다시 시도해 주세요.",
    "analysis-failed":
      "분석 요청에 실패해 데모 분석으로 대신 보여드려요. 잠시 후 다시 시도해 주세요.",
  },
};

const en: Dict = {
  brandSub: "RoomFit",
  themeToDark: "Switch to dark mode",
  themeToLight: "Switch to light mode",
  langAria: "Language",

  heroBadge: "Interior Styling · Budget-fit shopping list",
  heroSub:
    "Upload one photo of your room or desk, pick a budget and a mood, and we diagnose the space — returning a Before/After image plus a real shopping list with prices, placement tips and buy links.",
  heroPoint1: "Real product DB · 68 KR / 63 EN items · 96 kits",
  heroPoint2: "$100 · $250 · $500 · $1,000+ (or ₩100k · ₩300k · ₩500k · ₩1M+)",
  heroPoint3: "Same window, walls & camera angle — only the interior changes",

  controlsAria: "Choose space, budget and mood",
  labelSpace: "Space",
  labelBudget: "Budget",
  labelMood: "Mood",
  spaceRoom: "Studio room",
  spaceDesk: "Desk zone",
  uploadChip: "Upload my photo",
  moods: {
    warm: "Warm & Cozy",
    minimal: "Minimal White & Wood",
    gaming: "Desk & Gaming",
    midcentury: "Mid-Century Modern",
    planterior: "Biophilic & Cafe",
    dark: "Modern Dark & Hotel",
  },
  moodShort: {
    warm: "Warm",
    minimal: "Minimal",
    gaming: "Gaming",
    midcentury: "Mid-Century",
    planterior: "Planterior",
    dark: "Dark Hotel",
  },

  before: "Before",
  after: "After",
  capAfterSample: "After preview",
  capAfterLive: "After · styled result",
  capAfterSim: "After · simulation",
  capOwnPending: "Your photo · not transformed yet",
  sampleNote:
    "Samples are pre-made previews. To transform your own photo, tap 'Upload my photo' above.",
  compareHint: "← Before · After →",
  compareAria:
    "Before and After comparison slider — slide right to reveal After, slide left to see Before",
  compareSoloHint: "Your After image appears here after styling",
  sliderSimBadge: "Demo simulation",

  viewerHint:
    "Click the photo to explore it in a large 3D view and tap the furniture pins to see details",
  viewerOpenCta: "Open 3D viewer",
  viewerTitle: "Large 3D room viewer",
  viewerClose: "Close viewer",
  viewerPinToggle: "Furniture pins",
  viewerZoomLabel: "Zoom",
  viewerZoomIn: "Zoom in",
  viewerZoomOut: "Zoom out",
  viewerResetView: "Reset view",
  viewerTiltHint: "Move your mouse or drag to look around the space in 3D",
  viewerPopupHint: "Tap a pin to see the furniture details",
  viewerListLinked: (n) => `Linked to shopping list #${n}`,
  viewerPinAria: (name) => `Location pin for ${name}`,
  viewerStageAria: "After room 3D view — move with mouse or touch to tilt the view",

  pendingBadge: "Ready to style",
  pendingNoPhotoTitle: "Add your photo first",
  pendingNoPhotoBody:
    "Drag a room photo into the upload area on the left, or click it to choose a file.",
  pendingUploadTitle: "Your photo is ready",
  pendingUploadBody:
    "Press [Start styling] to generate a diagnosis and shopping list tailored to this space.",
  pendingStaleTitle: "Settings changed",
  pendingStaleBody: "Press [Re-run with new settings] to refresh the result.",

  dropTitle: "Drop your photo here",
  dropSub:
    "or click to choose a file · JPG, PNG, WebP · auto-resized in your browser up to 1280px",
  dropCta: "Choose photo",
  dropAria: "Room photo upload area — click or drag an image here",
  dragActive: "Drop it right here!",

  replacePhoto: "Change photo",
  ctaTransform: "Start styling",
  ctaRetransform: "Re-run with new settings",
  ctaSampleTest: "Test styling on this sample",
  ctaDemoSim: "Run demo transform",

  busyAnalyze: "Analysing your space…",
  busyRender: "Rendering your After image…",
  busySub: "Usually takes 20–60 seconds. Please keep this tab open.",
  staleHint:
    "Settings changed, so the preview was recalculated. Run the styling again to build the new setup.",

  errorTitle: "Transform failed",
  retry: "Try again",
  errType: "Only image files (JPG, PNG, WebP) are supported.",
  errSize: "Please use an image under 25 MB.",
  errRead: "Couldn't read that photo. Please try another image.",

  demoTitleNoKey: "You're running in demo mode",
  demoBodyNoKey:
    "You're exploring with prepared sample data. Add GEMINI_API_KEY (or OPENAI_API_KEY) to .env.local and RoomFit will analyse your own photo and generate a real After image.",
  demoTitleNoImage: "Space analysis is live · image styling is demo",
  demoBodyNoImage:
    "Text analysis and item selection are done by the live model. Add FAL_KEY or a GEMINI_API_KEY image model to generate real After photos too.",
  demoReadmeNote: "See README.md for API keys and setup",
  dismiss: "Dismiss",

  analysisTitle: "Space diagnosis & layout plan",
  tagAi: "Space analysis",
  tagSample: "Sample analysis",
  tagDemo: "Demo analysis",
  lblExisting: "Already in the room",
  lblProblems: "What to fix",
  lblStrategy: "Core layout strategy",

  listTitle: "Shopping list",
  totalLabel: "Estimated total",
  selectedCount: (n) => `${n} selected`,
  budgetOf: (budget) => `Budget ${budget}`,
  remainOf: (amount) => `${amount} left`,
  overOf: (amount) => `${amount} over`,
  myPhotoBasis: "based on your photo",

  placementLabel: "Where to put it",
  utilityLabel: "Why it works",
  buyLabel: "View deal",
  buyAria: (name) => `Open the deal page for ${name}`,
  ratingReviews: (rating, reviews) =>
    reviews ? `★ ${rating} · ${reviews.toLocaleString("en-US")} reviews` : `★ ${rating}`,
  priceNote:
    "Prices were checked on 28–30 Dec 2026 and may vary with coupons, options or FX rates.",
  disclaimer:
    "Buy links go straight to each retailer's product page; some links may become affiliate links later.",

  howTitle: "How it works",
  howSub: "From one photo to a checkout-ready list, handled in two styling steps.",
  howStep1Title: "Upload one photo",
  howStep1Body:
    "Drag in a photo of your room or desk (or pick a file) — it's resized right in your browser. You can also start with the samples below.",
  howStep2Title: "Pick budget & mood",
  howStep2Body:
    "Choose one of four budget tiers and six moods (Warm, Minimal, Gaming, Mid-Century, Planterior, Dark Hotel). We diagnose the photo and select 4–8 key items that fit your room and stay inside the budget.",
  howStep3Title: "Compare & shop",
  howStep3Body:
    "Slide between Before and After to see the same window, walls and angle with a new interior, tick items to adjust the total, then buy in one tap.",

  footerTitle: "RoomFit",
  footerNote: "Budget-fit room makeovers from a single photo — an indie side project",
  footerData: "Product & price data as of 30 Dec 2026 · Prices and stock may change.",

  notices: {
    "demo-no-key":
      "Demo mode — add GEMINI_API_KEY (or OPENAI_API_KEY) to .env.local to analyse and transform real photos.",
    "no-image-key":
      "Analysis is done. No image-edit key (FAL_KEY or GEMINI_API_KEY) is configured, so the After image is a simulation.",
    "image-failed":
      "Image generation failed, so we're showing a simulated preview instead. Please try again in a moment.",
    "analysis-failed":
      "The analysis request failed, so we're showing the demo analysis instead. Please try again shortly.",
  },
};

export const STRINGS: Record<Lang, Dict> = { ko, en };

export function getStrings(lang: Lang): Dict {
  return STRINGS[lang] ?? STRINGS.ko;
}
