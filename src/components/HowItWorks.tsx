import type { Dict } from "@/lib/i18n";

export function HowItWorks({ t }: { t: Dict }) {
  const steps = [
    { title: t.howStep1Title, body: t.howStep1Body },
    { title: t.howStep2Title, body: t.howStep2Body },
    { title: t.howStep3Title, body: t.howStep3Body },
  ];

  return (
    <section className="mt-14 sm:mt-20">
      <h2 className="text-[22px] font-extrabold tracking-[-0.02em] sm:text-2xl">
        {t.howTitle}
      </h2>
      <p className="mt-1.5 text-[13.5px] leading-relaxed text-quiet sm:text-sm">
        {t.howSub}
      </p>
      <ol className="mt-5 grid gap-3 sm:grid-cols-3">
        {steps.map((step, index) => (
          <li
            key={index}
            className="rounded-3xl border border-line bg-card p-5 shadow-card"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-key text-sm font-extrabold text-onkey">
              {index + 1}
            </span>
            <h3 className="mt-3.5 text-[15.5px] font-bold leading-snug">
              {step.title}
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-quiet">
              {step.body}
            </p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Footer({ t }: { t: Dict }) {
  return (
    <footer className="mt-14 border-t border-line py-8 text-[12.5px] leading-relaxed text-quiet sm:mt-20">
      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div>
          <p className="font-bold text-text">{t.footerTitle}</p>
          <p className="mt-0.5">{t.footerNote}</p>
        </div>
        <p className="text-faint sm:text-right">{t.footerData}</p>
      </div>
    </footer>
  );
}
