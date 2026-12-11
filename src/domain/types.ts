import type { DateString } from "./date";

export type Env = "fridge" | "freezer" | "room";
export type ExpiryType = "use_by" | "best_before";
export type DateSource = "printed_label" | "inferred" | "manual";
export type ItemStatus = "active" | "done";

export interface Section {
  id: number;
  name: string;
  env: Env;
  alert_enabled: number; // 0 | 1
  sort_order: number;
}

export interface Item {
  id: number;
  name: string;
  brand: string | null;
  quantity: number;
  remaining: number;
  status: ItemStatus;
  done_at: string | null;
  section_id: number;
  expiry_date: DateString | null;
  expiry_type: ExpiryType | null;
  manufactured_date: DateString | null;
  my_deadline: DateString | null;
  stored_since: DateString;
  date_source: DateSource;
  created_at: string;
  updated_at: string;
}

export interface Disposal {
  id: number;
  item_id: number;
  quantity: number;
  disposed_at: string;
  deadline_snapshot: DateString | null;
  within_deadline: number;
  outcome: string | null;
}

/** 알림 시점: 기한까지 남은 일수 (0 = 당일) */
export type NotifyOffset = 0 | 1 | 2 | 3 | 7;

export const NOTIFY_OFFSETS: { value: NotifyOffset; label: string }[] = [
  { value: 0, label: "당일" },
  { value: 1, label: "1일 전" },
  { value: 2, label: "2일 전" },
  { value: 3, label: "3일 전" },
  { value: 7, label: "7일 전" },
];

export interface NotifySettings {
  enabled: boolean;
  offsets: NotifyOffset[];
  time: string; // "HH:mm"
}

export const DEFAULT_NOTIFY: NotifySettings = {
  enabled: true,
  offsets: [1, 3],
  time: "09:00",
};

export const ENV_LABEL: Record<Env, string> = {
  fridge: "냉장",
  freezer: "냉동",
  room: "실온",
};

export const EXPIRY_TYPE_LABEL: Record<ExpiryType, string> = {
  use_by: "소비기한",
  best_before: "유통기한",
};
