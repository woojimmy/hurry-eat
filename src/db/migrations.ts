import type { SQLiteDatabase } from "expo-sqlite";

export const DEFAULT_SECTIONS = [
  { name: "냉장", env: "fridge", alert_enabled: 1 },
  { name: "냉동", env: "freezer", alert_enabled: 0 },
  { name: "실온", env: "room", alert_enabled: 1 },
  { name: "김치냉장고", env: "fridge", alert_enabled: 1 },
] as const;

const MIGRATIONS: ((db: SQLiteDatabase) => Promise<void>)[] = [
  // v1
  async (db) => {
    await db.execAsync(`
      CREATE TABLE sections (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        env TEXT NOT NULL CHECK (env IN ('fridge', 'freezer', 'room')),
        alert_enabled INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL
      );
      CREATE TABLE items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        brand TEXT,
        quantity INTEGER NOT NULL DEFAULT 1,
        remaining INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'done')),
        done_at TEXT,
        section_id INTEGER NOT NULL REFERENCES sections(id),
        expiry_date TEXT,
        expiry_type TEXT CHECK (expiry_type IN ('use_by', 'best_before')),
        manufactured_date TEXT,
        my_deadline TEXT,
        stored_since TEXT NOT NULL,
        date_source TEXT NOT NULL DEFAULT 'manual',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE disposals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
        quantity INTEGER NOT NULL,
        disposed_at TEXT NOT NULL,
        deadline_snapshot TEXT,
        within_deadline INTEGER NOT NULL,
        outcome TEXT
      );
      CREATE TABLE settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
      CREATE INDEX idx_items_status_section ON items(status, section_id);
      CREATE INDEX idx_disposals_disposed_at ON disposals(disposed_at);
      CREATE INDEX idx_disposals_item ON disposals(item_id);
    `);
    for (const [i, s] of DEFAULT_SECTIONS.entries()) {
      await db.runAsync(
        "INSERT INTO sections (name, env, alert_enabled, sort_order) VALUES (?, ?, ?, ?)",
        s.name,
        s.env,
        s.alert_enabled,
        i,
      );
    }
  },
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync("PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;");
  const row = await db.getFirstAsync<{ user_version: number }>("PRAGMA user_version");
  let version = row?.user_version ?? 0;
  while (version < MIGRATIONS.length) {
    const step = MIGRATIONS[version];
    await db.withTransactionAsync(() => step(db));
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
