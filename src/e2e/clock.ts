import { toDateString, type DateString } from "@/domain/date";

// 앱이 보는 "지금". E2E 모드에서는 딥링크로 고정한 시각부터 흐르게 한다.
let offsetMs = 0;

export function now(): Date {
  return new Date(Date.now() + offsetMs);
}

/** 앱의 현재 시각을 `target`으로 맞춘다. 이후 시간은 실제처럼 흐른다. */
export function setNow(target: Date): void {
  offsetMs = target.getTime() - Date.now();
}

export function resetNow(): void {
  offsetMs = 0;
}

/** 앱이 보는 오늘 (YYYY-MM-DD, 기기 현지 날짜) */
export function today(): DateString {
  return toDateString(now());
}
