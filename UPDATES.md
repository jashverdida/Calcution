# Updates

Change log for Calcution, newest first. Details of each decision are in [docs/DECISIONS.md](docs/DECISIONS.md).

## 2026-12-08
- Type a utang amount directly. Needs migration `0011`.
- Search about 900 Philippine products offline when adding to the lista or products.
- Searchable item picker with snacks (lista and products), step-by-step sukli, profit calendar, tick/quantity flicker fixed.
- One-tap item suggestions on the lista, grouped into cigarettes, drinks and others.
- Transactions archive in the Store; new Alerts tab for due bills and reminders.
- Easier lista (type to add, +/- quantity, ticked items move down), clearer calculator; fixed screen jumping and lost quick taps.
- Language option in Settings: English, Bisaya, Tagalog.
- Green redesign of every screen: summary cards, icon shortcuts, real tab icons, calendar date picker.
- Forgot password, and redesigned login, sign up and family setup screens.
- Store: grocery list (lista) with budget and save-as-restock, and a calculator with sukli. Needs migration `0010`.
- Sync banner moved above the tab bar; tab icons added.
- **Phase 5: Offline support.** Local copy and sync queue for Household, Bills and Store.

## 2026-12-03
- **Phase 4: Store.** Products, sales, restocks, store expenses, utang ledger and profit summaries.
- **Phase 3: Bills & Reminders.** Recurring bills, installments, local notifications, mark-paid creates a household expense.
- **Phase 2: Household ledger.** Add/edit/delete entries, filters, balance and totals, permissions.
- Settings: editable profile name; invite code shown large, tap to copy.
- **Phase 1: Auth and family.** Sign up / log in, create or join a family by invite code, roles, RLS.
- **Phase 0: Setup.** Expo + TypeScript strict, Expo Router, ESLint, Prettier, Jest, Supabase client, docs skeleton.

- Removed `.env.example`; README now lists the required env variables.

## Next
- Phase 6: real UI/UX design, large touch targets, Bisaya/Tagalog labels.
