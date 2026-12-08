# Schema

Every table and column, kept current. Source of truth: `supabase/migrations/`.

Conventions on every table: `id uuid` (client-generated allowed), `created_at`, `updated_at`
(maintained by trigger `set_updated_at`), `deleted_at` (soft delete). Money columns are integer
centavos (`*_centavos`). Every data table is family-scoped with `family_id` and protected by RLS.

## Enums

- `user_role`: `admin`, `store_owner`, `member`

## `families` (0001)

| Column                             | Type        | Notes                                                            |
| ---------------------------------- | ----------- | ---------------------------------------------------------------- |
| id                                 | uuid pk     | default `gen_random_uuid()`                                      |
| name                               | text        | not blank                                                        |
| invite_code                        | text unique | 8 chars, no 0/O/1/I; default `generate_invite_code()`; rotatable |
| store_shared_with_family           | boolean     | default `false`. Store privacy setting (read-only sharing)       |
| created_at, updated_at, deleted_at | timestamptz |                                                                  |

## `profiles` (0001)

| Column                             | Type             | Notes                                                           |
| ---------------------------------- | ---------------- | --------------------------------------------------------------- |
| id                                 | uuid pk          | = `auth.users.id`                                               |
| family_id                          | uuid fk families | required: a profile exists only after creating/joining a family |
| display_name                       | text             | not blank                                                       |
| role                               | user_role        | default `member`                                                |
| created_at, updated_at, deleted_at | timestamptz      |                                                                 |

## `household_entries` (0004)

| Column                             | Type             | Notes                                        |
| ---------------------------------- | ---------------- | -------------------------------------------- |
| id                                 | uuid pk          | client-generated                             |
| family_id                          | uuid fk families |                                              |
| type                               | entry_type       |                                              |
| amount_centavos                    | bigint           | > 0; sign comes from `type`                  |
| category                           | text             | not blank; free text (app suggests defaults) |
| note                               | text null        |                                              |
| created_by                         | uuid fk profiles |                                              |
| occurred_at                        | timestamptz      | when the money moved                         |
| source_bill_payment_id             | uuid null        | set by Bills (Phase 3); FK added then        |
| created_at, updated_at, deleted_at | timestamptz      |                                              |

Balance = sum(add) - sum(deduction) - sum(expense), computed in `features/household/logic/balance.ts`, never stored.

## `bills` (0005)

| Column                             | Type        | Notes                                                                             |
| ---------------------------------- | ----------- | --------------------------------------------------------------------------------- |
| id, family_id                      | uuid        |                                                                                   |
| name                               | text        | not blank                                                                         |
| kind                               | bill_kind   | fixed after creation                                                              |
| amount_centavos                    | bigint      | > 0. Recurring: monthly amount. Installment: base monthly = floor(total / months) |
| total_amount_centavos              | bigint null | installments only                                                                 |
| due_day                            | smallint    | 1-31; clamped to the month's last day                                             |
| start_date                         | date        | recurring: first month; installment: month of installment #1                      |
| total_installments                 | int null    | installments only                                                                 |
| remind_days_before                 | smallint    | 0-30, default 3                                                                   |
| active                             | boolean     | inactive = no reminders                                                           |
| created_at, updated_at, deleted_at | timestamptz |                                                                                   |

Check constraint: recurring has no installment fields; installment has `total_installments > 0`, `total_amount_centavos > 0` and `amount_centavos = total / months`. The last installment is `total - base * (months - 1)` (computed in `logic/installments.ts`).

## `bill_payments` (0005)

| Column                             | Type                      | Notes                                          |
| ---------------------------------- | ------------------------- | ---------------------------------------------- |
| id, family_id, bill_id             | uuid                      |                                                |
| period                             | text                      | `YYYY-MM`                                      |
| amount_centavos                    | bigint                    | amount actually paid (may differ from planned) |
| paid_at, paid_by                   | timestamptz, uuid         |                                                |
| household_entry_id                 | uuid fk household_entries | the expense created with this payment          |
| created_at, updated_at, deleted_at | timestamptz               |                                                |

Unique index on `(bill_id, period)` where `deleted_at is null`: a period is paid once.
`household_entries.source_bill_payment_id` now references `bill_payments(id)` (deferrable, initially deferred, because both rows are inserted in one transaction).

## Store tables (0006)

All have `id` (client UUID), `family_id`, `created_at`, `updated_at`, `deleted_at`. Money is integer centavos.

