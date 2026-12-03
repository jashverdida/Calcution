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

## Auth and family flow (Phase 1)

`SessionProvider` (auth) holds the Supabase session. `FamilyProvider` (family) loads the profile and
family for the session's user. Route groups guard access declaratively:

- `(tabs)/_layout`: no session -> `/login`; session but no profile -> `/onboarding`.
- `(auth)/_layout`: session and profile -> `/` (the app).
- `/onboarding` calls the `create_family` / `join_family` RPCs, then `refresh()`; the guard then moves the user into the app.

A user has no `profiles` row until they create or join a family, which is why those steps are RPCs.
Roles and the invite code are changed only through admin-only RPCs.
