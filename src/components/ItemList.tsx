"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  BUDGET_LABELS,
  formatMoney,
  platformBadgeStyle,
  roundMoney,
} from "@/lib/catalog";
import type { Dict } from "@/lib/i18n";
import type { Lang, RecommendedItem, TransformResult } from "@/lib/types";
import {
  IconArrowUpRight,
  IconBolt,
  IconCheck,
  IconChevronDown,
  IconMapPin,
} from "./icons";

const EMPTY_OPEN: Record<string, boolean> = {};

interface ItemListProps {
  t: Dict;
  lang: Lang;
  result: TransformResult;
  /** 결과가 바뀌면 아코디언 열림 상태를 분리하기 위한 키 */
  resultKey: string;
  /** itemId → false 이면 체크 해제. 없으면 체크됨 */
  checkedFor: Record<string, boolean>;
  onToggle: (id: string) => void;
  /** 3D 뷰어 핀에서 선택/연결된 아이템 */
  highlightedId?: string | null;
  onHighlightItem?: (id: string | null) => void;
}

export function PlatformBadge({ platform }: { platform: string }) {
  if (!platform) return null;
  const style = platformBadgeStyle(platform);
  return (
    <span
      className="inline-flex h-[22px] items-center gap-1 rounded-full border px-2 text-[11px] font-bold leading-none"
      style={{
        color: style.color,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.color }}
      />
      {style.label}
    </span>
  );
}

interface ItemRowProps {
  item: RecommendedItem;
  index: number;
  t: Dict;
  open: boolean;
  checked: boolean;
  highlighted: boolean;
  onToggle: () => void;
  onToggleOpen: () => void;
}

