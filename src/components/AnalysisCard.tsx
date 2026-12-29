import type { Dict } from "@/lib/i18n";
import type { Analysis } from "@/lib/types";
import { IconBolt, IconScan } from "./icons";

export type AnalysisTag = "ai" | "sample" | "demo";

interface AnalysisCardProps {
  t: Dict;
  analysis: Analysis;
  tag: AnalysisTag;
}

/**
 * "현재 방 진단 & 배치 핵심 전략" — 항상 펼쳐진 상태로 상단에 노출
 */
export function AnalysisCard({ t, analysis, tag }: AnalysisCardProps) {
  const tagLabel =
    tag === "ai" ? t.tagAi : tag === "sample" ? t.tagSample : t.tagDemo;
  const tagStyle =
    tag === "ai"
      ? "bg-ok/12 text-ok border-ok/25"
      : tag === "sample"
        ? "bg-fill text-quiet border-line"
        : "bg-accent-soft text-accent border-accent/25";

  return (
    <section
      aria-label={t.analysisTitle}
      className="rounded-3xl border border-line bg-card p-4 shadow-card sm:p-5"
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <IconScan className="h-[18px] w-[18px]" />
          </span>
          <h2 className="text-pretty text-[17px] font-extrabold leading-snug tracking-[-0.01em] sm:text-[18px]">
            {t.analysisTitle}
          </h2>
        </div>
        <span
          className={`mt-0.5 inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none ${tagStyle}`}
        >
          {tagLabel}
        </span>
      </header>

      <p className="mt-3.5 text-[14.5px] leading-relaxed sm:text-[15px]">
        {analysis.summary}
      </p>

      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <div className="rounded-2xl bg-fill px-3.5 py-3">
          <h3 className="text-[11.5px] font-bold tracking-wide text-quiet">
            {t.lblExisting}
          </h3>
          <ul className="mt-2 space-y-1.5">
            {analysis.existing.map((line, i) => (
              <li
                key={i}
                className="flex gap-2 text-[13px] leading-relaxed text-text"
              >
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-faint" />
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl bg-fill px-3.5 py-3">
          <h3 className="text-[11.5px] font-bold tracking-wide text-quiet">
            {t.lblProblems}
          </h3>
          <ul className="mt-2 space-y-1.5">
            {analysis.problems.map((line, i) => (
              <li
                key={i}
                className="flex gap-2 text-[13px] leading-relaxed text-text"
              >
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-4">
        <h3 className="flex items-center gap-1.5 text-[11.5px] font-bold tracking-wide text-quiet">
          <IconBolt className="h-3.5 w-3.5 text-accent" />
          {t.lblStrategy}
        </h3>
        <ol className="mt-2.5 space-y-2.5">
          {analysis.strategy.map((line, i) => (
            <li key={i} className="flex gap-2.5 text-[13.5px] leading-relaxed">
              <span className="mt-[1px] grid h-5 w-5 shrink-0 place-items-center rounded-full bg-key text-[11px] font-bold leading-none text-onkey">
                {i + 1}
              </span>
              <span className="min-w-0">{line}</span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
