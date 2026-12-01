// =============================================================================
// /api/interview — AI 面試模擬器的後端 API
//
// 這個檔案放在 app/api/interview/route.ts，Next.js 會自動把它變成
// 「POST /api/interview」這支 API（檔案路徑 = 網址路徑）。
//
// 設計重點：伺服器「不記住」任何面試狀態（stateless）。
// 前端每次呼叫都會把「職缺描述 + 題數 + 到目前為止的完整對話」一起送來，
// 後端只要數一數「求職者已經回答幾題」，就知道下一步該做什麼：
//   - 已回答數 < 總題數 → 請 OpenAI 出下一題
//   - 已回答數 = 總題數 → 請 OpenAI 打分數、給建議
//
// BYOK（Bring Your Own Key）模式：
// 伺服器「沒有」自己的 OpenAI 金鑰。使用者在網頁的「設定」輸入自己的金鑰，
// 存在瀏覽器的 localStorage，每次呼叫這支 API 時放在 x-openai-key header 帶過來。
// 後端只拿它轉呼叫 OpenAI，不儲存、不印出 log。
// =============================================================================

// 從共用檔案匯入題數上下限與型別（前端 page.tsx 也用同一份，確保兩邊格式一致）
import {
  API_KEY_HEADER, // 放使用者金鑰的 header 名稱："x-openai-key"
  MAX_QUESTIONS, // 題數上限（10）
  MIN_QUESTIONS, // 題數下限（1）
  type ErrorCode, // 錯誤代碼："missing_key" | "invalid_key"
  type ChatMessage, // 一則對話：{ role: "interviewer" | "candidate", content: 文字 }
  type Feedback, // 最終評分結果的格式
  type InterviewResponse, // 這支 API 可能回傳的三種格式：question / feedback / error
} from "@/lib/interview";

// ---------------------------------------------------------------------------
// 常數設定
// ---------------------------------------------------------------------------

// OpenAI「Chat Completions」API 的網址
const OPENAI_URL = "https://api.openai.com/v1/chat/completions";

// 使用的模型：若 .env.local 有設定 OPENAI_MODEL 就用它，否則預設 gpt-4o-mini
const MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

// 輸入長度上限：避免有人送超長文字，浪費 OpenAI 額度（花的是你的錢）
const MAX_JD_LENGTH = 5000; // 職缺描述最多 5000 字
const MAX_MESSAGE_LENGTH = 3000; // 每則對話最多 3000 字

// OpenAI 金鑰的大致格式：以 "sk-" 開頭，後面是英數字、底線或連字號。
// 只做基本檢查，擋掉明顯打錯的值；真正有沒有效要等 OpenAI 回應才知道
const API_KEY_PATTERN = /^sk-[A-Za-z0-9_-]{20,300}$/;

// 自訂錯誤類別：除了錯誤訊息，還帶上 HTTP 狀態碼與錯誤代碼，
// 讓最外層的 catch 知道要回傳什麼給前端
class ApiError extends Error {
  constructor(
    message: string,
    public status = 500,
    public code?: ErrorCode,
  ) {
    super(message);
  }
}

// OpenAI 要求的訊息格式。role 有三種：
//   system    → 給 AI 的「角色設定與規則」（使用者看不到）
//   user      → 使用者說的話（這裡 = 求職者）
//   assistant → AI 說的話（這裡 = 面試官）
type OpenAIMessage = { role: "system" | "user" | "assistant"; content: string };

// ---------------------------------------------------------------------------
// 小工具函式
// ---------------------------------------------------------------------------

// 統一回傳 JSON 的小幫手。
// 參數型別限定為 InterviewResponse，TypeScript 會幫忙檢查回傳格式有沒有寫錯。
// status 是 HTTP 狀態碼：200 = 成功、400 = 前端送的資料有問題、500 = 伺服器端出錯
function json(body: InterviewResponse, status = 200) {
  return Response.json(body, { status });
}

