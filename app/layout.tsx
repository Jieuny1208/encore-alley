import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { TEXT_SIZE_BOOT, THEME_BOOT } from "@/lib/boot";

export const metadata: Metadata = {
  title: "앙코르 골목",
  description: "공연 끝난 밤, 관객 예약과 점주 약정이 맞으면 닫힌 골목에 불이 켜지는 서비스",
  appleWebApp: { capable: true, title: "앙코르 골목", statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f5f6fb" }, { media: "(prefers-color-scheme: dark)", color: "#0d1224" }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEXT_SIZE_BOOT + ";" + THEME_BOOT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
