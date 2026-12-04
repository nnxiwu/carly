# Next

Overwrite this file at the end of every session. Don't append.

Last session: Day 7 done. `POST /auth/register` and `POST /auth/login` both return an access token (JWT, 15 minutes) and a refresh token (30 days, only its SHA-256 hash is stored in `refresh_tokens`) through `issueTokens` in `apps/api/src/auth/session.ts`. Login does one argon2 check even for an unknown email, so response times match. `requireAuth` (in `apps/api/src/middleware/requireAuth.ts`) reads the Bearer token and puts the user ID on `res.locals.userId`. A temporary `GET /me` route in `index.ts` proves it works.

Next step: Day 8. Write `POST /auth/refresh` with rotation (check the hash, expiry and revoked state, revoke the old token, issue a new pair) and `POST /auth/logout` (revoke the token). Done when a refresh swaps tokens, a reused or revoked token is rejected, and logout revokes it. See `docs/design.md` (Authentication and API sections).

Notes:

- `typescript` is kept on 6.x (`^6.0.3`) because `ts-jest` doesn't support TypeScript 7 yet. Don't upgrade it until `ts-jest` does.
- Due today counts as "due soon". Overdue starts the day after.
- The Supabase CLI targets a local database by default. Always pass `--remote`, for example `npx supabase db push --remote`.
- The database is in Seoul (the "asia-pacific" group picked it). Moving it later means export and import.
- `tsx` runs the API but doesn't check types. Run `npm run typecheck` in `apps/api` before committing.
- The API runs on port 3000 (stop the other Next.js project first, or change `PORT` in `.env` and restart, since `.env` is only read at startup).
- Husky formats staged files on commit and runs the domain tests and API type check on push. CI (`.github/workflows/ci.yml`) checks formatting, types and tests on every PR and push to main.
- Test users `test@example.com` and `second@example.com` exist in the database.
- Known limitation: registration reveals whether an email exists. Mitigations later: rate limiting and Supabase Auth with email verification.
- Cleanup of old `refresh_tokens` rows (expired or revoked) is still to do, on a schedule.
- The temporary `GET /me` route should be removed once real protected routes exist (Day 10).
