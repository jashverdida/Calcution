/**
 * The real on-device store, backed by AsyncStorage. Kept in its own file so the pure offline code
 * (and its tests) never load the native module.
 * @module lib/offline/async-storage-store
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { KeyValueStore } from './storage';

/** The real store, backed by AsyncStorage. */
export const asyncStorageStore: KeyValueStore = {
  get: (key) => AsyncStorage.getItem(key),
  set: (key, value) => AsyncStorage.setItem(key, value),
  remove: (key) => AsyncStorage.removeItem(key),
  keys: async (prefix) => (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith(prefix)),
};
