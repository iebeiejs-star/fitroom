import type { ReactNode } from "react";
import { BUDGET_LABELS, MOODS } from "@/lib/catalog";
import type { Dict } from "@/lib/i18n";
import type { Lang, Mood, Space } from "@/lib/types";
import { IconBed, IconCamera, IconMonitor } from "./icons";

export type SourceMode = "sample" | "upload";

interface ControlsProps {
  t: Dict;
  lang: Lang;
  mode: SourceMode;
  space: Space;
  budgetIdx: number;
  mood: Mood;
  disabled: boolean;
  onSample: (space: Space) => void;
  onUpload: () => void;
  onBudget: (idx: number) => void;
  onMood: (mood: Mood) => void;
}

function Chip({
  active,
  disabled,
  onClick,
  children,
  icon,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      disabled={disabled}
      className={[
        "inline-flex h-11 min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-semibold leading-none transition-colors duration-150",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        "disabled:opacity-50",
        active
          ? "bg-key text-onkey shadow-sm"
          : "bg-fill text-text hover:bg-fill-strong",
      ].join(" ")}
    >
      {icon ? <span className="grid h-4 w-4 shrink-0 place-items-center">{icon}</span> : null}
      {children}
    </button>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-9 shrink-0 text-[12.5px] font-semibold leading-[44px] text-quiet">
        {label}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export function Controls({
  t,
  lang,
  mode,
  space,
  budgetIdx,
  mood,
  disabled,
  onSample,
  onUpload,
  onBudget,
  onMood,
}: ControlsProps) {
  const budgets = BUDGET_LABELS[lang];

  return (
    <section
      aria-label={t.controlsAria}
      className="rounded-3xl border border-line bg-card p-3 shadow-card sm:p-4"
    >
      <div className="flex flex-col gap-2 sm:gap-2.5">
        <Row label={t.labelSpace}>
          <Chip
            active={mode === "sample" && space === "room"}
            disabled={disabled}
            onClick={() => onSample("room")}
            icon={<IconBed className="h-4 w-4" />}
          >
            {t.spaceRoom}
          </Chip>
          <Chip
            active={mode === "sample" && space === "desk"}
            disabled={disabled}
            onClick={() => onSample("desk")}
            icon={<IconMonitor className="h-4 w-4" />}
          >
            {t.spaceDesk}
          </Chip>
          <Chip
            active={mode === "upload"}
            disabled={disabled}
            onClick={onUpload}
            icon={<IconCamera className="h-4 w-4" />}
          >
            {t.uploadChip}
          </Chip>
        </Row>

        <Row label={t.labelBudget}>
          {budgets.map((label, idx) => (
            <Chip
              key={label}
              active={idx === budgetIdx}
              disabled={disabled}
              onClick={() => onBudget(idx)}
            >
              {label}
            </Chip>
          ))}
        </Row>

        <Row label={t.labelMood}>
          {MOODS.map((m) => (
            <Chip
              key={m}
              active={m === mood}
              disabled={disabled}
              onClick={() => onMood(m)}
            >
              {t.moods[m]}
            </Chip>
          ))}
        </Row>
      </div>
    </section>
  );
}
