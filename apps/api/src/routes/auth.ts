import { Router } from "express";
import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@carly/domain";
import { validateBody } from "../middleware/validate";
import { hashPassword } from "../auth/password";
import { pool } from "../db";
import { AppError } from "../middleware/errorHandler";
import { DatabaseError } from "pg";
import { verifyPassword } from "../auth/password";
import { issueTokens } from "../auth/session";
import { hashRefreshToken } from "../auth/tokens";

export const authRouter = Router();

const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(PASSWORD_MIN_LENGTH).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().nonempty().max(128),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1).max(200),
});

const dummyHash = hashPassword("not-a-real-password");

authRouter.post("/register", validateBody(registerSchema), async (req, res) => {
  const { email, password } = req.body;

  const passwordHash = await hashPassword(password);
  const sql =
    "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email";
  const values = [email, passwordHash];
  try {
    const result = await pool.query(sql, values);
    const user = result.rows[0];
    const tokens = await issueTokens(user.id);
    res.status(201).json({ id: user.id, email: user.email, ...tokens });
  } catch (error) {
    if (error instanceof DatabaseError && error.code === "23505") {
      throw new AppError(409, "email_taken", "The email is already registered");
    }
    throw error;
  }
});

authRouter.post("/login", validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body;

  const sql = "SELECT id, password_hash FROM users WHERE email = $1";
  const values = [email];

  const result = await pool.query(sql, values);
  const user = result.rows[0];

  const hash = user ? user.password_hash : dummyHash;
  const passwordValid = await verifyPassword(hash, password);
  if (!user || !passwordValid) {
    throw new AppError(401, "invalid_credentials", "Invalid email or password");
  }

  const tokens = await issueTokens(user.id);
  res.json(tokens);
});

authRouter.post("/refresh", validateBody(refreshSchema), async (req, res) => {
  const { refreshToken } = req.body;

  const hashedRefreshToken = hashRefreshToken(refreshToken);
  const sql =
    "UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > now() RETURNING user_id";
  const values = [hashedRefreshToken];
  const result = await pool.query(sql, values);
  const userId = result.rows[0]?.user_id;
  if (!userId) {
    throw new AppError(401, "invalid_refresh_token", "Invalid refresh token");
  }

  const tokens = await issueTokens(userId);
  res.json(tokens);
});

authRouter.post("/logout", validateBody(refreshSchema), async (req, res) => {
  const { refreshToken } = req.body;

  const hashedRefreshToken = hashRefreshToken(refreshToken);
  const sql =
    "UPDATE refresh_tokens SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL";
  const values = [hashedRefreshToken];
  await pool.query(sql, values);

  res.status(204).end();
});
