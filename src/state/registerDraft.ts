import type { Prefill } from "@/domain/dateInference";

/** "하나 더 등록"할 때 유지할 값 (이름·브랜드·섹션) */
export interface KeepValues {
  name: string;
  brand: string | null;
  sectionId: number;
}

let keep: KeepValues | null = null;
let pending: { prefill: Prefill | null; notice: string | null } | null = null;

export const registerDraft = {
  getKeep: () => keep,
  setKeep: (k: KeepValues | null) => {
    keep = k;
  },
  /** 카메라 → 확인 폼으로 넘길 인식 결과 */
  setPending: (prefill: Prefill | null, notice: string | null) => {
    pending = { prefill, notice };
  },
  /** 카메라가 확인 폼으로 가기 직전에 항상 새로 채운다. */
  getPending: () => pending,
};
