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
          "크림빛 벽과 창가 커튼이 있는 원룸 자취방이에요. 뼈대는 무난하지만 천장 형광등 하나에만 의존해 저녁이 차갑고, 바닥과 벽면이 비어 아직 '이사 온 날' 같은 느낌이에요.",
        existing: [
          "벽 쪽 낮은 침대와 회색 차렵이불",
          "창문 블라인드",
          "노트북이 놓인 작은 책상·회색 의자",
          "미니 냉장고와 서랍 수납장",
        ],
        problems: [
          "천장 형광등 1개뿐이라 저녁 조명이 차갑고 단조로움",
          "침구가 구겨진 회색 한 톤이라 침대 주변이 어수선해 보임",
          "벽면이 비어 있어 공간이 임시적으로 보임",
          "바닥의 전선·슬리퍼·잡화가 드러나 있음",
        ],
      },
      minimal: {
        summary:
          "화이트·우드 중심의 단정한 원룸이에요. 가구는 무난하지만 수납이 부족해 작은 물건들이 바닥과 책상 위에 드러나 있고, 조명이 단조로워 공간이 밋밋해 보여요.",
        existing: [
          "낮은 침대·매트리스",
          "창가 블라인드",
          "노트북·책상·의자",
          "미니 냉장고·수납장",
        ],
        problems: [
          "작은 잡화와 전선이 바닥·책상 위에 노출",
          "천장등 하나로 조명이 단조로움",
          "벽면 여백이 많아 밋밋함",
          "침구·커튼 색이 제각각이어서 통일감이 부족",
        ],
      },
      desk: {
        summary:
          "침실과 책상존이 한 공간에 있는 원룸이에요. 책상은 있는데 모니터암·라이트바·매트 같은 데스크 장비가 없어 작업 환경이 임시적이고, 밤 분위기를 살릴 조명도 부족해요.",
        existing: [
          "침대·매트리스",
          "노트북이 놓인 책상·의자",
          "미니 냉장고",
          "창가 블라인드",
        ],
        problems: [
          "책상 위·바닥 전선이 그대로 노출",
          "모니터 받침·조명·매트 등 데스크 장비 부재",
          "RGB·무드 조명이 없어 밤 분위기가 밋밋함",
          "수납이 부족해 잡화가 드러나 있음",
        ],
      },
    },
    desk: {
      warm: {
        summary:
          "모니터와 키보드가 놓인 우드 책상이에요. 책상 자체는 좋지만 데스크매트·조명·정리함이 없어 오래 앉아 있기엔 어색하고, 책상 위 잡화가 시선을 끌어요.",
        existing: [
          "모니터 1대",
          "키보드·마우스",
          "우드 책상·의자",
          "책상 옆 수납 선반",
        ],
        problems: [
          "데스크매트가 없어 책상면이 미끄럽고 차가움",
          "모니터 위 조명이 없어 화면 빛에만 의존",
          "컵·영수증·문구 등 잡화가 책상 위에 노출",
          "책상 밑 전선과 멀티탭이 그대로 보임",
        ],
      },
      minimal: {
        summary:
          "화이트 계열의 단정한 책상 위에 모니터·키보드만 놓인 미니멀 세팅이에요. 선정리와 조명, 작은 수납만 더해도 '호텔 데스크' 같은 정돈된 느낌이 완성돼요.",
        existing: ["모니터", "키보드·마우스", "책상·의자", "수납 선반"],
        problems: [
          "책상 위와 뒤쪽 선이 노출",
          "작은 물건을 담을 수납이 부족",
          "모니터 조명이 없어 천장등에만 의존",
          "벽면이 비어 밋밋함",
        ],
      },
      desk: {
        summary:
          "모니터·키보드만 놓인 기본 책상 세팅이에요. 게이밍·데스크 무드를 살릴 조명과 매트, 선정리만 더해도 화면 속 같은 데스크가 돼요.",
        existing: [
          "모니터·키보드·마우스",
          "우드 책상·의자",
          "책상 옆 수납 선반",
          "멀티탭",
        ],
        problems: [
          "RGB·무드 조명이 없어 밤 분위기가 밋밋함",
          "데스크매트 없이 노출된 책상면",
          "책상 밑 전선이 얽혀 있음",
          "작은 물건을 정리할 수납 부재",
        ],
      },
    },
  },
  en: {
    room: {
      warm: {
        summary:
          "A studio room with cream walls and a window curtain. The bones are fine, but a single ceiling fluorescent makes evenings cold, and the bare floor and walls still feel like 'just moved in'.",
        existing: [
          "Low bed by the wall with a grey duvet",
          "Window blinds",
          "Small wooden desk with a laptop and grey chair",
          "Mini fridge and drawer unit",
        ],
        problems: [
          "One ceiling fluorescent — cold, flat evening light",
          "Crumpled grey bedding makes the bed zone look messy",
          "Empty walls make the space feel temporary",
          "Cables, slippers and clutter exposed on the floor",
        ],
      },
      minimal: {
        summary:
          "A tidy white-and-wood studio. The furniture is fine, but storage is short so small items sit out on the floor and desk, and the single light makes the room feel flat.",
        existing: [
          "Low bed / mattress",
          "Window blinds",
          "Laptop, desk and chair",
          "Mini fridge and drawer unit",
        ],
        problems: [
          "Small items and cables exposed on the floor and desk",
          "Only one ceiling light — flat lighting",
          "Bare walls feel empty",
          "Bedding and curtains don't share a colour tone",
        ],
      },
      desk: {
        summary:
          "A studio where the bed and desk share one room. There's a desk, but no monitor arm, light bar or desk mat, so the workspace feels temporary and the evening mood is missing.",
        existing: [
          "Bed / mattress",
          "Desk with a laptop and chair",
          "Mini fridge",
          "Window blinds",
        ],
        problems: [
          "Cables exposed on the desk and floor",
          "No monitor riser, task lighting or desk mat",
          "No RGB or ambient light for the evening",
          "Storage is short so clutter stays visible",
        ],
      },
    },
    desk: {
      warm: {
        summary:
          "A wooden desk with a monitor and keyboard. The desk itself is good, but without a mat, lighting or organisers it's awkward for long sessions — and the clutter pulls your eye.",
        existing: [
          "One monitor",
          "Keyboard and mouse",
          "Wooden desk and chair",
          "Shelf beside the desk",
        ],
        problems: [
          "No desk mat — cold, slippery surface",
          "No monitor light, so you're working off screen glare",
          "Cups, receipts and stationery spread across the desk",
          "Cables and power strip visible under the desk",
        ],
      },
      minimal: {
        summary:
          "A clean white desk with just a monitor and keyboard. Add cable management, lighting and a little storage and it turns into a hotel-style desk.",
        existing: ["Monitor", "Keyboard and mouse", "Desk and chair", "Storage shelf"],
        problems: [
          "Cables visible on and behind the desk",
          "Not enough storage for small items",
          "No monitor lighting — relies on the ceiling light",
          "Bare wall looks plain",
        ],
      },
      desk: {
        summary:
          "A basic desk setup with only a monitor and keyboard. Add mood lighting, a desk mat and cable management and it becomes the gaming desk you see on screen.",
        existing: [
          "Monitor, keyboard and mouse",
          "Wooden desk and chair",
          "Shelf beside the desk",
          "Power strip",
        ],
        problems: [
          "No RGB or ambient lighting for the night",
          "Bare desktop with no desk mat",
          "Tangled cables under the desk",
          "No storage for small items",
        ],
      },
    },
  },
};

