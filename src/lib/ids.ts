/**
 * Client-side id generation. Rows get their UUID on the device (not from the database) so that
 * records created offline can be synced later without id clashes.
 * @module lib/ids
 */
import { randomUUID } from 'expo-crypto';

/** Returns a new random UUID v4 string. */
export function newId(): string {
  return randomUUID();
}
