import type { DateString } from "@/domain/date";
import type { DateSource, ExpiryType, Item } from "@/domain/types";
import { now } from "@/e2e/clock";
import { onDataChanged } from "@/state/events";

import { getDb, nowIso } from "./client";

export interface ItemInput {
  name: string;
  brand: string | null;
  quantity: number;
  section_id: number;
  expiry_date: DateString | null;
  expiry_type: ExpiryType | null;
  manufactured_date: DateString | null;
  my_deadline: DateString | null;
  stored_since: DateString;
  date_source: DateSource;
}

export async function listActiveItems(): Promise<Item[]> {
  const db = await getDb();
  return db.getAllAsync<Item>("SELECT * FROM items WHERE status = 'active'");
}

export async function getItem(id: number): Promise<Item | null> {
  const db = await getDb();
  return db.getFirstAsync<Item>("SELECT * FROM items WHERE id = ?", id);
}

/** 같은 제품이 있어도 합치지 않고 항상 새 항목으로 넣는다. */
export async function insertItem(input: ItemInput): Promise<number> {
  const db = await getDb();
  const ts = nowIso(now());
  const res = await db.runAsync(
    `INSERT INTO items (name, brand, quantity, remaining, status, section_id, expiry_date, expiry_type,
       manufactured_date, my_deadline, stored_since, date_source, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.name,
    input.brand,
    input.quantity,
    input.quantity,
    input.section_id,
    input.expiry_date,
    input.expiry_type,
    input.manufactured_date,
    input.my_deadline,
    input.stored_since,
    input.date_source,
    ts,
    ts,
  );
  onDataChanged();
  return res.lastInsertRowId;
}

/**
 * 식품 정보를 수정한다. 처리 완료된 식품은 수정할 수 없다.
 * 수량을 바꾸면 남은 수량도 같은 만큼 바뀐다.
 */
export async function updateItem(id: number, patch: Partial<ItemInput>): Promise<void> {
  const db = await getDb();
  const cur = await getItem(id);
  if (!cur || cur.status !== "active") throw new Error("처리한 식품은 수정할 수 없어요");
  const next = { ...cur, ...patch };
  if (patch.quantity != null) {
    const used = cur.quantity - cur.remaining;
    next.quantity = Math.max(patch.quantity, used + 1);
    next.remaining = next.quantity - used;
  }
  await db.runAsync(
    `UPDATE items SET name = ?, brand = ?, quantity = ?, remaining = ?, section_id = ?, expiry_date = ?,
       expiry_type = ?, manufactured_date = ?, my_deadline = ?, stored_since = ?, date_source = ?, updated_at = ?
     WHERE id = ?`,
    next.name,
    next.brand,
    next.quantity,
    next.remaining,
    next.section_id,
    next.expiry_date,
    next.expiry_type,
    next.manufactured_date,
    next.my_deadline,
    next.stored_since,
    next.date_source,
    nowIso(now()),
    id,
  );
  onDataChanged();
}

/** 잘못 등록 삭제. 처리 기록을 남기지 않아 통계에 잡히지 않는다. */
export async function deleteItem(id: number): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync("DELETE FROM disposals WHERE item_id = ?", id);
    await db.runAsync("DELETE FROM items WHERE id = ?", id);
  });
  onDataChanged();
}
