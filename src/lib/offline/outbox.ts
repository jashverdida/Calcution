/**
 * The outbox: the queue of changes waiting to be sent, saved on the phone so it survives restarts.
 *
 * Queue rules (see {@link enqueueOp}) keep it small and safe:
 * - create then delete of the same record cancels out (nothing is ever sent),
 *   unless another queued change refers to that record;
 * - update after create merges into the create; update after update merges;
 * - delete after update drops the update.
 * An operation being sent right now is never merged into or cancelled: the server may already have
 * its old contents, so the new change is queued after it.
 * @module lib/offline/outbox
 */
import type { NewOp, Op } from './types';
import type { UserStore } from './storage';

const STORAGE_KEY = 'outbox';

function sameEntity(a: Op, b: Pick<Op, 'entity'>): boolean {
  return a.entity.type === b.entity.type && a.entity.id === b.entity.id;
}

/**
 * Returns the queue after adding a change, applying the cancel/merge rules. Pure.
 *
 * @param ops - Current queue (oldest first).
 * @param next - The new change.
 * @param meta - Id and time for the new operation (injected so tests are deterministic).
 * @param sendingId - Id of the operation being sent right now, if any.
 * @returns The new queue. It may be shorter than before (changes cancelled out).
 */
export function enqueueOp(
  ops: readonly Op[],
  next: NewOp,
  meta: { id: string; createdAt: string },
  sendingId: string | null = null,
): Op[] {
  const op: Op = { ...next, ...meta, attempts: 0, status: 'pending', error: null };
  const same = ops.filter((o) => sameEntity(o, op) && o.id !== sendingId);
  const create = same.find((o) => o.action === 'create');

  if (op.action === 'delete') {
    const referencedElsewhere = ops.some(
      (o) => !sameEntity(o, op) && o.refs.includes(op.entity.id),
    );
    if (create && !referencedElsewhere) {
      return ops.filter((o) => !sameEntity(o, op)); // never reached the server: cancel out
    }
    return [...ops.filter((o) => !(same.includes(o) && o.action === 'update')), op];
  }

  if (op.action === 'update') {
    if (create) {
      return ops.map((o) =>
        o === create ? { ...o, payload: { ...o.payload, ...op.payload }, label: op.label } : o,
      );
    }
    const earlier = same.find((o) => o.action === 'update');
    if (earlier) {
      return ops.map((o) =>
        o === earlier
          ? {
              ...o,
              payload: { ...o.payload, ...op.payload },
              label: op.label,
              status: 'pending',
              error: null,
            }
          : o,
      );
    }
  }
  return [...ops, op];
}

/** Listener called whenever the queue changes. */
export type OutboxListener = (ops: readonly Op[]) => void;

/** The persisted queue. Create one per signed-in user. */
export class Outbox {
  private ops: Op[] = [];
  /** Operation being sent right now (set by the sync engine). */
  sendingId: string | null = null;
  private listeners = new Set<OutboxListener>();

  /**
   * @param store - The user's store (the queue is saved under the key `outbox`).
   * @param newId - Generates ids for new operations.
   * @param now - Current time (injected for tests).
   */
  constructor(
    private readonly store: UserStore,
    private readonly newId: () => string,
    private readonly now: () => Date = () => new Date(),
  ) {}

  /** Loads the saved queue. Call once before use. */
  async load(): Promise<void> {
    this.ops = (await this.store.getJson<Op[]>(STORAGE_KEY)) ?? [];
    this.emit();
  }

  /** The current queue, oldest first. */
  list(): readonly Op[] {
    return this.ops;
  }

  /** Subscribes to changes. @returns An unsubscribe function. */
  subscribe(listener: OutboxListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Adds a change (with cancel/merge rules) and saves the queue. */
  async enqueue(next: NewOp): Promise<void> {
    await this.set(
      enqueueOp(
        this.ops,
        next,
        { id: this.newId(), createdAt: this.now().toISOString() },
        this.sendingId,
      ),
    );
  }

  /** Removes an operation (it was sent, or the user discarded it). */
  async remove(id: string): Promise<void> {
    await this.set(this.ops.filter((o) => o.id !== id));
  }

  /** Marks an operation as rejected by the server. */
  async markFailed(id: string, error: string): Promise<void> {
    await this.set(this.ops.map((o) => (o.id === id ? { ...o, status: 'failed', error } : o)));
  }

  /** Counts one more failed network attempt. */
  async bumpAttempts(id: string): Promise<void> {
    await this.set(this.ops.map((o) => (o.id === id ? { ...o, attempts: o.attempts + 1 } : o)));
  }

  /** Puts every failed operation back in line to be retried. */
  async retryFailed(): Promise<void> {
    await this.set(
      this.ops.map((o) => (o.status === 'failed' ? { ...o, status: 'pending', error: null } : o)),
    );
  }

  /** Deletes every queued change (used when logging out and discarding). */
  async clear(): Promise<void> {
    await this.set([]);
  }

  private async set(ops: Op[]): Promise<void> {
    this.ops = ops;
    this.emit();
    await this.store.setJson(STORAGE_KEY, ops);
  }

  private emit(): void {
    for (const listener of this.listeners) listener(this.ops);
  }
}
