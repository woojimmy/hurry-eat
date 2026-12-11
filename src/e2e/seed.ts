import { getDb } from "@/db/client";
import { DEFAULT_SECTIONS } from "@/db/migrations";
import { today } from "@/e2e/clock";
import { onDataChanged } from "@/state/events";

import { SEEDS } from "./seedData";

/** 데이터 초기화. 첫 실행 완료 상태와 기본 알림 설정, 기본 섹션 4개로 되돌린다. */
export async function resetData(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.execAsync("DELETE FROM disposals; DELETE FROM items; DELETE FROM sections; DELETE FROM settings;");
    await db.execAsync("DELETE FROM sqlite_sequence WHERE name IN ('items', 'disposals', 'sections');");
    for (const [i, s] of DEFAULT_SECTIONS.entries()) {
      await db.runAsync(
        "INSERT INTO sections (name, env, alert_enabled, sort_order) VALUES (?, ?, ?, ?)",
        s.name,
        s.env,
        s.alert_enabled,
        i,
      );
    }
    await db.runAsync("INSERT INTO settings (key, value) VALUES ('onboarding_done', '1'), ('home_tip_done', '1')");
  });
  onDataChanged();
}

export async function seed(name: string): Promise<void> {
  const rows = SEEDS[name];
  if (!rows) throw new Error(`unknown seed: ${name}`);
  const db = await getDb();
  const sections = await db.getAllAsync<{ id: number; name: string }>("SELECT id, name FROM sections");
  const ts = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    for (const r of rows) {
      const sectionId = sections.find((s) => s.name === r.section)?.id;
      if (!sectionId) continue;
      await db.runAsync(
        `INSERT INTO items (name, quantity, remaining, status, section_id, expiry_date, expiry_type,
           stored_since, date_source, created_at, updated_at)
         VALUES (?, ?, ?, 'active', ?, ?, 'use_by', ?, 'manual', ?, ?)`,
        r.name,
        r.quantity,
        r.quantity,
        sectionId,
        r.expiry_date,
        r.stored_since ?? today(),
        ts,
        ts,
      );
    }
  });
  onDataChanged();
}
