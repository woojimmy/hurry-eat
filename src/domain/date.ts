import dayjs from "dayjs";

/** 날짜는 모두 기기 현지 시간 기준 `YYYY-MM-DD` 문자열로 다룬다. */
export type DateString = string;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function toDateString(d: Date | dayjs.Dayjs): DateString {
  return dayjs(d).format("YYYY-MM-DD");
}

export function isDateString(s: unknown): s is DateString {
  return typeof s === "string" && DATE_RE.test(s) && dayjs(s).isValid();
}

/** b에서 a까지 며칠인지. a가 더 늦으면 양수. */
export function diffDays(a: DateString, b: DateString): number {
  return dayjs(a).startOf("day").diff(dayjs(b).startOf("day"), "day");
}

export function addDays(d: DateString, days: number): DateString {
  return dayjs(d).add(days, "day").format("YYYY-MM-DD");
}

export type QuickOffset = "7d" | "1m" | "6m" | "1y";

export const QUICK_OFFSETS: { key: QuickOffset; label: string }[] = [
  { key: "7d", label: "+7일" },
  { key: "1m", label: "+1개월" },
  { key: "6m", label: "+6개월" },
  { key: "1y", label: "+1년" },
];

export function addQuickOffset(d: DateString, offset: QuickOffset): DateString {
  const base = dayjs(d);
  const out =
    offset === "7d"
      ? base.add(7, "day")
      : offset === "1m"
        ? base.add(1, "month")
        : offset === "6m"
          ? base.add(6, "month")
          : base.add(1, "year");
  return out.format("YYYY-MM-DD");
}

/** 2026-11-03 → 2026.11.03 */
export function formatDate(d: DateString): string {
  return d.replaceAll("-", ".");
}

/** 2026-10-20 → 10월 20일 */
export function formatMonthDay(d: DateString): string {
  const x = dayjs(d);
  return `${x.month() + 1}월 ${x.date()}일`;
}

/** "09:00" → "오전 9:00" */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const ampm = h < 12 ? "오전" : "오후";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${ampm} ${h12}:${String(m).padStart(2, "0")}`;
}
