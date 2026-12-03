# Architecture

How the modules connect and how data flows. Filled in as phases land.

## Layers

- `app/`: Expo Router routes only. Thin screens that import from `src/features`.
- `src/features/<name>/`: `api/` (Supabase queries), `hooks/` (data fetching and mutations),
  `logic/` (pure functions + tests), `components/`, `types.ts`, `index.ts` (public exports).
- `src/lib/`: shared infrastructure (Supabase client, money, dates, notifications).
- Features import other features only through their `index.ts` (enforced by ESLint).

## Data flow

Screen -> hook -> api (Supabase) and logic (pure functions). Screens never compute totals inline.
