import Constants from "expo-constants";

import type { AiRecognition } from "@/domain/dateInference";
import { isDateString } from "@/domain/date";
import { getAiFixture } from "@/e2e/mode";
import { today } from "@/e2e/clock";

import { AI_FIXTURES } from "./fixtures";
import { consumeOne, getRemainingToday } from "./usageLimit";

/** 무료 티어 Flash-Lite급 모델. 바꿔야 하면 EXPO_PUBLIC_GEMINI_MODEL로 덮어쓴다. */
const MODEL = process.env.EXPO_PUBLIC_GEMINI_MODEL || "gemini-2.5-flash-lite";

function prompt(todayStr: string): string {
  return `한국 식품 포장지 사진이다. 인쇄된 날짜와 제품 정보를 읽어 JSON으로 답해.
오늘은 ${todayStr}이다. 연도가 두 자리거나 없으면 오늘과 가장 가까운 해로 보정해.
- "소비기한"이 적혀 있으면 expiry_date에 넣고 expiry_type="use_by".
- "유통기한"(또는 "까지" 같은 기한 표현)이 적혀 있으면 expiry_date에 넣고 expiry_type="best_before".
- "제조일자"/"제조일"이 적혀 있으면 manufactured_date에 넣어.
- 위 글자가 함께 있으면 date_source="printed_label".
- 날짜만 있고 무슨 날짜인지 글자가 없으면 그 날짜를 expiry_date에 넣고 expiry_type=null, date_source="date_only".
- 읽을 수 없는 칸은 null. 추측해서 지어내지 마.
- name은 제품 이름(예: 우유, 두부), brand는 회사·브랜드 이름. 사진에 없으면 null.
- confidence는 날짜를 얼마나 확신하는지 0~1.`;
}

export type RecognizeResult =
  | { ok: true; data: AiRecognition }
  | { ok: false; reason: "limit" | "offline" | "busy" | "failed" | "unavailable" };

type FirebaseAi = typeof import("./firebase");

/**
 * Firebase 모듈은 google-services.json으로 빌드했을 때만 불러온다.
 * 네이티브 Firebase 앱이 없는 빌드에서 불러오면 App Check 모듈이 바로 죽기 때문이다.
 */
function loadFirebase(): FirebaseAi | null {
  if (!Constants.expoConfig?.extra?.hasFirebase) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("./firebase") as FirebaseAi;
}

/** 앱 시작 시 한 번 불러 App Check 토큰을 미리 준비한다. */
export function initAi(): void {
  try {
    loadFirebase()?.setupFirebase();
  } catch (e) {
    console.warn("Firebase 초기화 실패", e);
  }
}

function sanitize(raw: unknown): AiRecognition {
  const r = (raw ?? {}) as Record<string, unknown>;
  const date = (v: unknown) => (isDateString(v) ? v : null);
  const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  return {
    expiry_date: date(r.expiry_date),
    expiry_type: r.expiry_type === "use_by" || r.expiry_type === "best_before" ? r.expiry_type : null,
    manufactured_date: date(r.manufactured_date),
    date_source: r.date_source === "printed_label" ? "printed_label" : "date_only",
    name: str(r.name),
    brand: str(r.brand),
    confidence: typeof r.confidence === "number" ? r.confidence : 0,
  };
}

/**
 * 가이드 박스 안의 사진(JPEG base64)을 읽는다.
 * 하루 한도를 먼저 확인하고, 실패한 호출도 1회로 센다.
 * 사진은 이 요청에만 쓰고 어디에도 저장하지 않는다.
 */
export async function recognize(base64Jpeg: string): Promise<RecognizeResult> {
  if ((await getRemainingToday()) <= 0) return { ok: false, reason: "limit" };

  const fixture = getAiFixture();
  if (fixture) {
    await consumeOne();
    const f = AI_FIXTURES[fixture];
    return !f || f === "error" ? { ok: false, reason: "failed" } : { ok: true, data: f };
  }

  const fb = loadFirebase();
  if (!fb) return { ok: false, reason: "unavailable" };

  await consumeOne();
  try {
    const text = await fb.generate(MODEL, prompt(today()), base64Jpeg);
    return { ok: true, data: sanitize(JSON.parse(text)) };
  } catch (e) {
    const reason = fb.classifyError(e);
    if (reason) return { ok: false, reason };
    console.warn("AI 인식 실패", e);
    return { ok: false, reason: "failed" };
  }
}
