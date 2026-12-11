import { useSyncExternalStore } from "react";

let version = 0;
let afterChange: (() => Promise<void>) | null = null;

/** 데이터가 바뀐 뒤 할 일(알림 재예약)을 등록한다. 루트 레이아웃에서 한 번 부른다. */
export function setAfterDataChange(fn: () => Promise<void>): void {
  afterChange = fn;
}
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * DB를 바꾸는 함수는 모두 마지막에 이 함수를 부른다.
 * 알림 재예약과 화면 새로고침 신호를 한 번에 처리한다.
 */
export function onDataChanged(options: { reschedule?: boolean } = {}): void {
  version += 1;
  for (const l of listeners) l();
  if (options.reschedule !== false && afterChange) {
    afterChange().catch((e) => console.warn("알림 재예약 실패", e));
  }
}

/** 데이터가 바뀔 때마다 증가하는 값. 화면에서 다시 불러올 때 의존성으로 쓴다. */
export function useDataVersion(): number {
  return useSyncExternalStore(subscribe, () => version);
}