// 檢查「一則對話」格式是否正確。
// 前端送來的資料不能完全信任（有人可能直接用工具亂打 API），所以要逐項檢查。
// 回傳型別寫成 `m is ChatMessage`（型別守衛）：
// 檢查通過後，TypeScript 就會把 m 當成 ChatMessage 型別使用。
function isChatMessage(m: unknown): m is ChatMessage {
  // 必須是物件，而且不是 null（typeof null 也會是 "object"，所以要另外排除）
  if (typeof m !== "object" || m === null) return false;
  // 取出 role 與 content 兩個欄位
  const { role, content } = m as Record<string, unknown>;
  return (
    // role 只能是「面試官」或「求職者」
    (role === "interviewer" || role === "candidate") &&
    // content 必須是文字
    typeof content === "string" &&
    // 而且不能太長
    content.length <= MAX_MESSAGE_LENGTH
  );
}

// ---------------------------------------------------------------------------
// 呼叫 OpenAI
// ---------------------------------------------------------------------------

// 把一串訊息送給 OpenAI，取回 AI 的回覆文字。
// apiKey 是使用者自己的金鑰（BYOK），由前端透過 header 帶來。
// jsonMode = true 時，會要求 OpenAI「一定要回傳合法的 JSON」（評分時用）。
async function callOpenAI(
  apiKey: string,
  messages: OpenAIMessage[],
  jsonMode = false,
) {
  // 用 fetch 發送 HTTP POST 請求給 OpenAI
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json", // 告訴對方：我送的是 JSON
      Authorization: `Bearer ${apiKey}`, // 用金鑰證明身分
    },
    body: JSON.stringify({
      model: MODEL, // 用哪個模型
      messages, // 完整的對話內容（含 system 規則）
      temperature: 0.7, // 創意程度：0 = 每次回答都很固定，越高越有變化
      // 「...」是展開運算子：jsonMode 為 true 才加入 response_format 這個欄位，
      // 為 false 就展開一個空物件 {}，等於什麼都不加
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  // res.ok 代表 HTTP 狀態碼是 2xx（成功）。不成功就把 OpenAI 的錯誤
  // 翻譯成使用者看得懂的訊息。因為金鑰是使用者自己的，要清楚告訴他問題出在哪
  if (!res.ok) {
    // 只記錄狀態碼，不記錄內容，避免把任何金鑰相關資訊寫進 log
    console.error("OpenAI API error", res.status);
    if (res.status === 401) {
      // 401：金鑰錯誤、已被撤銷或停用
      throw new ApiError(
        "OpenAI API Key 無效或已被停用，請到「設定」重新輸入。",
        401,
        "invalid_key",
      );
    }
    if (res.status === 429) {
      // 429：額度用完（沒儲值）或請求太頻繁
      throw new ApiError(
        "OpenAI 額度不足或請求太頻繁，請確認帳戶餘額後再試。",
        429,
      );
    }
    if (res.status === 403 || res.status === 404) {
      // 403 / 404：這把金鑰沒有權限使用這個模型
      throw new ApiError(`你的 API Key 無法使用模型 ${MODEL}。`, 403);
    }
    throw new ApiError(`OpenAI API 回應錯誤（${res.status}）`, 502);
  }

  // 解析 OpenAI 回傳的 JSON。AI 的回覆文字放在 choices[0].message.content。
  // 「?.」是可選串連：中間任何一層不存在就直接得到 undefined，不會讓程式當掉
  const data = await res.json();
  const content: string | undefined = data.choices?.[0]?.message?.content;
  if (!content) throw new ApiError("OpenAI 沒有回傳內容", 502);
  return content.trim(); // 去掉前後多餘空白
}

// 把前端的對話紀錄轉成 OpenAI 格式：面試官 = assistant，求職者 = user
// 例：{ role: "interviewer", content: "請自我介紹" }
//   → { role: "assistant",   content: "請自我介紹" }
// 這樣 OpenAI 會認為「面試官的話是自己之前說的」，就能接續扮演面試官
function toOpenAIHistory(messages: ChatMessage[]): OpenAIMessage[] {
  return messages.map((m) => ({
    role: m.role === "interviewer" ? "assistant" : "user",
    content: m.content,
  }));
}

// ---------------------------------------------------------------------------
// 提示詞（Prompt）：告訴 AI 要扮演什麼角色、遵守什麼規則
// ---------------------------------------------------------------------------

// 「出題」用的 system prompt。
// 會把職缺描述、總題數、現在第幾題放進去，讓 AI 知道面試進行到哪裡。
// 用反引號 ` ` 包起來的是「樣板字串」，可以用 ${變數} 把變數值插進文字中。
function questionSystemPrompt(
  jobDescription: string, // 使用者輸入的職缺描述
  questionNumber: number, // 現在要出第幾題
  totalQuestions: number, // 總共幾題
) {
  return `你是一位專業、友善但嚴謹的面試官，正在依據以下職缺描述面試一位求職者。

【職缺描述】
${jobDescription}

規則：
- 整場面試共 ${totalQuestions} 題，現在要提出第 ${questionNumber} 題。
- 若是第 1 題，先用一句話簡短打招呼，再提出問題。
- 若不是第 1 題，先用一兩句話簡短回應求職者上一題的回答，再提出下一題。下一題可以針對上一個回答深入追問，也可以換一個職缺相關的新主題。
- 題目要貼近職缺需求，可涵蓋專業技能、實務經驗、情境題或行為面試題。
- 一次只問一個問題，不要給出答案或評分。
- 使用繁體中文，語氣自然，整體回覆控制在 150 字以內。`;
}

// 「評分」用的 system prompt。
// 要求 AI 只輸出指定格式的 JSON，程式才能把各欄位拆開，顯示在結果頁上。
function feedbackSystemPrompt(jobDescription: string, totalQuestions: number) {
  return `你是一位資深面試官，剛完成一場 ${totalQuestions} 題的模擬面試。請依據職缺描述與對話紀錄，客觀評估求職者的表現。

【職缺描述】
${jobDescription}

請只輸出 JSON，格式如下（全部使用繁體中文）：
{
  "score": 0 到 100 的整數總分,
  "summary": "整體表現總評，約 2-3 句",
  "strengths": ["優點 1", "優點 2"],
  "improvements": ["具體改進建議 1", "具體改進建議 2"],
  "perQuestion": [
    {
      "question": "題目摘要",
      "score": 0 到 100 的整數,
      "comment": "針對求職者這題回答的點評：哪裡好、哪裡不足",
      "betterAnswer": "較好的回答方式：先用一兩句說明作答思路或可用的架構（例如 STAR 法則），再給一段約 100-200 字、以第一人稱撰寫、貼合此職缺的示範回答"
    }
  ]
}
perQuestion 必須剛好有 ${totalQuestions} 筆，依題目順序。評分要誠實，回答過短、離題或空泛時應給低分。
示範回答可以參考求職者提到的經歷加以改善，但不要捏造過於誇張的數據。`;
}

// ---------------------------------------------------------------------------
// 解析評分結果
// ---------------------------------------------------------------------------

// 把 OpenAI 回傳的 JSON 文字轉成 Feedback 物件，並「清理」每個欄位。
// AI 偶爾會不照格式輸出（例如分數給成文字、少了某個欄位），
// 這裡把每個欄位整理成正確型別，前端顯示時才不會出錯。
function parseFeedback(raw: string): Feedback {
  // 文字 → JavaScript 物件。如果不是合法 JSON 會丟出例外，由下方 POST 的 catch 接住
  const data = JSON.parse(raw);

  // 小工具：確保拿到的是「字串陣列」，不是陣列就回傳空陣列，並濾掉非字串的項目
  const toStrings = (v: unknown) =>
    Array.isArray(v) ? v.filter((s): s is string => typeof s === "string") : [];

  // 小工具：把分數轉成 0～100 之間的整數
  // Number(n) 轉成數字 → 轉不了（NaN）就用 0 → 四捨五入 → 限制在 0～100
  const clamp = (n: unknown) =>
    Math.max(0, Math.min(100, Math.round(Number(n) || 0)));

  return {
    score: clamp(data.score), // 總分
    summary: typeof data.summary === "string" ? data.summary : "", // 總評
    strengths: toStrings(data.strengths), // 優點列表
    improvements: toStrings(data.improvements), // 改進建議列表
    // 每題的點評：逐筆整理，缺少的欄位用空字串補上
    perQuestion: Array.isArray(data.perQuestion)
      ? data.perQuestion.map((q: Record<string, unknown>) => ({
          question: String(q?.question ?? ""), // 題目摘要
          comment: String(q?.comment ?? ""), // 這題的點評
          betterAnswer: String(q?.betterAnswer ?? ""), // 較好的回答方式
          score: clamp(q?.score), // 這題的分數
        }))
      : [],
  };
}

// ---------------------------------------------------------------------------
// API 主程式：處理 POST /api/interview
// ---------------------------------------------------------------------------

// 在 Next.js 的 route.ts 裡，export 一個叫 POST 的函式，
// 就代表「這個網址接受 POST 請求」，前端 fetch 時就會執行這個函式。
//
// 前端送來的資料長這樣：
// {
//   jobDescription: "前端工程師，需熟悉 React…",
//   totalQuestions: 3,
//   messages: [
//     { role: "interviewer", content: "你好！請分享一個專案經驗…" },
//     { role: "candidate",   content: "我曾經…" },
//     ...
//   ]
// }
export async function POST(request: Request) {
  // ===== 步驟 0：取得使用者的 OpenAI API Key（BYOK） =====
  // 從 header 讀取金鑰，不使用伺服器的環境變數。
  // 放在 header 而不是 body，是因為金鑰屬於「認證資訊」，和面試內容分開比較清楚
  const apiKey = request.headers.get(API_KEY_HEADER)?.trim();
  if (!apiKey) {
    return json(
      {
        type: "error",
        error: "請先到「設定」輸入你的 OpenAI API Key。",
        code: "missing_key",
      },
      401,
    );
  }
  if (!API_KEY_PATTERN.test(apiKey)) {
    return json(
      {
        type: "error",
        error: "API Key 格式不正確，應以 sk- 開頭，請到「設定」確認。",
        code: "invalid_key",
      },
      401,
    );
  }

  // ===== 步驟 1：讀取請求內容 =====
  // 如果前端送來的不是合法 JSON，request.json() 會丟出例外，這裡接住並回傳 400
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ type: "error", error: "請求格式錯誤" }, 400);
  }

  // 取出三個欄位。先當成 unknown（未知型別），下面逐一檢查後才使用
  const { jobDescription, messages, totalQuestions } = (body ?? {}) as Record<
    string,
    unknown
  >;

  // ===== 步驟 2：驗證輸入資料 =====
  // 原則：任何從外部進來的資料都要檢查，不合格就回 400，不浪費 OpenAI 額度

  // 職缺描述：必須是字串，而且去掉空白後不能是空的
  if (typeof jobDescription !== "string" || !jobDescription.trim()) {
    return json({ type: "error", error: "請輸入職缺描述" }, 400);
  }
  // 職缺描述：不能超過長度上限
  if (jobDescription.length > MAX_JD_LENGTH) {
    return json(
      { type: "error", error: `職缺描述請勿超過 ${MAX_JD_LENGTH} 字` },
      400,
    );
  }
  // 題數：必須是數字、必須是整數、必須在 1～10 之間
  if (
    typeof totalQuestions !== "number" ||
    !Number.isInteger(totalQuestions) ||
    totalQuestions < MIN_QUESTIONS ||
    totalQuestions > MAX_QUESTIONS
  ) {
    return json(
      {
        type: "error",
        error: `題數請設定在 ${MIN_QUESTIONS} 到 ${MAX_QUESTIONS} 題之間`,
      },
      400,
    );
  }
  // 對話紀錄：必須是陣列，而且每一則都要通過 isChatMessage 檢查
  // （第一次開始面試時是空陣列 []，也算合格）
  if (!Array.isArray(messages) || !messages.every(isChatMessage)) {
    return json({ type: "error", error: "對話紀錄格式錯誤" }, 400);
  }

  // ===== 步驟 3：判斷面試進度 =====
  // 數一數求職者回答過幾次，就知道面試進行到哪裡
  const answered = messages.filter((m) => m.role === "candidate").length;
  // 回答數超過總題數，代表面試早就結束了，不該再呼叫
  if (answered > totalQuestions) {
    return json({ type: "error", error: "面試已結束" }, 400);
  }

  // 把對話紀錄轉成 OpenAI 看得懂的格式
  const history = toOpenAIHistory(messages);

  // ===== 步驟 4：呼叫 OpenAI，依進度決定「出題」或「評分」 =====
  // 用 try/catch 包起來：呼叫 OpenAI 或解析 JSON 時出任何錯，都統一回傳 500
  try {
    // ----- 情況 A：還沒答完 → 出下一題 -----
    if (answered < totalQuestions) {
      // 已經回答 0 題 → 出第 1 題；回答 1 題 → 出第 2 題…以此類推
      const questionNumber = answered + 1;

      const content = await callOpenAI(apiKey, [
        // 第一則：system 規則（告訴 AI 它是面試官、要出第幾題）
        {
          role: "system",
          content: questionSystemPrompt(
            jobDescription,
            questionNumber,
            totalQuestions,
          ),
        },
        // 接著放對話紀錄。
        // 但第一次開始面試時對話是空的，OpenAI 需要至少一則使用者訊息才好接話，
        // 所以補一句「你好，我準備好開始面試了。」當作開場
        ...(history.length > 0
          ? history
          : [{ role: "user" as const, content: "你好，我準備好開始面試了。" }]),
      ]);

      // 回傳題目給前端，順便告訴前端這是第幾題（用來更新進度條）
      return json({ type: "question", content, questionNumber });
    }

    // ----- 情況 B：全部答完（answered === totalQuestions）→ 評分 -----
    const raw = await callOpenAI(
      apiKey,
      [
        // system 規則：改成「評分用」的 prompt，要求輸出 JSON
        {
          role: "system",
          content: feedbackSystemPrompt(jobDescription, totalQuestions),
        },
        // 整場面試的完整對話
        ...history,
        // 最後加一句話，明確請 AI 開始評分
        { role: "user", content: "面試結束，請給出評分與建議。" },
      ],
      true, // 開啟 JSON 模式，確保回傳的是合法 JSON
    );

    // 解析並清理 JSON，回傳評分結果給前端
    return json({ type: "feedback", feedback: parseFeedback(raw) });
  } catch (err) {
    // 任何錯誤（金鑰無效、額度不足、OpenAI 掛掉、JSON 解析失敗…）都會跑到這裡
    // 自己丟出的 ApiError 帶有狀態碼與錯誤代碼，直接照著回傳
    if (err instanceof ApiError) {
      return json(
        { type: "error", error: err.message, code: err.code },
        err.status,
      );
    }
    // 其他非預期錯誤（例如網路斷線、JSON.parse 失敗）統一回 500
    console.error("Unexpected error", err instanceof Error ? err.message : err);
    return json({ type: "error", error: "發生未預期的錯誤，請稍後再試。" }, 500);
  }
}
