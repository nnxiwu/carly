# Next

Overwrite this file at the end of every session. Don't append.

Last session: Day 12 done. `GET /maintenance-items` (in `apps/api/src/routes/maintenanceItems.ts`, behind `requireAuth`) copies any missing default items into the user's `maintenance_items` (`INSERT ... SELECT ... ON CONFLICT (user_id, name) DO NOTHING`, so it's safe to repeat), then returns their items in the domain `MaintenanceItem` shape, each with its history. It uses two queries (items, then all of the user's records) and groups the records by item in code, to avoid one query per item. The temporary `GET /me` route and the test buttons are gone.

Next step: Day 13. Show the items in the app, unstyled. Add TanStack Query (with its provider in the root layout) and a `useMaintenanceItems` hook in `apps/mobile/src/api` that calls `apiFetch("/maintenance-items")`. Replace the template's home screen with a plain list showing each item's name, last done, next due and status, using the `domain` functions (`getLastDone`, `getDueDate`, `getStatus`) with today's date. Handle the loading and error states. Done when the home tab lists your 12 items, all "unknown" (no history yet), with Fuel showing no status.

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
- To call a protected route with `curl`, log in with a one-line command that saves the access token in a shell variable (`TOKEN=$(curl ... | sed ...)`), then send `-H "Authorization: Bearer $TOKEN"`. Keep tokens out of chats and commits. A `\` at the end of a line must be the last character, or the command breaks.
- Only the 401 code `unauthorized` (from `requireAuth`) triggers a refresh. Login and refresh send other codes, so they never trigger one (otherwise a failed refresh would wait for itself forever).
- To test token expiry, set `ACCESS_TOKEN_SECONDS` in `apps/api/src/auth/tokens.ts` to 10. Never commit that.
- The sign-out button on the home screen is temporary. It moves when the real screens are designed.