const MOOD_STRATEGY: Record<Lang, Record<Mood, string[]>> = {
  ko: {
    warm: [
      "조명을 2단으로 — 메인 조명 + 웜톤 무드등(2700K)으로 저녁 공간의 온도를 올린다",
      "침구·러그·커튼을 베이지·크림 계열로 통일해 색면을 한 덩어리로 묶는다",
      "우드 소재 아이템을 1~2개 섞어 차가운 방에 따뜻한 질감을 더한다",
    ],
    minimal: [
      "화이트·아이보리·라이트 우드 3색 안에서 톤을 통일한다",
      "보이는 잡화는 바구니·수납장에 숨기고 '빈 면'을 최대한 남긴다",
      "커튼과 침구를 같은 화이트 계열로 맞춰 정돈된 인상을 만든다",
    ],
    desk: [
      "책상존부터 — 모니터 위 라이트바로 화면 빛에만 의존하지 않게 한다",
      "RGB·무드 조명으로 밤 분위기를 만들고, 데스크매트로 책상면을 한 덩어리로 묶는다",
      "케이블은 트레이·정리함에 숨겨 책상 밑과 바닥을 비운다",
    ],
  },
  en: {
    warm: [
      "Layer the lighting — a main light plus warm 2700K accent lamps to raise the evening warmth",
      "Unify bedding, rug and curtains in beige and cream so the surfaces read as one block",
      "Add one or two wood pieces to give the room a warmer texture",
    ],
    minimal: [
      "Stick to white, ivory and light wood only — three tones, no more",
      "Hide what the eye sees (baskets, cabinets) and keep as much blank surface as possible",
      "Match curtains and bedding in the same white family for a tidy, hotel-like look",
    ],
    desk: [
      "Start with the desk zone — a monitor light bar so you're not squinting at screen glare",
      "Add RGB/ambient lighting for the night mood and a desk mat to tie the work surface together",
      "Hide cables in trays and boxes so the floor and under-desk stay clear",
    ],
  },
};

const SCOPE: Record<Lang, string[]> = {
  ko: [
    "최소 구성: 예산 대부분을 '분위기 반전 효과가 가장 큰 것'에 집중한 구성이에요.",
    "균형 구성: 조명·수납·패브릭을 고루 갖춰 1인 방의 기본 완성도를 채운 구성이에요.",
    "풀세팅: 수납장·책상 등 큰 가구까지 포함해 당분간 다시 손댈 필요 없는 구성이에요.",
  ],
  en: [
    "Minimal kit: the budget goes to the few items that flip the mood hardest.",
    "Balanced kit: lighting, storage and textiles together — the core of a finished single room.",
    "Full setup: includes big furniture such as cabinets or a desk, so nothing needs redoing soon.",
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
  const items = kitToRecommendedItems(kit, lang);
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
