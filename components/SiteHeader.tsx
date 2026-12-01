import Link from "next/link";
import { SettingsButton } from "./SettingsDialog";

// 品牌標誌：朱紅方塊 + 襯線字 R
export function Logo() {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="Rehearse 首頁">
      <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-ink font-display text-xl italic leading-none text-paper transition-colors group-hover:bg-accent">
        R
      </span>
      <span className="font-display text-2xl leading-none tracking-tight">Rehearse</span>
    </Link>
  );
}

const NAV = [
  { href: "/#features", label: "功能" },
  { href: "/#how", label: "流程" },
  { href: "/#report", label: "評分報告" },
  { href: "/#faq", label: "常見問題" },
];

// 網站頂部導覽列（landing page 與面試頁共用）
export function SiteHeader({ showCta = true }: { showCta?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />
        <nav className="hidden items-center gap-8 text-sm text-ink-soft md:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="transition-colors hover:text-accent"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <SettingsButton />
          {showCta ? (
            <Link
              href="/interview"
              className="group inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-accent"
            >
              <span className="hidden sm:inline">開始模擬面試</span>
              <span className="sm:hidden">開始</span>
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            </Link>
          ) : (
            <Link
              href="/"
              className="px-1 text-sm text-ink-soft transition-colors hover:text-accent"
            >
              ← 回首頁
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
