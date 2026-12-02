import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import VisitTracker from "./components/VisitTracker";

const SITE_URL = "https://adoordiary.vercel.app";
const OG_IMAGE = "/og/maeumssibang.png"; // 토스 공유 링크(toss/src/share-config.ts)와 같은 이미지

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "마음써방",
  description: "지금 너의 기분을 네 글자로 기록하는 마음 다이어리",
  openGraph: {
    type: "website",
    locale: "ko_KR",
    siteName: "마음써방",
    title: "마음써방",
    description: "지금 내 마음을 네 글자로 써서 나만의 아트웍 카드로 만들어요",
    images: [{ url: OG_IMAGE, width: 1200, height: 600, alt: "마음써방 — 약사 팍맹수" }],
  },
  twitter: {
    card: "summary_large_image",
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#f1f1f3",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="h-dvh w-full flex items-center justify-center bg-[var(--bg-app)] transition-colors duration-300 p-0 sm:p-6 overflow-hidden">
        {/* Beautiful Device frame container for desktop viewports */}
        <div
          id="app-device-frame"
          className="w-full max-w-[402px] h-dvh sm:h-[840px] sm:rounded-[36px] sm:border-[8px] sm:border-[#2d2d32] sm:shadow-[0_20px_50px_rgba(0,0,0,0.18)] bg-[var(--bg-container)] relative overflow-hidden flex flex-col transition-all duration-300"
        >
          <div className="flex-1 min-h-0 w-full flex flex-col overflow-hidden">{children}</div>
        </div>
        <Analytics />
        <VisitTracker />
      </body>
    </html>
  );
}
