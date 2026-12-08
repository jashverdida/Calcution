# Calcution

**Calcution** is a family finance mobile app for a Filipino household, built with Expo + React Native +
Supabase. One app, one shared family group, three modules. Currency is PHP and the timezone is Asia/Manila.

## What it does

### 1. Store (owner: Mama)
Tracks a small sari-sari store.
- Products with cost price (puhunan), selling price and stock count
- Fast sale logging (pick product, quantity, done) and restocks
- Utang ledger: customers who buy on credit, what they owe, partial payments
- Profit summary (daily / weekly / monthly): revenue minus cost of goods sold, plus other store expenses
- Private by default (store owner only); a family setting can share read-only access

### 2. Household (all family members)
A shared ledger.
- Entry types: money added, deduction, expense
- Every entry records who added it, when, category and an optional note
- Running household balance and totals per category and per period
- Filters by type, category and month

### 3. Bills & Reminders
- Recurring bills (WiFi, electricity, water): amount and due day of month
- Installments (Shopee PayLater, TikTok PayLater, others): total, number of months, monthly amount, start date
- Local notifications N days before the due date (default 3) and on the due date; they fire offline
- Marking a bill paid creates a matching Household expense automatically (no double entry)

## Tech stack

- Expo (managed workflow) + React Native + TypeScript (strict), Expo Router
- Supabase: Auth, Postgres, Row Level Security, Realtime
- expo-notifications for local scheduled reminders (needs a development build, not Expo Go)
- Jest for unit tests, ESLint + Prettier
- Primary target is Android, but the code stays cross-platform

## Key design rules

- Money is stored as integer centavos (`amount_centavos`), never floats; formatted only for display.
- Business logic lives in pure, unit-tested functions in `src/features/<name>/logic/`.
- Sales snapshot unit price and cost, so editing a product never changes past profit.
- Offline-ready data: client-generated UUIDs, `created_at`, `updated_at`, soft delete via `deleted_at`.
- Every table has `family_id` and is protected by RLS.

## Project structure

```
app/            Expo Router routes only (thin screens)
src/features/   auth, family, household, bills, store (api / hooks / logic / components)
src/components/ui/  shared UI primitives
src/lib/        supabase, notifications, money, dates
supabase/migrations/  SQL migrations (the only way to change the database)
docs/           ARCHITECTURE.md, SCHEMA.md, DECISIONS.md
```

Features import from each other only through their `index.ts`.

## Status

| Phase | Scope | State |
| --- | --- | --- |
| 0 | Setup | Done |
| 1 | Auth, family, roles, RLS | Done |
| 2 | Household ledger | Done |
| 3 | Bills, installments, reminders | Done |
| 4 | Store, utang, profit | Done |
| 5 | Offline support and sync | Done |
| 6 | Lista and calculator (done); UI/UX, Bisaya/Tagalog labels, theme | In progress |

See [UPDATES.md](UPDATES.md) for the change log, [CLAUDE.md](CLAUDE.md) for the full spec and rules,
and [docs/](docs/) for architecture, schema and decisions.

## Setup

1. Install Node 20+ and run `npm install`.
2. Create a `.env` file with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` (your Supabase project values).
3. Create a Supabase project. In the SQL editor, run each file in `supabase/migrations/` in order (`0001`, `0002`, ...). For development, turn off Authentication > Providers > Email > "Confirm email".
4. For "Forgot password", edit Supabase > Authentication > Emails > Reset Password so the message contains the code `{{ .Token }}`. The built-in email service only suits testing; set up custom SMTP so family members receive it.
5. Build a development client (notifications do not work in Expo Go):
   `npx eas build --profile development --platform android`, install it, then `npm run dev-client`.

## Scripts

- `npm test`: unit tests (Jest)
- `npm run lint` / `npm run format` / `npm run typecheck`

## Development build (needed for notifications)

Expo Go cannot test scheduled notifications, so use a development build:

1. `npx eas-cli@latest login` (free Expo account), then `npx eas-cli@latest init` in this folder.
2. `.env` is gitignored and is **not** uploaded to EAS, so add the two variables to EAS:
   `npx eas-cli@latest env:create --environment development --name EXPO_PUBLIC_SUPABASE_URL --value <url> --visibility plaintext`
   and the same for `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
3. `npx eas-cli@latest build --profile development --platform android`, then install the APK on the phone.
4. `npm run dev-client` and open the installed app. Open the Alerts tab and turn on reminders, then add a bill due soon.

## Credits

Product names in `src/features/store/data/` come from [Open Food Facts](https://world.openfoodfacts.org), under the [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
