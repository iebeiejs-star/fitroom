"use client";

import { useEffect, useRef, useState } from "react";
import type { DragEvent as ReactDragEvent } from "react";
import { BUDGET_LABELS } from "@/lib/catalog";
import { buildDemoResult } from "@/lib/demo";
import { getStrings } from "@/lib/i18n";
import {
  UploadError,
  prepareUploadImage,
  urlToDataUrl,
  type UploadedPhoto,
} from "@/lib/image-client";
import { SAMPLES } from "@/lib/samples";
import { getSimStyle, type SimStyle } from "@/lib/sim";
import type {
  ClientConfig,
  Lang,
  Mood,
  Space,
  TransformResult,
} from "@/lib/types";
import { AnalysisCard, type AnalysisTag } from "./AnalysisCard";
import { Controls, type SourceMode } from "./Controls";
import { DemoBanner } from "./DemoBanner";
import { Footer, HowItWorks } from "./HowItWorks";
import { Header } from "./Header";
import { ItemList } from "./ItemList";
import { PendingAnalysisCard } from "./PendingAnalysisCard";
import { PhotoCard } from "./PhotoCard";
import { RoomViewerModal } from "./RoomViewerModal";
import { IconInfo, IconSparkle } from "./icons";

interface LiveState {
  result: TransformResult;
  source: SourceMode;
  space: Space;
  uploadUrl?: string;
}

const EMPTY_CHECKED: Record<string, boolean> = {};

const DOC_TITLE: Record<Lang, string> = {
  ko: "RoomFit · 룸핏 — 방 사진 한 장으로 끝내는 예산 맞춤 방 꾸미기",
  en: "RoomFit — A budget-fit room makeover from one photo",
};

