import type { NextFunction, Request, Response } from "express";
import { AppError } from "./errorHandler";
import { verifyAccessToken } from "../auth/tokens";

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) {
    throw new AppError(401, "unauthorized", "Missing token");
  }
  const userId = verifyAccessToken(token);
  res.locals.userId = userId;
  next();
}
