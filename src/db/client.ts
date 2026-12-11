import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";

import { migrate } from "./migrations";

const DB_NAME = "hurryeat.db";

let dbPromise: Promise<SQLiteDatabase> | null = null;

/** 앱 전체가 함께 쓰는 DB 연결. 처음 열 때 마이그레이션을 실행한다. */
export function getDb(): Promise<SQLiteDatabase> {
  dbPromise ??= openDatabaseAsync(DB_NAME).then(async (db) => {
    await migrate(db);
    return db;
  });
  return dbPromise;
}

export function nowIso(now: Date): string {
  return now.toISOString();
}
