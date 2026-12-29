/**
 * 데모 모드(API 키 미설정) / 샘플 미리보기용 결정적(deterministic) 분석 결과.
 * - 클라이언트: 샘플 방·예산·무드를 바꿀 때 즉시 미리보기로 사용
 * - 서버(/api/transform): API 키가 없거나 AI 호출이 실패했을 때 폴백으로 사용
 */
import {
  BUDGET_VALUES,
  getKit,
  kitRationale,
  kitToRecommendedItems,
  roundMoney,
} from "./catalog";
import { applyFallbackHotspots } from "./hotspots";
import type {
  Analysis,
  Lang,
  Mood,
  Space,
  TransformResult,
} from "./types";

interface Diagnosis {
  summary: string;
  existing: string[];
  problems: string[];
}

const DIAGNOSIS: Record<Lang, Record<Space, Record<Mood, Diagnosis>>> = {
  ko: {
    room: {
      warm: {
        summary:
          "깔끔하게 정돈된 원룸 자취방이에요. 침구와 바닥까지 단정하지만 천장 형광등 하나에만 의존해 어딘가 싸늘하고, 휑한 벽과 바닥이 '이사 온 날' 같은 밋밋한 느낌이에요.",
        existing: [
          "벽 쪽에 정리된 낮은 침대와 회색 차렵이불",
          "커튼 없는 창문 블라인드",
          "노트북이 놓인 작은 책상·회색 의자",
          "미니 냉장고와 천장 형광등",
        ],
        problems: [
          "천장 형광등 1개뿐이라 공간이 차갑고 단조로움",
          "침구가 회색 한 톤이라 침대 주변이 밋밋함",
          "벽면이 비어 있어 공간이 임시적으로 보임",
          "러그 하나 없어 발밑이 허전함",
        ],
      },
      minimal: {
        summary:
          "화이트·우드 중심으로 단정하게 정리된 원룸이에요. 기본 가구는 깔끔하지만 커튼·러그·수납이 없어 벽과 바닥이 휑하고, 조명이 단조로워 공간이 밋밋해 보여요.",
        existing: [
          "낮은 침대·매트리스와 회색 침구",
          "블라인드만 있는 창문",
          "노트북·책상·의자",
          "미니 냉장고",
        ],
        problems: [
          "천장등 하나로 조명이 단조로움",
          "커튼·러그가 없어 벽과 바닥이 허전함",
          "수납이 없어 잡화를 담을 곳이 부족",
          "벽면 여백이 많아 밋밋함",
        ],
      },
      gaming: {
        summary:
          "침실과 책상존이 한 공간에 있는 원룸이에요. 정리는 잘 돼 있지만 모니터암·라이트바·매트 같은 데스크 장비가 없어 작업 환경이 임시적이고, 밤 분위기를 살릴 조명도 부족해요.",
        existing: [
          "정리된 낮은 침대",
          "노트북이 놓인 작은 책상·의자",
          "미니 냉장고",
          "블라인드만 있는 창문",
        ],
        problems: [
          "책상 위 조명·매트 등 데스크 장비 부재",
          "RGB·무드 조명이 없어 밤 분위기가 밋밋함",
          "수납이 없어 잡화를 담을 곳이 부족",
          "벽과 바닥이 비어 공간이 밋밋함",
        ],
      },
      midcentury: {
        summary:
          "깔끔하지만 범용적인 회색 침구와 평범한 가구가 놓인 원룸이에요. 월넛·테라코타 같은 미드센추리 컬러와 조형 램프, 라운지 체어가 없어 1950~60년대 빈티지 무드의 개성이 부족해요.",
        existing: [
          "낮은 침대와 회색 침구",
          "블라인드만 있는 창문",
          "노트북이 놓인 원목 책상·회색 의자",
          "미니 냉장고와 천장등",
        ],
        problems: [
          "컬러가 회색·우드 2색뿐이라 개성이 없음",
          "포컬 포인트(윙체어·아치 거울·조형 램프) 부재",
          "천장등 하나로 저녁 분위기가 밋밋함",
          "바닥에 러그가 없어 가구가 떠 보임",
        ],
      },
      planterior: {
        summary:
          "정돈된 원룸이지만 초록 식물과 라탄·오크 소재가 전혀 없어 생기가 떨어져요. 창가가 비어 있어 카페처럼 앉아 쉴 코너를 만들지 못하고 있어요.",
        existing: [
          "낮은 침대·회색 침구",
          "블라인드만 있는 창문",
          "작은 책상과 의자",
          "미니 냉장고",
        ],
        problems: [
          "식물이 없어 공간에 생기·습도가 부족",
          "창가가 비어 카페 코너가 없음",
          "패브릭·커튼이 밋밋해 카페 감성 부족",
          "라탄·펜던트 같은 따뜻한 포인트 조명 부재",
        ],
      },
      dark: {
        summary:
          "화이트 벽과 회색 침구가 밝고 평범한 원룸이에요. 차콜·블랙 메탈·스모크 글래스 같은 어두운 소재와 저채도 호텔식 조명이 없어 밤의 분위기가 나지 않아요.",
        existing: [
          "낮은 침대와 회색 침구",
          "블라인드만 있는 창문",
          "원목 책상과 회색 의자",
          "미니 냉장고·천장등",
        ],
        problems: [
          "밝은 벽·바닥만 있어 호텔 같은 무게감 부재",
          "간접·포인트 조명이 없어 밤이 밋밋함",
          "블랙/차콜 가구와 아트월 부재",
          "암막커튼이 없어 빛을 제어하지 못함",
        ],
      },
    },
    desk: {
      warm: {
        summary:
          "모니터와 키보드가 깔끔하게 놓인 우드 책상이에요. 책상 자체는 좋지만 데스크매트·조명·정리함이 없어 오래 앉아 있기엔 싸늘하고, 빈 벽과 빈 책상 위가 밋밋해 보여요.",
        existing: [
          "꺼진 모니터 1대",
          "키보드·마우스",
          "밑이 비어 있는 원목 책상",
          "아무것도 없는 흰 벽",
        ],
        problems: [
          "데스크매트가 없어 책상면이 차갑고 미끄러움",
          "모니터 위 조명이 없어 화면 빛에만 의존",
          "정리함·소품이 없어 임시적인 느낌",
          "벽면과 책상 밑 공간이 비어 밋밋함",
        ],
      },
      minimal: {
        summary:
          "화이트 벽 앞에 모니터·키보드만 단정하게 놓인 기본 책상이에요. 선정리와 조명, 작은 수납만 더해도 '호텔 데스크' 같은 정돈된 느낌이 완성돼요.",
        existing: ["모니터", "키보드·마우스", "원목 책상", "빈 흰 벽"],
        problems: [
          "모니터 조명이 없어 천장등에만 의존",
          "작은 물건을 담을 수납이 부족",
          "데스크매트가 없어 책상면이 비어 보임",
          "벽면이 비어 밋밋함",
        ],
      },
      gaming: {
        summary:
          "모니터·키보드만 놓인 기본 책상 세팅이에요. 게이밍·데스크 무드를 살릴 조명과 매트, 선정리만 더해도 화면 속 같은 데스크가 돼요.",
        existing: [
          "모니터·키보드·마우스",
          "원목 책상",
          "빈 흰 벽",
          "켜지 않은 천장등",
        ],
        problems: [
          "RGB·무드 조명이 없어 밤 분위기가 밋밋함",
          "데스크매트 없이 노출된 책상면",
          "선정리 장비가 없어 책상 밑이 비어 있음",
          "작은 물건을 정리할 수납 부재",
        ],
      },
      midcentury: {
        summary:
          "원목 책상 위 모니터·키보드만 놓인 기본 책상이에요. 월넛 리저·버섯 램프·브라운 매트 같은 미드센추리 소품이 없어 책상 본연의 따뜻한 나뭇결이 살지 않아요.",
        existing: [
          "모니터·키보드·마우스",
          "원목 책상",
          "빈 흰 벽",
          "천장등",
        ],
        problems: [
          "모니터 받침·리저가 없어 화면 높이가 안 맞음",
          "브라운·월넛 소품이 없어 미드센추리 무드 부재",
          "벽면 아트·포스터 부재",
          "포인트 조명 부재",
        ],
      },
      planterior: {
        summary:
          "흰 벽 앞 원목 책상 하나만 있는 삭막한 책상존이에요. 식물·라탄·세이지 그린 소재가 없어 오래 앉아 있어도 자연의 기운이 느껴지지 않아요.",
        existing: [
          "모니터·키보드·마우스",
          "원목 책상",
          "빈 흰 벽",
          "천장등",
        ],
        problems: [
          "식물이 전혀 없어 생기 부족",
          "데스크매트·소품이 없어 책상면이 차가움",
          "라탄·우드 포인트 조명 부재",
          "벽면이 비어 카페 감성 부재",
        ],
      },
      dark: {
        summary:
          "밝은 흰 벽과 원목 책상만 놓인 기본 책상이에요. 매트 블랙 매트·스모크 글래스 램프·모노크롬 아트가 없어 모던 다크 호텔 같은 집중되는 밤 분위기를 만들지 못해요.",
        existing: [
          "모니터·키보드·마우스",
          "원목 책상",
          "빈 흰 벽",
          "천장등",
        ],
        problems: [
          "어두운 톤 매트와 소품 부재",
          "스모크·블랙 조명 부재로 밤 분위기 밋밋",
          "벽면 아트월 부재",
          "블랙 수납·소품 부재",
        ],
      },
    },
  },
  en: {
    room: {
      warm: {
        summary:
          "A tidy studio room — bedding and floor are neat, but with only one ceiling fluorescent it feels cold, and the bare walls and floor still read like 'just moved in'.",
        existing: [
          "Low bed by the wall with a grey duvet, neatly made",
          "Window with blinds and no curtain",
          "Small wooden desk with a laptop and grey chair",
          "Mini fridge and ceiling fluorescent",
        ],
        problems: [
          "One ceiling fluorescent — cold, flat light",
          "Grey bedding on one tone makes the bed zone dull",
          "Empty walls make the space feel temporary",
          "No rug — the floor feels bare",
        ],
      },
      minimal: {
        summary:
          "A tidy white-and-wood studio. The basic furniture is clean, but with no curtains, rug or storage the walls and floor feel empty, and the single light makes the room feel flat.",
        existing: [
          "Low bed / mattress with grey bedding",
          "Window with blinds only",
          "Laptop, desk and chair",
          "Mini fridge",
        ],
        problems: [
          "One ceiling light — flat lighting",
          "No curtains or rug — bare walls and floor",
          "No storage for small items",
          "Lots of empty wall space",
        ],
      },
      gaming: {
        summary:
          "A studio where the bed and desk share one room. Everything is tidy, but with no monitor arm, light bar or desk mat the workspace feels temporary and the evening mood is missing.",
        existing: [
          "Neat low bed",
          "Desk with a laptop and grey chair",
          "Mini fridge",
          "Window with blinds only",
        ],
        problems: [
          "No desk lighting, mat or desk gear",
          "No RGB or ambient light for the evening",
          "No storage for small items",
          "Bare walls and floor look plain",
        ],
      },
      midcentury: {
        summary:
          "A tidy studio with generic grey bedding and plain furniture. Without walnut, terracotta, sculptural lamps or a lounge chair, it lacks 1950s–60s mid-century character.",
        existing: [
          "Low bed with grey duvet",
          "Window with blinds only",
          "Wooden desk with laptop and grey chair",
          "Mini fridge and ceiling light",
        ],
        problems: [
          "Only grey and wood tones — no personality",
          "No focal point (wing chair, arch mirror, sculptural lamp)",
          "One ceiling light — flat evening mood",
          "No rug, so the furniture floats",
        ],
      },
      planterior: {
        summary:
          "A neat studio with no plants, rattan or oak accents, so it feels lifeless. The window corner is empty — there is no café spot to sit and relax.",
        existing: [
          "Low bed with grey bedding",
          "Window with blinds only",
          "Small desk and chair",
          "Mini fridge",
        ],
        problems: [
          "No plants — no freshness or humidity",
          "Window corner empty — no café nook",
          "Flat fabric and curtains",
          "No rattan or pendant accent lighting",
        ],
      },
      dark: {
        summary:
          "White walls and grey bedding make this studio bright and ordinary. Without charcoal, black metal or smoked glass and low-key hotel lighting, it has no night-time atmosphere.",
        existing: [
          "Low bed with grey duvet",
          "Window with blinds only",
          "Wooden desk and grey chair",
          "Mini fridge and ceiling light",
        ],
        problems: [
          "Bright walls and floor — no hotel weight",
          "No accent or indirect lighting for the evening",
          "No black/charcoal furniture or art wall",
          "No blackout curtain to control light",
        ],
      },
    },
    desk: {
      warm: {
        summary:
          "A neat wooden desk with just a monitor and keyboard. The desk itself is good, but without a mat, lighting or organizers it feels cold for long sessions — and the empty wall and desktop look plain.",
        existing: [
          "One monitor (switched off)",
          "Keyboard and mouse",
          "Wooden desk with open space underneath",
          "Plain white wall",
        ],
        problems: [
          "No desk mat — cold, slippery surface",
          "No monitor lighting, so you rely on screen glare",
          "No organizers or small items — feels temporary",
          "Bare wall and empty under-desk",
        ],
      },
      minimal: {
        summary:
          "A clean basic desk with just a monitor and keyboard against a white wall. Add cable management, lighting and a little storage and it turns into a hotel-style desk.",
        existing: ["Monitor", "Keyboard and mouse", "Wooden desk", "Plain white wall"],
        problems: [
          "No monitor lighting — relies on the ceiling light",
          "Not enough storage for small items",
          "No desk mat — bare desktop",
          "Bare wall looks plain",
        ],
      },
      gaming: {
        summary:
          "A basic desk setup with only a monitor and keyboard. Add mood lighting, a desk mat and cable management and it becomes the gaming desk you see on screen.",
        existing: [
          "Monitor, keyboard and mouse",
          "Wooden desk",
          "Plain white wall",
          "Ceiling light",
        ],
        problems: [
          "No RGB or ambient lighting for the night",
          "Bare desktop with no desk mat",
          "No cable management — empty under-desk",
          "No storage for small items",
        ],
      },
      midcentury: {
        summary:
          "Just a monitor and keyboard on a wooden desk. Without a walnut riser, mushroom lamp or brown mat, the warm wood grain never gets styled into a mid-century look.",
        existing: [
          "Monitor, keyboard and mouse",
          "Wooden desk",
          "Plain white wall",
          "Ceiling light",
        ],
        problems: [
          "No monitor riser — screen height is off",
          "No brown or walnut accents — no mid-century mood",
          "Blank wall — no art",
          "No accent lighting",
        ],
      },
      planterior: {
        summary:
          "A bare desk against a white wall. With no plants, rattan or sage green, even long sessions feel disconnected from nature.",
        existing: [
          "Monitor, keyboard and mouse",
          "Wooden desk",
          "Plain white wall",
          "Ceiling light",
        ],
        problems: [
          "No plants at all",
          "No desk mat or accessories — cold surface",
          "No rattan or wood accent lamp",
          "Bare wall — no café character",
        ],
      },
      dark: {
        summary:
          "A bright white wall and plain wooden desk. Without a matte black mat, smoked glass lamp or monochrome art, there is no focused late-night hotel-desk mood.",
        existing: [
          "Monitor, keyboard and mouse",
          "Wooden desk",
          "Plain white wall",
          "Ceiling light",
        ],
        problems: [
          "No dark mat or accessories",
          "No smoked or black lighting for the night",
          "No art wall",
          "No black storage or accents",
        ],
      },
    },
  },
};

