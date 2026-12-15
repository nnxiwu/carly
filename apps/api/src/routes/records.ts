import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { validateParams } from "../middleware/validate";
import { z } from "zod";
import { pool } from "../db";
import { AppError } from "../middleware/errorHandler";

export const recordsRouter = Router();

recordsRouter.use(requireAuth);

const recordParamsSchema = z.object({
  recordId: z.uuid(),
});

recordsRouter.delete(
  "/:recordId",
  validateParams(recordParamsSchema),
  async (req, res) => {
    const userId = res.locals.userId;
    const { recordId } = req.params;

    const result = await pool.query(
      `DELETE FROM service_records WHERE id = $1 AND user_id = $2`,
      [recordId, userId],
    );

    if (result.rowCount === 0) {
      throw new AppError(404, "not_found", "Service record not found");
    }

    res.status(204).end();
  },
);
