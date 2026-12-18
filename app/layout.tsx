import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { TEXT_SIZE_BOOT, THEME_BOOT, ROLE_BOOT } from "@/lib/boot";

export const metadata: Metadata = {
  metadataBase: new URL("https://encore-alley-eta.vercel.app"),
  title: "앙코르 골목",
  description: "공연 끝난 밤, 관객 예약과 점주 약정이 맞으면 닫힌 골목에 불이 켜지는 서비스",
  // 링크를 공유했을 때 보이는 미리보기. 그림은 app/opengraph-image.tsx가 첫 화면 배너와 같은 모습으로 그린다
  openGraph: { type: "website", locale: "ko_KR", siteName: "앙코르 골목", title: "앙코르 골목 — 예약 하나로 골목을 깨웁니다", description: "공연 끝난 밤, 예약이 모이면 일찍 닫던 골목 가게들이 그날 밤만 함께 엽니다. 예약은 0원." },
  twitter: { card: "summary_large_image", title: "앙코르 골목 — 예약 하나로 골목을 깨웁니다", description: "공연 끝난 밤, 예약이 모이면 일찍 닫던 골목 가게들이 그날 밤만 함께 엽니다." },
  appleWebApp: { capable: true, title: "앙코르 골목", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#05070d" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_BOOT + ";" + THEME_BOOT + ";" + ROLE_BOOT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
