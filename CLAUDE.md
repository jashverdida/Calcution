# CLAUDE.md: Family Ledger App

You are building a family finance mobile app. Read this whole file before doing anything.
The developer (Jash) works on this alone for now, but other devs (e.g. Eijay) will join later,
so structure, naming, and docs must be clear enough for a newcomer to follow without asking.

## 1. What the app does

Three modules inside one app, shared by one family group:

1. **Store** (owner: Mama). Tracks a small sari-sari store.
   - Products with cost price (puhunan) and selling price, plus stock count
   - Log sales (fast: pick product, quantity, done) and restocks
   - Utang ledger: customers who buy on credit, what they owe, partial payments
   - Profit summary: daily / weekly / monthly (revenue minus cost of goods sold), plus other store expenses
2. **Household** (all family members). Shared ledger.
   - Entry types: money added (contribution/income), deduction, expense
   - Every entry records who added it, when, category, optional note
   - Running household balance and totals per category and per period
3. **Bills & Reminders**
   - Recurring bills (WiFi, electricity, water): amount, due day of month
   - Installments (Shopee PayLater, TikTok PayLater, others): total amount, number of months, monthly amount, start date
   - Local notifications N days before the due date (default 3) and on the due date
   - Marking a bill paid creates a matching Household expense entry automatically (no double entry)

## 2. Platform and stack (do not change without asking)

- Expo (managed workflow, latest stable SDK) + React Native + TypeScript (strict mode)
- Expo Router for navigation
- Supabase: Auth, Postgres, Row Level Security, Realtime
- expo-notifications for LOCAL scheduled reminders (they must fire offline)
- Use an Expo development build (EAS) for testing notifications, not Expo Go
- Jest for unit tests
- Primary target: Android. Code must stay cross-platform (no Android-only APIs without a fallback).
- Timezone: Asia/Manila. Currency: PHP.

## 3. Non-negotiable rules

- **Money is stored as integer centavos** (`amount_centavos: number`). Never floats. Format only at display time via `src/lib/money.ts`.
- **Business logic lives in pure functions** in `features/<name>/logic/` with unit tests. Screens and hooks call them; they never compute totals inline.
- **Snapshot prices on sales**: a sale row stores the unit price and unit cost at the time of sale, so editing a product later does not change past profit.
- **Offline-ready data design** (sync is built later, design for it now): client-generated UUIDs, `created_at`, `updated_at`, soft delete via `deleted_at`.
- **Every table is family-scoped** with `family_id` and protected by RLS. A user can only read/write their own family's data.
- **Store privacy**: store data is visible only to the store owner role by default; a family setting can share read-only access.
- All database changes go through SQL migration files in `supabase/migrations/`. Never edit the database by hand.
- **Document with JSDoc**: every exported function, hook, component and type gets a JSDoc comment (what it does, `@param`, `@returns`, `@throws` where relevant, and an `@example` for non-obvious logic). Add a short file-level comment explaining each module's purpose.
- No secrets in the repo. Use `.env` (gitignored); there is no `.env.example`, the required variables are listed in README.md.

## 4. Folder structure

Feature-based. Routes stay thin; real code lives in `src/features`.

    app/                        # Expo Router routes ONLY (screens import from src/features)
      (auth)/
      (tabs)/
        store/
        household/
        bills/
        settings/
      _layout.tsx
    src/
      features/
        auth/
        family/                 # family group, members, roles, invites
        household/
        bills/
        store/
          api/                  # Supabase queries for this feature only
          hooks/                # React hooks (data fetching, mutations)
          logic/                # pure functions + *.test.ts next to them
          components/           # feature-specific components
          types.ts
          index.ts              # public exports of the feature
      components/ui/            # shared plain UI primitives (Button, Input, ListItem)
      lib/
        supabase.ts
        notifications.ts        # scheduling/cancelling reminders
        money.ts                # centavos <-> display
        dates.ts                # Asia/Manila helpers, due-date math
      theme/                    # placeholder tokens for now
    supabase/
      migrations/
      seed.sql                  # sample family, products, bills for dev
    docs/
      ARCHITECTURE.md           # how modules connect, data flow
      SCHEMA.md                 # every table and column, kept current
      DECISIONS.md              # short log: date, decision, reason
    CLAUDE.md
    README.md                   # setup instructions for humans

