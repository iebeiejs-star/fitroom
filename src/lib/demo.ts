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
      desk: {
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
      desk: {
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
      desk: {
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
      desk: {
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
  const items = applyFallbackHotspots(
    kitToRecommendedItems(kit, lang),
    space,
    budgetIdx,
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
