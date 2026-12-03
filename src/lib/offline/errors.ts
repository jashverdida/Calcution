/**
 * Decides whether a failure means "no connection, try again later" or "the server said no".
 * @module lib/offline/errors
 */

const NETWORK_PATTERNS = [
  /network request failed/i,
  /failed to fetch/i,
  /fetch failed/i,
  /network error/i,
  /timed? ?out/i,
  /unable to resolve host/i,
  /could not connect/i,
  /connection (was )?(lost|refused|reset)/i,
  /\b(502|503|504)\b/,
];

/**
 * True for connection problems (retry later, keep the queue order), false for rejections such as a
 * permission error or a validation failure (mark the change failed and move on).
 *
 * @param error - Anything that was thrown.
 */
export function isNetworkError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return NETWORK_PATTERNS.some((p) => p.test(message));
}

/**
 * True when the server says a record does not exist. For deletes that means the work is already
 * done (for example it was deleted from another phone), so the operation counts as successful.
 */
export function isNotFoundError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '');
  return /not found/i.test(message);
}

/**
 * Runs `action` and treats a "not found" failure as success. Use for delete/undo handlers.
 *
 * @param action - The server call.
 */
export async function ignoreNotFound(action: () => Promise<void>): Promise<void> {
  try {
    await action();
  } catch (e) {
    if (!isNotFoundError(e)) throw e;
  }
}
