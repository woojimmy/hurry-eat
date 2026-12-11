import type { AiRecognition } from "@/domain/dateInference";

/** E2E 모드에서 Gemini 대신 돌려줄 응답. `error`는 호출 실패를 흉내 낸다. */
export const AI_FIXTURES: Record<string, AiRecognition | "error"> = {
  use_by_future: {
    expiry_date: "2026-11-12",
    expiry_type: "use_by",
    manufactured_date: null,
    date_source: "printed_label",
    name: "우유",
    brand: "서울우유",
    confidence: 0.95,
  },
  date_only_past: {
    expiry_date: "2026-10-20",
    expiry_type: null,
    manufactured_date: null,
    date_source: "date_only",
    name: null,
    brand: null,
    confidence: 0.9,
  },
  mfg_printed: {
    expiry_date: null,
    expiry_type: null,
    manufactured_date: "2026-10-20",
    date_source: "printed_label",
    name: null,
    brand: null,
    confidence: 0.9,
  },
  mfg_and_use_by: {
    expiry_date: "2026-11-10",
    expiry_type: "use_by",
    manufactured_date: "2026-10-20",
    date_source: "printed_label",
    name: "두부",
    brand: "풀무원",
    confidence: 0.92,
  },
  date_only_today: {
    expiry_date: "2026-11-05",
    expiry_type: null,
    manufactured_date: null,
    date_source: "date_only",
    name: null,
    brand: null,
    confidence: 0.9,
  },
  error: "error",
};