const MOOD_STRATEGY: Record<Lang, Record<Mood, string[]>> = {
  ko: {
    warm: [
      "조명을 3단 레이어링 — 메인 조명 + 웜톤 무드등(2700K) + 간접등으로 저녁 공간의 온도를 올린다",
      "60-30-10: 바탕 60% 크림·베이지 침구·러그, 보조 30% 우드 가구·커튼, 포인트 10% 캐러멜 쿠션과 조명으로 채운다",
      "우드 소재 아이템을 1~2개 섞어 차가운 방에 따뜻한 질감을 더한다",
    ],
    minimal: [
      "60-30-10: 화이트·아이보리·라이트 우드 3색 안에서 바탕 60%·보조 30%를 맞추고 포인트 10%는 작은 식물 하나로 끝낸다",
      "보이는 잡화는 바구니·수납장에 숨기고 '빈 면'을 최대한 남긴다",
      "커튼과 침구를 같은 화이트 계열로 맞춰 정돈된 인상을 만든다",
    ],
    gaming: [
      "책상존부터 — 모니터 위 라이트바로 화면 빛에만 의존하지 않게 한다",
      "RGB·무드 조명으로 밤 분위기를 만들고, 데스크매트로 책상면을 한 덩어리로 묶는다",
      "케이블은 트레이·정리함에 숨겨 책상 밑과 바닥을 비운다",
    ],
    midcentury: [
      "60-30-10: 바탕 60% 크림·웜 화이트, 보조 30% 월넛 가구(윙체어·사이드보드), 포인트 10% 테라코타·머스타드 쿠션과 버섯 램프로 채운다",
      "조명 3단 레이어링 — 천장등 + 버섯·글로브 램프(2700K) + 간접 스탠드로 그림자 깊이를 만든다",
      "포컬 포인트는 윙체어나 아치 거울 1개로 정하고, 테라코타 패턴 러그가 체어·침대 앞다리를 걸치게 앵커링한다",
    ],
    planterior: [
      "60-30-10: 바탕 60% 화이트·오크, 보조 30% 세이지 그린(커튼·쿠션·러그), 포인트 10% 라탄 펜던트와 대형 식물 잎으로 채운다",
      "창가에 원형 카페 테이블+위시본 체어 1~2개로 카페 코너를 만들고, 식물은 바닥·화분대·선반 3단 높이로 배치한다",
      "조명은 창 자연광+라탄 펜던트(2700K)+테이블 램프 3단으로, 잎 그림자가 벽에 지도록 한다",
    ],
    dark: [
      "60-30-10: 바탕 60% 차콜·그래파이트(침구·러그·암막커튼), 보조 30% 블랙 메탈·월넛(드레서·사이드보드), 포인트 10% 스모크 글래스·브라스·2700K 조명으로 채운다",
      "조명 3단 레이어링 — 낮게 조절한 천장등 + 플로어 램프 + 스모크 테이블 램프로 어두운 빛 웅덩이를 만든다",
      "포컬 포인트는 모노크롬 추상 아트월 또는 아치 거울 1개로 정하고, 다크 러그가 가구 앞다리를 걸치게 앵커링한다",
    ],
  },
  en: {
    warm: [
      "Layer the lighting — a main light plus warm 2700K accent lamps and indirect light to raise the evening warmth",
      "60-30-10: 60% cream-beige bedding and rug, 30% wood furniture and curtains, 10% caramel cushions and lamp glow",
      "Add one or two wood pieces to give the room a warmer texture",
    ],
    minimal: [
      "60-30-10: stay inside white, ivory and pale oak — 60% base, 30% secondary, and a single small plant as the 10% accent",
      "Hide visible clutter in baskets and cabinets, and keep as much blank surface as possible",
      "Match curtains and bedding in the same white family for a tidy, hotel-like look",
    ],
    gaming: [
      "Start with the desk zone — a monitor light bar so you're not squinting at screen glare",
      "Add RGB/ambient lighting for the night mood and a desk mat to tie the work surface together",
      "Hide cables in trays and boxes so the floor and under-desk stay clear",
    ],
    midcentury: [
      "60-30-10: 60% cream warm-white base, 30% walnut furniture (wing chair, sideboard), 10% terracotta and mustard cushions plus a mushroom lamp",
      "Three-layer lighting — ceiling light + mushroom/globe lamp at 2700K + an indirect stand lamp for shadow depth",
      "Make one focal point (wing chair or arched mirror) and anchor it with a terracotta rug running under the front legs",
    ],
    planterior: [
      "60-30-10: 60% white and oak, 30% sage green (curtains, cushions, rug), 10% rattan pendant and big plant leaves",
      "Build a café nook by the window with a round table and one or two wishbone chairs; stage plants at three heights (floor, stand, shelf)",
      "Light in three layers — window daylight + rattan pendant (2700K) + a table lamp, so leaf shadows fall on the wall",
    ],
    dark: [
      "60-30-10: 60% charcoal and graphite (bedding, rug, blackout curtain), 30% black metal and walnut (dresser, sideboard), 10% smoked glass, brass and 2700K glow",
      "Three-layer lighting — dimmed ceiling light + floor lamp + smoked-glass table lamp for pools of warm light",
      "Set one focal point (monochrome abstract art wall or arched mirror) and anchor it with a dark rug under the front legs",
    ],
  },
};

