# Next

Overwrite this file at the end of every session. Don't append.

Last session: Day 15 done, which completes the MVP's features. The home screen logs services (`useLogService`, with a `LogServiceForm` that owns its fields, the "no future dates" check and its own mutation), has a one-tap "Done today" for track-only items, and lists each item's history with delete (`useDeleteServiceRecord`, one `ServiceRecordRow` per record). Both mutations invalidate `MAINTENANCE_ITEMS_KEY`, so the list and statuses update by themselves. Also renamed everything to full domain names: the routes are now `POST /maintenance-items/:maintenanceItemId/service-records` and `DELETE /service-records/:serviceRecordId` (in `routes/serviceRecords.ts`), and the home screen's row is `MaintenanceItemRow`.

Next step: a small follow-up, then the design phase (Day 16 onwards). The follow-up: in the API's create-record schema, reject dates more than one day after today in UTC (a zod `.refine`), so the server enforces "no future dates" without rejecting a Melbourne user's real today before 11am. Then the design phase: theme tokens, reusable components, and styled sign-in, list and log-service screens (see the Claude Code design prompt from earlier, and `docs/stitch-prompt.md`).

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
- Test users `test@example.com`, `second@example.com` and `third@example.com` exist in the database.
- Shell variables (`$TOKEN`, `$ITEM_ID`, `$RECORD_ID`) only exist in the terminal window where you set them. Check one with `echo $TOKEN`. Get IDs with `jq -r`, for example `jq -r '.[0].id'`. The record routes are `/maintenance-items/$ITEM_ID/service-records` and `/service-records/$RECORD_ID`.
- Known limitation: registration reveals whether an email exists. Mitigations later: rate limiting and Supabase Auth with email verification.
- Cleanup of old `refresh_tokens` rows (expired or revoked) is still to do, on a schedule.
- To call a protected route with `curl`, log in with a one-line command that saves the access token in a shell variable (`TOKEN=$(curl ... | sed ...)`), then send `-H "Authorization: Bearer $TOKEN"`. Keep tokens out of chats and commits. A `\` at the end of a line must be the last character, or the command breaks.
- Only the 401 code `unauthorized` (from `requireAuth`) triggers a refresh. Login and refresh send other codes, so they never trigger one (otherwise a failed refresh would wait for itself forever).
- To test token expiry, set `ACCESS_TOKEN_SECONDS` in `apps/api/src/auth/tokens.ts` to 10. Never commit that.
- The sign-out button on the home screen is temporary. It moves when the real screens are designed.
- ESLint: `apps/mobile/eslint.config.js` (Expo's config) for the app, and the root `eslint.config.js` for `apps/api` and `packages/domain`. Both remove unused imports on `--fix`, require `type` on type-only imports, prefer function declarations (`func-style`), and block deep imports like `@carly/domain/src/status`. lint-staged runs ESLint then Prettier on commit (`--concurrent false` keeps them in order), and CI lints both halves.
- Install app packages from inside `apps/mobile` with `npx expo install`. Run from the repo root, it adds them to the root `package.json` instead.
- Don't split `package-lock.json` between commits by hand. If two installs need separate commits, undo one, commit, then reinstall.
- Install the VS Code ESLint extension to see lint errors, including custom messages, as you type.
