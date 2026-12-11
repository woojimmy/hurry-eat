import { diffDays, type DateString } from "./date";
import type { Item, Section } from "./types";

type DeadlineFields = Pick<Item, "my_deadline" | "expiry_date">;

/** 실제 기한 = 내가 정한 기한 → 없으면 표시 기한 */
export function effectiveDeadline(item: DeadlineFields): DateString | null {
  return item.my_deadline ?? item.expiry_date;
}

/** 기한까지 남은 일수. 기한이 지났으면 음수. */
export function daysLeft(item: DeadlineFields, today: DateString): number | null {
  const d = effectiveDeadline(item);
  return d == null ? null : diffDays(d, today);
}

export function ddayLabel(days: number): string {
  if (days === 0) return "오늘";
  return days < 0 ? `D+${-days}` : `D-${days}`;
}

export type Group = "overdue" | "urgent" | "calm";

export const GROUP_TITLE: Record<Group, string> = {
  overdue: "🚨 기한 지남",
  urgent: "얼른먹어",
  calm: "여유 있음",
};

export interface ItemStatusView {
  group: Group;
  /** 배지 문구: D-1, 오늘, D+2, 냉동 12일째 */
  badge: string;
  /** 알림 꺼진 섹션이라 D-day 대신 보관 일수를 보여주는지 */
  quiet: boolean;
  days: number | null;
}

/** 보관 시작일로부터 며칠째인지 (넣은 날 = 0일째) */
export function storedDays(item: Pick<Item, "stored_since">, today: DateString): number {
  return Math.max(0, diffDays(today, item.stored_since));
}

/**
 * 식품을 홈 그룹에 배치한다.
 * - 알림이 꺼진 섹션(기본: 냉동)은 D-day 대신 "냉동 N일째"를 보여주고 여유 그룹에 둔다.
 * - "얼른먹어" = 오늘 ~ 사용자가 고른 가장 먼 알림 시점 안.
 */
export function itemStatus(
  item: Item,
  section: Pick<Section, "name" | "alert_enabled"> | undefined,
  today: DateString,
  urgentWithinDays: number,
): ItemStatusView {
  const days = daysLeft(item, today);
  if (section && !section.alert_enabled) {
    return {
      group: "calm",
      badge: `${section.name} ${storedDays(item, today)}일째`,
      quiet: true,
      days,
    };
  }
  if (days == null) return { group: "calm", badge: "기한 없음", quiet: false, days };
  const group: Group = days < 0 ? "overdue" : days <= urgentWithinDays ? "urgent" : "calm";
  return { group, badge: ddayLabel(days), quiet: false, days };
}

export interface HomeGroup<T> {
  group: Group;
  items: T[];
}

/** 세 그룹으로 나누고 기한 임박순으로 정렬한다. 알림 꺼진 섹션 식품은 여유 그룹 맨 뒤. */
export function groupForHome(
  items: Item[],
  sections: Map<number, Section>,
  today: DateString,
  urgentWithinDays: number,
): HomeGroup<Item & { view: ItemStatusView }>[] {
  const withView = items.map((it) => ({
    ...it,
    view: itemStatus(it, sections.get(it.section_id), today, urgentWithinDays),
  }));
  const order: Group[] = ["overdue", "urgent", "calm"];
  return order
    .map((group) => ({
      group,
      items: withView
        .filter((it) => it.view.group === group)
        .sort((a, b) => {
          if (a.view.quiet !== b.view.quiet) return a.view.quiet ? 1 : -1;
          if (a.view.quiet) return a.stored_since.localeCompare(b.stored_since) || a.id - b.id;
          const da = a.view.days ?? Number.MAX_SAFE_INTEGER;
          const db = b.view.days ?? Number.MAX_SAFE_INTEGER;
          return da - db || a.id - b.id;
        }),
    }))
    .filter((g) => g.items.length > 0);
}

/** 상세 화면 기한 상태 카드 문구 */
export function deadlineHeadline(days: number | null): { title: string; sub: string } {
  if (days == null) return { title: "기한 없음", sub: "언제까지 먹을지 정해줘" };
  if (days < 0) return { title: `${-days}일 지났어`, sub: "냉장고에 아직 있다면 확인해줘" };
  if (days === 0) return { title: "오늘까지!", sub: "오늘 안에 얼른먹어!!" };
  if (days === 1) return { title: "내일까지", sub: "내일이 마지막이래. 얼른먹어!" };
  return { title: `${days}일 남았어`, sub: "아직 여유 있어" };
}
