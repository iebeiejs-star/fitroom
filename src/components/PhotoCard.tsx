import type { Dict } from "@/lib/i18n";
import type { SimStyle } from "@/lib/sim";
import { CompareSlider } from "./CompareSlider";
import { UploadDropzone } from "./UploadDropzone";
import type { SourceMode } from "./Controls";
import {
  IconAlert,
  IconExpand,
  IconRefresh,
  IconScan,
  IconSpinner,
  IconWand,
} from "./icons";

interface PhotoCardProps {
  t: Dict;
  mode: SourceMode;
  hasUpload: boolean;
  beforeSrc: string;
  beforeAlt: string;
  afterSrc: string | null;
  afterAlt: string;
  sim: SimStyle | null;
  pos: number;
  onPos: (next: number) => void;
  hintHidden: boolean;
  onHintHidden: () => void;
  captionKey: string;
  captionValue: string;
  /** config.analysis 가 있으면 실제 AI 변환 버튼을 노출 */
  analysisLive: boolean;
  /** 이 결과가 API(또는 데모 API)에서 온 것인지 */
  fromApi: boolean;
  busy: 0 | 1 | 2;
  error: string | null;
  stale: boolean;
  dragActive: boolean;
  onDropzoneClick: () => void;
  onTransform: () => void;
  onPickAnother: () => void;
  /** 큰 화면 입체 뷰어 모달 열기 */
  onOpenViewer: () => void;
}

export function PhotoCard({
  t,
  mode,
  hasUpload,
  beforeSrc,
  beforeAlt,
  afterSrc,
  afterAlt,
  sim,
  pos,
  onPos,
  hintHidden,
  onHintHidden,
  captionKey,
  captionValue,
  analysisLive,
  fromApi,
  busy,
  error,
  stale,
  dragActive,
  onDropzoneClick,
  onTransform,
  onPickAnother,
  onOpenViewer,
}: PhotoCardProps) {
  const showDropzone = mode === "upload" && !hasUpload;
  const interactive = Boolean(afterSrc || sim);

  const uploadCtaLabel = !analysisLive
    ? t.ctaDemoSim
    : fromApi
      ? t.ctaRetransform
      : t.ctaTransform;

  return (
    <section
      aria-label="Before / After"
      className={[
        "rounded-3xl border border-line bg-card p-3 shadow-card transition-shadow sm:p-4 lg:sticky lg:top-20",
        dragActive ? "ring-2 ring-accent" : "",
      ].join(" ")}
    >
      {!showDropzone && interactive ? (
        <div className="mb-2.5 flex flex-col items-stretch gap-2 rounded-2xl border border-accent/25 bg-accent-soft px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex min-w-0 items-start gap-2 text-[12.5px] font-medium leading-snug">
            <IconScan className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span className="min-w-0">{t.viewerHint}</span>
          </p>
          <button
            type="button"
            onClick={onOpenViewer}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-key px-3.5 text-[12px] font-bold text-onkey shadow-sm transition-transform hover:opacity-90 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <IconExpand className="h-4 w-4" />
            {t.viewerOpenCta}
          </button>
        </div>
      ) : null}

      <div className="relative">
        {showDropzone ? (
          <UploadDropzone t={t} dragActive={dragActive} onClick={onDropzoneClick} />
        ) : (
          <CompareSlider
            beforeSrc={beforeSrc}
            beforeAlt={beforeAlt}
            afterSrc={afterSrc}
            afterAlt={afterAlt}
            sim={sim}
            pos={pos}
            onPos={onPos}
            hintHidden={hintHidden}
            onHintHidden={onHintHidden}
            onOpenViewer={interactive ? onOpenViewer : undefined}
            labels={{
              before: t.before,
              after: t.after,
              hint: t.compareHint,
              aria: t.compareAria,
              simBadge: t.sliderSimBadge,
            }}
          />
        )}

        {/* 변환 중 오버레이 */}
        {busy > 0 && !showDropzone ? (
          <div className="absolute inset-0 z-10 grid place-items-center rounded-[18px] bg-black/50 px-6 text-center backdrop-blur-[2px]">
            <div className="flex flex-col items-center gap-2.5 text-white">
              <IconSpinner className="h-8 w-8 animate-spin" />
              <p className="text-[15px] font-bold leading-snug">
                {busy === 1 ? t.busyAnalyze : t.busyRender}
              </p>
              <p className="text-[12px] leading-relaxed text-white/80">
                {t.busySub}
              </p>
            </div>
          </div>
        ) : null}
      </div>

      {/* 캡션 */}
      {!showDropzone ? (
        <div className="mt-3 flex min-h-6 items-center justify-between gap-3 px-1">
          <div className="min-w-0 text-[13.5px]">
            <span className="mr-1.5 text-quiet">{captionKey}</span>
            <span className="font-bold">{captionValue}</span>
          </div>
          <span className="shrink-0 text-[12px] text-quiet">
            {interactive
              ? t.compareHint
              : mode === "upload" && hasUpload
                ? t.compareSoloHint
                : ""}
          </span>
        </div>
      ) : null}

      {/* 오류 */}
      {error ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-2xl border border-warn/30 bg-warn/10 px-3.5 py-3 text-[13px]"
        >
          <IconAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
          <div className="min-w-0 flex-1">
            <p className="font-bold">{t.errorTitle}</p>
            <p className="mt-0.5 break-words text-quiet">{error}</p>
          </div>
          {mode === "upload" && hasUpload ? (
            <button
              type="button"
              onClick={onTransform}
              className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-key px-3 text-[12px] font-bold text-onkey"
            >
              <IconRefresh className="h-3.5 w-3.5" />
              {t.retry}
            </button>
          ) : null}
        </div>
      ) : null}

      {stale && !error ? (
        <p className="mt-3 rounded-2xl bg-fill px-3.5 py-2.5 text-[12.5px] leading-relaxed text-quiet">
          {t.staleHint}
        </p>
      ) : null}

      {/* 액션 */}
      {!showDropzone ? (
        <div className="mt-3">
          {mode === "sample" ? (
            analysisLive ? (
              <button
                type="button"
                onClick={onTransform}
                disabled={busy > 0}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-line-strong bg-card px-4 text-[13.5px] font-semibold transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              >
                <IconWand className="h-4 w-4 text-accent" />
                {fromApi ? t.ctaRetransform : t.ctaSampleTest}
              </button>
            ) : (
              <p className="rounded-2xl bg-fill px-3.5 py-2.5 text-center text-[12.5px] leading-relaxed text-quiet">
                {t.sampleNote}
              </p>
            )
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onTransform}
                disabled={busy > 0}
                className="inline-flex h-12 min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-key px-4 text-[14.5px] font-bold text-onkey shadow-sm transition-transform active:scale-[.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-70"
              >
                {busy > 0 ? (
                  <>
                    <IconSpinner className="h-4.5 w-4.5 animate-spin" />
                    <span className="truncate">
                      {busy === 1 ? t.busyAnalyze : t.busyRender}
                    </span>
                  </>
                ) : (
                  <>
                    <IconWand className="h-[18px] w-[18px]" />
                    {uploadCtaLabel}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onPickAnother}
                disabled={busy > 0}
                className="inline-flex h-12 shrink-0 items-center justify-center rounded-2xl border border-line-strong bg-card px-4 text-[13.5px] font-semibold transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
              >
                {t.replacePhoto}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