export function RoomFitApp() {
  const [lang, setLang] = useState<Lang>("ko");
  const [space, setSpace] = useState<Space>("room");
  const [budgetIdx, setBudgetIdx] = useState(1);
  const [mood, setMood] = useState<Mood>("minimal");
  const [mode, setMode] = useState<SourceMode>("sample");

  const [upload, setUpload] = useState<UploadedPhoto | null>(null);
  const [live, setLive] = useState<LiveState | null>(null);
  const [busy, setBusy] = useState<0 | 1 | 2>(0);
  const [error, setError] = useState<string | null>(null);
  const [stale, setStale] = useState(false);

  const [config, setConfig] = useState<ClientConfig | null>(null);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [isDark, setIsDark] = useState(false);

  const [pos, setPos] = useState(0);
  const [hintHidden, setHintHidden] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [checkedMap, setCheckedMap] = useState<
    Record<string, Record<string, boolean>>
  >({});
  const [viewerOpen, setViewerOpen] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = getStrings(lang);

  /* ── 초기 설정: 저장된 언어 / 테마 ─────────────────────── */
  useEffect(() => {
    try {
      const saved = localStorage.getItem("rf-lang");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === "ko" || saved === "en") setLang(saved);
    } catch {
      /* ignore */
    }
    setIsDark(document.documentElement.classList.contains("dark"));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = DOC_TITLE[lang];
    try {
      localStorage.setItem("rf-lang", lang);
    } catch {
      /* ignore */
    }
  }, [lang]);

  /* ── 서버 AI 설정 확인 (데모 모드 안내용) ───────────────── */
  useEffect(() => {
    let alive = true;
    fetch("/api/config", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ClientConfig | null) => {
        if (alive && data && typeof data === "object") setConfig(data);
      })
      .catch(() => {
        if (alive) setConfig({ analysis: null, image: null, demo: true });
      });
    return () => {
      alive = false;
    };
  }, []);

  /* ── 브라우저 밖으로 파일을 떨어뜨렸을 때 페이지가 파일로 열리지 않게 ── */
  useEffect(() => {
    const prevent = (event: DragEvent) => {
      const types = event.dataTransfer?.types;
      if (types && Array.from(types).includes("Files")) event.preventDefault();
    };
    window.addEventListener("dragover", prevent);
    window.addEventListener("drop", prevent);
    return () => {
      window.removeEventListener("dragover", prevent);
      window.removeEventListener("drop", prevent);
    };
  }, []);

  /* ── 파생 값 ───────────────────────────────────────────── */
  const demoResult = buildDemoResult(lang, space, budgetIdx, mood);

  const liveResult: TransformResult | null = (() => {
    if (!live) return null;
    if (live.source !== mode) return null;
    if (live.source === "sample") {
      return live.space === space ? live.result : null;
    }
    if (!upload || live.uploadUrl !== upload.dataUrl) return null;
    return live.result;
  })();

  const result = liveResult ?? demoResult;
  // 실제 AI 서버(config.analysis 존재)에서 업로드 사진을 아직 변환하지 않은 경우에는
  // 데모/샘플 진단·상품 리스트를 대신 보여주지 않고 대기 카드만 표시합니다.
  // API 키가 아예 없는 순수 데모 서버(config.analysis === null)에서만 데모 미리보기를 허용합니다.
  const pendingUpload =
    mode === "upload" && !liveResult && config?.analysis !== null;

  const itemsSig = liveResult
    ? liveResult.items.map((item) => item.id).join(",")
    : "";
  const resultKey = liveResult
    ? `live:${liveResult.lang}:${liveResult.space}:${liveResult.budgetIdx}:${liveResult.mood}:${liveResult.mode}:${itemsSig}`
    : `demo:${mode}:${lang}:${space}:${budgetIdx}:${mood}`;
  const checkedFor = checkedMap[resultKey] ?? EMPTY_CHECKED;

  const tag: AnalysisTag = liveResult
    ? liveResult.mode === "live"
      ? "ai"
      : "demo"
    : mode === "sample"
      ? "sample"
      : "demo";

  const analysisLive = Boolean(config?.analysis);
  const budgetLabel = BUDGET_LABELS[lang][budgetIdx];
  const moodLabel = t.moodShort[mood];
  const spaceLabel = space === "room" ? t.spaceRoom : t.spaceDesk;
  const sample = SAMPLES[space];

  let beforeSrc = "";
  let beforeAlt = "";
  let afterSrc: string | null = null;
  let afterAlt = "";
  let sim: SimStyle | null = null;
  let captionKey = "";
  let captionValue = "";

  if (mode === "upload" && upload) {
    beforeSrc = upload.dataUrl;
    beforeAlt = lang === "ko" ? "Before — 내 사진" : "Before — your photo";
    // 데모 모드(키 없음)이거나 API 가 실제 After 를 돌려주지 못했을 때만 시뮬레이션 표시.
    // 실서버 AI 모드에서는 변환 전까지 Before 만 보여주고 슬라이더를 비활성(solo)으로 둔다.
    const canSimulate =
      config !== null && (!config.analysis || Boolean(liveResult));
    if (liveResult?.afterImage) {
      afterSrc = liveResult.afterImage;
      afterAlt = lang === "ko" ? "After — 스타일링 결과" : "After — styled result";
      captionKey = t.capAfterLive;
      captionValue = `${budgetLabel} · ${moodLabel}`;
    } else if (canSimulate) {
      sim = getSimStyle(mood);
      afterAlt =
        lang === "ko" ? "After — 시뮬레이션 미리보기" : "After — simulated preview";
      captionKey = t.capAfterSim;
      captionValue = `${budgetLabel} · ${moodLabel}`;
    } else {
      captionKey = t.before;
      captionValue = t.capOwnPending;
    }
  } else if (mode === "sample") {
    beforeSrc = sample.before;
    beforeAlt =
      lang === "ko"
        ? `Before — ${spaceLabel} 샘플`
        : `Before — ${spaceLabel} sample`;
    captionValue = `${budgetLabel} · ${moodLabel}`;
    if (liveResult?.afterImage) {
      afterSrc = liveResult.afterImage;
      afterAlt = lang === "ko" ? "After — 스타일링 결과" : "After — styled result";
      captionKey = t.capAfterLive;
    } else {
      afterSrc = sample.after[budgetIdx];
      afterAlt = `After — ${spaceLabel} · ${budgetLabel} · ${moodLabel}`;
      captionKey = t.capAfterSample;
    }
  }

  /* ── 핸들러 ────────────────────────────────────────────── */
  const afterSettingChange = () => {
    setError(null);
    setHighlightedItemId(null);
    setViewerOpen(false);
    setPos(0);
    setHintHidden(false);
    if (live) {
      setLive(null);
      setStale(true);
    } else {
      setStale(false);
    }
  };

  const handleLang = (next: Lang) => {
    if (next === lang) return;
    setLang(next);
    setError(null);
    setHighlightedItemId(null);
    setViewerOpen(false);
    setPos(0);
    if (live) {
      setLive(null);
      setStale(true);
    }
  };

  const handleSample = (next: Space) => {
    setMode("sample");
    setSpace(next);
    setLive(null);
    setError(null);
    setStale(false);
    setHighlightedItemId(null);
    setViewerOpen(false);
    setPos(0);
    setHintHidden(false);
  };

  const handleUpload = () => {
    setError(null);
    if (mode === "upload" && upload) {
      // 이미 올린 사진이 있으면 새 사진 고르기
      fileInputRef.current?.click();
      return;
    }
    setMode("upload");
    setStale(false);
    setHighlightedItemId(null);
    setViewerOpen(false);
    setPos(0);
    setHintHidden(false);
    if (upload) {
      setLive(null); // 이전 업로드 사진으로 돌아오면 재변환 필요
    } else {
      fileInputRef.current?.click();
    }
  };

  const handleBudget = (idx: number) => {
    if (idx === budgetIdx) return;
    setBudgetIdx(idx);
    afterSettingChange();
  };

  const handleMood = (next: Mood) => {
    if (next === mood) return;
    setMood(next);
    afterSettingChange();
  };

  const acceptFile = async (file: File) => {
    setError(null);
    try {
      const photo = await prepareUploadImage(file);
      setUpload(photo);
      setMode("upload");
      setLive(null);
      setStale(false);
      setHighlightedItemId(null);
      setViewerOpen(false);
      setPos(0);
      setHintHidden(false);
    } catch (err) {
      const code = err instanceof UploadError ? err.code : "read";
      setMode("upload");
      setUpload(null);
      setLive(null);
      setError(
        code === "type" ? t.errType : code === "size" ? t.errSize : t.errRead,
      );
    }
  };

  const runTransform = async () => {
    if (busy > 0) return;
    const source = mode;
    if (source === "upload" && !upload) return;

    setError(null);
    setBusy(1);
    setStale(false);

    let dataUrl: string;
    let uploadUrl: string | undefined;
    try {
      if (source === "upload" && upload) {
        dataUrl = upload.dataUrl;
        uploadUrl = upload.dataUrl;
      } else {
        dataUrl = await urlToDataUrl(SAMPLES[space].before);
      }
    } catch {
      setBusy(0);
      setError(t.errRead);
      return;
    }

    const stepTimer = window.setTimeout(() => setBusy(2), 3500);
    try {
      const res = await fetch("/api/transform", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ image: dataUrl, lang, space, budgetIdx, mood }),
      });
      const payload: unknown = await res.json().catch(() => null);
      if (
        !res.ok ||
        !payload ||
        typeof payload !== "object" ||
        !("analysis" in payload)
      ) {
        const msg =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          typeof (payload as { error: unknown }).error === "string"
            ? (payload as { error: string }).error
            : `HTTP ${res.status}`;
        throw new Error(msg);
      }
      const data = payload as TransformResult;
      setLive({ result: data, source, space, uploadUrl });
      // 변환 완료 직후에는 손잡이를 맨 왼쪽(=Before 전체)에 두어 원래 사진이 먼저 보이고,
      // 사용자가 슬라이더를 오른쪽으로 밀면서 After 를 펼쳐 보도록 시작한다.
      setHighlightedItemId(null);
      setViewerOpen(false);
      setPos(0);
      setHintHidden(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      window.clearTimeout(stepTimer);
      setBusy(0);
    }
  };

  const toggleItem = (id: string) => {
    setCheckedMap((prev) => {
      const current = prev[resultKey] ?? {};
      const currentChecked = current[id] !== false;
      return {
        ...prev,
        [resultKey]: { ...current, [id]: !currentChecked },
      };
    });
  };

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("rf-theme", next ? "dark" : "light");
    } catch {
      /* ignore */
    }
  };

  /* ── 드래그 & 드롭 ─────────────────────────────────────── */
  const handleDragOver = (event: ReactDragEvent<HTMLDivElement>) => {
    const types = event.dataTransfer?.types;
    if (types && Array.from(types).includes("Files")) {
      event.preventDefault();
      setDragActive(true);
    }
  };

  const handleDragLeave = (event: ReactDragEvent<HTMLDivElement>) => {
    const next = event.relatedTarget as Node | null;
    if (next && event.currentTarget.contains(next)) return;
    setDragActive(false);
  };

  const handleDrop = (event: ReactDragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer?.files?.length) return;
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files[0];
    if (file) void acceptFile(file);
  };

  /* ── 렌더 ──────────────────────────────────────────────── */
  return (
    <div id="top">
      <Header
        t={t}
        lang={lang}
        isDark={isDark}
        onLang={handleLang}
        onToggleTheme={toggleTheme}
      />

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24">
        {/* 히어로 */}
        <section className="pt-8 sm:pt-12">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/25 bg-accent-soft px-3 py-1.5 text-[12px] font-bold leading-none text-accent">
            <IconSparkle className="h-3.5 w-3.5" />
            {t.heroBadge}
          </span>
          <h1 className="mt-4 text-pretty text-[31px] font-extrabold leading-[1.14] tracking-[-0.035em] sm:text-[50px] sm:leading-[1.08]">
            {lang === "ko" ? (
              <>
                방 사진 <span className="text-accent">한 장</span>으로,
                <br className="hidden sm:block" /> 예산 안에 끝내는 방 꾸미기
              </>
            ) : (
              <>
                One photo. A room makeover that fits your{" "}
                <span className="text-accent">budget</span>.
              </>
            )}
          </h1>
          <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-quiet sm:text-base">
            {t.heroSub}
          </p>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[12.5px] font-medium text-quiet sm:text-[13px]">
            {[t.heroPoint1, t.heroPoint2, t.heroPoint3].map((point) => (
              <li key={point} className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                {point}
              </li>
            ))}
          </ul>
        </section>

        <DemoBanner
          t={t}
          config={bannerDismissed ? null : config}
          onDismiss={() => setBannerDismissed(true)}
        />

        {/* 작업 영역 — 드래그 & 드롭 받기 */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="mt-5">
            <Controls
              t={t}
              lang={lang}
              mode={mode}
              space={space}
              budgetIdx={budgetIdx}
              mood={mood}
              disabled={busy > 0}
              onSample={handleSample}
              onUpload={handleUpload}
              onBudget={handleBudget}
              onMood={handleMood}
            />
          </div>

          <div className="mt-3 grid grid-cols-1 items-start gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)]">
            <PhotoCard
              t={t}
              mode={mode}
              hasUpload={Boolean(upload)}
              beforeSrc={beforeSrc}
              beforeAlt={beforeAlt}
              afterSrc={afterSrc}
              afterAlt={afterAlt}
              sim={sim}
              pos={pos}
              onPos={setPos}
              hintHidden={hintHidden}
              onHintHidden={() => setHintHidden(true)}
              captionKey={captionKey}
              captionValue={captionValue}
              analysisLive={analysisLive}
              fromApi={Boolean(liveResult)}
              busy={busy}
              error={error}
              stale={stale}
              dragActive={dragActive}
              onDropzoneClick={() => fileInputRef.current?.click()}
              onTransform={() => void runTransform()}
              onPickAnother={() => fileInputRef.current?.click()}
              onOpenViewer={() => setViewerOpen(true)}
            />

            <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
              {pendingUpload ? (
                <PendingAnalysisCard
                  t={t}
                  kind={!upload ? "no-photo" : stale ? "stale" : "ready"}
                />
              ) : (
                <>
                  {result.notice ? (
                    <div className="rf-rise flex items-start gap-2.5 rounded-2xl border border-accent/25 bg-accent-soft px-4 py-3 text-[13px] font-medium leading-relaxed">
                      <IconInfo className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                      <p className="min-w-0">{t.notices[result.notice]}</p>
                    </div>
                  ) : null}

                  <AnalysisCard t={t} analysis={result.analysis} tag={tag} />

                  <ItemList
                    t={t}
                    lang={lang}
                    result={result}
                    resultKey={resultKey}
                    checkedFor={checkedFor}
                    onToggle={toggleItem}
                    highlightedId={highlightedItemId}
                    onHighlightItem={setHighlightedItemId}
                  />
                </>
              )}
            </div>
          </div>
        </div>

        <HowItWorks t={t} />
        <Footer t={t} />
      </main>

      {/* 숨긴 파일 입력 — 업로드 칩 · 드롭존 · '다른 사진' 버튼이 함께 사용 */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void acceptFile(file);
          event.target.value = "";
        }}
      />

      {viewerOpen && beforeSrc ? (
        <RoomViewerModal
          t={t}
          beforeSrc={beforeSrc}
          beforeAlt={beforeAlt}
          afterSrc={afterSrc}
          afterAlt={afterAlt}
          sim={sim}
          items={result.items}
          space={result.space}
          budgetIdx={result.budgetIdx}
          onClose={() => setViewerOpen(false)}
          onSelectItem={setHighlightedItemId}
        />
      ) : null}
    </div>
  );
}
