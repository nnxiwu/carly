# Carly: Design

"Carly" is a working name and may change.

This is a living doc. The MVP sections are detailed; the later phases only hold decisions that constrain the MVP. When a decision changes, update this file in the same commit as the code.

## What it is

A phone app (iPhone first) for keeping track of your car's maintenance, with a web version as a secondary option from the same codebase. For each part (tyres, battery, oil, coolant and so on) it records when it was last serviced, works out when it's next due, and flags what's due soon or overdue. Each item also carries a short note on how to look after it. A home-screen widget and push reminders come after the MVP, which is why the data lives on a server and the app is native.

The backend is a Node.js (Express, TypeScript) API on top of Supabase Postgres. Authentication is built by hand in the API first, as a way to learn how session tokens work, and is replaced by Supabase Auth in a later step.

It's also a practice project for React architecture, backend development and authentication, so the aim is clean structure over shipping a polished product.

## Features I want (the full wishlist)

Not all of this has to be in the MVP. See the phases below.

- Record a service and see when the next one is due
- Be reminded when a service is almost due
- See at a glance when I last fuelled, last checked tyre pressure, last changed the oil, and last had the car serviced
- During a service, record everything that was changed (brake pads, lights and so on)
- See a rough time frame for when each part should be replaced
- A home-screen widget on my phone

## MVP

- Runs on iPhone. The web build comes from the same codebase and shouldn't be broken, but isn't tested or polished.
- Create an account and sign in with email and password. Sign out. Your data is private to your account.
- One car (no multi-car support)
- A fixed default list of maintenance items (no add/edit form yet), including track-only items like fuel. Each user gets their own copy of the list.
- Each item has a full service history, not just the latest date
- Logging a service on an item adds a record with a date (defaults to today, can be backdated)
- Track-only items (fuel) have a one-tap "Done today" button and show no due date or status
- Deleting a record, to fix a mistaken log (no editing; delete and re-log)
- A derived status per item: ok / due soon / overdue / unknown
- Reminders are the in-app status only: due soon and overdue items show when you open the app
- A short "how to look after this" note per item
- Data stored in Supabase Postgres, accessed only through the Express API
- Unit tests for the status and date logic

## Phase 2 (right after the MVP works, in this order)

1. Service visit form: pick a date, tick every item that was done or replaced, add an optional note. The API inserts one record per ticked item in a single transaction, all sharing a `visitId` and the same note. This adds a `visit_id` column to `service_records` in a new migration. Visits are not their own entity, and deleting a record removes only that item's record.
2. UI design with Google Stitch, then style tokens (a separate step once the unstyled list works; see the UI design section)
3. Km-based intervals (adds `km` to `service_records` and `'km'` to the allowed interval types, in a new migration)
4. Add/edit your own items, and edit a record
5. API tests for the endpoints

## Later step: swap the hand-built auth for Supabase Auth

Done once the MVP works, as its own piece of work. What changes:

- The token-checking middleware verifies Supabase-issued tokens instead of the hand-built ones. Everything downstream still just reads the user ID.
- The sign-in screen switches to an emailed 6-digit code, using the Supabase client for sign-in and session handling only.
- User IDs change (Supabase has its own users), so existing data is either migrated or you start fresh.
- The `users` and `refresh_tokens` tables and the `api/src/auth` folder are deleted.
- This is also the point to add Google and other sign-in methods.

## Phase 3

- Push reminders for due-soon and overdue items. A scheduled job on the Node server works out what's due using the shared `domain` package and sends the push.
- iOS home-screen widget showing the next items due. The widget code runs in an isolated runtime with no React hooks, app state or async work, so the app computes a small snapshot (item names and statuses) and hands it to the widget. The status logic stays in the shared `domain` package.
- Both of these need a development build instead of Expo Go.

## Not yet

- Password reset and email verification
- Login rate limiting and refresh token reuse detection (stretch goals for the auth practice)
- Google and other sign-in methods (arrive with Supabase Auth)
- Android
- Offline support
- Fuel details beyond the date (litres, cost)
- Multiple cars

## The screen

Phone first: a single column that respects the safe areas, with the main actions reachable by thumb. On web, the same column is centred. One screen: a list of items. Each row shows:

- Item name
- Last done (or "never logged")
- Next due, shown as approximate for wear items like brake pads (track-only items show no due date)
- Status: ok / due soon / overdue / unknown (track-only items have no status)
- A log button: "Log service" for normal items, a one-tap "Done today" for track-only items
- Expandable section with the care note and a list of past records, each with a delete button

A sign-in screen (email and password) with a switch to "Create account" shows when signed out, and there's a sign-out button once signed in.

The look and feel is Phase 2, after the unstyled list works.

## UI design

Made with Google Stitch (a Google Labs tool). The prompts live in `stitch-prompt.md`.

