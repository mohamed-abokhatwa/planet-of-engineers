// Practice progress kept on the device: best score per subject, per-question history and mock exam results.
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { TrackId } from '../data/practice';
import { recordAnswer, type ExamRecord, type QStats } from './exam';

const KEY = 'poe.practice.v1';
const STATS = 'poe.practice.stats.v1';
const HISTORY = 'poe.practice.exams.v1';
export type Bests = Partial<Record<TrackId, number>>;

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    return (JSON.parse((await AsyncStorage.getItem(key)) ?? 'null') as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export const loadBests = () => read<Bests>(KEY, {});

export async function saveBest(track: TrackId, percent: number) {
  const b = await loadBests();
  if ((b[track] ?? -1) < percent) {
    b[track] = percent;
    await AsyncStorage.setItem(KEY, JSON.stringify(b)).catch(() => {});
  }
}

export const loadStats = () => read<QStats>(STATS, {});

// answers can arrive quickly one after another: chain the writes so none is lost
let chain: Promise<unknown> = Promise.resolve();
export function saveAnswers(rows: { id: string; ok: boolean }[]) {
  chain = chain.then(async () => {
    let s = await loadStats();
    for (const r of rows) s = recordAnswer(s, r.id, r.ok);
    await AsyncStorage.setItem(STATS, JSON.stringify(s)).catch(() => {});
  });
  return chain;
}

export const loadHistory = () => read<ExamRecord[]>(HISTORY, []);

export async function saveExam(r: ExamRecord) {
  const h = await loadHistory();
  await AsyncStorage.setItem(HISTORY, JSON.stringify([r, ...h].slice(0, 30))).catch(() => {});
}

// best daily-question streak (1.4 badges): the server only knows the current streak
const BEST = 'poe.beststreak.v1';
export async function loadBestStreak(current: number) {
  const best = Math.max(current, Number(await AsyncStorage.getItem(BEST).catch(() => null)) || 0);
  if (best === current && current > 0) await AsyncStorage.setItem(BEST, String(best)).catch(() => {});
  return best;
}
