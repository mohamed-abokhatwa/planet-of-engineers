// 1.3 tests: mock exams, weak topics, mistakes, PDF report HTML, usage keys, rating rule, thresholds.
//   npx tsx tests/exam.test.ts
import { PRACTICE, TRACKS } from '../src/data/practice';
import { MINUTES_PER_Q, MOCK_SIZES, buildMock, mistakeIds, readiness, recordAnswer, scoreExam, weakTopics, type QStats } from '../src/lib/exam';
import { reportFileName, reportHtml, esc, type ReportData } from '../src/lib/reportHtml';
import { cleanKey, screenKey, shouldAsk, trend, SHOW_COUNTS_FROM, LEADERS_FROM } from '../src/lib/growth';
import { strings } from '../src/lib/i18n';
import { DISCIPLINES } from '../src/lib/types';
import { BADGES, badgeProgress, earnedBadges } from '../src/lib/badges';
import { inviteLink, toolLink } from '../src/lib/links';
import { TOOLS } from '../src/tools/defs';
import { readFileSync } from 'node:fs';

let passed = 0;
let failed = 0;
const expect = (name: string, ok: boolean, info = '') => {
  if (ok) passed++;
  else {
    failed++;
    console.log('FAIL', name, info);
  }
};

// ── mock exams ──
for (const d of DISCIPLINES) {
  for (const n of MOCK_SIZES) {
    const qs = buildMock(d, n, 12345);
    expect(`${d} ${n}: exact size`, qs.length === n, String(qs.length));
    expect(`${d} ${n}: no repeats`, new Set(qs.map((q) => q.id)).size === qs.length);
    const mine = TRACKS.filter((t) => t.disciplines === 'all' || t.disciplines.includes(d)).map((t) => t.id);
    const tracks = new Set(qs.map((q) => q.track));
    if (n >= mine.length) expect(`${d} ${n}: every relevant subject appears`, mine.every((t) => tracks.has(t)), [...tracks].join());
    if (mine.length * 8 >= n) expect(`${d} ${n}: only relevant subjects when enough`, [...tracks].every((t) => mine.includes(t)));
  }
  // subjects are balanced: no subject has more than one question above another in a 20-question exam
  const counts = new Map<string, number>();
  for (const q of buildMock(d, 20, 99)) counts.set(q.track, (counts.get(q.track) ?? 0) + 1);
  expect(`${d}: balanced subjects`, Math.max(...counts.values()) - Math.min(...counts.values()) <= 1, [...counts.entries()].join(' '));
}
expect('mock is repeatable for a seed', buildMock('civil', 20, 5).map((q) => q.id).join() === buildMock('civil', 20, 5).map((q) => q.id).join());
expect('different seeds give different exams', buildMock('civil', 20, 5).map((q) => q.id).join() !== buildMock('civil', 20, 6).map((q) => q.id).join());
expect('3 minutes a question', MINUTES_PER_Q === 3);

const qs = buildMock('mechanical', 10, 1);
const all = scoreExam(qs, qs.map((q) => q.answer));
expect('all right = 100%', all.pct === 100 && all.correct === 10);
const none = scoreExam(qs, qs.map(() => null));
expect('none answered = 0%', none.pct === 0 && none.correct === 0);
const half = scoreExam(qs, qs.map((q, i) => (i < 5 ? q.answer : (q.answer + 1) % 4)));
expect('half right = 50%', half.pct === 50);
expect('by-topic totals add up', Object.values(half.byTrack).reduce((a, [, t]) => a + t, 0) === 10 && Object.values(half.byTrack).reduce((a, [r]) => a + r, 0) === 5);
expect('readiness bands', readiness(70) === 'good' && readiness(69) === 'mid' && readiness(50) === 'mid' && readiness(49) === 'low');

