// 前後端共用的型別與設定

export const DEFAULT_QUESTIONS = 3;
export const MIN_QUESTIONS = 1;
export const MAX_QUESTIONS = 10;

export type Role = "interviewer" | "candidate";

export interface ChatMessage {
  role: Role;
  content: string;
}

export interface InterviewRequest {
  jobDescription: string;
  totalQuestions: number;
  messages: ChatMessage[];
}

export interface Feedback {
  score: number; // 0-100
  summary: string;
  strengths: string[];
  improvements: string[];
  perQuestion: {
    question: string;
    comment: string;
    score: number;
    betterAnswer: string; // 較好的回答方式（作答思路 + 示範回答）
  }[];
}

// BYOK（Bring Your Own Key）：使用者自己的 OpenAI API Key 放在這個 HTTP header 傳給後端
export const API_KEY_HEADER = "x-openai-key";

// 錯誤代碼：讓前端知道是不是「金鑰」的問題，好引導使用者去設定
export type ErrorCode = "missing_key" | "invalid_key";

export type InterviewResponse =
  | { type: "question"; content: string; questionNumber: number }
  | { type: "feedback"; feedback: Feedback }
  | { type: "error"; error: string; code?: ErrorCode };
