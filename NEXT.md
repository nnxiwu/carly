# Next

Overwrite this file at the end of every session. Don't append.

Last session: Day 9 done. The app has auth: an API client (`apiFetch`) that attaches the access token itself, the access token in memory, the refresh token in secure storage (`localStorage` on web), and an `AuthProvider` with the status `loading`, `signedOut`, `signedIn` or `unreachable`. At launch it restores the session from the stored refresh token. The root layout uses protected routes to show the tabs or the sign-in and register screens. Sign-in, register and sign-out work, and the app stays signed in after a reload. Not built yet: refreshing on a 401 mid-session.

Next step: Day 10. Move the refresh logic out of `restoreSession` into one shared function in `apps/mobile/src/api`, which reads the stored refresh token, calls `POST /auth/refresh`, and stores the new pair. If a refresh is already running, a second caller gets the same in-flight promise instead of starting another (rotation would revoke the token under it). `restoreSession` then uses this function. Done when app-open still restores the session and nothing else changes. Day 11 uses the same function for the retry on a 401.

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
- The temporary `GET /me` route should be removed once real protected routes exist (Day 12, with `GET /maintenance-items`).
- The sign-out button on the home screen is temporary. It moves when the real screens are designed.
