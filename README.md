# Family Ledger

A family finance mobile app (Expo + React Native + Supabase) with three modules: Store (sari-sari),
Household ledger, and Bills & Reminders. See [CLAUDE.md](CLAUDE.md) for the full spec and rules,
and [docs/](docs/) for architecture, schema and decisions.

## Setup

1. Install Node 20+ and run `npm install`.
2. Copy `.env.example` to `.env` and fill in your Supabase URL and anon key.
3. Create a Supabase project. In the SQL editor, run each file in `supabase/migrations/` in order (`0001`, `0002`, ...). For development, turn off Authentication > Providers > Email > "Confirm email".
4. Build a development client (notifications do not work in Expo Go):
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
4. `npm run dev-client` and open the installed app. In Settings, tap "Send test notification".
