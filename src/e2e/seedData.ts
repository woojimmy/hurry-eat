import type { DateString } from "@/domain/date";

export interface SeedItem {
  name: string;
  section: string;
  expiry_date: DateString;
  quantity: number;
  stored_since?: DateString;
}

/** 기능 명세 4-1의 시드 `basic` (오늘 = 2026-11-05 기준) */
export const SEEDS: Record<string, SeedItem[]> = {
  basic: [
    { name: "요거트", section: "냉장", expiry_date: "2026-11-03", quantity: 1 },
    { name: "두부", section: "냉장", expiry_date: "2026-11-06", quantity: 1 },
    { name: "계란", section: "김치냉장고", expiry_date: "2026-11-08", quantity: 1 },
    { name: "우유", section: "냉장", expiry_date: "2026-11-09", quantity: 2 },
    { name: "배추김치", section: "김치냉장고", expiry_date: "2026-11-20", quantity: 1 },
    { name: "다진 소고기", section: "냉동", expiry_date: "2026-11-01", quantity: 1, stored_since: "2026-10-24" },
  ],
};
