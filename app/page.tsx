import type { ReactNode } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const FEATURES = [
  {
    no: "01",
    title: "依職缺量身出題",
    body: "貼上任何一份職缺描述，面試官會從職責與技能要求中挑重點，問出真正會被問到的題目。",
  },
  {
    no: "02",
    title: "會追問的面試官",
    body: "不是題庫抽題。面試官會先回應你的答案，再針對內容深入追問，就像真人面試一樣。",
  },
  {
    no: "03",
    title: "逐題評分與示範回答",
    body: "每一題都有分數、點評，以及一段貼合職缺的示範回答，讓你知道「更好的答案」長什麼樣子。",
  },
  {
    no: "04",
    title: "題數由你決定",
    body: "趕時間就練 1 題，想完整演練就拉到 10 題。每次練習的長度，完全配合你的節奏。",
  },
];

const STEPS = [
  {
    title: "貼上職缺描述",
    body: "從求職網站複製職缺內容，或直接用內建範例，再選擇這次要練幾題。",
  },
  {
    title: "與面試官對答",
    body: "面試官逐題提問，並根據你的回答追問。用你的節奏思考、打字作答。",
  },
  {
    title: "拿到評分報告",
    body: "答完最後一題，立即收到總分、優缺點分析，以及每題的示範回答。",
  },
];

