import type { Dict } from "@/lib/i18n";
import type { ClientConfig } from "@/lib/types";
import { IconInfo, IconX } from "./icons";

interface DemoBannerProps {
  t: Dict;
  config: ClientConfig | null;
  onDismiss: () => void;
}

export function DemoBanner({ t, config, onDismiss }: DemoBannerProps) {
  if (!config) return null;
  const noKey = !config.analysis;
  const noImage = !noKey && !config.image;
  if (!noKey && !noImage) return null;

  return (
    <div
      role="status"
      className="rf-rise mt-5 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft px-4 py-3.5"
    >
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-card text-accent shadow-card">
        <IconInfo className="h-[18px] w-[18px]" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-bold leading-snug">
          {noKey ? t.demoTitleNoKey : t.demoTitleNoImage}
        </p>
        <p className="mt-1 text-[13px] leading-relaxed text-quiet">
          {noKey ? t.demoBodyNoKey : t.demoBodyNoImage}
        </p>
        <p className="mt-1.5 text-[12px] font-medium text-quiet/85">
          {t.demoReadmeNote}
        </p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label={t.dismiss}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-quiet transition-colors hover:bg-card hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <IconX className="h-4 w-4" />
      </button>
    </div>
  );
}
