import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth";
import { validateParams } from "../middleware/validate";
import { z } from "zod";
import { pool } from "../db";
import { AppError } from "../middleware/errorHandler";

export const serviceRecordsRouter = Router();

serviceRecordsRouter.use(requireAuth);

const serviceRecordParamsSchema = z.object({
  serviceRecordId: z.uuid(),
});

serviceRecordsRouter.delete(
  "/:serviceRecordId",
  validateParams(serviceRecordParamsSchema),
  async (req, res) => {
    const userId = res.locals.userId;
    const { serviceRecordId } = req.params;

    const result = await pool.query(
      `DELETE FROM service_records WHERE id = $1 AND user_id = $2`,
      [serviceRecordId, userId],
    );

    if (result.rowCount === 0) {
      throw new AppError(404, "not_found", "Service record not found");
    }

    res.status(204).end();
  },
);
