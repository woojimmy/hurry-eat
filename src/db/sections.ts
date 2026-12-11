import type { Env, Section } from "@/domain/types";

import { onDataChanged } from "@/state/events";

import { getDb } from "./client";

export async function listSections(): Promise<Section[]> {
  const db = await getDb();
  return db.getAllAsync<Section>("SELECT * FROM sections ORDER BY sort_order, id");
}

export async function addSection(name: string, env: Env): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ next: number }>(
    "SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM sections",
  );
  const res = await db.runAsync(
    "INSERT INTO sections (name, env, alert_enabled, sort_order) VALUES (?, ?, ?, ?)",
    name,
    env,
    env === "freezer" ? 0 : 1,
    row?.next ?? 0,
  );
  onDataChanged();
  return res.lastInsertRowId;
}

/** 빈 섹션만 지운다. 최소 1개는 남긴다. 식품이 든 섹션 삭제(옮길 곳 선택)는 v1.1 섹션 관리에서. */
export async function removeEmptySection(id: number): Promise<boolean> {
  const db = await getDb();
  const count = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM sections");
  const used = await db.getFirstAsync<{ n: number }>("SELECT COUNT(*) AS n FROM items WHERE section_id = ?", id);
  if ((count?.n ?? 0) <= 1 || (used?.n ?? 0) > 0) return false;
  await db.runAsync("DELETE FROM sections WHERE id = ?", id);
  onDataChanged();
  return true;
}
