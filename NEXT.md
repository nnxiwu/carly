# Next

Overwrite this file at the end of every session. Don't append.

Last session: Day 8 done. `POST /auth/refresh` revokes the old refresh token and issues a new pair in one atomic `UPDATE ... RETURNING`, and returns 401 `invalid_refresh_token` for an unknown, expired or revoked token. `POST /auth/logout` revokes the given refresh token and always returns 204, even for an unknown or already-revoked token. Together with Day 6 and 7, all the auth endpoints in the design now exist.

Next step: Day 9. Build auth in the app (`apps/mobile`): a sign-in and create-account screen, the refresh token in secure storage, the access token in memory, an API client that refreshes once on a 401 and retries, and sign-out. Done when you can register, sign in, close and reopen the app and stay signed in, and sign out. See `docs/design.md` (Authentication section) and the flow diagrams in `docs/flows/`.

Notes:

- `typescript` is kept on 6.x (`^6.0.3`) because `ts-jest` doesn't support TypeScript 7 yet. Don't upgrade it until `ts-jest` does.
- Due today counts as "due soon". Overdue starts the day after.
- The Supabase CLI targets a local database by default. Always pass `--remote`, for example `npx supabase db push --remote`.
- The database is in Seoul (the "asia-pacific" group picked it). Moving it later means export and import.
- `tsx` runs the API but doesn't check types. The pre-push hook runs `npm run typecheck` for the API and the domain tests; CI checks formatting, types and tests.
- The API runs on port 3000 (stop the other Next.js project first, or change `PORT` in `.env` and restart, since `.env` is only read at startup).
- On a real iPhone, `localhost` means the phone itself. The app needs your computer's address on the Wi-Fi network (for example `http://192.168.x.x:3000`) as the API URL.
- Logout returns 204 with no body, so the app's API client must not call `.json()` on an empty response. The app should clear its stored tokens even if the logout call fails.
- Each login creates its own row in `refresh_tokens`, so logging out on one device doesn't affect the others.
- Test users `test@example.com` and `second@example.com` exist in the database.
- Known limitation: registration reveals whether an email exists. Mitigations later: rate limiting and Supabase Auth with email verification.
- Cleanup of old `refresh_tokens` rows (expired or revoked) is still to do, on a schedule.
- The temporary `GET /me` route should be removed once real protected routes exist (Day 10).
