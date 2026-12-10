// Anonymous usage counts, so we can see which tools and screens are used and where people stop.
// Only aggregated numbers leave the phone: event, key (a screen or tool id), count, platform, app version.
// No user id, no inputs, no text. Counts are batched and sent every 30 seconds and when the app goes to the background.
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Api } from '../data/api';
import { cleanKey } from './growth';

export { screenKey } from './growth';

export const EVENTS = ['open', 'screen', 'tool', 'pdf', 'share', 'practice', 'exam_start', 'exam_done', 'review_ask'] as const;
export type UsageEvent = (typeof EVENTS)[number];

const counts = new Map<string, number>();
let api: Api | null = null;
let timer: ReturnType<typeof setInterval> | null = null;

export function track(e: UsageEvent, key = '') {
  const id = `${e}|${cleanKey(key)}`;
  counts.set(id, Math.min(500, (counts.get(id) ?? 0) + 1));
}

/** Rows ready to send, at most 50 per call; the counter is emptied. */
export function drain() {
  const rows = [...counts.entries()].slice(0, 50).map(([id, n]) => {
    const [e, k] = id.split('|');
    return { e, k, n };
  });
  rows.forEach((r) => counts.delete(`${r.e}|${r.k}`));
  return rows;
}

async function flush() {
  if (!api || api.mode !== 'live' || !counts.size) return;
  const rows = drain();
  const version = Constants.expoConfig?.version ?? '';
  await api.logUsage(rows, Platform.OS, version).catch(() => {});
}

/** Started once from the app root. */
export function startUsage(a: Api) {
  api = a;
  if (timer) return;
  timer = setInterval(flush, 30_000);
  AppState.addEventListener('change', (s) => {
    if (s !== 'active') flush();
  });
  // one "open" per device per day = daily active users, without knowing who they are
  const today = new Date().toISOString().slice(0, 10);
  AsyncStorage.getItem('poe.usage.day')
    .then((d) => {
      if (d !== today) {
        track('open');
        AsyncStorage.setItem('poe.usage.day', today).catch(() => {});
      }
    })
    .catch(() => {});
}
