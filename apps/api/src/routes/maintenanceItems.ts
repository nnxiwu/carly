import { Router } from "express";
import { pool } from "../db";
import { requireAuth } from "../middleware/requireAuth";
import type { MaintenanceItem, ServiceRecord } from "@carly/domain";
import { z } from "zod";
import { validateBody, validateParams } from "../middleware/validate";
import { AppError } from "../middleware/errorHandler";

type MaintenanceItemDbRow = {
  id: string;
  name: string;
  interval_type: "months" | "none";
  interval_value: number | null;
  care_note: string | null;
};

type ServiceRecordDbRow = {
  id: string;
  maintenance_item_id: string;
  date: string;
  notes: string | null;
};

function toMaintenanceItem(
  row: MaintenanceItemDbRow,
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

function toServiceRecord(row: ServiceRecordDbRow): ServiceRecord {
  return {
    id: row.id,
    date: row.date,
    notes: row.notes ?? undefined,
  };
}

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

  const maintenanceItems = await pool.query<MaintenanceItemDbRow>(
    `SELECT id, name, interval_type, interval_value, care_note
     FROM maintenance_items
     WHERE user_id = $1
     ORDER BY sort_order`,
    [userId],
  );

  const serviceRecords = await pool.query<ServiceRecordDbRow>(
    `SELECT id, maintenance_item_id, date, notes
     FROM service_records
     WHERE user_id = $1
     ORDER BY date DESC`,
    [userId],
  );

  const historyByMaintenanceItemId = new Map<string, ServiceRecord[]>();
  for (const serviceRecord of serviceRecords.rows) {
    const history =
      historyByMaintenanceItemId.get(serviceRecord.maintenance_item_id) ?? [];
    history.push(toServiceRecord(serviceRecord));
    historyByMaintenanceItemId.set(serviceRecord.maintenance_item_id, history);
  }

  res.json(
    maintenanceItems.rows.map((row) =>
      toMaintenanceItem(row, historyByMaintenanceItemId.get(row.id) ?? []),
    ),
  );
});

const createRecordSchema = z.object({
  date: z.iso.date(),
  notes: z.string().trim().max(500).optional(),
});

const itemParamsSchema = z.object({ maintenanceItemId: z.uuid() });

maintenanceItemsRouter.post(
  "/:maintenanceItemId/service-records",
  validateParams(itemParamsSchema),
  validateBody(createRecordSchema),
  async (req, res) => {
    const userId = res.locals.userId;
    const { maintenanceItemId } = req.params;
    const { date, notes } = req.body;

    const result = await pool.query(
      `INSERT INTO service_records (user_id, maintenance_item_id, date, notes)
      SELECT $1, id, $3, $4
      FROM maintenance_items
      WHERE id = $2 AND user_id = $1
      RETURNING id, date, notes`,
      [userId, maintenanceItemId, date, notes ?? null],
    );

    const serviceRecord = result.rows[0];
    if (!serviceRecord) {
      throw new AppError(404, "not_found", "Maintenance item not found");
    }

    res.status(201).json(toServiceRecord(serviceRecord));
  },
);
