/**
 * Public API of the offline system (shared infrastructure, imported by features and routes).
 * @module lib/offline
 */
export { ignoreNotFound, isNetworkError, isNotFoundError } from './errors';
export { useOfflineResource } from './use-offline-resource';
export { SyncBanner } from './sync-banner';
export { SyncProvider, useSync } from './sync-provider';
export type { SettledOp, SyncContextValue, SyncStatus } from './sync-provider';
export type { NewOp, Op, OpEntity, OpHandler, OpHandlers } from './types';
export type { UserStore } from './storage';