function ItemRow({
  item,
  index,
  t,
  open,
  checked,
  highlighted,
  onToggle,
  onToggleOpen,
}: ItemRowProps) {
  const panelId = `rf-item-panel-${index}-${item.id}`;

  return (
    <li
      aria-current={highlighted ? "true" : undefined}
      className={[
        "py-3 transition-colors duration-300",
        highlighted
          ? "-mx-2 rounded-2xl bg-accent-soft px-2 ring-2 ring-accent/45"
          : "",
      ].join(" ")}
    >
      <div className="flex items-start gap-1">
        {/* 체크박스 — 아코디언 토글과 분리 (stopPropagation 불필요하지만 이벤트 분리) */}
        <button
          type="button"
          role="checkbox"
          aria-checked={checked}
          aria-label={item.name}
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className="-ml-2 grid h-11 w-11 shrink-0 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent"
        >
          <span
            className={[
              "grid h-6 w-6 place-items-center rounded-[8px] border-[1.5px] transition-colors",
              checked
                ? "border-key bg-key text-onkey"
                : "border-line-strong bg-card text-transparent",
            ].join(" ")}
          >
            <IconCheck className="h-4 w-4" />
          </span>
        </button>

        {/* 접힌 상태: 제품 썸네일 + 배지 + 상품명 + 한 줄 요약 + 가격 + 펼침 화살표 — 클릭하면 펼쳐짐 */}
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={panelId}
          className="group min-w-0 flex-1 rounded-2xl px-1.5 py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="flex items-start gap-3">
            {item.imagePath ? (
              <span
                className={[
                  "relative mt-0.5 h-[52px] w-[52px] shrink-0 overflow-hidden rounded-xl border border-line bg-white transition-opacity",
                  checked ? "" : "opacity-50",
                ].join(" ")}
              >
                <Image
                  src={item.imagePath}
                  alt=""
                  width={52}
                  height={52}
                  sizes="52px"
                  className="h-full w-full object-cover"
                />
              </span>
            ) : null}

            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  className={[
                    "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-extrabold leading-none text-white",
                    highlighted ? "bg-accent" : "bg-accent/85",
                  ].join(" ")}
                >
                  {index + 1}
                </span>
                <PlatformBadge platform={item.platform} />
              </span>

              <span className="mt-1.5 flex items-start justify-between gap-2">
                <span
                  className={[
                    "text-pretty text-[15px] font-semibold leading-snug transition-opacity",
                    checked ? "" : "opacity-50",
                  ].join(" ")}
                >
                  {item.name}
                </span>
                <span
                  className={[
                    "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-fill text-quiet transition-transform duration-300 group-hover:bg-fill-strong",
                    open ? "rotate-180" : "",
                  ].join(" ")}
                >
                  <IconChevronDown className="h-4 w-4" />
                </span>
              </span>

              <span
                className={[
                  "mt-1 block text-[12.5px] leading-relaxed text-quiet transition-opacity",
                  checked ? "" : "opacity-60",
                ].join(" ")}
              >
                {item.reason}
              </span>

              <span
                className={[
                  "mt-1.5 block text-[15px] font-bold",
                  checked ? "" : "opacity-60",
                ].join(" ")}
              >
                {item.priceDisplay}
              </span>
            </span>
          </span>
        </button>
      </div>

      {/* 펼쳐진 상태: 어디에 둘지(placement_tip) + 기대 효과(utility_note) + 구매하기 */}
      <div
        id={panelId}
        className={[
          "grid transition-[grid-template-rows] duration-300 ease-out sm:pl-[42px]",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        ].join(" ")}
      >
        <div className="min-h-0 overflow-hidden">
          <div
            className={[
              "pt-2.5 transition-opacity duration-300",
              open ? "opacity-100" : "opacity-0",
            ].join(" ")}
          >
            {item.category || item.rating ? (
              <p className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-faint">
                {item.category ? <span>{item.category}</span> : null}
                {item.rating ? (
                  <span>{t.ratingReviews(item.rating, item.reviews)}</span>
                ) : null}
              </p>
            ) : null}
            <dl className="grid gap-2.5 rounded-2xl bg-fill px-3.5 py-3 text-[13px] leading-relaxed">
              <div className="flex flex-col gap-1 sm:flex-row sm:gap-2.5">
                <dt className="flex items-center gap-1 font-bold text-quiet sm:w-[92px] sm:shrink-0 sm:items-start sm:pt-[1px]">
                  <IconMapPin className="h-3.5 w-3.5 shrink-0" />
                  {t.placementLabel}
                </dt>
                <dd className="min-w-0 flex-1">{item.placementTip || "—"}</dd>
              </div>
              <div className="flex flex-col gap-1 sm:flex-row sm:gap-2.5">
                <dt className="flex items-center gap-1 font-bold text-quiet sm:w-[92px] sm:shrink-0 sm:items-start sm:pt-[1px]">
                  <IconBolt className="h-3.5 w-3.5 shrink-0" />
                  {t.utilityLabel}
                </dt>
                <dd className="min-w-0 flex-1">{item.utilityNote || "—"}</dd>
              </div>
            </dl>

            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="text-[12.5px] text-quiet">{item.priceDisplay}</span>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer sponsored"
                tabIndex={open ? 0 : -1}
                aria-label={t.buyAria(item.name)}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex h-11 items-center gap-1.5 rounded-full bg-key px-5 text-[13.5px] font-bold text-onkey shadow-sm transition-transform hover:opacity-90 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {t.buyLabel}
                <IconArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

export function ItemList({
  t,
  lang,
  result,
  resultKey,
  checkedFor,
  onToggle,
  highlightedId = null,
  onHighlightItem,
}: ItemListProps) {
  const [openMap, setOpenMap] = useState<Record<string, Record<string, boolean>>>(
    {},
  );
  const openIds = useMemo(() => openMap[resultKey] ?? EMPTY_OPEN, [openMap, resultKey]);

  const items = result.items;
  const selected = items.filter((item) => checkedFor[item.id] !== false);
  const total = roundMoney(selected.reduce((sum, item) => sum + item.price, 0));
  const budget = result.budget;
  const remaining = roundMoney(budget - total);
  const over = remaining < -1e-6;
  const ratio = budget > 0 ? Math.max(0, Math.min(1, total / budget)) : 0;
  const pct = Math.round(ratio * 100);

  const listSub = [
    BUDGET_LABELS[lang][result.budgetIdx],
    t.moodShort[result.mood],
    result.mode === "live" ? null : t.myPhotoBasis,
  ]
    .filter(Boolean)
    .join(" · ");

  const toggleOpen = (id: string) => {
    const currentlyOpen = Boolean(openIds[id]) || highlightedId === id;
    if (highlightedId === id) onHighlightItem?.(null);
    setOpenMap((prev) => {
      const current = prev[resultKey] ?? {};
      return { ...prev, [resultKey]: { ...current, [id]: !currentlyOpen } };
    });
  };

  return (
    <section
      aria-label={t.listTitle}
      className="rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5"
    >
      {/* 총 견적 · 예산 · 남은 금액 */}
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[13px] text-quiet">
            {t.totalLabel} ·{" "}
            <span className="font-semibold text-text">
              {t.selectedCount(selected.length)}
            </span>
          </div>
          <div className="mt-1 text-[32px] font-extrabold leading-none tracking-[-0.03em] sm:text-[36px]">
            {formatMoney(lang, total)}
          </div>
        </div>
        <div className="shrink-0 pb-0.5 text-right text-[13px]">
          <div className="text-quiet">
            {t.budgetOf(formatMoney(lang, budget))}
          </div>
          <div
            className={[
              "mt-1 font-bold",
              over ? "text-warn" : "text-ok",
            ].join(" ")}
          >
            {over
              ? t.overOf(formatMoney(lang, Math.abs(remaining)))
              : t.remainOf(formatMoney(lang, remaining))}
          </div>
        </div>
      </div>

      <div
        className="mt-3.5 h-2 overflow-hidden rounded-full bg-fill"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label={t.totalLabel}
      >
        <div
          className={[
            "h-full rounded-full transition-[width] duration-300 ease-out",
            over ? "bg-warn" : "bg-key",
          ].join(" ")}
          style={{ width: `${Math.max(2, pct)}%` }}
        />
      </div>

      <div className="mt-5 flex items-baseline justify-between gap-2">
        <h2 className="text-[16px] font-extrabold tracking-[-0.01em]">
          {t.listTitle}
        </h2>
        <span className="text-right text-[12px] text-quiet">{listSub}</span>
      </div>

      <ul className="mt-1 divide-y divide-line border-t border-line">
        {items.map((item, index) => (
          <ItemRow
            key={item.id}
            item={item}
            index={index}
            t={t}
            open={Boolean(openIds[item.id]) || highlightedId === item.id}
            checked={checkedFor[item.id] !== false}
            highlighted={highlightedId === item.id}
            onToggle={() => onToggle(item.id)}
            onToggleOpen={() => toggleOpen(item.id)}
          />
        ))}
      </ul>

      <p className="mt-4 text-[11.5px] leading-relaxed text-faint">
        {t.priceNote} {t.disclaimer}
      </p>
    </section>
  );
}
