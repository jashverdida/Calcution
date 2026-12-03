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

## Functions

- `set_updated_at()`: trigger function.
- `generate_invite_code()`: random 8-char code.
- `current_family_id()`, `current_user_role()` (0002): SECURITY DEFINER helpers used by RLS policies.
- RPCs (0003, SECURITY DEFINER, authenticated only): `create_family(p_name, p_display_name)`,
  `join_family(p_code, p_display_name)`, `rotate_invite_code()` (admin), `set_member_role(p_user_id, p_role)`
  (admin; refuses to remove the last admin).
- `delete_household_entry(p_id)` (0004): soft delete; creator or admin only.

## RLS summary

- `families`: members SELECT their own family. Admin may UPDATE only `name` and `store_shared_with_family` (column grants). No INSERT/DELETE (use RPCs).
- `profiles`: members SELECT profiles in their family. A user may UPDATE only their own `display_name`. Roles change only via `set_member_role`.
- `household_entries`: members SELECT their family's non-deleted rows. Any member INSERTs with their own `family_id` and `created_by`. UPDATE only by the creator or an admin, limited to type/amount/category/note/occurred_at (column grants). Delete via RPC only.
