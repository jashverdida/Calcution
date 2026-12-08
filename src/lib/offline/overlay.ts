/**
 * Decides which changes still have to be laid on top of a list.
 * @module lib/offline/overlay
 */
import type { SettledOp } from './sync-provider';
import type { Op } from './types';

/**
 * The operations to apply to a list that was fetched at `fetchedAt`.
 *
 * - Changes still waiting (or failed) always apply: the server has not seen them.
 * - Changes the server confirmed at or after `fetchedAt` apply too: the list was fetched before
 *   they finished, so it may not contain them yet.
 * - Changes confirmed before `fetchedAt` are already inside the fetched list, so they are skipped
 *   (applying them again would, for example, take stock down twice).
 *
 * @param queue - Waiting and failed operations, oldest first.
 * @param settled - Operations the server confirmed, with the time of confirmation.
 * @param fetchedAt - When the list's fetch started (ms); `0` for a list loaded from the saved copy.
 * @returns Operations oldest first: confirmed ones, then waiting ones.
 */
export function effectiveOps(
  queue: readonly Op[],
  settled: readonly SettledOp[],
  fetchedAt: number,
): Op[] {
  const recent = settled.filter((s) => s.at >= fetchedAt).map((s) => s.op);
  // For a moment an operation can be both confirmed and still queued; apply it only once.
  const confirmed = new Set(settled.map((s) => s.op.id));
  return [...recent, ...queue.filter((o) => !confirmed.has(o.id))];
}
