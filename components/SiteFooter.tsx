import Link from "next/link";
import { Logo } from "./SiteHeader";

const COLUMNS = [
  {
    title: "產品",
    links: [
      { href: "/interview", label: "開始模擬面試" },
      { href: "/#features", label: "功能介紹" },
      { href: "/#report", label: "評分報告" },
    ],
  },
  {
    title: "資源",
    links: [
      { href: "/#how", label: "使用流程" },
      { href: "/#faq", label: "常見問題" },
    ],
  },
];

// 網站底部（landing page 與面試頁共用）
export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-paper-deep/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="flex flex-col gap-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            上場之前，先排練一次。貼上職缺描述，就能和 AI 面試官進行一場量身打造的模擬面試。
          </p>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title} className="flex flex-col gap-3">
            <h3 className="font-mono text-xs uppercase tracking-[0.18em] text-muted">
              {col.title}
            </h3>
            {col.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="text-sm text-ink-soft transition-colors hover:text-accent"
              >
                {l.label}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>© 2026 Rehearse. All rights reserved.</span>
          <span>評分與建議由 AI 產生，僅供練習參考。</span>
        </div>
      </div>
    </footer>
  );
}
