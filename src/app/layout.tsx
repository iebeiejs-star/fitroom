import type { Metadata, Viewport } from "next";
import "./globals.css";

const SITE_TITLE =
  "RoomFit · 룸핏 — 방 사진 한 장으로 끝내는 예산 맞춤 방 꾸미기";
const SITE_DESC =
  "방·책상 사진 한 장을 올리고 예산과 무드를 고르면, 공간을 분석해 진단하고 Before/After 이미지와 실제 구매 리스트(가격·배치 팁·구매 링크)를 만들어 드립니다. 한국어·영어(KRW/USD) 지원.";

export const metadata: Metadata = {
  title: {
    default: SITE_TITLE,
    template: "%s · RoomFit",
  },
  description: SITE_DESC,
  applicationName: "RoomFit",
  keywords: [
    "RoomFit",
    "룸핏",
    "방꾸미기",
    "자취방 인테리어",
    "원룸 꾸미기",
    "데스크테리어",
    "인테리어 스타일링",
    "인테리어 견적",
    "room makeover",
    "studio apartment decor",
    "desk setup",
    "interior styling",
  ],
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESC,
    siteName: "RoomFit",
    type: "website",
    locale: "ko_KR",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESC,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0e11" },
  ],
};

/** 첫 페인트 전에 저장된 테마(localStorage) 또는 시스템 설정으로 .dark 클래스를 붙임 */
const THEME_INIT = `(function(){try{var t=localStorage.getItem("rf-theme");var d=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);if(d)document.documentElement.classList.add("dark");}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
