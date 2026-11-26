// Profile photos by handle. Avatars on a screen ask for their handle; requests are batched into one call.
import { useEffect, useSyncExternalStore } from 'react';
import type { Api } from '../data/api';

const known = new Map<string, string | null>(); // lower-case handle → URL, or null = no photo
const waiting = new Set<string>();
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let api: Api | null = null;
let version = 0;

const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

export function setAvatarApi(a: Api) {
  api = a;
}

/** Use after the user changes their own photo, so every avatar updates at once. */
export function primeAvatar(handle: string, url: string | null) {
  if (!handle) return;
  known.set(handle.toLowerCase(), url);
  emit();
}

/** Forget everything (e.g. after a moderator removed a photo, or on pull-to-refresh). */
export function clearAvatars() {
  known.clear();
  emit();
}

function flush() {
  timer = null;
  const batch = [...waiting].slice(0, 200);
  batch.forEach((h) => waiting.delete(h));
  if (!batch.length || !api) return;
  api
    .avatarsFor(batch)
    .then((found) => {
      for (const h of batch) known.set(h, found[h] ?? null);
      emit();
    })
    .catch(() => {
      for (const h of batch) known.set(h, null);
    });
  if (waiting.size) timer = setTimeout(flush, 60);
}

function want(handle: string) {
  const h = handle.toLowerCase();
  if (!h || known.has(h) || waiting.has(h)) return;
  waiting.add(h);
  if (!timer) timer = setTimeout(flush, 60);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The photo URL for a handle, or null. Fetched on first use, then cached for the session. */
export function useAvatarUrl(handle: string | undefined, enabled = true): string | null {
  useSyncExternalStore(subscribe, () => version, () => version);
  useEffect(() => {
    if (handle && enabled) want(handle);
  }, [handle, enabled]);
  return handle ? (known.get(handle.toLowerCase()) ?? null) : null;
}
