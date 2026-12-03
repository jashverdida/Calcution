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

## Offline support (Phase 5: sync system, Household, Bills, Store)

The app works without a connection. The pieces (all in `src/lib/offline/`, shared infrastructure):

- **Local copy.** `useOfflineResource` shows the last data saved on the phone (AsyncStorage, scoped per user through `UserStore`), refreshes from Supabase when it can, and saves the result. If a refresh fails it keeps showing the saved copy (`stale`). `FamilyProvider` also saves the profile and family, so the app opens offline and never mistakes "can't reach the server" for "no family" (`ConnectionProblem`).
- **Outbox.** Writes do not call Supabase from the screen. A feature builds an operation (`features/<name>/ops.ts`) and `enqueue`s it; it is saved on the phone immediately. `enqueueOp` keeps the queue small (create+delete cancels unless something else refers to the record; update merges into create/update).
- **Optimistic display.** Each feature has a pure overlay (`applyHouseholdOps`, `applyBillOps`) that lays waiting operations on top of the server data, so the screen is current at once. Overlays are idempotent: applying an operation the server already reflects changes nothing. Just-sent operations stay available (in memory, with the time the server confirmed them); `effectiveOps` applies one only if the list was fetched before that moment, so a change is never missing (flicker) and never counted twice (important for stock deltas).
- **Sync engine.** `SyncEngine` sends pending operations oldest first. Network error: stop, keep order, retry later (on enqueue, app foreground, every 20 s while something waits). Server rejection: mark that operation `failed` and continue; the user reviews it in Settings > Sync (retry or discard). Handlers (`features/<name>/sync.ts`) are idempotent: client-generated ids, inserts ignore duplicates, RPCs return the existing row, deletes treat "not found" as done.
- **Live updates.** Supabase Realtime (`postgres_changes`) tells the app when other family members change a table; subscribed resources reload.
- **Cross-feature contract.** Marking a bill paid creates a household expense. The household overlay recognises the `bills.pay` / `bills.unpay` operation payloads (documented in `apply-ops.ts`) so the ledger shows the expense immediately.
- **Reminders** are planned from the saved bills (`ReminderSync` uses `useBills`), so editing or paying a bill offline updates them, and they are never cancelled just because the data has not loaded.
- **Logout** warns about unsynced changes, then wipes the saved copy and the queue.
- **Online-only:** sign up/login, create/join family, roles, invite code, store-sharing toggle.
- **Limits:** conflicting edits are last-write-wins; lists are refreshed in full (soft-deleted rows are hidden from the app, so incremental sync is not possible yet); a wrong device clock puts records on the wrong date; AsyncStorage on Android is capped near 6 MB (swap `KeyValueStore` for SQLite if it is ever needed).

### Store offline (Phase 5b)

- Every Store write is an operation (`features/store/ops.ts`) with a flat payload, so an edit merged into a not-yet-sent create only overrides the fields it carries (a product edit never wipes the pending create's starting stock).
- A sale made offline carries the price and cost the seller saw and the time it happened; `log_sale` stores them as the sale's snapshot. The Sell screen, product stock, utang balances, history and the profit summary all update immediately through the overlays in `logic/apply-ops.ts`.
- A recount of stock is sent as a +/- `adjust_stock` delta, never "set to N". Undoing a sale or utang payment that has not been sent cancels it completely; an undo of one that was already sent is queued as a void.
- Profit data is cached per period (key `profit:<kind>:<label>`); periods you have not opened while online are not available offline.
