"use client";

// =============================================================================
// BYOK：使用者自己的 OpenAI API Key，存在瀏覽器的 localStorage
//
// - 金鑰只存在使用者自己的瀏覽器，不會存在我們的伺服器
// - 呼叫 /api/interview 時，由前端放進 x-openai-key header 帶過去
// - 用 useSyncExternalStore 讓所有元件（header 的狀態點、設定視窗、面試頁）
//   讀到同一份最新的值；在其他分頁修改也會同步
// =============================================================================

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "rehearse:openai-api-key";
const CHANGE_EVENT = "rehearse:api-key-change"; // 同一分頁內的變更通知
const OPEN_SETTINGS_EVENT = "rehearse:open-settings"; // 打開設定視窗的通知

// ---- 讀寫 localStorage ----
// localStorage 在無痕模式或被封鎖時可能會丟出例外，所以都用 try/catch 包起來

export function getApiKey(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveApiKey(key: string) {
  try {
    localStorage.setItem(STORAGE_KEY, key.trim());
  } catch {
    // 無法寫入時忽略：使用者會在畫面上看到「尚未設定」
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function clearApiKey() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 忽略
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// 只顯示前後幾碼，例如 sk-proj…a1B2，避免金鑰完整出現在畫面上
export function maskApiKey(key: string) {
  if (key.length <= 12) return "•".repeat(key.length);
  return `${key.slice(0, 7)}…${key.slice(-4)}`;
}

// ---- React hook ----

function subscribe(onChange: () => void) {
  // storage 事件：其他分頁改了 localStorage 時觸發
  // CHANGE_EVENT：同一分頁內呼叫 saveApiKey / clearApiKey 時觸發
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

// 在元件中取得目前的金鑰。伺服器端渲染時沒有 localStorage，先當作空字串
export function useApiKey(): string {
  return useSyncExternalStore(subscribe, getApiKey, () => "");
}

// ---- 設定視窗的開關 ----
// 設定視窗只在 layout 放一個，任何地方（header 按鈕、面試頁）都可以要求打開

export function openSettings() {
  window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));
}

export function onOpenSettings(handler: () => void) {
  window.addEventListener(OPEN_SETTINGS_EVENT, handler);
  return () => window.removeEventListener(OPEN_SETTINGS_EVENT, handler);
}
