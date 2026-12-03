import {
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from "./tokens";
import { pool } from "../db";

const REFRESH_TOKEN_EXPIRATION_DAYS = 30;

export async function issueTokens(userId: string) {
  const accessToken = signAccessToken(userId);
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashRefreshToken(refreshToken);

  const expiresAt = new Date(
    Date.now() + REFRESH_TOKEN_EXPIRATION_DAYS * 24 * 60 * 60 * 1000,
  );

  await pool.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [userId, refreshTokenHash, expiresAt],
  );
  return { accessToken, refreshToken };
}