- Direction: friendly and rounded, with light and dark themes that follow the phone setting. No reference app yet.
- Stitch outputs Figma-compatible designs and HTML/CSS, not React Native. Use it as a visual reference only and don't paste its code into the app.
- Use text prompts in Standard Mode. Figma export doesn't work for designs generated from images.
- After picking a design, extract into `theme/tokens.ts`: the light and dark colour palettes (background, surface, text, accent and the four status colours), the font and type scale, corner radii, spacing scale and shadow style. Then rebuild the components in React Native using those tokens.
- Status is never shown by colour alone. Each status also has a text label and an icon.

## Architecture decisions

- Three pieces: the Expo (React Native, TypeScript) app, a Node.js + Express API (TypeScript), and Supabase Postgres for data. The app never talks to Supabase directly. All data goes through the Express API.
- The MVP app runs in Expo Go on your iPhone. Switch to a development build when starting Phase 3 (widgets need one).
- Server state in the app (maintenance items and records) is managed with TanStack Query. UI state (which row is expanded, form inputs) is plain React state. There is no global store.
- The TanStack Query cache is cleared on sign-out and when the session expires, so the next user on the device never sees the previous user's data. Its provider sits outside `AuthProvider` so auth can reach the client.
- Linting: ESLint with Expo's config for the app and `typescript-eslint` for the API and domain package. Rules beyond the defaults: unused imports are removed on `--fix`, type-only imports use `type`, top-level named functions are declarations (`func-style`), and `@carly/domain` is only imported through its entry point. It runs on commit (before Prettier) and in CI.
- Last done, due date and status are never stored. They are derived by pure functions from the records, the interval and today's date.
- Due-date logic lives in a shared pure `domain` package, so the app and the server use the same code and it can be tested with no React, Express or database. "Today" is passed in as an argument, never read inside the function, so tests can fix the date. The app gets it with `toDateString(new Date())` from the `domain` package, which formats in local time (never `toISOString()`, which is UTC and gives yesterday's date before 11am in Melbourne).
- In the app, only `api/` calls the API, through hooks like `useMaintenanceItems` and `useLogService`. Components never call `fetch` directly.
- The API validates every request body with a schema library (zod) and returns errors in one consistent shape, `{ error: { code, message } }`.
- Default items are seeded by the API on a user's first request: it copies `default_maintenance_items` into `maintenance_items` for that user, inserting only the ones missing, so it's safe to repeat.
- Schema changes are SQL migrations committed in `supabase/migrations/`.
- "Due soon" means within 30 days of the due date. It's one global constant.
- An item with no history has status `unknown`, not `overdue`. An item with interval `none` has no status at all.
- Testing: Jest (Expo's default) for the pure functions only. No API or component tests in the MVP.
- Styling: React Native `StyleSheet` with a TypeScript tokens file (colours, spacing, type scale) in `theme/`.
- The app reads the API address from `EXPO_PUBLIC_API_URL` (set in `apps/mobile/.env`, with `.env.example` committed). The value is baked in when Expo starts, so restart with `npx expo start --clear` after changing it. On a phone, it must be the computer's Wi-Fi address, not localhost.
- Screens are protected with Expo Router's protected routes (`Stack.Protected`) in the root layout, guarded by the auth status. The signed-in screens are the `(app)` group, which has its own layout (the tabs). The signed-out screens live in the `(auth)` folder, which has no layout, and are protected by name (`(auth)/sign-in`, `(auth)/register`). A guard must always lead to a real screen, never a bare group: a group has no address, so redirecting to it gives a 404 on web.
- File names: kebab-case in `apps/mobile` (following the Expo template), camelCase in `apps/api` and `packages/domain`. Exported names keep their usual casing (`AuthProvider`, `useAuth`).

## Authentication (hand-built, then swapped)

All of this lives in `apps/api/src/auth` and `apps/mobile/src/auth`, so it can be replaced as one unit later.

- Sign-up: email and password. The email is lowercased and unique. The password is hashed with a slow password hash (argon2id, see below) and the plain password is never stored or logged.
- Sign-in returns two tokens:
  - Access token: a signed JWT that holds the user ID (`sub`) and expires quickly (start with 15 minutes). It is sent on every API call in the `Authorization: Bearer` header.
  - Refresh token: a long random string (start with 30 days), stored in the database only as a hash. It is used to get a new access token without signing in again.
- Refresh: `POST /auth/refresh` checks the token's hash, expiry and revoked state, then issues a new access token and a new refresh token and revokes the old refresh token (rotation).
- Sign-out revokes the refresh token.
- Failed sign-in always returns the same generic message, so it never reveals whether an email has an account.
- The API verifies each access token's signature and expiry in middleware, using a secret from an environment variable, and takes the user ID from `sub`. The user ID never comes from the request body or URL, and every query filters by it.
- In the app, the refresh token is kept in the device's secure storage (`expo-secure-store`) and the access token is kept in memory, in a module-level variable. The API client reads the access token itself and attaches it to each request. On a 401 with code `unauthorized` it refreshes once and retries, and if there's no session left it sends the user to the sign-in screen. Concurrent requests share one in-flight refresh, because rotation would revoke the token under a second refresh.
- On web, secure storage doesn't exist, so the refresh token goes in `localStorage`. That is for development only: any script on the page can read it. A real web release would use `httpOnly` cookies instead.
- An `AuthProvider` (React context) holds the auth status: `loading`, `signedOut`, `signedIn` or `unreachable`. Screens read it with `useAuth()` and never see the tokens. `signIn`, `register` and `signOut` store or clear the tokens first and change the status last.
- At launch, the provider checks the stored refresh token once (guarded against running twice, because rotation would revoke the token on the second run). No token means `signedOut`. Only `invalid_refresh_token` clears the stored token. Any other failure, such as the server being unreachable, keeps it and shows a "Try again" screen.
- Sign-out always clears the tokens on the device and goes to `signedOut`, even if the logout call fails. In that case the server-side token stays valid until it expires.
- The register screen checks the password length before sending, for quick feedback. The server's check is the real rule. Both read `PASSWORD_MIN_LENGTH` from the `domain` package, so they can't drift apart.
- Secrets are never committed. Production traffic must use HTTPS.
- Row Level Security stays enabled on every table, with no policies. Supabase's auto-generated data API therefore can't be used to read or write anything, and only the API, connecting to Postgres directly, can.
- Passwords are hashed with argon2id (the `argon2` package). The salt and settings are stored inside the hash string.
- The API uses plain SQL with the `pg` driver. `date` columns are returned as strings, and every query passes values as parameters (`$1`, `$2`), never glued into the SQL.
- Refresh tokens are 32 random bytes (base64url). Only a SHA-256 hash is stored, because the token is already unguessable and the hash must be repeatable for lookups. Passwords use argon2 because people choose guessable passwords.
- The `issueTokens` function creates an access token and a refresh token, saves the refresh token's hash, and is called by register, login and refresh. Each sign-in creates a new row, so each device has its own session.
- Rotation: every refresh revokes the old refresh token and issues a new pair. A user who opens the app within 30 days of the last refresh stays signed in.

## API (MVP)

Dates are `"YYYY-MM-DD"` strings. The auth endpoints are public. Every other endpoint needs a valid access token and only touches the signed-in user's rows.

- `POST /auth/register`: body `{ email, password }`. Creates the account and returns the two tokens.
- `POST /auth/login`: body `{ email, password }`. Returns the two tokens.
- `POST /auth/refresh`: body `{ refreshToken }`. Returns a new pair of tokens.
- `POST /auth/logout`: body `{ refreshToken }`. Revokes it.
- `GET /maintenance-items`: the user's maintenance items, each with its history. Seeds the default items on the first call.
- `POST /maintenance-items/:maintenanceItemId/service-records`: body `{ date, notes? }` (`date` must be a real `YYYY-MM-DD` date, `notes` at most 500 characters). Adds a record to that item and returns it with 201.
- `DELETE /service-records/:serviceRecordId`: deletes one record and returns 204.

IDs in the URL are validated as UUIDs, so a malformed ID returns 400 instead of reaching Postgres. Ownership is checked inside the same SQL statement as the insert or delete. A resource that doesn't exist and one that belongs to someone else both return 404, so the API never reveals which IDs exist.

## Dates

- Dates are date-only strings (`"2026-10-24"`), not `Date` objects. Postgres `date` columns map to this format, and date-only strings avoid time zone bugs (a service "on the 24th" stays on the 24th).
- Gotcha: the Node Postgres driver turns `date` columns into JavaScript `Date` objects by default, which brings the time zone bugs back. Configure the driver to return `date` columns as plain strings.
- Due date is last done plus N months. If the target month is shorter, clamp to its last day (31 Jan + 1 month = 28 Feb). `date-fns`'s `addMonths` does this already, so use it instead of hand-rolling the maths.

## Data model

Naming: a maintenance item is one thing you maintain on the car (tyres, battery, oil). In prose, "item" is short for maintenance item, but code always uses the full domain names: `maintenanceItem` / `MaintenanceItem` / `maintenance-items`, and `serviceRecord` / `ServiceRecord` / `service-records`, in variables, types, components, files and URLs. Raw database row types in the API end in `DbRow` (`MaintenanceItemDbRow`). User-facing text may say "items". The car itself is not a table in the MVP, since there is only one. If multiple cars arrive later, a `vehicles` table would be added and each maintenance item would belong to a vehicle.

Domain types (in the shared `domain` package, independent of the database):

```ts
type IntervalRule = { type: "months"; value: number } | { type: "none" }; // track-only, e.g. fuel
// Phase 2 adds: | { type: "km"; value: number }

type ServiceRecord = {
  id: string;
  date: string; // "YYYY-MM-DD"
  notes?: string;
  // Phase 2 adds: visitId?: string (groups records from one visit), km?: number
};

type MaintenanceItem = {
  id: string;
  name: string;
  interval: IntervalRule;
  careNote?: string;
  history: ServiceRecord[];
};

type Status = "ok" | "due-soon" | "overdue" | "unknown";
// getStatus returns Status | null (null for interval type "none")
```

Database tables (the API maps these rows into the types above):

```sql
users (                           -- removed when swapping to Supabase Auth
  id uuid primary key default gen_random_uuid(),
  email text not null unique,     -- stored lowercase
  password_hash text not null,
  created_at timestamptz not null default now()
)

refresh_tokens (                  -- removed when swapping to Supabase Auth
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
)

maintenance_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  name text not null,
  interval_type text not null,    -- 'months' | 'none' (Phase 2 adds 'km')
  interval_value int,             -- required unless interval_type = 'none'
  care_note text,
  sort_order int not null,
  unique (user_id, name)          -- makes seeding safe to repeat
)

service_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  maintenance_item_id uuid not null references maintenance_items(id) on delete cascade,
  date date not null,
  notes text,
  created_at timestamptz not null default now()
)

default_maintenance_items (       -- global template list, read-only
  name text primary key,
  interval_type text not null,
  interval_value int,
  care_note text,
  sort_order int not null
)
```

`km` and `visit_id` are not in the MVP schema. Phase 2 adds them in a new migration (`alter table`), so the schema only holds what the MVP uses. Migrations are never edited once applied. Every change is a new file in `supabase/migrations/`.

All tables have Row Level Security enabled with no policies, so only the API's direct Postgres connection can read or write them.

## Project structure

One repo, using npm workspaces:

```
apps/
  mobile/        Expo app
    src/
      app/           Expo Router screens (thin: they compose components)
        (app)/         signed-in screens and the tab layout
        (auth)/        sign-in and register screens
      auth/          AuthProvider: auth status, sign-in, sign-out, restoring the session
      api/           API client, access-token holder, refresh-token storage, TanStack Query hooks
      components/    React Native components
      theme/         tokens.ts and shared styles
  api/           Node + Express (TypeScript)
    src/
      auth/          password hashing, token creation and verification
      routes/        endpoints
      middleware/    token check, validation, error handling
      db/            Postgres connection and queries
packages/
  domain/        pure logic and types (getStatus, dueDate, types) + tests
supabase/
  migrations/    SQL schema, RLS, default items seed
```

Rules of thumb: `packages/domain` never imports React, React Native, Express or TanStack Query. Only `apps/api/src/db` talks to Postgres. Only `apps/mobile/src/api` talks to the API. Everything about authentication stays inside the two `auth` folders, apart from the access-token holder and refresh-token storage in `apps/mobile/src/api`, which the API client needs.

## Default items (starting values)

Intervals for wear items are rough placeholders, not researched values, since real wear depends on how you drive. Check them against your car's owner's manual or the manufacturer's service schedule. They become more accurate once km intervals exist.

- Full service: 12 months
- Engine oil and filter: 12 months
- Tyre pressure check: 1 month
- Tyre rotation: 6 months
- Tyres replaced: 48 months
- Battery: 48 months
- Coolant: 24 months
- Brake fluid: 24 months
- Brake pads: 24 months (rough)
- Light bulbs: 36 months (rough)
- Wiper blades: 12 months
- Fuel: track-only (no interval)

These live in the `default_maintenance_items` table, so they're data and can be changed without touching the code structure.

## Open questions

- Where the Express API is hosted. Decide before the app needs to reach it from outside your laptop.
- How to install the app on your iPhone once Expo Go isn't enough (development build). Decide at the start of Phase 3.

## Later

- Fuel details (litres, cost, economy)
- Default items that depend on vehicle type (petrol, electric, moped). Needs a `vehicles` table with a type, and a `vehicle_type` on the default list.
- Offline support
- Android
- Design phase: ask for confirmation before deleting a service record (React Native's `Alert` doesn't work on web, so this needs a cross-platform dialog)
- The API should store `null` for notes that are empty after trimming; the app already treats an empty string as no notes
- Clean up old `refresh_tokens` rows (expired or revoked, kept for a short grace period) on a schedule
- `httpOnly` cookies for the refresh token, if the web version is ever released (needs CSRF protection)
- Wrap screens in `SafeAreaView` (from `react-native-safe-area-context`) during the design phase
- Once users can delete or rename items (Phase 2), re-copying the defaults on every `GET /maintenance-items` would bring a deleted default back. Copy only once per user instead, for example by recording that the user has been seeded.
