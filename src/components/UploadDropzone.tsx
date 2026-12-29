import type { Dict } from "@/lib/i18n";
import { IconImage } from "./icons";

interface UploadDropzoneProps {
  t: Dict;
  dragActive: boolean;
  onClick: () => void;
}

export function UploadDropzone({ t, dragActive, onClick }: UploadDropzoneProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={t.dropAria}
      className={[
        "group flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 rounded-[18px] border-2 border-dashed px-6 text-center transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        dragActive
          ? "border-accent bg-accent-soft"
          : "border-line-strong bg-fill hover:border-accent/60 hover:bg-accent-soft/60",
      ].join(" ")}
    >
      <span
        className={[
          "grid h-14 w-14 place-items-center rounded-2xl transition-colors",
          dragActive
            ? "bg-accent text-white"
            : "bg-card text-accent shadow-card",
        ].join(" ")}
      >
        <IconImage className="h-6 w-6" />
      </span>
      <span className="text-balance text-[17px] font-bold leading-snug">
        {dragActive ? t.dragActive : t.dropTitle}
      </span>
      <span className="max-w-[270px] text-[12.5px] leading-relaxed text-quiet">
        {t.dropSub}
      </span>
      <span className="mt-1 inline-flex h-11 items-center rounded-full bg-key px-5 text-sm font-bold text-onkey shadow-sm transition-transform group-active:scale-[.98]">
        {t.dropCta}
      </span>
    </button>
  );
}
