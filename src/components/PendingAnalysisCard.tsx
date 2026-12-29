"use client";

import type { Dict } from "@/lib/i18n";
import { IconScan, IconSparkle } from "./icons";

interface PendingAnalysisCardProps {
  t: Dict;
  kind: "no-photo" | "ready" | "stale";
}

/**
 * 업로드 사진이 준비됐지만 아직 변환하지 않은 상태(또는 설정 변경으로 결과가 무효화된 상태)의
 * 빈 대기 카드. 실제 AI 서버가 연결된 경우 샘플/데모 진단이 대신 보이지 않도록 합니다.
 */
export function PendingAnalysisCard({ t, kind }: PendingAnalysisCardProps) {
  const title =
    kind === "no-photo"
      ? t.pendingNoPhotoTitle
      : kind === "stale"
        ? t.pendingStaleTitle
        : t.pendingUploadTitle;
  const body =
    kind === "no-photo"
      ? t.pendingNoPhotoBody
      : kind === "stale"
        ? t.pendingStaleBody
        : t.pendingUploadBody;
  return (
    <section
      aria-live="polite"
      className="rf-rise rounded-3xl border border-dashed border-line-strong bg-card p-5 shadow-card sm:p-6"
    >
      <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 text-[11.5px] font-bold leading-none text-accent">
        <IconSparkle className="h-3.5 w-3.5" />
        {t.pendingBadge}
      </span>

      <div className="mt-4 flex items-start gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-fill text-accent">
          <IconScan className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <h2 className="text-pretty text-[17px] font-extrabold leading-snug tracking-[-0.01em] sm:text-[18px]">
            {title}
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-quiet">
            {body}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-2.5 rounded-2xl bg-fill/70 p-3.5">
        <div className="h-2.5 w-2/5 rounded-full bg-fill-strong" />
        <div className="h-2 w-full rounded-full bg-fill-strong/70" />
        <div className="h-2 w-4/5 rounded-full bg-fill-strong/70" />
        <div className="mt-1.5 flex gap-2">
          <div className="h-8 w-8 rounded-xl bg-fill-strong/70" />
          <div className="flex-1 space-y-1.5 py-0.5">
            <div className="h-2 w-1/2 rounded-full bg-fill-strong/70" />
            <div className="h-2 w-1/3 rounded-full bg-fill-strong/50" />
          </div>
        </div>
      </div>
    </section>
  );
}
