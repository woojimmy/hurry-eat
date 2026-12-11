import dayjs from "dayjs";

import { diffDays, toDateString } from "@/domain/date";
import { effectiveDeadline } from "@/domain/deadline";
import type { Item } from "@/domain/types";
import { now } from "@/e2e/clock";
import { onDataChanged } from "@/state/events";

import { getDb, nowIso } from "./client";

/**
 * 처리했어. 한 트랜잭션에서 처리 기록 1건 추가 + 남은 수량 감소.
 * 0이 되면 done 상태로 바꾼다. 되돌리기용으로 처리 기록 id를 돌려준다.
 */
export async function disposeItem(itemId: number, quantity: number): Promise<number> {
  const db = await getDb();
  const at = now();
  let disposalId = 0;
  await db.withTransactionAsync(async () => {
    const item = await db.getFirstAsync<Item>("SELECT * FROM items WHERE id = ?", itemId);
    if (!item || item.status !== "active") throw new Error("이미 처리한 식품이에요");
    const qty = Math.min(Math.max(1, quantity), item.remaining);
    const deadline = effectiveDeadline(item);
    const within = deadline != null && diffDays(deadline, toDateString(at)) >= 0 ? 1 : 0;
    const res = await db.runAsync(
      `INSERT INTO disposals (item_id, quantity, disposed_at, deadline_snapshot, within_deadline)
       VALUES (?, ?, ?, ?, ?)`,
      itemId,
      qty,
      nowIso(at),
      deadline,
      within,
    );
    disposalId = res.lastInsertRowId;
    const remaining = item.remaining - qty;
    await db.runAsync(
      "UPDATE items SET remaining = ?, status = ?, done_at = ?, updated_at = ? WHERE id = ?",
      remaining,
      remaining === 0 ? "done" : "active",
      remaining === 0 ? nowIso(at) : null,
      nowIso(at),
      itemId,
    );
  });
  onDataChanged();
  return disposalId;
}

/** 되돌리기·복구. 처리 기록을 지우고 남은 수량을 되돌린다. 통계에서도 빠진다. */
export async function undoDisposal(disposalId: number): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    const d = await db.getFirstAsync<{ item_id: number; quantity: number }>(
      "SELECT item_id, quantity FROM disposals WHERE id = ?",
      disposalId,
    );
    if (!d) return;
    await db.runAsync("DELETE FROM disposals WHERE id = ?", disposalId);
    await db.runAsync(
      `UPDATE items SET remaining = remaining + ?, status = 'active', done_at = NULL, updated_at = ? WHERE id = ?`,
      d.quantity,
      nowIso(now()),
      d.item_id,
    );
  });
  onDataChanged();
}

export interface MonthStats {
  /** 이번 달 기한 안에 챙긴 식품 수 */
  withinDeadline: number;
  /** 이번 달 정리한 식품 수 */
  total: number;
}

/** 칭찬 통계. 버린 수치나 기한 넘긴 수치는 계산하지 않는다. */
export async function getMonthStats(): Promise<MonthStats> {
  const db = await getDb();
  const at = dayjs(now());
  const from = at.startOf("month").toISOString();
  const to = at.endOf("month").toISOString();
  const row = await db.getFirstAsync<{ within: number | null; total: number | null }>(
    `SELECT SUM(CASE WHEN within_deadline = 1 THEN quantity ELSE 0 END) AS within, SUM(quantity) AS total
     FROM disposals WHERE disposed_at >= ? AND disposed_at <= ?`,
    from,
    to,
  );
  return { withinDeadline: row?.within ?? 0, total: row?.total ?? 0 };
}
