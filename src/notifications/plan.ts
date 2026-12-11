import dayjs from "dayjs";

import { vocative } from "@/copy/ko";
import { addDays, diffDays, toDateString, type DateString } from "@/domain/date";
import { effectiveDeadline } from "@/domain/deadline";
import type { Item, NotifySettings, Section } from "@/domain/types";

export const PLAN_DAYS = 14;

export interface PlannedNotification {
  date: DateString;
  fireAt: Date;
  /** 그날 챙길 식품 (고른 알림 시점에 해당) */
  items: { id: number; name: string; daysLeft: number }[];
  /** 그날 기준 기한이 지난 식품 수 (한 줄로 덧붙임) */
  overdueCount: number;
  title: string;
  body: string;
}

function whenText(days: number): string {
  if (days === 0) return "오늘까지";
  if (days === 1) return "내일까지";
  return `${days}일 남음`;
}

export function notificationText(
  items: { name: string; daysLeft: number }[],
  overdueCount: number,
): { title: string; body: string } {
  let title: string;
  let body: string;
  if (items.length === 1) {
    const [it] = items;
    title =
      it.daysLeft === 0
        ? `${it.name}, 오늘이 마지막이래!`
        : it.daysLeft === 1
          ? `${vocative(it.name)} 내일이 마지막이래`
          : `${it.name} ${it.daysLeft}일 남았어`;
    body = "얼른먹어!!";
  } else {
    title = `오늘 챙길 거 ${items.length}개 있어!`;
    body = `${items.map((it) => `${it.name} ${whenText(it.daysLeft)}`).join(", ")}. 얼른먹어!`;
  }
  if (overdueCount > 0) body += `\n기한 지난 것도 ${overdueCount}개 있어`;
  return { title, body };
}

/**
 * 오늘부터 14일 동안 날마다 보낼 묶음 알림을 계산한다. 부작용 없는 순수 함수.
 * - 알림이 켜진 섹션에서 "실제 기한 − 그날 = 고른 시점"인 식품이 있는 날만 1개.
 * - 그날 기준 기한이 지난 식품은 한 줄로 덧붙인다. 기한 지남만으로는 보내지 않는다.
 * - 오늘 알림 시간이 이미 지났으면 오늘은 건너뛴다.
 */
export function planNotifications(
  items: Item[],
  sections: Section[],
  settings: NotifySettings,
  now: Date,
): PlannedNotification[] {
  if (!settings.enabled || settings.offsets.length === 0) return [];
  const alertSections = new Set(sections.filter((s) => s.alert_enabled).map((s) => s.id));
  const candidates = items
    .filter((it) => it.status === "active" && alertSections.has(it.section_id))
    .map((it) => ({ it, deadline: effectiveDeadline(it) }))
    .filter((x): x is { it: Item; deadline: DateString } => x.deadline != null);

  const [hh, mm] = settings.time.split(":").map(Number);
  const today = toDateString(now);
  const offsets = new Set<number>(settings.offsets);
  const out: PlannedNotification[] = [];

  for (let i = 0; i < PLAN_DAYS; i++) {
    const date = addDays(today, i);
    const fireAt = dayjs(date).hour(hh).minute(mm).second(0).millisecond(0).toDate();
    if (fireAt.getTime() <= now.getTime()) continue;

    const due = candidates
      .map(({ it, deadline }) => ({ id: it.id, name: it.name, daysLeft: diffDays(deadline, date) }))
      .filter((x) => offsets.has(x.daysLeft))
      .sort((a, b) => a.daysLeft - b.daysLeft || a.id - b.id);
    if (due.length === 0) continue;

    const overdueCount = candidates.filter(({ deadline }) => diffDays(deadline, date) < 0).length;
    out.push({ date, fireAt, items: due, overdueCount, ...notificationText(due, overdueCount) });
  }
  return out;
}