// ── weak topics and mistakes ──
let s: QStats = {};
const statics = PRACTICE.filter((q) => q.track === 'statics');
const math = PRACTICE.filter((q) => q.track === 'math');
statics.slice(0, 4).forEach((q, i) => (s = recordAnswer(s, q.id, i === 0))); // 1/4
math.slice(0, 4).forEach((q) => (s = recordAnswer(s, q.id, true))); // 4/4
s = recordAnswer(s, PRACTICE.find((q) => q.track === 'soil')!.id, false); // only 1 answer: not enough
const weak = weakTopics(s);
expect('weakest first', weak[0]?.track === 'statics' && weak[0].pct === 25, JSON.stringify(weak));
expect('topics with few answers are left out', !weak.some((w) => w.track === 'soil'));
expect('mistakes are the last-wrong questions', mistakeIds(s).length === 4, String(mistakeIds(s).length));
s = recordAnswer(s, statics[1].id, true);
expect('answering right removes a mistake', mistakeIds(s).length === 3 && s[statics[1].id].n === 2 && s[statics[1].id].right === 1);

// ── PDF report ──
const data: ReportData = {
  rtl: false,
  locale: 'en',
  title: 'Beam <design>',
  desc: 'Simply supported',
  date: '10 December 2026',
  meta: { project: 'Tower A & B', ref: '', preparedBy: 'Mohamed', company: '' },
  inputs: [{ label: 'Span', value: '6 m' }],
  results: [{ label: 'Max moment', value: '45.00 kN·m', highlight: true, tone: 'good' }],
  note: 'Check deflection',
  labels: { report: 'Calculation report', project: 'Project', ref: 'Reference', preparedBy: 'Prepared by', company: 'Company', date: 'Date', tool: 'Calculation', inputs: 'Inputs', results: 'Results', verify: 'Verify', footer: 'Calculated with Planet of Engineers' },
};
const html = reportHtml(data);
expect('report escapes HTML', html.includes('Beam &lt;design&gt;') && html.includes('Tower A &amp; B') && !html.includes('<design>'));
expect('report has inputs, results and note', html.includes('Span') && html.includes('45.00 kN·m') && html.includes('Check deflection'));
expect('empty details are left out', !html.includes('>Reference<') && !html.includes('>Company<'));
expect('report links to the app page', html.includes('abokhatwa.com/planet-of-engineers'));
expect('report is A4', html.includes('size: A4'));
const ar = reportHtml({ ...data, rtl: true, locale: 'ar' });
expect('Arabic report is right to left, numbers stay left to right', ar.includes('dir="rtl"') && ar.includes('<bdi dir="ltr">45.00 kN·m</bdi>'));
expect('file name is safe', reportFileName('beam', new Date('2026-12-10T10:00:00Z')) === 'beam_2026-12-10.pdf' && reportFileName('a b/c', new Date('2026-12-10')) === 'a-b-c_2026-12-10.pdf');
expect('esc quotes', esc('"x"') === '&quot;x&quot;');

// ── usage keys: only short ids leave the phone ──
expect('clean key', cleanKey('Beam DROP;') === 'beamdrop' && cleanKey('x'.repeat(60)).length === 40);
expect('screen keys hide ids', screenKey('/tool/beam') === '/tool' && screenKey('/question/abc-123') === '/question' && screenKey('/practice/statics') === '/practice/topic' && screenKey('/practice/mock') === '/practice/mock' && screenKey('/') === '/' && screenKey('/sos') === '/sos');
expect('screen keys match the database rule', ['/tool', '/practice/topic', '/(tabs)/me', '/community'].map((k) => cleanKey(screenKey(k))).every((k) => /^[a-z0-9_/-]{0,40}$/.test(k)));

// ── rating prompt ──
const DAY = 864e5;
const now = 1000 * DAY;
expect('no rating request in the first two days', !shouldAsk({ first: now - DAY, wins: 10, asked: 0 }, now));
expect('rating request after three wins', shouldAsk({ first: now - 3 * DAY, wins: 3, asked: 0 }, now) && !shouldAsk({ first: now - 3 * DAY, wins: 2, asked: 0 }, now));
expect('at most every 120 days', !shouldAsk({ first: 0, wins: 9, asked: now - 100 * DAY }, now) && shouldAsk({ first: 0, wins: 9, asked: now - 121 * DAY }, now));

