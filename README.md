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
