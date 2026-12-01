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

export type InterviewResponse =
  | { type: "question"; content: string; questionNumber: number }
  | { type: "feedback"; feedback: Feedback }
  | { type: "error"; error: string };