// ── thresholds and text ──
expect('counts hidden below 1000', SHOW_COUNTS_FROM === 1000 && LEADERS_FROM === 5);
for (const k of ['examPrep', 'mockExam', 'pdfReport', 'sendWhatsapp', 'startMock', 'weakTopics'] as const) {
  expect(`${k} in both languages`, !!strings.en[k] && !!strings.ar[k] && /[؀-ۿ]/.test(strings.ar[k]));
}
expect('startMock fills numbers', strings.en.startMock.includes('{n}') && strings.ar.startMock.includes('{m}'));
expect('no Saudi-only exam mentioned', !JSON.stringify(strings).match(/SCE|هيئة المهندسين/));

// ── owner dashboard trend ──
expect('trend up', trend(61, 44).dir === 'up' && trend(61, 44).pct === 39);
expect('trend down', trend(30, 44).dir === 'down');
expect('small change is flat', trend(102, 100).dir === 'flat');
expect('first week is new', trend(5, 0).pct === null && trend(5, 0).dir === 'up' && trend(0, 0).dir === 'flat');
for (const k of ['dashTitle', 'dashTotal', 'dashNewWeek', 'dashVsLastWeek'] as const) expect(`${k} in both languages`, !!strings.en[k] && /[؀-ۿ]/.test(strings.ar[k]));
expect('salary header has no plural mistake', !strings.en.basedOn.includes('{n} engineers'));

// ── 1.4: badges, invites, share links ──
const b0 = { stats: null, bestStreak: 0, exams: [], invites: 0 };
expect('no badges at start', earnedBadges(b0).length === 0);
expect('badge ids unique', new Set(BADGES.map((b) => b.id)).size === BADGES.length);
expect('badges in both languages', BADGES.every((b) => /[؀-ۿ]/.test(b.title.ar) && /[؀-ۿ]/.test(b.how.ar) && b.title.en && b.how.en));
const ids = (x: Parameters<typeof earnedBadges>[0]) => earnedBadges(x).map((b) => b.id).sort().join(',');
expect('streak badges from the best streak', ids({ ...b0, bestStreak: 8 }) === 'streak3,streak7');
expect('current streak counts too', ids({ ...b0, stats: { questions: 0, answers: 0, accepted: 0, streak: 3, challengesCorrect: 0 } }) === 'streak3');
expect('exam pass at 70%', ids({ ...b0, exams: [{ total: 10, correct: 7 }] }) === 'examPass');
expect('69% is not a pass', ids({ ...b0, exams: [{ total: 100, correct: 69 }] }) === '');
expect('ace needs 20+ questions', ids({ ...b0, exams: [{ total: 10, correct: 10 }] }) === 'examPass' && ids({ ...b0, exams: [{ total: 20, correct: 18 }] }) === 'examAce,examPass');
expect('invite badges 1/3/10', ids({ ...b0, invites: 3 }) === 'invite1,invite3' && ids({ ...b0, invites: 10 }).split(',').length === 3);
expect('community badges', ids({ ...b0, stats: { questions: 1, answers: 2, accepted: 1, streak: 0, challengesCorrect: 30 } }) === 'accepted,challenge30,firstAnswer,firstQuestion');
expect('progress numbers', badgeProgress({ ...b0, invites: 2 }).invite10 === 2);
expect('tool link', toolLink('beam') === 'https://abokhatwa.com/planet-of-engineers/open.html?tool=beam');
expect('invite link', inviteLink('Mo_1') === 'https://abokhatwa.com/planet-of-engineers/open.html?u=Mo_1');
const openPage = readFileSync(new URL('../docs/open.html', import.meta.url), 'utf8');
const pageTools = JSON.parse(openPage.match(/var TOOLS = (\{.*?\});/)![1]) as Record<string, [string, string]>;
expect('web page knows every tool', TOOLS.every((t) => pageTools[t.id]?.[0] === t.title.en), TOOLS.filter((t) => !pageTools[t.id]).map((t) => t.id).join(','));
expect('web page cleans the username', openPage.includes("replace(/[^A-Za-z0-9_.]/g, '')") && openPage.includes('textContent'));

console.log(`${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