- `products`: `name`, `unit_cost_centavos` (>= 0), `unit_price_centavos` (> 0), `stock_qty` (int, may be negative), `low_stock_threshold` (>= 0; 0 = no alert). Archived via `deleted_at`.
- `customers`: `name`, `note`.
- `sales`: `product_id`, `qty` (> 0), `unit_price_centavos` and `unit_cost_centavos` (**snapshots** taken at the moment of sale), `sold_at`, `sold_by`, `customer_id` (null = cash; set = utang).
- `restocks`: `product_id`, `qty` (> 0), `unit_cost_centavos`, `restocked_at`.
- `store_expenses`: `amount_centavos` (> 0), `category`, `note`, `occurred_at`.
- `credit_entries`: `customer_id`, `type` (credit_type), `amount_centavos` (> 0), `occurred_at`, `sale_id` (the sale that created a charge).

Triggers `apply_sale_stock` / `apply_restock_stock` keep `products.stock_qty` in step with sales and restocks (and their voids).
Customer balance = sum(charge) - sum(payment); profit = sum(qty x price) - sum(qty x cost) - store expenses (computed in `features/store/logic`).

## `stock_adjustments` (0009)

`id`, `family_id`, `product_id`, `delta` (int, not 0), `created_by`, timestamps. A stock recount is stored as a +/- delta (via `adjust_stock`), so an offline recount cannot overwrite sales made elsewhere. SELECT follows the Store privacy rules; writes only through `adjust_stock`.

## `shopping_items` (0010)

The store's grocery list (lista). Columns: `id`, `family_id`, `name`, `qty` (> 0), `unit_price_centavos` (>= 0, 0 = unknown), `product_id` (nullable, same family), `checked`, `created_at`, `updated_at`, `deleted_at`. Read and write rules match the other store tables. Removed with `delete_shopping_item(p_id)` (soft delete). Published to Realtime. The shopping budget is stored on the phone only.

## Functions

- `set_updated_at()`: trigger function.
- `generate_invite_code()`: random 8-char code.
- `current_family_id()`, `current_user_role()` (0002): SECURITY DEFINER helpers used by RLS policies.
- RPCs (0003, SECURITY DEFINER, authenticated only): `create_family(p_name, p_display_name)`,
  `join_family(p_code, p_display_name)`, `rotate_invite_code()` (admin), `set_member_role(p_user_id, p_role)`
  (admin; refuses to remove the last admin).
- `delete_household_entry(p_id)` (0004): soft delete; creator or admin only.
- `mark_bill_paid(p_bill_id, p_period, p_amount_centavos, p_payment_id, p_entry_id)` (0005): atomically inserts the household expense (category `Bills`) and the payment; idempotent per bill+period; locks the bill row.
- `unmark_bill_paid(p_payment_id)` (0005): soft-deletes the payment and its expense.
- `delete_bill(p_id)` (0005): soft delete, admin only.
- (0009) `log_sale`, `log_restock`, `record_credit_payment` and `mark_bill_paid` were re-created with optional timestamp parameters (`p_sold_at`, `p_restocked_at`, `p_occurred_at`, `p_paid_at`; `log_sale` also takes `p_unit_price_centavos` / `p_unit_cost_centavos`) so records made offline keep their real time and price. Timestamps more than 10 minutes in the future are rejected (`check_not_future`). `adjust_stock(p_id, p_product_id, p_delta)` is new and idempotent.
- (0009) All data tables are added to the `supabase_realtime` publication.
- `can_read_store()`, `can_write_store()` (0007): store privacy helpers used by RLS.
- Store RPCs (0008, store owner only): `log_sale` (snapshots price/cost, adds the utang charge for credit sales), `void_sale`, `log_restock` (optionally updates product cost), `void_restock`, `record_credit_payment` (refuses to exceed what is owed), `void_credit_payment`, `delete_store_record(table, id)` (products, customers with no balance, store_expenses). All idempotent on their client-generated ids where it matters.

- (0011) `add_credit_charge` records a hand-typed utang amount (`credit_entries.sale_id` is null) and `void_credit_charge` removes one, refusing if part of it is already paid. Store owner only.

## RLS summary

- `families`: members SELECT their own family. Admin may UPDATE only `name` and `store_shared_with_family` (column grants). No INSERT/DELETE (use RPCs).
- `profiles`: members SELECT profiles in their family. A user may UPDATE only their own `display_name`. Roles change only via `set_member_role`.
- `household_entries`: members SELECT their family's non-deleted rows. Any member INSERTs with their own `family_id` and `created_by`. UPDATE only by the creator or an admin, limited to type/amount/category/note/occurred_at (column grants). Delete via RPC only.
- `bills`: members SELECT/INSERT/UPDATE within their family (kind and family_id are not updatable). Delete only through `delete_bill` (admin).
- `bill_payments`: members SELECT only; writes only through `mark_bill_paid` / `unmark_bill_paid`.
- Store tables (0007): **SELECT** only if `can_read_store()` = the `store_owner` role, or any family member when `families.store_shared_with_family` is true. **Writes** only for `store_owner` (`can_write_store()`); sales, restocks and credit entries are written only through the RPCs. Admins have no automatic Store access.
