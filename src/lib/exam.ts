// Exam prep logic (1.3): mock exams, scoring, weak topics and mistakes. Pure functions, tested in tests/exam.test.ts.
import type { Discipline } from './types';
import { PRACTICE, TRACKS, shuffled, type PracticeQ, type TrackId } from '../data/practice';

/** Per-question history kept on the phone: times answered, times right, and whether the last try was right. */
export type QStats = Record<string, { n: number; right: number; last: 0 | 1 }>;

export interface ExamRecord {
  at: number; // epoch ms
  total: number;
  correct: number;
  minutes: number; // time allowed
  used: number; // seconds used
  byTrack: Partial<Record<TrackId, [number, number]>>; // [right, total]
}

/** Three minutes a question, like most licensing exams. */
export const MINUTES_PER_Q = 3;
export const MOCK_SIZES = [10, 20, 40] as const;

const relevant = (d: Discipline) => TRACKS.filter((t) => t.disciplines === 'all' || t.disciplines.includes(d)).map((t) => t.id);

/** A mixed exam: questions taken in turn from each relevant subject so no subject dominates, then shuffled.
 *  Other subjects fill in only if the relevant ones run out. */
export function buildMock(d: Discipline, n: number, seed: number): PracticeQ[] {
  const mine = relevant(d);
  const rest = TRACKS.map((t) => t.id).filter((t) => !mine.includes(t));
  const pools = [...mine, ...rest].map((t, i) => shuffled(PRACTICE.filter((q) => q.track === t), seed + i * 7919));
  const picked: PracticeQ[] = [];
  // round-robin over the relevant subjects first
  const order = [mine.map((_, i) => i), rest.map((_, i) => mine.length + i)];
  for (const group of order) {
    let added = true;
    while (picked.length < n && added) {
      added = false;
      for (const i of group) {
        const q = pools[i].shift();
        if (q && picked.length < n) {
          picked.push(q);
          added = true;
        }
      }
    }
  }
  return shuffled(picked, seed + 1);
}

export function scoreExam(qs: PracticeQ[], answers: (number | null)[]) {
  const byTrack: Partial<Record<TrackId, [number, number]>> = {};
  let correct = 0;
  qs.forEach((q, i) => {
    const ok = answers[i] === q.answer;
    if (ok) correct++;
    const b = (byTrack[q.track] ??= [0, 0]);
    b[0] += ok ? 1 : 0;
    b[1] += 1;
  });
  const total = qs.length;
  return { correct, total, pct: total ? Math.round((correct / total) * 100) : 0, byTrack };
}

export type Readiness = 'good' | 'mid' | 'low';
export const readiness = (pct: number): Readiness => (pct >= 70 ? 'good' : pct >= 50 ? 'mid' : 'low');

/** Update the per-question history with one answer. */
export function recordAnswer(s: QStats, id: string, ok: boolean): QStats {
  const cur = s[id] ?? { n: 0, right: 0, last: 0 as const };
  return { ...s, [id]: { n: cur.n + 1, right: cur.right + (ok ? 1 : 0), last: ok ? 1 : 0 } };
}

/** Subjects with at least `min` answers, weakest first. */
export function weakTopics(s: QStats, min = 3) {
  const agg = new Map<TrackId, [number, number]>();
  for (const q of PRACTICE) {
    const st = s[q.id];
    if (!st) continue;
    const a = agg.get(q.track) ?? [0, 0];
    a[0] += st.right;
    a[1] += st.n;
    agg.set(q.track, a);
  }
  return [...agg.entries()]
    .filter(([, [, n]]) => n >= min)
    .map(([track, [right, n]]) => ({ track, pct: Math.round((right / n) * 100), answered: n }))
    .sort((a, b) => a.pct - b.pct || b.answered - a.answered);
}

/** Questions whose last answer was wrong. */
export const mistakeIds = (s: QStats) => PRACTICE.filter((q) => s[q.id] && s[q.id].last === 0).map((q) => q.id);