const FAQS = [
  {
    q: "需要註冊或登入嗎？",
    a: "不需要。設定好你的 OpenAI API Key、貼上職缺描述，就能直接開始模擬面試。",
  },
  {
    q: "需要自己的 OpenAI API Key 嗎？",
    a: "需要。Rehearse 採用 BYOK（自備金鑰）模式：在右上角「設定」貼上你的 OpenAI API Key，使用費用直接計入你自己的 OpenAI 帳戶。",
  },
  {
    q: "我的 API Key 和回答會被保存嗎？",
    a: "API Key 只存在你自己瀏覽器的 localStorage，每次面試時經由我們的伺服器轉送給 OpenAI，不會被儲存或記錄。面試內容也不會存進資料庫；關閉或重新整理頁面後，紀錄就會消失。",
  },
  {
    q: "支援哪些職缺？",
    a: "任何職缺都可以：工程、產品、設計、行銷、業務、行政……只要有職缺描述，面試官就能依內容出題。",
  },
  {
    q: "評分準確嗎？",
    a: "評分與建議由 AI 依職缺需求與你的回答產生，適合用來找出盲點、練習表達，但不代表任何公司的實際錄取標準。",
  },
];

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* ============ Hero ============ */}
        <section className="bg-grid relative overflow-hidden border-b border-line">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pt-16 pb-20 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pt-24 lg:pb-28">
            <div className="animate-rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 font-mono text-xs uppercase tracking-[0.16em] text-ink-soft">
                <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                AI 面試模擬
              </p>
              <h1 className="mt-6 font-display text-[clamp(3rem,7vw,5.5rem)] leading-[1.02] tracking-tight">
                上場之前，
                <br />
                <em className="text-accent">先排練</em>一次。
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-soft">
                貼上職缺描述，AI 面試官會依職缺出題、根據你的回答追問，最後給你總分、逐題點評與示範回答。
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-4">
                <Link
                  href="/interview"
                  className="group inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3.5 font-medium text-paper shadow-[0_12px_24px_-12px_rgba(228,87,46,0.7)] transition-colors hover:bg-accent-deep"
                >
                  免費開始模擬面試
                  <span className="transition-transform group-hover:translate-x-1">→</span>
                </Link>
                <Link
                  href="#how"
                  className="rounded-full px-5 py-3.5 font-medium text-ink-soft underline decoration-line underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
                >
                  看看怎麼運作
                </Link>
              </div>
              <p className="mt-6 font-mono text-xs text-muted">
                免註冊 · 自備 OpenAI Key · 1–10 題自訂
              </p>
            </div>

            <HeroMock />
          </div>
        </section>

        {/* ============ Features ============ */}
        <section id="features" className="scroll-mt-16 border-b border-line">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <SectionHead
              eyebrow="Features"
              title={
                <>
                  不是題庫，
                  <em className="text-accent">是一位面試官</em>。
                </>
              }
              lead="把一份職缺描述，變成一場有來有往、有回饋的面試練習。"
            />
            <div className="mt-14 grid gap-px overflow-hidden rounded-3xl border border-line bg-line sm:grid-cols-2">
              {FEATURES.map((f) => (
                <div
                  key={f.no}
                  className="group bg-card p-8 transition-colors hover:bg-paper sm:p-10"
                >
                  <span className="font-mono text-xs tracking-[0.16em] text-muted transition-colors group-hover:text-accent">
                    {f.no}
                  </span>
                  <h3 className="mt-5 font-display text-3xl">{f.title}</h3>
                  <p className="mt-3 max-w-md leading-relaxed text-ink-soft">{f.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============ How it works ============ */}
        <section id="how" className="scroll-mt-16 border-b border-line bg-paper-deep/50">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <SectionHead
              eyebrow="How it works"
              title={
                <>
                  三個步驟，<em className="text-accent">五分鐘</em>一場面試。
                </>
              }
            />
            <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative border-t border-ink pt-6">
                  <span className="font-display text-7xl leading-none text-accent">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-xl font-semibold">{s.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ============ Report preview ============ */}
        <section id="report" className="scroll-mt-16 bg-ink text-paper">
          <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.15fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
                The report
              </p>
              <h2 className="mt-4 font-display text-5xl leading-[1.08]">
                不只告訴你幾分，
                <br />
                <em className="text-accent">還告訴你怎麼答</em>。
              </h2>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-paper/70">
                每一場面試結束，你都會拿到一份完整報告：總分與總評、表現亮點、改進建議，以及每一題的分數、點評和示範回答。
              </p>
              <ul className="mt-8 flex flex-col gap-3 text-paper/85">
                {["0–100 總分與整體總評", "逐題分數與具體點評", "貼合職缺的第一人稱示範回答"].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-[11px] text-paper">
                        ✓
                      </span>
                      {t}
                    </li>
                  ),
                )}
              </ul>
            </div>
            <ReportMock />
          </div>
        </section>

        {/* ============ FAQ ============ */}
        <section id="faq" className="scroll-mt-16 border-b border-line">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.4fr]">
            <SectionHead eyebrow="FAQ" title={<>常見問題</>} />
            <div className="divide-y divide-line border-y border-line">
              {FAQS.map((f) => (
                <details key={f.q} className="group py-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line text-xl text-ink-soft transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-4 max-w-xl leading-relaxed text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ============ Final CTA ============ */}
        <section className="bg-grid">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
            <div className="relative overflow-hidden rounded-[2rem] bg-accent px-8 py-16 text-center text-paper sm:px-16 sm:py-20">
              <span
                aria-hidden
                className="pointer-events-none absolute -top-10 -right-6 font-display text-[16rem] italic leading-none text-paper/10"
              >
                R
              </span>
              <h2 className="relative font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05]">
                下一場面試，
                <br />
                從今天的排練開始。
              </h2>
              <Link
                href="/interview"
                className="group relative mt-10 inline-flex items-center gap-2 rounded-full bg-ink px-8 py-4 font-medium text-paper transition-colors hover:bg-paper hover:text-ink"
              >
                立即開始模擬面試
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

// ---------------------------------------------------------------------------

function SectionHead({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: ReactNode;
  lead?: string;
}) {
  return (
    <div className="max-w-3xl">
      <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">{eyebrow}</p>
      <h2 className="mt-4 font-display text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.08]">
        {title}
      </h2>
      {lead && <p className="mt-5 text-lg leading-relaxed text-ink-soft">{lead}</p>}
    </div>
  );
}

// Hero 右側：產品介面示意圖（純裝飾）
function HeroMock() {
  return (
    <div className="animate-rise relative [animation-delay:120ms]" aria-hidden>
      <div className="rotate-[1.5deg] rounded-3xl border border-line bg-card p-5 shadow-[0_40px_80px_-32px_rgba(22,19,15,0.35)] sm:p-6">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
            <span className="h-2.5 w-2.5 rounded-full bg-line" />
          </div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            前端工程師 · Q2 / 3
          </span>
        </div>
        <div className="flex flex-col gap-4 pt-5 text-sm leading-relaxed">
          <div className="flex gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink font-display italic text-paper">
              R
            </span>
            <p className="rounded-2xl rounded-tl-sm bg-paper-deep px-4 py-3">
              你提到把首頁 LCP 降到 1.8 秒，可以說說你是怎麼找出效能瓶頸的嗎？
            </p>
          </div>
          <p className="ml-auto max-w-[80%] rounded-2xl rounded-tr-sm bg-ink px-4 py-3 text-paper">
            我先用 Lighthouse 和 Performance 面板分析，發現首屏圖片過大、JS bundle 太肥……
          </p>
          <div className="flex gap-3">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink font-display italic text-paper">
              R
            </span>
            <span className="dot-blink flex items-center gap-1 rounded-2xl rounded-tl-sm bg-paper-deep px-4 py-3 text-muted">
              <span>●</span>
              <span>●</span>
              <span>●</span>
            </span>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-8 -left-4 flex -rotate-3 items-center gap-4 rounded-2xl bg-ink px-5 py-4 text-paper shadow-xl sm:-left-10">
        <span className="font-display text-5xl leading-none">82</span>
        <span className="text-xs leading-snug text-paper/70">
          總分 / 100
          <br />
          <span className="text-accent">+ 3 則示範回答</span>
        </span>
      </div>
    </div>
  );
}

// 報告區塊：評分報告示意圖（純裝飾）
function ReportMock() {
  const rows = [
    { q: "介紹一個你主導的 React 專案", s: 84 },
    { q: "如何找出並改善效能瓶頸", s: 76 },
    { q: "與設計師意見不同時怎麼處理", s: 62 },
  ];
  return (
    <div className="rounded-3xl bg-paper p-6 text-ink sm:p-8" aria-hidden>
      <div className="flex items-end justify-between border-b border-line pb-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            範例報告
          </p>
          <p className="mt-2 font-display text-3xl">還有進步空間</p>
        </div>
        <p className="font-display text-7xl leading-none">
          74<span className="text-2xl text-muted">/100</span>
        </p>
      </div>
      <ul className="flex flex-col gap-5 py-6">
        {rows.map((r, i) => (
          <li key={r.q}>
            <div className="flex items-baseline justify-between gap-4 text-sm">
              <span>
                <span className="mr-3 font-display text-lg text-accent">0{i + 1}</span>
                {r.q}
              </span>
              <span className="font-display text-xl tabular-nums">{r.s}</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-ink" style={{ width: `${r.s}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <div className="rounded-2xl border-l-[3px] border-accent bg-card px-5 py-4">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
          較好的回答方式 · Q3
        </p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          「我會先釐清雙方在意的目標，例如設計師重視一致性、我擔心載入效能。接著用數據與原型比較兩種做法……」
        </p>
      </div>
    </div>
  );
}