const SCOPE: Record<Lang, string[]> = {
  ko: [
    "최소 구성: 예산 대부분을 '분위기 반전 효과가 가장 큰 것'에 집중한 구성이에요.",
    "균형 구성: 조명·수납·패브릭을 고루 갖춰 1인 방의 기본 완성도를 채운 구성이에요.",
    "풀세팅: 수납장·책상 등 큰 가구까지 포함해 당분간 다시 손댈 필요 없는 구성이에요.",
    "100만 원+ 프리미엄: 모션·스탠딩 데스크, 인체공학 의자, 호텔 침구, 대형 식물·사이드보드 등 고단가 핵심 가구로 예산의 75~95%를 채운 완성형이에요.",
  ],
  en: [
    "Minimal kit: the budget goes to the few items that flip the mood hardest.",
    "Balanced kit: lighting, storage and textiles together — the core of a finished single room.",
    "Full setup: includes big furniture such as cabinets or a desk, so nothing needs redoing soon.",
    "Premium $1,000+: motion/standing desk, ergonomic chair, hotel bedding, big plants and a sideboard fill 75–95% of the budget for a finished room.",
  ],
};

/** 인테리어 전문가 원칙 — 모든 데모 분석 전략 끝에 붙는다 */
const PRINCIPLES: Record<Lang, string[]> = {
  ko: [
    "60-30-10 컬러 법칙 — 바탕 60%(벽·침구·러그) : 보조 30%(커튼·소파·체어) : 포인트 10%(조명·아트·쿠션) 비율로 배치한다.",
    "포컬 포인트 1개 + 러그 앵커링 — 아트 프레임·아치 거울·조형 램프·라운지 체어 중 하나를 시선 중심으로 세우고, 러그는 가구 앞다리가 걸치게 넓게 깐다.",
    "동선 75cm 확보 — 문·여닫이·통로는 비우고, 기존 PC·스피커·침대는 원래 위치와 디자인 그대로 유지한다.",
  ],
  en: [
    "60-30-10 colour rule — 60% base (walls, bedding, rug), 30% secondary (curtains, sofa, chair), 10% accent (lamps, art, cushions).",
    "One focal point + rug anchoring — pick one centre (art frame, arched mirror, sculptural lamp or lounge chair) and lay the rug wide enough that front furniture legs sit on it.",
    "Keep a 75 cm walkway — leave doors, door swings and paths clear, and keep the existing PC, speakers and bed in place.",
  ],
};

