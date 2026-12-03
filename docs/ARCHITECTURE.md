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

## Household flow (Phase 2)

Route screens (`app/(tabs)/household/`) call `useHouseholdEntries()` (loads via `api/household-api.ts`).
All numbers on screen come from pure functions in `features/household/logic/` (`computeBalance`,
`totalsByType`, `filterEntries`, ...). Forms are validated by `validateEntryForm`, which converts typed pesos to
integer centavos and a Manila date to a timestamp. Month grouping uses Manila time (`lib/dates.ts`), so entries
near midnight at month end land in the right month. Permissions in the UI (`canEditEntry`) mirror the RLS policy.

## Bills & reminders flow (Phase 3)

- Pure logic in `features/bills/logic/`: `installments.ts` (split, schedule, progress), `occurrences.ts` (due dates, status),
  `reminders.ts` (which notifications should exist), `validate-bill.ts`. Month-end/leap-year date math is in `lib/dates.ts`.
- `lib/notifications.ts` is generic: it receives `ReminderSpec[]` and makes the device's scheduled notifications match them
  exactly (cancel all, schedule each). It does not import any feature.
- `rescheduleAllReminders()` = load bills + payments -> `planReminders` -> `syncReminders`. It runs when the logged-in app
  starts and when it returns to the foreground (`<ReminderSync />` in the tabs layout), and after every bill or payment change
  (`useBills`). Notifications are local, so they fire offline. Reminders are planned 60 days ahead and roll forward each time.
- Marking a bill paid calls the `mark_bill_paid` RPC, which creates the payment and the household expense in one transaction
  (no double entry). Undo removes both.

## Store flow (Phase 4)

- Access: `useStoreAccess()` (from `logic/access.ts`) mirrors the RLS rules; every Store screen shows `PrivateStoreNotice` if the user cannot read, and hides write buttons when they can only read (shared mode).
- Selling: `SellView` -> `useSales().sell()` -> `log_sale` RPC. One tap sells 1 piece (or the stepper quantity); an Undo bar calls `void_sale`. The server snapshots price and cost onto the sale and, for utang, creates the charge in the same transaction. Stock is updated by DB triggers.
- Profit: `useProfit(kind, anchor)` loads only the period's sales and expenses; `summarize()` does the math with the saved per-sale price and cost.
- Utang: balances come from `logic/credit.ts`; payments go through `record_credit_payment` (no overpay).
- Periods use Manila time (`logic/periods.ts`, weeks Monday to Sunday).
