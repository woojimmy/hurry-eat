import * as Notifications from "expo-notifications";
import { AndroidImportance, IosAuthorizationStatus } from "expo-notifications";
import { Platform } from "react-native";

import { listActiveItems } from "@/db/items";
import { listSections } from "@/db/sections";
import { getNotifySettings } from "@/db/settings";
import { now } from "@/e2e/clock";

import { planNotifications } from "./plan";

export const CHANNEL_ID = "daily";

export async function ensureChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "오늘 챙길 것",
    description: "챙길 게 있는 날만 하루 한 번 알려줘요",
    importance: AndroidImportance.HIGH,
  });
}

/** 알림 권한이 있는지. 없으면 앱은 그대로 동작하고 설정에 안내만 보여준다. */
export async function hasNotificationPermission(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

export async function requestNotificationPermission(): Promise<boolean> {
  await ensureChannel();
  const p = await Notifications.requestPermissionsAsync();
  return p.granted;
}

let queue: Promise<void> = Promise.resolve();

/** 예약된 알림을 전부 취소하고 14일치를 다시 예약한다. 여러 번 불려도 순서대로 실행된다. */
export function rescheduleNotifications(): Promise<void> {
  queue = queue.catch(() => {}).then(run);
  return queue;
}

async function run(): Promise<void> {
  if (Platform.OS === "web") return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const [items, sections, settings] = await Promise.all([
    listActiveItems(),
    listSections(),
    getNotifySettings(),
  ]);
  const plan = planNotifications(items, sections, settings, now());
  for (const p of plan) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: p.title,
        body: p.body,
        data: { kind: "daily", date: p.date, itemIds: p.items.map((i) => i.id) },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        // E2E 모드에서 시계를 옮겼어도 실제 기기 시각 기준으로 예약한다.
        date: new Date(p.fireAt.getTime() - (now().getTime() - Date.now())),
        channelId: CHANNEL_ID,
      },
    });
  }
}

export async function listScheduled() {
  return Notifications.getAllScheduledNotificationsAsync();
}
