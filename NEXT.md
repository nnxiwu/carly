# Next

Overwrite this file at the end of every session. Don't append.

Last session: Days 10 and 11 done. `refreshSession()` in `apps/mobile/src/api/refresh-session.ts` does the refresh (read the stored token, `POST /auth/refresh`, store the new pair) and shares one in-flight refresh between callers. It returns the new access token, `null` when there's no session (it clears the stored token on `invalid_refresh_token`), and throws on other errors. `restoreSession` uses it. `apiFetch` refreshes once and retries when a request gets a 401 with code `unauthorized`; if the refresh returns `null` it calls `notifySessionExpired()`, and the provider (registered with `setOnSessionExpired`) sets `signedOut`. Tested with a 10-second token: two requests at once caused one refresh and both retried. The "session ended goes to sign-in" path wasn't tested.

Next step: Day 12. `GET /maintenance-items` on the API: on a user's request, copy any missing default items from `default_maintenance_items` into their `maintenance_items` (safe to repeat), then return their items, each with its service history, in the domain shape (`MaintenanceItem`). Remove the temporary `GET /me` route and the test buttons on the home screen. Done when `curl` with an access token returns 12 items, and calling it twice doesn't duplicate them.

Notes:

- `typescript` is kept on 6.x (`^6.0.3`) because `ts-jest` doesn't support TypeScript 7 yet. Don't upgrade it until `ts-jest` does.
- Due today counts as "due soon". Overdue starts the day after.
- The Supabase CLI targets a local database by default. Always pass `--remote`, for example `npx supabase db push --remote`.
- The database is in Seoul (the "asia-pacific" group picked it). Moving it later means export and import.
- `tsx` runs the API but doesn't check types. The pre-push hook runs `npm run typecheck` for the API and the domain tests; CI checks formatting, types and tests.
- Start the API in its own terminal with `npm run dev -w @carly/api`, from the repo root. It runs on port 3000 (stop the other Next.js project first). `.env` is only read at startup.
- Start the app from `apps/mobile` with `npx expo start`, then press `w` for the web version. After editing `apps/mobile/.env`, restart with `npx expo start --clear`, since `EXPO_PUBLIC_API_URL` is baked in at startup.
- The API's CORS setting only allows `http://localhost:8081`. If Expo starts on another port, every call from the browser fails.
- Paths passed to `apiFetch` must start with `/` (`"/auth/refresh"`), because the client glues them straight onto the base URL.
- On a real iPhone, `localhost` means the phone itself. The app needs your computer's address on the Wi-Fi network (for example `http://192.168.x.x:3000`). The iPhone hotspot doesn't give the laptop a usable address, so test on a normal Wi-Fi network.
- To get back to signed out on web without the button, delete `carly.refreshToken` in DevTools (Application, then Local Storage).
- Protected routes must lead to real screens, not a bare group. The `(auth)` screens are listed by name in the root layout for that reason.
- Each login creates its own row in `refresh_tokens`, so logging out on one device doesn't affect the others.
- Test users `test@example.com` and `second@example.com` exist in the database.
- Known limitation: registration reveals whether an email exists. Mitigations later: rate limiting and Supabase Auth with email verification.
- Cleanup of old `refresh_tokens` rows (expired or revoked) is still to do, on a schedule.
- The temporary `GET /me` route and the "Test /me" buttons should be removed on Day 12.
- Only the 401 code `unauthorized` (from `requireAuth`) triggers a refresh. Login and refresh send other codes, so they never trigger one (otherwise a failed refresh would wait for itself forever).
- To test token expiry, set `ACCESS_TOKEN_SECONDS` in `apps/api/src/auth/tokens.ts` to 10. Never commit that.
- The sign-out button on the home screen is temporary. It moves when the real screens are designed.
