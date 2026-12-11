import { diffDays, isDateString, type DateString } from "./date";
import type { DateSource, ExpiryType } from "./types";

/** AI 응답 (ai/recognize.ts의 응답 스키마) */
export interface AiRecognition {
  expiry_date: string | null;
  expiry_type: ExpiryType | null;
  manufactured_date: string | null;
  date_source: "printed_label" | "date_only";
  name: string | null;
  brand: string | null;
  confidence: number;
}

/** 확인 폼에 미리 채울 값 */
export interface Prefill {
  name?: string;
  brand?: string;
  expiry_date?: DateString;
  expiry_type?: ExpiryType;
  manufactured_date?: DateString;
  date_source: DateSource;
  /** AI가 채운 칸 (연두 테두리) */
  aiFields: string[];
  /** 기한 종류를 추정했으니 확인을 유도한다 */
  highlightExpiryType?: boolean;
  /** 날짜만 있고 오늘 이전이라 팝업으로 물어봐야 한다 */
  pastDate?: DateString;
}

/**
 * FR-29 날짜 판별.
 * - 포장에 소비기한/유통기한/제조일자 글자가 있으면 그대로 쓴다.
 * - 날짜만 있으면 오늘 이후·오늘은 소비기한으로 추정, 오늘 이전은 팝업으로 확인한다.
 */
export function inferDates(ai: AiRecognition, today: DateString): Prefill {
  const aiFields: string[] = [];
  const out: Prefill = { date_source: "manual", aiFields };
  const name = ai.name?.trim();
  const brand = ai.brand?.trim();
  if (name) {
    out.name = name;
    aiFields.push("name");
  }
  if (brand) {
    out.brand = brand;
    aiFields.push("brand");
  }

  const expiry = isDateString(ai.expiry_date) ? ai.expiry_date : null;
  const mfg = isDateString(ai.manufactured_date) ? ai.manufactured_date : null;

  if (ai.date_source === "printed_label") {
    if (expiry) {
      out.expiry_date = expiry;
      out.expiry_type = ai.expiry_type ?? "use_by";
      aiFields.push("expiry_date", "expiry_type");
      if (!ai.expiry_type) out.highlightExpiryType = true;
    }
    if (mfg) {
      out.manufactured_date = mfg;
      aiFields.push("manufactured_date");
    }
    if (expiry || mfg) out.date_source = "printed_label";
    return out;
  }

  // 날짜만 찍힌 포장
  const date = expiry ?? mfg;
  if (!date) return out;
  out.date_source = "inferred";
  if (diffDays(date, today) >= 0) {
    out.expiry_date = date;
    out.expiry_type = "use_by";
    out.highlightExpiryType = true;
    aiFields.push("expiry_date");
  } else {
    out.pastDate = date;
  }
  return out;
}

/** 지난 날짜 팝업 응답을 반영한다. */
export function resolvePastDate(prefill: Prefill, answer: "manufactured" | "expired"): Prefill {
  const date = prefill.pastDate;
  if (!date) return prefill;
  const next: Prefill = { ...prefill, pastDate: undefined, aiFields: [...prefill.aiFields] };
  if (answer === "manufactured") {
    next.manufactured_date = date;
    next.aiFields.push("manufactured_date");
  } else {
    next.expiry_date = date;
    next.expiry_type = "use_by";
    next.highlightExpiryType = true;
    next.aiFields.push("expiry_date");
  }
  return next;
}
