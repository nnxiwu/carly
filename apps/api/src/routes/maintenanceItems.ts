import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/requireAuth";
import type { MaintenanceItem, ServiceRecord } from "@carly/domain";

type ItemRow = {
  id: string;
  name: string;
  interval_type: "months" | "none";
  interval_value: number | null;
  care_note: string | null;
};

type RecordRow = {
  id: string;
  maintenance_item_id: string;
  date: string;
  notes: string | null;
};

function toMaintenanceItem(
  row: ItemRow,
  history: ServiceRecord[],
): MaintenanceItem {
  return {
    id: row.id,
    name: row.name,
    interval:
      row.interval_type === "none"
        ? { type: "none" }
        : { type: "months", value: row.interval_value! },
    careNote: row.care_note ?? undefined,
    history,
  };
}

export const maintenanceItemsRouter = Router();

maintenanceItemsRouter.use(requireAuth);

maintenanceItemsRouter.get("/", async (_req, res) => {
  const userId = res.locals.userId;

  await pool.query(
    `INSERT INTO maintenance_items
    (user_id, name, interval_type, interval_value, care_note, sort_order)
    SELECT $1, name, interval_type, interval_value, care_note, sort_order
    FROM default_maintenance_items
    ON CONFLICT (user_id, name) DO NOTHING`,
    [userId],
  );

  const maintenanceItems = await pool.query<ItemRow>(
    `SELECT id, name, interval_type, interval_value, care_note
     FROM maintenance_items
     WHERE user_id = $1
     ORDER BY sort_order`,
    [userId],
  );

  const serviceRecords = await pool.query<RecordRow>(
    `SELECT id, maintenance_item_id, date, notes
     FROM service_records
     WHERE user_id = $1
     ORDER BY date DESC`,
    [userId],
  );

  const historyByItem = new Map<string, ServiceRecord[]>();
  for (const serviceRecord of serviceRecords.rows) {
    const history = historyByItem.get(serviceRecord.maintenance_item_id) ?? [];
    history.push({
      id: serviceRecord.id,
      date: serviceRecord.date,
      notes: serviceRecord.notes ?? undefined,
    });
    historyByItem.set(serviceRecord.maintenance_item_id, history);
  }

  res.json(
    maintenanceItems.rows.map((row) =>
      toMaintenanceItem(row, historyByItem.get(row.id) ?? []),
    ),
  );
});