Rules: features do not import from each other's internals; only from another feature's `index.ts`.
File names: kebab-case for files, PascalCase for components, camelCase for functions.

## 5. Starting schema (refine it, then document it in docs/SCHEMA.md)

- `families` (id, name)
- `profiles` (id = auth user id, family_id, display_name, role: 'admin' | 'store_owner' | 'member')
- `household_entries` (id, family_id, type: 'add' | 'deduction' | 'expense', amount_centavos, category, note, created_by, occurred_at, source_bill_payment_id nullable)
- `bills` (id, family_id, name, kind: 'recurring' | 'installment', amount_centavos, due_day, start_date, total_installments nullable, remind_days_before default 3, active)
- `bill_payments` (id, bill_id, period e.g. '2026-12', paid_at, paid_by, household_entry_id)
- `products` (id, family_id, name, unit_cost_centavos, unit_price_centavos, stock_qty, low_stock_threshold)
- `sales` (id, family_id, product_id, qty, unit_price_centavos, unit_cost_centavos, sold_at, customer_id nullable if on credit)
- `restocks` (id, family_id, product_id, qty, unit_cost_centavos, restocked_at)
- `store_expenses` (id, family_id, amount_centavos, category, note, occurred_at)
- `customers` (id, family_id, name, note)
- `credit_entries` (id, family_id, customer_id, type: 'charge' | 'payment', amount_centavos, occurred_at, sale_id nullable)

All tables also get created_at, updated_at, deleted_at.

## 6. Build order (work one phase at a time, STOP after each phase for review)

Functionality first. Screens in phases 1 to 4 are plain and functional: default components, no styling work.

- **Phase 0: Setup.** Expo + TS strict, Expo Router, ESLint + Prettier, Jest, Supabase client, folder skeleton, empty docs files, README setup steps.
- **Phase 1: Auth and family.** Sign up / log in, create a family, invite or join with a code, roles. RLS policies for families and profiles.
- **Phase 2: Household ledger.** Add/edit/delete entries, list with filters (member, type, category, month), balance and totals logic with tests.
- **Phase 3: Bills & Reminders.** CRUD for bills, due-date and installment math (with tests: month-end days like the 31st, last installment, Feb), schedule/cancel local notifications, reschedule all on app start and on any bill change, mark paid creates household expense.
- **Phase 4: Store.** Products, sales, restocks, store expenses, utang ledger, profit summaries with tests. The "log a sale" flow must take as few taps as possible.
- **Phase 5: Offline support.** Local storage and sync queue using the fields already designed in.
- **Phase 6: UI/UX.** Real design, large touch targets for Mama, Bisaya/Tagalog labels option, theme.

## 7. How to work

- Before coding a phase, post a short plan (files to create, migrations, tests) and wait for approval.
- After each phase: run tests and lint, update docs/SCHEMA.md and docs/DECISIONS.md, summarize what was built and what is left.
- Small, focused commits with conventional messages (feat:, fix:, chore:, docs:, test:).
- If something in this file seems wrong or blocks you, ask instead of working around it.
- Do not add libraries beyond the stack above without asking and logging the reason in DECISIONS.md.

## 8. Open questions (ask Jash when relevant)

- ~~Should store data be shared read-only with the family by default?~~ Answered: private by default (store owner only); a family setting can enable read-only sharing.
- ~~Any additional features planned beyond the three modules?~~ Answered: not now. Extra features only after the first three modules succeed.
- Categories list for household and store expenses (start with a sensible default set, editable later).
