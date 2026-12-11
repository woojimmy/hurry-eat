import { getSetting, setSetting } from "@/db/settings";
import { today } from "@/e2e/clock";

export const DAILY_LIMIT = 20;

/** 오늘 쓴 AI 인식 횟수. 기기 현지 날짜가 바뀌면 0부터 다시 센다. */
export async function getUsedToday(): Promise<number> {
  const [date, count] = await Promise.all([getSetting("ai_usage_date"), getSetting("ai_usage_count")]);
  return date === today() ? Number(count ?? 0) : 0;
}

export async function getRemainingToday(): Promise<number> {
  return Math.max(0, DAILY_LIMIT - (await getUsedToday()));
}

/** 호출 직전에 1회를 센다. 실패한 호출도 1회로 센다. */
export async function consumeOne(): Promise<void> {
  const used = await getUsedToday();
  await setSetting("ai_usage_date", today());
  await setSetting("ai_usage_count", String(used + 1));
}

/** 디버그 메뉴용 */
export async function setUsedToday(count: number): Promise<void> {
  await setSetting("ai_usage_date", today());
  await setSetting("ai_usage_count", String(count));
}
