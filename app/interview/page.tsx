"use client";

import { useEffect, useRef, useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import {
  API_KEY_HEADER,
  DEFAULT_QUESTIONS,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  type ChatMessage,
  type ErrorCode,
  type Feedback,
  type InterviewResponse,
} from "@/lib/interview";
import { getApiKey, openSettings, useApiKey } from "@/lib/apiKey";

type Stage = "setup" | "interview" | "result";

const MAX_JD = 5000;

// 範例職缺：讓第一次使用的人可以一鍵帶入
const SAMPLE_JDS = [
  {
    label: "前端工程師",
    text: "前端工程師｜熟悉 React、TypeScript，2 年以上開發經驗。負責電商網站的介面開發與效能優化，需與設計師、後端工程師密切合作，有 Next.js 或 SSR 經驗者佳。",
  },
  {
    label: "產品經理",
    text: "產品經理｜負責 B2B SaaS 產品的需求規劃與優先順序排定，能撰寫 PRD、與工程及設計團隊協作，熟悉數據分析並以指標驅動決策，有 2 年以上 PM 經驗。",
  },
  {
    label: "行銷企劃",
    text: "數位行銷企劃｜規劃並執行社群與廣告投放活動（Meta、Google Ads），追蹤 ROAS 與轉換成效，撰寫行銷文案，具備基本數據分析能力，有電商產業經驗尤佳。",
  },
];

export default function InterviewPage() {
  const [stage, setStage] = useState<Stage>("setup");
  const [jobDescription, setJobDescription] = useState("");
  const [totalQuestions, setTotalQuestions] = useState(DEFAULT_QUESTIONS);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [answer, setAnswer] = useState("");
  const [questionNumber, setQuestionNumber] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [errorCode, setErrorCode] = useState<ErrorCode | undefined>();
  const apiKey = useApiKey(); // 使用者存在瀏覽器的 OpenAI API Key（BYOK）
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [stage]);

  function showError(message: string, code?: ErrorCode) {
    setError(message);
    setErrorCode(code);
  }

  async function requestNext(history: ChatMessage[]) {
    setLoading(true);
    showError("");
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // BYOK：把使用者自己的金鑰放在 header 帶給後端
          [API_KEY_HEADER]: getApiKey(),
        },
        body: JSON.stringify({ jobDescription, totalQuestions, messages: history }),
      });
      const data: InterviewResponse = await res.json();

      if (data.type === "error") {
        showError(data.error, data.code);
        // 金鑰有問題時，直接幫使用者打開設定視窗
        if (data.code) openSettings();
        return false;
      }
      if (data.type === "question") {
        setMessages([...history, { role: "interviewer", content: data.content }]);
        setQuestionNumber(data.questionNumber);
      } else {
        setFeedback(data.feedback);
        setStage("result");
      }
      return true;
    } catch {
      showError("連線失敗，請稍後再試");
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function startInterview() {
    if (!jobDescription.trim()) {
      showError("請先輸入職缺描述");
      return;
    }
    // 還沒設定金鑰：先打開設定視窗，不呼叫 API
    if (!getApiKey()) {
      showError("請先設定你的 OpenAI API Key，才能開始面試。", "missing_key");
      openSettings();
      return;
    }
    setMessages([]);
    setFeedback(null);
    setQuestionNumber(0);
    setStage("interview");
    const ok = await requestNext([]);
    if (!ok) setStage("setup");
  }

  async function submitAnswer() {
    const text = answer.trim();
    if (!text || loading) return;
    const history: ChatMessage[] = [...messages, { role: "candidate", content: text }];
    setMessages(history);
    setAnswer("");
    const ok = await requestNext(history);
    if (!ok) {
      // 失敗時把回答還原，讓使用者可以重送
      setMessages(messages);
      setAnswer(text);
    }
  }

  // 回到設定頁；keepJob = true 時保留職缺描述，方便同職缺再練一次
  function restart(keepJob = true) {
    setStage("setup");
    setMessages([]);
    setFeedback(null);
    setQuestionNumber(0);
    setAnswer("");
    showError("");
    if (!keepJob) setJobDescription("");
  }

  const isFinalAnswer = questionNumber === totalQuestions;
  const grading = loading && isFinalAnswer && messages.at(-1)?.role === "candidate";

  return (
    <>
      <SiteHeader showCta={false} />
      <main className="bg-grid flex-1">
        <div className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
          {error && (
            <div
              role="alert"
              className="animate-rise mb-6 flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft px-5 py-4 text-sm text-accent-deep"
            >
              <span className="font-mono font-semibold">!</span>
              <span className="flex-1">{error}</span>
              {errorCode && (
                <button
                  onClick={openSettings}
                  className="shrink-0 rounded-full bg-accent px-3 py-1 text-xs font-medium text-paper transition-colors hover:bg-accent-deep"
                >
                  開啟設定
                </button>
              )}
            </div>
          )}

          {/* 尚未設定金鑰時的提示（只在設定頁、且沒有其他錯誤訊息時顯示） */}
          {stage === "setup" && !apiKey && !error && (
            <div className="animate-rise mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card px-5 py-4 text-sm text-ink-soft">
              <span className="h-2 w-2 rounded-full bg-accent" />
              <span className="flex-1">
                Rehearse 使用你自己的 OpenAI API Key。開始之前，請先完成設定。
              </span>
              <button
                onClick={openSettings}
                className="rounded-full bg-ink px-4 py-1.5 text-xs font-medium text-paper transition-colors hover:bg-accent"
              >
                設定 API Key
              </button>
            </div>
          )}

          {stage === "setup" && (
            <SetupView
              jobDescription={jobDescription}
              setJobDescription={setJobDescription}
              totalQuestions={totalQuestions}
              setTotalQuestions={setTotalQuestions}
              loading={loading}
              onStart={startInterview}
            />
          )}

          {stage === "interview" && (
            <section className="animate-rise mx-auto flex max-w-3xl flex-col gap-6">
              {/* 頂部：標題 + 進度 */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
                    Live · 面試進行中
                  </p>
                  <h1 className="mt-2 font-display text-4xl leading-tight">
                    第 {Math.max(questionNumber, 1)}
                    <span className="text-muted"> / {totalQuestions} </span>題
                  </h1>
                </div>
                <button
                  onClick={() => restart(true)}
                  className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink-soft transition-colors hover:border-ink hover:text-ink"
                >
                  重新開始
                </button>
              </div>

              <div className="flex gap-1.5" aria-hidden>
                {Array.from({ length: totalQuestions }, (_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                      i < questionNumber ? "bg-accent" : "bg-line"
                    }`}
                  />
                ))}
              </div>

              {/* 對話區 */}
              <div className="overflow-hidden rounded-3xl border border-line bg-card shadow-[0_1px_0_rgba(22,19,15,0.04),0_24px_48px_-24px_rgba(22,19,15,0.18)]">
                <div className="flex max-h-[56vh] min-h-72 flex-col gap-5 overflow-y-auto p-5 sm:p-7">
                  {messages.map((m, i) => (
                    <Bubble
                      key={i}
                      message={m}
                      index={messages.slice(0, i + 1).filter((x) => x.role === m.role).length}
                    />
                  ))}
                  {loading && (
                    <div className="flex items-center gap-3">
                      <Avatar />
                      <div className="flex items-center gap-2 rounded-2xl rounded-tl-sm bg-paper-deep px-4 py-3 text-sm text-muted">
                        {grading ? "面試官正在評分" : "面試官思考中"}
                        <span className="dot-blink flex gap-0.5">
                          <span>·</span>
                          <span>·</span>
                          <span>·</span>
                        </span>
                      </div>
                    </div>
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* 作答區 */}
                <div className="border-t border-line bg-paper/60 p-4 sm:p-5">
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submitAnswer();
                    }}
                    rows={4}
                    maxLength={3000}
                    disabled={loading}
                    placeholder="輸入你的回答…"
                    aria-label="你的回答"
                    className="w-full resize-y rounded-2xl border border-line bg-card p-4 text-[15px] leading-relaxed text-ink outline-none transition placeholder:text-muted/70 focus:border-ink disabled:opacity-60"
                  />
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <span className="hidden font-mono text-xs text-muted sm:inline">
                      Ctrl / ⌘ + Enter 送出
                    </span>
                    <button
                      onClick={submitAnswer}
                      disabled={loading || !answer.trim()}
                      className="group ml-auto inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {isFinalAnswer ? "送出並查看評分" : "送出回答"}
                      <span className="transition-transform group-hover:translate-x-0.5">→</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}

          {stage === "result" && feedback && (
            <FeedbackView
              feedback={feedback}
              onRetry={() => restart(true)}
              onNewJob={() => restart(false)}
            />
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}

// ---------------------------------------------------------------------------
// 設定頁：輸入職缺 + 選題數
// ---------------------------------------------------------------------------
function SetupView({
  jobDescription,
  setJobDescription,
  totalQuestions,
  setTotalQuestions,
  loading,
  onStart,
}: {
  jobDescription: string;
  setJobDescription: (v: string) => void;
  totalQuestions: number;
  setTotalQuestions: (fn: (n: number) => number) => void;
  loading: boolean;
  onStart: () => void;
}) {
  return (
    <section className="animate-rise grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <div className="rounded-3xl border border-line bg-card p-6 shadow-[0_24px_48px_-28px_rgba(22,19,15,0.2)] sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
          Step 01 · 設定面試
        </p>
        <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">
          這次要面試<em className="text-accent">哪個職缺</em>？
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          貼上職缺描述越完整，面試官的題目就越貼近真實面試。
        </p>

        <div className="mt-7">
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="jd" className="text-sm font-medium text-ink">
              職缺描述
            </label>
            <span className="font-mono text-xs text-muted">
              {jobDescription.length} / {MAX_JD}
            </span>
          </div>
          <textarea
            id="jd"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            rows={9}
            maxLength={MAX_JD}
            placeholder="例如：前端工程師，需熟悉 React、TypeScript，有 2 年以上開發經驗，負責電商網站的介面開發與效能優化…"
            className="w-full resize-y rounded-2xl border border-line bg-paper/50 p-4 text-[15px] leading-relaxed text-ink outline-none transition placeholder:text-muted/70 focus:border-ink focus:bg-card"
          />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted">沒有頭緒？試試範例：</span>
            {SAMPLE_JDS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setJobDescription(s.text)}
                className="rounded-full border border-line px-3 py-1 text-xs text-ink-soft transition-colors hover:border-accent hover:text-accent"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-5 border-t border-line pt-6">
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium text-ink">題數</span>
            <div className="flex items-center rounded-full border border-line bg-paper/50">
              <button
                type="button"
                aria-label="減少題數"
                onClick={() => setTotalQuestions((n) => Math.max(MIN_QUESTIONS, n - 1))}
                disabled={totalQuestions <= MIN_QUESTIONS}
                className="h-10 w-10 rounded-full text-lg text-ink-soft transition-colors hover:bg-paper-deep disabled:opacity-30"
              >
                −
              </button>
              <span className="w-10 text-center font-display text-2xl tabular-nums">
                {totalQuestions}
              </span>
              <button
                type="button"
                aria-label="增加題數"
                onClick={() => setTotalQuestions((n) => Math.min(MAX_QUESTIONS, n + 1))}
                disabled={totalQuestions >= MAX_QUESTIONS}
                className="h-10 w-10 rounded-full text-lg text-ink-soft transition-colors hover:bg-paper-deep disabled:opacity-30"
              >
                +
              </button>
            </div>
            <span className="font-mono text-xs text-muted">
              {MIN_QUESTIONS}–{MAX_QUESTIONS} 題
            </span>
          </div>
          <button
            onClick={onStart}
            disabled={loading || !jobDescription.trim()}
            className="group inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-medium text-paper transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loading ? "面試官準備中…" : "開始面試"}
            {!loading && (
              <span className="transition-transform group-hover:translate-x-0.5">→</span>
            )}
          </button>
        </div>
      </div>

      <aside className="flex flex-col gap-5 rounded-3xl bg-ink p-7 text-paper sm:p-9">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
          面試小提醒
        </p>
        <h2 className="font-display text-3xl leading-snug">
          把它當成<em>真正的面試</em>來回答。
        </h2>
        <ol className="flex flex-col gap-4 text-sm leading-relaxed text-paper/75">
          {[
            "用 STAR 架構作答：情境、任務、行動、結果。",
            "盡量帶入具體數字與實際案例，而不是形容詞。",
            "面試官會根據你的回答追問，答得越具體，題目越深入。",
            "結束後你會拿到總分、各題點評，以及每題的示範回答。",
          ].map((tip, i) => (
            <li key={i} className="flex gap-4">
              <span className="font-display text-xl leading-none text-accent">
                0{i + 1}
              </span>
              <span>{tip}</span>
            </li>
          ))}
        </ol>
      </aside>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 對話泡泡
// ---------------------------------------------------------------------------
function Avatar() {
  return (
    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink font-display text-base italic text-paper">
      R
    </span>
  );
}

function Bubble({ message, index }: { message: ChatMessage; index: number }) {
  if (message.role === "interviewer") {
    return (
      <div className="animate-rise flex gap-3">
        <Avatar />
        <div className="max-w-[85%]">
          <div className="mb-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            面試官 · Q{index}
          </div>
          <div className="whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-paper-deep px-5 py-3.5 text-[15px] leading-relaxed text-ink">
            {message.content}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="animate-rise flex justify-end">
      <div className="max-w-[85%]">
        <div className="mb-1.5 text-right font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
          你的回答 · A{index}
        </div>
        <div className="whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-ink px-5 py-3.5 text-[15px] leading-relaxed text-paper">
          {message.content}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 評分報告
// ---------------------------------------------------------------------------
function verdict(score: number) {
  if (score >= 80) return { label: "表現亮眼", tone: "text-sage" };
  if (score >= 60) return { label: "還有進步空間", tone: "text-ink-soft" };
  return { label: "需要多加準備", tone: "text-accent" };
}

function FeedbackView({
  feedback,
  onRetry,
  onNewJob,
}: {
  feedback: Feedback;
  onRetry: () => void;
  onNewJob: () => void;
}) {
  const v = verdict(feedback.score);
  return (
    <section className="animate-rise mx-auto flex max-w-4xl flex-col gap-6">
      {/* 總分 */}
      <div className="grid overflow-hidden rounded-3xl border border-line bg-card md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center justify-center gap-1 bg-ink px-12 py-10 text-paper">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-paper/60">
            總分
          </span>
          <span className="font-display text-8xl leading-none tabular-nums">
            {feedback.score}
          </span>
          <span className="font-mono text-xs text-paper/50">/ 100</span>
        </div>
        <div className="flex flex-col justify-center gap-3 p-7 sm:p-9">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
            面試評分報告
          </p>
          <h1 className={`font-display text-4xl leading-tight ${v.tone}`}>{v.label}</h1>
          <p className="text-[15px] leading-relaxed text-ink-soft">{feedback.summary}</p>
        </div>
      </div>

      {/* 優點 / 改進 */}
      <div className="grid gap-6 md:grid-cols-2">
        <PointList
          title="表現亮點"
          items={feedback.strengths}
          className="bg-sage-soft"
          markClass="bg-sage"
        />
        <PointList
          title="改進建議"
          items={feedback.improvements}
          className="bg-accent-soft"
          markClass="bg-accent"
        />
      </div>

      {/* 各題點評 */}
      {feedback.perQuestion.length > 0 && (
        <div className="flex flex-col gap-4">
          <h2 className="mt-4 font-display text-3xl">各題點評</h2>
          {feedback.perQuestion.map((q, i) => (
            <article key={i} className="rounded-3xl border border-line bg-card p-6 sm:p-8">
              <div className="flex items-start justify-between gap-6">
                <div className="flex gap-4">
                  <span className="font-display text-3xl leading-none text-accent">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="pt-1 font-medium leading-relaxed text-ink">{q.question}</h3>
                </div>
                <div className="shrink-0 text-right">
                  <span className="font-display text-3xl tabular-nums">{q.score}</span>
                  <span className="text-xs text-muted"> 分</span>
                </div>
              </div>
              <div className="mt-4 h-1 overflow-hidden rounded-full bg-line">
                <div
                  className="h-full rounded-full bg-ink"
                  style={{ width: `${q.score}%` }}
                />
              </div>
              <p className="mt-5 text-[15px] leading-relaxed text-ink-soft">{q.comment}</p>
              {q.betterAnswer && (
                <div className="mt-5 rounded-2xl border-l-[3px] border-accent bg-paper px-5 py-4">
                  <div className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-accent">
                    較好的回答方式
                  </div>
                  <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
                    {q.betterAnswer}
                  </p>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <div className="mt-4 flex flex-col items-center gap-4 rounded-3xl bg-ink px-6 py-10 text-center text-paper">
        <h2 className="font-display text-3xl">再排練一次，會更好。</h2>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            onClick={onRetry}
            className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-paper transition-colors hover:bg-accent-deep"
          >
            同職缺再練一次
          </button>
          <button
            onClick={onNewJob}
            className="rounded-full border border-paper/30 px-6 py-3 text-sm font-medium text-paper transition-colors hover:border-paper"
          >
            換個職缺
          </button>
        </div>
      </div>
    </section>
  );
}

function PointList({
  title,
  items,
  className,
  markClass,
}: {
  title: string;
  items: string[];
  className: string;
  markClass: string;
}) {
  return (
    <div className={`rounded-3xl p-6 sm:p-8 ${className}`}>
      <h2 className="mb-4 font-display text-2xl">{title}</h2>
      <ul className="flex flex-col gap-3">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
            <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${markClass}`} />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}
