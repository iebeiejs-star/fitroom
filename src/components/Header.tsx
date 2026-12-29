import type { Dict } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { LogoMark, IconMoon, IconSun } from "./icons";

interface HeaderProps {
  t: Dict;
  lang: Lang;
  isDark: boolean;
  onLang: (lang: Lang) => void;
  onToggleTheme: () => void;
}

export function Header({ t, lang, isDark, onLang, onToggleTheme }: HeaderProps) {
  const langBtn = (active: boolean) =>
    [
      "inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-[12.5px] font-bold leading-none transition-colors",
      "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
      active ? "bg-key text-onkey shadow-sm" : "text-quiet hover:text-text",
    ].join(" ");

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          aria-label="RoomFit home"
        >
          <LogoMark className="h-8 w-8 shrink-0" />
          <span className="text-[18px] font-extrabold tracking-[-0.02em]">
            RoomFit
          </span>
          {lang === "ko" ? (
            <span className="hidden rounded-full bg-fill px-2 py-0.5 text-[11px] font-bold text-quiet sm:inline">
              룸핏
            </span>
          ) : null}
        </a>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            role="group"
            aria-label={t.langAria}
            className="flex items-center rounded-full border border-line bg-card p-0.5 shadow-sm"
          >
            <button
              type="button"
              aria-pressed={lang === "ko"}
              onClick={() => onLang("ko")}
              className={langBtn(lang === "ko")}
            >
              KR <span aria-hidden="true">🇰🇷</span>
            </button>
            <button
              type="button"
              aria-pressed={lang === "en"}
              onClick={() => onLang("en")}
              className={langBtn(lang === "en")}
            >
              EN <span aria-hidden="true">🇺🇸</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? t.themeToLight : t.themeToDark}
            title={isDark ? t.themeToLight : t.themeToDark}
            className="grid h-10 w-10 place-items-center rounded-full border border-line bg-card text-text shadow-sm transition-colors hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {isDark ? (
              <IconSun className="h-[18px] w-[18px]" />
            ) : (
              <IconMoon className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
