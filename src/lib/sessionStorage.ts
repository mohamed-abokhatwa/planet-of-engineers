// Where the anonymous account's sign-in is kept, so the account survives deleting and reinstalling the app.
//
// iPhone: the Keychain survives an uninstall, so a reinstall finds the same account automatically.
// Android: the copy in AsyncStorage is included in Google's automatic app backup (the secure store is not),
// so a reinstall that restores the backup finds it too. Everyone can also use a recovery key (Me → Account).
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const CHUNK = 1800; // the secure store is only guaranteed for small values
const OPTS: SecureStore.SecureStoreOptions = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK };
const useSecure = Platform.OS === 'ios' || Platform.OS === 'android';
/** Keychain keys may only contain letters, digits, '.', '-' and '_'. */
const safe = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

async function secureGet(key: string): Promise<string | null> {
  const k = safe(key);
  const count = Number(await SecureStore.getItemAsync(`${k}.n`, OPTS));
  if (!count) return null;
  const parts: string[] = [];
  for (let i = 0; i < count; i++) {
    const p = await SecureStore.getItemAsync(`${k}.${i}`, OPTS);
    if (p === null) return null;
    parts.push(p);
  }
  return parts.join('');
}

async function secureSet(key: string, value: string) {
  const k = safe(key);
  const old = Number(await SecureStore.getItemAsync(`${k}.n`, OPTS)) || 0;
  const parts = value.match(new RegExp(`[\\s\\S]{1,${CHUNK}}`, 'g')) ?? [''];
  for (let i = 0; i < parts.length; i++) await SecureStore.setItemAsync(`${k}.${i}`, parts[i], OPTS);
  await SecureStore.setItemAsync(`${k}.n`, String(parts.length), OPTS);
  for (let i = parts.length; i < old; i++) await SecureStore.deleteItemAsync(`${k}.${i}`, OPTS);
}

async function secureRemove(key: string) {
  const k = safe(key);
  const old = Number(await SecureStore.getItemAsync(`${k}.n`, OPTS)) || 0;
  await SecureStore.deleteItemAsync(`${k}.n`, OPTS);
  for (let i = 0; i < old; i++) await SecureStore.deleteItemAsync(`${k}.${i}`, OPTS);
}

/** Storage for the Supabase client: secure store first, AsyncStorage as a mirror and fallback. */
export const sessionStorage = {
  async getItem(key: string): Promise<string | null> {
    if (useSecure) {
      try {
        const v = await secureGet(key);
        if (v !== null) return v;
      } catch {}
    }
    return AsyncStorage.getItem(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    await AsyncStorage.setItem(key, value).catch(() => {});
    if (useSecure) await secureSet(key, value).catch(() => {});
  },
  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key).catch(() => {});
    if (useSecure) await secureRemove(key).catch(() => {});
  },
};
