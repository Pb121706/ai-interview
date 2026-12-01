import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Noto_Serif_TC } from "next/font/google";
import "./globals.css";
import { SettingsDialog } from "@/components/SettingsDialog";

// 內文字體（英文）
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// 等寬字體：用在小標籤、編號
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// 標題字體（英文、數字）：有設計感的襯線體
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// 標題字體（中文）：中文字型檔很大，不預先載入，避免拖慢首屏
const notoSerifTC = Noto_Serif_TC({
  variable: "--font-noto-serif",
  weight: ["500", "700"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Rehearse — AI 面試排練室",
  description: "貼上職缺描述，AI 面試官依職缺出題、追問，最後給你評分與每題的示範回答。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} ${notoSerifTC.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        {/* BYOK 設定視窗：整站共用一個，由 openSettings() 打開 */}
        <SettingsDialog />
      </body>
    </html>
  );
}
