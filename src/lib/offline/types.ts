/**
 * Types shared by the offline system. An {@link Op} is one change made on this phone that still has
 * to reach the server (a row in the "outbox").
 * @module lib/offline/types
 */

/** Which thing an operation is about, used to cancel/merge operations on the same record. */
export interface OpEntity {
  /** e.g. `'household_entry'`, `'bill'`, `'bill_payment'`. */
  type: string;
  id: string;
}

/** What the operation does to its entity. */
export type OpAction = 'create' | 'update' | 'delete';

/** A change waiting to be sent to the server. Always JSON-serializable (it is saved on the phone). */
export interface Op {
  /** Unique id of this operation. */
  id: string;
  /** Handler key, e.g. `'household.create'`. Features register one handler per type. */
  type: string;
  entity: OpEntity;
  action: OpAction;
  /**
   * Ids of other records this operation depends on (e.g. a sale refers to its product). Records
   * that are referenced are never cancelled out of the queue, so the dependent operation can run.
   */
  refs: string[];
  /** Data the handler needs. Updates carry the full replacement of the fields they change. */
  payload: Record<string, unknown>;
  /** Human-readable summary for the Sync screen, e.g. `'Add expense ₱150.00 (Food)'`. */
  label: string;
  createdAt: string;
  /** Network attempts that failed so far. */
  attempts: number;
  /** `failed` operations were rejected by the server and wait for the user (retry or discard). */
  status: 'pending' | 'failed';
  /** Why a `failed` operation was rejected. */
  error: string | null;
}

/** What a feature supplies to enqueue a change. */
export type NewOp = Pick<Op, 'type' | 'entity' | 'action' | 'refs' | 'payload' | 'label'>;

/** Sends one operation to the server. Throw on failure (network errors are retried later). */
export type OpHandler = (payload: Record<string, unknown>, op: Op) => Promise<void>;

/** Map of operation type to its handler. */
export type OpHandlers = Record<string, OpHandler>;
