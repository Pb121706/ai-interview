"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  clearApiKey,
  maskApiKey,
  onOpenSettings,
  openSettings,
  saveApiKey,
  useApiKey,
} from "@/lib/apiKey";

// 前端的基本格式檢查，與後端 route.ts 的規則一致
const API_KEY_PATTERN = /^sk-[A-Za-z0-9_-]{20,300}$/;

// ---------------------------------------------------------------------------
// Header 上的「設定」按鈕：綠點 = 已設定金鑰，紅點 = 尚未設定
// ---------------------------------------------------------------------------
export function SettingsButton() {
  const apiKey = useApiKey();
  return (
    <button
      type="button"
      onClick={openSettings}
      className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-2 text-sm text-ink-soft transition-colors hover:border-ink hover:text-ink"
      aria-label={apiKey ? "設定（已設定 API Key）" : "設定（尚未設定 API Key）"}
    >
      <span
        className={`h-2 w-2 rounded-full ${apiKey ? "bg-sage" : "bg-accent animate-pulse"}`}
      />
      <span className="hidden sm:inline">{apiKey ? "API Key 已設定" : "設定 API Key"}</span>
      <span className="sm:hidden">設定</span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// 設定視窗（整個網站只放一個，在 layout.tsx）
// ---------------------------------------------------------------------------
export function SettingsDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const apiKey = useApiKey();
  const [draft, setDraft] = useState("");
  const [reveal, setReveal] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  // 收到「打開設定」的通知時，清空輸入框並打開視窗
  useEffect(
    () =>
      onOpenSettings(() => {
        setDraft("");
        setReveal(false);
        setError("");
        setSaved(false);
        dialogRef.current?.showModal();
      }),
    [],
  );

  function close() {
    dialogRef.current?.close();
  }

  function handleSave(e: FormEvent) {
    e.preventDefault();
    const key = draft.trim();
    if (!API_KEY_PATTERN.test(key)) {
      setError("格式看起來不對：OpenAI API Key 應以 sk- 開頭。");
      return;
    }
    saveApiKey(key);
    setDraft("");
    setError("");
    setSaved(true);
    // 稍微停一下讓使用者看到「已儲存」，再自動關閉
    setTimeout(close, 700);
  }

  function handleClear() {
    clearApiKey();
    setSaved(false);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="settings-title"
      // 點擊視窗外的灰色背景也能關閉
      onClick={(e) => {
        if (e.target === dialogRef.current) close();
      }}
      className="m-auto w-[min(92vw,34rem)] rounded-3xl border border-line bg-card p-0 text-ink shadow-[0_40px_80px_-24px_rgba(22,19,15,0.45)] backdrop:bg-ink/40 backdrop:backdrop-blur-sm"
    >
      <form onSubmit={handleSave} className="flex flex-col gap-6 p-7 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-accent">
              Settings
            </p>
            <h2 id="settings-title" className="mt-2 font-display text-3xl">
              OpenAI API Key
            </h2>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="關閉"
            className="grid h-9 w-9 place-items-center rounded-full text-xl text-muted transition-colors hover:bg-paper-deep hover:text-ink"
          >
            ×
          </button>
        </div>

        <p className="text-sm leading-relaxed text-ink-soft">
          Rehearse 使用你自己的 OpenAI 帳戶產生題目與評分，費用會計入你的 OpenAI 帳戶。
          還沒有金鑰？到{" "}
          <a
            href="https://platform.openai.com/api-keys"
            target="_blank"
            rel="noopener noreferrer"
            className="text-accent underline underline-offset-2 hover:text-accent-deep"
          >
            OpenAI 平台
          </a>{" "}
          建立一把。
        </p>

        {/* 目前狀態 */}
        <div className="flex items-center justify-between gap-4 rounded-2xl bg-paper px-4 py-3">
          <div className="flex items-center gap-3 text-sm">
            <span className={`h-2 w-2 rounded-full ${apiKey ? "bg-sage" : "bg-accent"}`} />
            {apiKey ? (
              <span>
                已設定 <code className="font-mono text-ink-soft">{maskApiKey(apiKey)}</code>
              </span>
            ) : (
              <span className="text-ink-soft">尚未設定</span>
            )}
          </div>
          {apiKey && (
            <button
              type="button"
              onClick={handleClear}
              className="text-sm text-muted underline underline-offset-2 transition-colors hover:text-accent"
            >
              清除
            </button>
          )}
        </div>

        {/* 輸入新金鑰 */}
        <div>
          <label htmlFor="api-key" className="mb-2 block text-sm font-medium">
            {apiKey ? "更換金鑰" : "輸入金鑰"}
          </label>
          <div className="flex items-center rounded-2xl border border-line bg-paper/50 pr-2 transition focus-within:border-ink focus-within:bg-card">
            <input
              id="api-key"
              type={reveal ? "text" : "password"}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                setError("");
              }}
              placeholder="sk-..."
              autoComplete="off"
              spellCheck={false}
              className="min-w-0 flex-1 bg-transparent px-4 py-3 font-mono text-sm outline-none placeholder:text-muted/60"
            />
            <button
              type="button"
              onClick={() => setReveal((v) => !v)}
              className="shrink-0 rounded-full px-3 py-1 text-xs text-muted transition-colors hover:bg-paper-deep hover:text-ink"
            >
              {reveal ? "隱藏" : "顯示"}
            </button>
          </div>
          {error && <p className="mt-2 text-sm text-accent-deep">{error}</p>}
        </div>

        <ul className="flex flex-col gap-1.5 text-xs leading-relaxed text-muted">
          <li>· 金鑰只儲存在這個瀏覽器的 localStorage，不會存進我們的伺服器。</li>
          <li>· 每次面試時，金鑰會經由我們的伺服器轉送給 OpenAI，不會被記錄。</li>
          <li>· 在公用電腦上使用後，記得按「清除」。</li>
        </ul>

        <div className="flex items-center justify-end gap-3 border-t border-line pt-5">
          <button
            type="button"
            onClick={close}
            className="rounded-full px-5 py-2.5 text-sm text-ink-soft transition-colors hover:text-ink"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={!draft.trim() || saved}
            className="rounded-full bg-accent px-6 py-2.5 text-sm font-medium text-paper transition-colors hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-40"
          >
            {saved ? "已儲存 ✓" : "儲存"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
