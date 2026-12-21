// Thresholds for community numbers. Small numbers make a young app look empty, so they stay hidden until they mean something.
/** Engineer counts (header, top countries) appear from this many members. */
export const SHOW_COUNTS_FROM = 1000;
/** The leaderboard card appears when at least this many people have points this week. */
export const LEADERS_FROM = 5;

// ── usage counts ──
/** Keys are short ids like "beam" or "/practice/mock"; anything else is cut down to that shape. */
export function cleanKey(k: string) {
  return k.toLowerCase().replace(/[^a-z0-9_/-]/g, '').slice(0, 40);
}

/** "/tool/beam" → "/tool", "/practice/statics" → "/practice/topic": screens, not ids (tools are counted separately). */
export function screenKey(path: string) {
  const parts = path.split('/').filter(Boolean);
  if (!parts.length) return '/';
  if (parts[0] === 'tool' || parts[0] === 'question' || parts[0] === 'community' || parts[0] === 'card') return `/${parts[0]}`;
  if (parts[0] === 'practice' && parts[1]) return parts[1] === 'mock' || parts[1] === 'mistakes' ? `/practice/${parts[1]}` : '/practice/topic';
  return `/${parts.slice(0, 2).join('/')}`;
}

// ── store rating prompt ──
export type ReviewState = { first: number; wins: number; asked: number };
const DAY = 864e5;
/** Pure rule, tested in tests/run.ts. */
export function shouldAsk(s: ReviewState, now: number) {
  return s.wins >= 3 && now - s.first >= 2 * DAY && now - s.asked >= 120 * DAY;
}

// ── owner dashboard ──
/** This week vs last week: direction and percent change (null when last week was 0). Changes under 5% count as flat. */
export function trend(now: number, before: number): { dir: 'up' | 'down' | 'flat'; pct: number | null } {
  if (before <= 0) return { dir: now > 0 ? 'up' : 'flat', pct: null };
  const pct = Math.round(((now - before) / before) * 100);
  return { dir: pct >= 5 ? 'up' : pct <= -5 ? 'down' : 'flat', pct };
}
