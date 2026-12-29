"use client";
/* eslint-disable @next/next/no-img-element */

/**
 * Before / After 비교 슬라이더 (대현님 확정 사양)
 *  · 상단 태그: 왼쪽 = Before, 오른쪽 = After
 *  · 손잡이를 오른쪽으로 밀수록(--x ↑) After 가 왼쪽부터 펼쳐지고,
 *    왼쪽으로 밀수록(--x ↓) 원래 사진(Before)이 드러남.
 *  · 레이어: Before = 바닥(z1, 전체) / After = z2 + clip-path: inset(0 calc(100% - x) 0 0)
 *  · 드래그(Pointer Events) + 키보드(←/→, Home/End) 모두 지원.
 */
import { useRef } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent, KeyboardEvent as ReactKeyboardEvent } from "react";
import type { SimStyle } from "@/lib/sim";
import { IconChevronLeft, IconChevronRight } from "./icons";

export interface CompareSliderLabels {
  before: string;
  after: string;
  hint: string;
  aria: string;
  simBadge: string;
}

interface CompareSliderProps {
  beforeSrc: string;
  beforeAlt: string;
  /** 실제 After 이미지 (샘플 편집본 또는 AI 결과). 없으면 sim 으로 시뮬레이션 */
  afterSrc: string | null;
  afterAlt: string;
  /** 실제 After 가 없을 때 Before 사진 위에 입힐 필터·틴트 */
  sim: SimStyle | null;
  pos: number;
  onPos: (next: number) => void;
  hintHidden: boolean;
  onHintHidden: () => void;
  labels: CompareSliderLabels;
  /** 드래그가 아닌 클릭/탭(이동 거리 5px 미만) 시 큰 화면 뷰어 열기 */
  onOpenViewer?: () => void;
}

const clamp = (value: number) => Math.max(0, Math.min(100, value));

export function CompareSlider({
  beforeSrc,
  beforeAlt,
  afterSrc,
  afterAlt,
  sim,
  pos,
  onPos,
  hintHidden,
  onHintHidden,
  labels,
  onOpenViewer,
}: CompareSliderProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const downRef = useRef<{
    x: number;
    y: number;
    fromHandle: boolean;
    moved: boolean;
  } | null>(null);
  const interactive = Boolean(afterSrc || sim);

  const posFromClientX = (clientX: number) => {
    const el = rootRef.current;
    if (!el) return 50;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 50;
    return clamp(((clientX - rect.left) / rect.width) * 100);
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    downRef.current = {
      x: e.clientX,
      y: e.clientY,
      fromHandle: Boolean(target?.closest(".rf-handle")),
      moved: false,
    };
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture not supported */
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const down = downRef.current;
    if (!down) return;
    if (!down.moved) {
      const distance = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      const threshold = down.fromHandle ? 0 : 5;
      if (distance <= threshold) return;
      down.moved = true;
      onHintHidden();
    }
    onPos(posFromClientX(e.clientX));
  };

  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    const down = downRef.current;
    downRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (interactive && down && !down.moved && !down.fromHandle) {
      onOpenViewer?.();
    }
  };

  const cancelDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    downRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  };

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if ((e.key === "Enter" || e.key === " ") && onOpenViewer) {
      e.preventDefault();
      onOpenViewer();
      return;
    }
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = pos - 4;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = pos + 4;
    else if (e.key === "PageDown") next = pos - 10;
    else if (e.key === "PageUp") next = pos + 10;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = 100;
    if (next === null) return;
    e.preventDefault();
    onHintHidden();
    onPos(clamp(next));
  };

  return (
    <div
      ref={rootRef}
      className={`rf-compare${interactive ? "" : " rf-solo"}`}
      style={{ "--x": `${pos}%` } as CSSProperties}
      role="group"
      aria-label={labels.aria}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={cancelDrag}
    >
      {/* Before — 바닥 레이어(z1), 전체 표시 */}
      <img
        className="rf-before"
        src={beforeSrc}
        alt={beforeAlt}
        draggable={false}
      />

      {/* After — z2, 왼쪽부터 --x% 만큼 펼쳐짐 (오른쪽으로 밀수록 After 가 커짐) */}
      {interactive ? (
        <div className="rf-after-wrap">
          {afterSrc ? (
            <img
              className="rf-after-media"
              src={afterSrc}
              alt={afterAlt}
              draggable={false}
            />
          ) : sim ? (
            <>
              <img
                className="rf-after-media"
                src={beforeSrc}
                alt={afterAlt}
                draggable={false}
                style={{ filter: sim.filter }}
              />
              <div
                className="rf-sim-tint"
                style={{ background: sim.gradient, mixBlendMode: sim.blend }}
              />
            </>
          ) : null}
          {!afterSrc && sim ? (
            <span className="rf-sim-badge">{labels.simBadge}</span>
          ) : null}
        </div>
      ) : null}

      {/* 상단 태그: 왼쪽 Before · 오른쪽 After */}
      {interactive ? (
        <>
          <span
            className="rf-tag rf-tag-before"
            style={{ opacity: pos > 86 ? 0 : 1 }}
          >
            {labels.before}
          </span>
          <span
            className="rf-tag rf-tag-after"
            style={{ opacity: pos < 14 ? 0 : 1 }}
          >
            {labels.after}
          </span>

          <div
            className="rf-handle"
            role="slider"
            tabIndex={0}
            aria-label={labels.aria}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pos)}
            aria-valuetext={`${Math.round(pos)}% ${labels.after}`}
            onKeyDown={handleKeyDown}
          >
            <span className="rf-knob">
              <IconChevronLeft className="-mr-0.5 h-4 w-4" />
              <IconChevronRight className="-ml-0.5 h-4 w-4" />
            </span>
          </div>

          {!hintHidden ? (
            <span className="rf-swipe-hint">{labels.hint}</span>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
