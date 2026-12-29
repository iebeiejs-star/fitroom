"use client";

import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  SyntheticEvent,
} from "react";
import Image from "next/image";
import { getItemHotspot } from "@/lib/hotspots";
import type { Dict } from "@/lib/i18n";
import type { RecommendedItem, Space } from "@/lib/types";
import type { SimStyle } from "@/lib/sim";
import { PlatformBadge } from "./ItemList";
import {
  IconArrowUpRight,
  IconImage,
  IconMapPin,
  IconRotateCcw,
  IconX,
  IconZoomIn,
  IconZoomOut,
} from "./icons";

interface RoomViewerModalProps {
  t: Dict;
  beforeSrc: string;
  beforeAlt: string;
  afterSrc: string | null;
  afterAlt: string;
  sim: SimStyle | null;
  items: RecommendedItem[];
  space: Space;
  budgetIdx: number;
  onClose: () => void;
  onSelectItem: (id: string | null) => void;
}

const DEFAULT_ASPECT = 4 / 5;
const MIN_ZOOM = 1;
const MAX_ZOOM = 2;

const clampZoom = (value: number) =>
  Math.round(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, value)) * 100) / 100;

export function RoomViewerModal({
  t,
  beforeSrc,
  beforeAlt,
  afterSrc,
  afterAlt,
  sim,
  items,
  space,
  budgetIdx,
  onClose,
  onSelectItem,
}: RoomViewerModalProps) {
  const [view, setView] = useState<"before" | "after">("after");
  const [zoom, setZoom] = useState(1);
  const [showPins, setShowPins] = useState(true);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });
  const [aspect, setAspect] = useState(DEFAULT_ASPECT);
  const [popupPos, setPopupPos] = useState<{
    left: number;
    top: number;
  } | null>(null);

  const stageWrapRef = useRef<HTMLDivElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const draggingRef = useRef(false);
  const hoverTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);

  /* ── ESC 닫기 · 배경 스크롤 잠금 · 초기 포커스 ─────────── */
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(
    () => () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
    },
    [],
  );

  /* ── 모달 스테이지 크기 측정 ───────────────────────────── */
  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      setStageSize({ w: el.clientWidth, h: el.clientHeight });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const pins = useMemo(
    () =>
      items.map((item, index) => ({
        item,
        index,
        hotspot: getItemHotspot(item, index, space, budgetIdx),
      })),
    [items, space, budgetIdx],
  );

  const activeId = hoverId ?? pinnedId;
  const activeIndex = activeId
    ? pins.findIndex((pin) => pin.item.id === activeId)
    : -1;
  const activePin = activeIndex >= 0 ? pins[activeIndex] : null;
  const displayPopup = view === "after" && showPins ? activePin : null;

  /* ── 캔버스(이미지 영역) 크기 — 실제 사진 비율 유지 ─────── */
  const padding = stageSize.w > 0 && stageSize.w < 480 ? 12 : 28;
  const availW = Math.max(0, stageSize.w - padding * 2);
  const availH = Math.max(0, stageSize.h - padding * 2);
  let canvasW = 0;
  let canvasH = 0;
  if (availW > 0 && availH > 0) {
    if (availW / availH > aspect) {
      canvasH = availH;
      canvasW = canvasH * aspect;
    } else {
      canvasW = availW;
      canvasH = canvasW / aspect;
    }
  }

  /* ── 상품 팝업을 실제(변형된) 핀 위치 기준으로 충돌 없이 배치 ── */
  useLayoutEffect(() => {
    if (!displayPopup) return;
    const wrap = stageWrapRef.current;
    const popup = popupRef.current;
    if (!wrap || !popup) return;
    const pin = wrap.querySelector<HTMLElement>(
      `[data-pin-id="${displayPopup.item.id}"]`,
    );
    if (!pin) return;

    const wrapRect = wrap.getBoundingClientRect();
    const pinRect = pin.getBoundingClientRect();
    const popupW = popup.offsetWidth;
    const popupH = popup.offsetHeight;
    const px = pinRect.left + pinRect.width / 2 - wrapRect.left;
    const py = pinRect.top + pinRect.height / 2 - wrapRect.top;
    const gap = 18;
    const margin = 12;
    const maxLeft = Math.max(margin, wrapRect.width - popupW - margin);
    const maxTop = Math.max(margin, wrapRect.height - popupH - margin);

    let left = px + gap;
    if (left > maxLeft) left = px - popupW - gap;
    left = Math.max(margin, Math.min(maxLeft, left));
    const top = Math.max(margin, Math.min(maxTop, py - popupH / 2));

    setPopupPos((prev) =>
      prev &&
      Math.abs(prev.left - left) < 0.5 &&
      Math.abs(prev.top - top) < 0.5
        ? prev
        : { left, top },
    );
  }, [
    displayPopup,
    zoom,
    tilt.x,
    tilt.y,
    stageSize.w,
    stageSize.h,
    aspect,
  ]);

  const cancelHoverTimer = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
  };

  const scheduleHoverClear = () => {
    cancelHoverTimer();
    hoverTimerRef.current = window.setTimeout(() => {
      setHoverId(null);
      hoverTimerRef.current = null;
    }, 150);
  };

  const handleImageLoad = (e: SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const next = Math.max(0.45, Math.min(2.2, naturalWidth / naturalHeight));
    setAspect((prev) => (Math.abs(prev - next) < 0.001 ? prev : next));
  };

  const updateTilt = (
    e: ReactPointerEvent<HTMLDivElement>,
    rect: DOMRect,
  ) => {
    const nx = Math.max(
      -1,
      Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1),
    );
    const ny = Math.max(
      -1,
      Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1),
    );
    setTilt({
      x: Math.round(-ny * 7 * 100) / 100,
      y: Math.round(nx * 10 * 100) / 100,
    });
  };

  const handleStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" && !draggingRef.current) return;
    updateTilt(e, e.currentTarget.getBoundingClientRect());
  };

  const handleStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    draggingRef.current = true;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* pointer capture not supported */
    }
    updateTilt(e, e.currentTarget.getBoundingClientRect());
  };

  const endStageDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (e.pointerType !== "mouse") setTilt({ x: 0, y: 0 });
  };

  const handleStagePointerLeave = () => {
    if (!draggingRef.current) setTilt({ x: 0, y: 0 });
  };

  const switchView = (next: "before" | "after") => {
    if (next === view) return;
    setView(next);
    if (next === "before") {
      setPinnedId(null);
      setHoverId(null);
      setPopupPos(null);
    }
  };

  const handlePinEnter = (
    id: string,
    e: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    if (e.pointerType !== "mouse") return;
    cancelHoverTimer();
    setPopupPos(null);
    setHoverId(id);
  };

  const handlePinLeave = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== "mouse") return;
    scheduleHoverClear();
  };

  const handlePinClick = (id: string) => {
    cancelHoverTimer();
    setHoverId(null);
    setPopupPos(null);
    const closing = pinnedId === id;
    setPinnedId(closing ? null : id);
    onSelectItem(closing ? null : id);
  };

  const togglePins = () => {
    const next = !showPins;
    setShowPins(next);
    if (!next) {
      setHoverId(null);
      setPinnedId(null);
      setPopupPos(null);
    }
  };

  const resetView = () => {
    setZoom(1);
    setTilt({ x: 0, y: 0 });
  };

  const changeZoom = (delta: number) => {
    setZoom((prev) => clampZoom(prev + delta));
  };

  const canvasStyle: CSSProperties = {
    width: canvasW > 0 ? canvasW : "80%",
    height: canvasH > 0 ? canvasH : undefined,
    aspectRatio: canvasW > 0 ? undefined : "4 / 5",
    transform: `perspective(1100px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${zoom})`,
    transformStyle: "preserve-3d",
    transition: "transform 100ms cubic-bezier(0.2, 0.8, 0.2, 1)",
  };

  const popupWidth =
    stageSize.w > 0
      ? Math.min(304, Math.max(190, stageSize.w - 24))
      : 288;
  const popupMaxHeight =
    stageSize.h > 0 ? Math.max(220, stageSize.h - 24) : 380;

  const showAfterMedia = Boolean(afterSrc || sim);
  const activeMediaSrc =
    view === "after" && afterSrc ? afterSrc : beforeSrc;
  const activeMediaAlt =
    view === "after" && afterSrc ? afterAlt : beforeAlt;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-2 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.viewerTitle}
        className="flex h-[min(94dvh,920px)] w-full max-w-[1120px] flex-col overflow-hidden rounded-3xl border border-white/10 bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 상단 컨트롤 바 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#15120e] px-3 py-2.5 text-white sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="mr-1 hidden text-[13px] font-bold tracking-[-0.01em] sm:inline">
              {t.viewerTitle}
            </span>
            <div
              className="inline-flex rounded-full bg-white/10 p-1"
              role="group"
              aria-label={`${t.before} / ${t.after}`}
            >
              <button
                type="button"
                onClick={() => switchView("before")}
                aria-pressed={view === "before"}
                className={[
                  "h-8 rounded-full px-3 text-[12px] font-bold transition-colors",
                  view === "before"
                    ? "bg-white text-[#191610]"
                    : "text-white/75 hover:text-white",
                ].join(" ")}
              >
                {t.before}
              </button>
              <button
                type="button"
                onClick={() => switchView("after")}
                aria-pressed={view === "after"}
                disabled={!showAfterMedia}
                className={[
                  "h-8 rounded-full px-3 text-[12px] font-bold transition-colors disabled:opacity-40",
                  view === "after"
                    ? "bg-white text-[#191610]"
                    : "text-white/75 hover:text-white",
                ].join(" ")}
              >
                {t.after}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={togglePins}
              aria-pressed={showPins}
              disabled={view !== "after"}
              className={[
                "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[12px] font-bold transition-colors disabled:opacity-40",
                showPins
                  ? "border-accent/60 bg-accent/25 text-white"
                  : "border-white/15 bg-white/5 text-white/75 hover:bg-white/10",
              ].join(" ")}
            >
              <IconMapPin className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.viewerPinToggle}</span>
            </button>

            <div className="inline-flex h-9 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-1.5">
              <button
                type="button"
                onClick={() => changeZoom(-0.25)}
                disabled={zoom <= MIN_ZOOM}
                aria-label={t.viewerZoomOut}
                className="grid h-7 w-7 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
              >
                <IconZoomOut className="h-3.5 w-3.5" />
              </button>
              <label className="sr-only" htmlFor="rf-viewer-zoom">
                {t.viewerZoomLabel}
              </label>
              <input
                id="rf-viewer-zoom"
                type="range"
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={0.05}
                value={zoom}
                aria-label={t.viewerZoomLabel}
                onChange={(e) => setZoom(clampZoom(e.target.valueAsNumber))}
                className="h-1 w-16 cursor-pointer accent-[var(--accent)] sm:w-24"
              />
              <button
                type="button"
                onClick={() => changeZoom(0.25)}
                disabled={zoom >= MAX_ZOOM}
                aria-label={t.viewerZoomIn}
                className="grid h-7 w-7 place-items-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-35"
              >
                <IconZoomIn className="h-3.5 w-3.5" />
              </button>
              <span className="w-9 text-right text-[11px] font-bold tabular-nums text-white/80">
                {zoom.toFixed(1)}x
              </span>
            </div>

            <button
              type="button"
              onClick={resetView}
              aria-label={t.viewerResetView}
              title={t.viewerResetView}
              className="grid h-9 w-9 place-items-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              <IconRotateCcw className="h-4 w-4" />
            </button>

            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label={t.viewerClose}
              className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#191610] transition-transform hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <IconX className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* 3D 뷰포트 */}
        <div
          ref={stageWrapRef}
          className="relative min-h-0 flex-1 touch-none select-none overflow-hidden bg-[#0c0a08]"
          onPointerMove={handleStagePointerMove}
          onPointerDown={handleStagePointerDown}
          onPointerUp={endStageDrag}
          onPointerCancel={endStageDrag}
          onPointerLeave={handleStagePointerLeave}
        >
          <div className="flex h-full w-full items-center justify-center">
            <div
              className="rf-viewer-canvas relative overflow-hidden rounded-2xl shadow-2xl"
              style={canvasStyle}
              role="group"
              aria-label={t.viewerStageAria}
            >
              {view === "after" && afterSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={afterSrc}
                  alt={activeMediaAlt}
                  draggable={false}
                  onLoad={handleImageLoad}
                  className="h-full w-full object-cover"
                />
              ) : view === "after" && sim ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={beforeSrc}
                    alt={activeMediaAlt}
                    draggable={false}
                    onLoad={handleImageLoad}
                    className="h-full w-full object-cover"
                    style={{ filter: sim.filter }}
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: sim.gradient,
                      mixBlendMode: sim.blend,
                    }}
                  />
                </>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeMediaSrc}
                  alt={activeMediaAlt}
                  draggable={false}
                  onLoad={handleImageLoad}
                  className="h-full w-full object-cover"
                />
              )}

              {/* After 위 가구 핫스팟 핀 */}
              {view === "after" && showPins
                ? pins.map(({ item, index, hotspot }) => {
                    const isActive = activeId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-pin-id={item.id}
                        aria-label={t.viewerPinAria(item.name)}
                        aria-pressed={isActive}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePinClick(item.id);
                        }}
                        onPointerDown={(e) => e.stopPropagation()}
                        onPointerEnter={(e) => handlePinEnter(item.id, e)}
                        onPointerLeave={handlePinLeave}
                        className="group absolute z-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                        style={{
                          left: `${hotspot.x}%`,
                          top: `${hotspot.y}%`,
                        }}
                      >
                        <span className="flex items-center gap-1.5">
                          <span
                            className={[
                              "relative grid h-7 w-7 shrink-0 place-items-center rounded-full text-[12px] font-extrabold text-white shadow-[0_3px_12px_rgba(0,0,0,0.45)] ring-2 ring-white/90 transition-transform group-hover:scale-110",
                              isActive
                                ? "scale-110 bg-accent"
                                : "bg-[#1c1812]",
                            ].join(" ")}
                          >
                            <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-accent/55 opacity-60 [animation-duration:2s]" />
                            {index + 1}
                          </span>
                          <span
                            className={[
                              "hidden max-w-[132px] truncate rounded-full px-2 py-1 text-[11px] font-bold leading-none shadow-[0_3px_12px_rgba(0,0,0,0.35)] backdrop-blur transition-colors sm:inline",
                              isActive
                                ? "bg-accent text-white"
                                : "bg-black/65 text-white/95 group-hover:bg-black/80",
                            ].join(" ")}
                          >
                            {item.name}
                          </span>
                        </span>
                      </button>
                    );
                  })
                : null}
            </div>
          </div>

          {/* 안내 캡션 */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-10 hidden -translate-x-1/2 rounded-full bg-black/55 px-3 py-1.5 text-[11.5px] font-medium text-white/85 backdrop-blur sm:block">
            {view === "after" && showPins && pins.length > 0
              ? t.viewerPopupHint
              : t.viewerTiltHint}
          </div>

          {/* 상품 정보 팝업 카드 */}
          {displayPopup ? (
            <div
              ref={popupRef}
              role="dialog"
              aria-label={displayPopup.item.name}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerMove={(e) => e.stopPropagation()}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") cancelHoverTimer();
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") scheduleHoverClear();
              }}
              onClick={(e) => e.stopPropagation()}
              className="absolute z-30 rounded-2xl border border-line bg-card p-3.5 pr-10 text-text shadow-2xl"
              style={{
                left: popupPos?.left ?? 12,
                top: popupPos?.top ?? 12,
                width: popupWidth,
                maxHeight: popupMaxHeight,
                overflowY: "auto",
                opacity: popupPos ? 1 : 0,
                transition: "opacity 120ms ease-out",
                touchAction: "pan-y",
              }}
            >
              <button
                type="button"
                aria-label={t.dismiss}
                onClick={(e) => {
                  e.stopPropagation();
                  cancelHoverTimer();
                  setHoverId(null);
                  setPinnedId(null);
                  setPopupPos(null);
                  onSelectItem(null);
                }}
                className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-full bg-fill text-quiet transition-colors hover:bg-fill-strong hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <IconX className="h-3.5 w-3.5" />
              </button>

              <div className="flex items-start gap-3">
                {displayPopup.item.imagePath ? (
                  <Image
                    src={displayPopup.item.imagePath}
                    alt=""
                    width={72}
                    height={72}
                    sizes="72px"
                    className="h-[72px] w-[72px] shrink-0 rounded-xl border border-line bg-white object-cover"
                  />
                ) : (
                  <div className="grid h-[72px] w-[72px] shrink-0 place-items-center rounded-xl border border-line bg-fill text-quiet">
                    <IconImage className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PlatformBadge platform={displayPopup.item.platform} />
                    <span className="text-[10.5px] font-bold text-accent">
                      {t.viewerListLinked(displayPopup.index + 1)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 text-pretty text-[14px] font-bold leading-snug">
                    {displayPopup.item.name}
                  </h3>
                  <p className="mt-1 text-[14px] font-extrabold">
                    {displayPopup.item.priceDisplay}
                  </p>
                </div>
              </div>

              <dl className="mt-2.5 grid gap-2 rounded-xl bg-fill px-2.5 py-2 text-[12px] leading-relaxed">
                <div>
                  <dt className="font-bold text-quiet">{t.placementLabel}</dt>
                  <dd className="mt-0.5">
                    {displayPopup.item.placementTip || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="font-bold text-quiet">{t.utilityLabel}</dt>
                  <dd className="mt-0.5">
                    {displayPopup.item.utilityNote || "—"}
                  </dd>
                </div>
              </dl>

              <div className="mt-2.5 flex items-center justify-end">
                <a
                  href={displayPopup.item.url}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  aria-label={t.buyAria(displayPopup.item.name)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-key px-4 text-[13px] font-bold text-onkey shadow-sm transition-transform hover:opacity-90 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {t.buyLabel}
                  <IconArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
