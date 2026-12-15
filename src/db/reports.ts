import type { ReportReason } from "../types";

const DAILY_LIMIT = 200;

export async function submitReport(db: D1Database, itemId: string, reason: ReportReason, note: string) {
  // Keep the daily limit and the insert in the same serialized D1 write.
  const inserted = await db.prepare(`INSERT INTO item_reports (item_id, reason, note)
    SELECT ?, ?, ? WHERE (SELECT count(*) FROM (
      SELECT 1 FROM item_reports WHERE created_at >= unixepoch('now', 'start of day') LIMIT ?
    )) < ? ON CONFLICT DO NOTHING RETURNING id`)
    .bind(itemId, reason, note, DAILY_LIMIT, DAILY_LIMIT).first<number>("id");
  if (inserted !== null) return true;

  const existing = await db.prepare(`SELECT id FROM item_reports
    WHERE item_id = ? AND reason = ? AND resolved_at IS NULL`).bind(itemId, reason).first<number>("id");
  return existing !== null;
}