export function buildDemoAnalysis(

  lang: Lang,
  space: Space,
  budgetIdx: number,
  mood: Mood,
): Analysis {
  const kit = getKit(lang, space, budgetIdx, mood);
  const diag =
    DIAGNOSIS[lang]?.[space]?.[mood] ?? DIAGNOSIS[lang][space].minimal;
  return {
    summary: diag.summary,
    existing: diag.existing,
    problems: diag.problems,
    strategy: [
      kitRationale(kit, lang),
      ...MOOD_STRATEGY[lang][mood],
      SCOPE[lang][budgetIdx] ?? SCOPE[lang][1],
      ...PRINCIPLES[lang],
    ],
  };
}

export function buildDemoResult(
  lang: Lang,
  space: Space,
  budgetIdx: number,
  mood: Mood,
): TransformResult {
  const kit = getKit(lang, space, budgetIdx, mood);
  const items = applyFallbackHotspots(
    kitToRecommendedItems(kit, lang),
    space,
    mood,
  );
  const budget = BUDGET_VALUES[lang][budgetIdx];
  const total = roundMoney(
    items.reduce((sum, item) => sum + item.price, 0) || kit.total,
  );
  const remaining = roundMoney(budget - total);
  return {
    mode: "demo",
    analysisProvider: null,
    imageProvider: null,
    analysis: buildDemoAnalysis(lang, space, budgetIdx, mood),
    items,
    afterImage: null,
    space,
    mood,
    lang,
    budget,
    budgetIdx,
    total,
    remaining,
    withinBudget: remaining >= -1e-6,
  };
}
