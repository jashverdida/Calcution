/**
 * The sync engine: sends the outbox to the server, oldest first.
 *
 * - Success: the operation is removed.
 * - Network error: stop and keep everything (order is preserved); try again later.
 * - Rejected by the server: mark that operation `failed` and carry on with the others.
 * @module lib/offline/sync-engine
 */
import { isNetworkError } from './errors';
import type { Outbox } from './outbox';
import type { Op, OpHandlers } from './types';

/** What one {@link SyncEngine.run} did. */
export interface SyncResult {
  /** Operations sent successfully. */
  synced: number;
  /** Operations the server rejected during this run. */
  failed: number;
  /** True if the run stopped because the connection failed. */
  offline: boolean;
}

/** Hooks so the UI can follow along. */
export interface SyncEngineCallbacks {
  /** Called after each operation is sent and removed. */
  onSynced?: (op: Op) => void;
}

/** Sends the queue. Create one per signed-in user. */
export class SyncEngine {
  private running: Promise<SyncResult> | null = null;

  /**
   * @param outbox - The queue to send.
   * @param handlers - One handler per operation type.
   * @param callbacks - Optional progress hooks.
   */
  constructor(
    private readonly outbox: Outbox,
    private readonly handlers: OpHandlers,
    private readonly callbacks: SyncEngineCallbacks = {},
  ) {}

  /**
   * Sends everything that is pending. If a run is already in progress, returns that same run
   * (so many triggers at once cause just one pass).
   */
  run(): Promise<SyncResult> {
    if (!this.running) {
      this.running = this.loop().finally(() => {
        this.running = null;
      });
    }
    return this.running;
  }

  private async loop(): Promise<SyncResult> {
    const result: SyncResult = { synced: 0, failed: 0, offline: false };
    for (;;) {
      const op = this.outbox.list().find((o) => o.status === 'pending');
      if (!op) return result;
      const handler = this.handlers[op.type];
      if (!handler) {
        await this.outbox.markFailed(op.id, `Unknown change type: ${op.type}`);
        result.failed += 1;
        continue;
      }
      try {
        this.outbox.sendingId = op.id;
        await handler(op.payload, op);
        // Report first: removing first would leave one render where the change is neither waiting
        // nor confirmed, and the screen would flip back to the old value for a moment.
        this.callbacks.onSynced?.(op);
        await this.outbox.remove(op.id);
        result.synced += 1;
      } catch (error) {
        if (isNetworkError(error)) {
          await this.outbox.bumpAttempts(op.id);
          result.offline = true;
          return result;
        }
        await this.outbox.markFailed(op.id, error instanceof Error ? error.message : String(error));
        result.failed += 1;
      } finally {
        this.outbox.sendingId = null;
      }
    }
  }
}
