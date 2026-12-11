import { DEFAULT_NOTIFY, type NotifyOffset, type NotifySettings } from "@/domain/types";

import { onDataChanged } from "@/state/events";

import { getDb } from "./client";

type Key =
  | "notify_enabled"
  | "notify_offsets"
  | "notify_time"
  | "last_section_id"
  | "onboarding_done"
  | "home_tip_done"
  | "ai_usage_date"
  | "ai_usage_count";

export async function getSetting(key: Key): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM settings WHERE key = ?", key);
  return row?.value ?? null;
}

export async function setSetting(key: Key, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    key,
    value,
  );
}

export async function getNotifySettings(): Promise<NotifySettings> {
  const [enabled, offsets, time] = await Promise.all([
    getSetting("notify_enabled"),
    getSetting("notify_offsets"),
    getSetting("notify_time"),
  ]);
  return {
    enabled: enabled == null ? DEFAULT_NOTIFY.enabled : enabled === "1",
    offsets:
      offsets == null
        ? DEFAULT_NOTIFY.offsets
        : (offsets
            .split(",")
            .filter(Boolean)
            .map(Number)
            .sort((a, b) => a - b) as NotifyOffset[]),
    time: time ?? DEFAULT_NOTIFY.time,
  };
}

export async function saveNotifySettings(s: NotifySettings): Promise<void> {
  await setSetting("notify_enabled", s.enabled ? "1" : "0");
  await setSetting("notify_offsets", [...s.offsets].sort((a, b) => a - b).join(","));
  await setSetting("notify_time", s.time);
  onDataChanged();
}
