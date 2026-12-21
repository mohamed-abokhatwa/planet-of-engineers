// Badges (1.4): earned from what the engineer has done. Worked out on the phone from numbers the app already has,
// so nothing new is stored on the server (the best streak is remembered on the phone, see practiceStore).
import type { ExamRecord } from './exam';
import type { MeStats } from './types';

export type BadgeId =
  | 'firstQuestion' | 'firstAnswer' | 'accepted' | 'streak3' | 'streak7' | 'streak30' | 'challenge30'
  | 'examPass' | 'examAce' | 'invite1' | 'invite3' | 'invite10';

export interface BadgeDef {
  id: BadgeId;
  icon: string; // Ionicons name
  title: { en: string; ar: string };
  how: { en: string; ar: string };
  goal: number;
}

export interface BadgeInput {
  stats: Pick<MeStats, 'questions' | 'answers' | 'accepted' | 'streak' | 'challengesCorrect'> | null;
  bestStreak: number;
  exams: Pick<ExamRecord, 'total' | 'correct'>[];
  invites: number;
}

export const BADGES: BadgeDef[] = [
  { id: 'streak3', icon: 'flame-outline', goal: 3, title: { en: 'Warming up', ar: 'بداية الحماس' }, how: { en: 'Daily question 3 days in a row', ar: 'سؤال اليوم 3 أيام متتالية' } },
  { id: 'streak7', icon: 'flame', goal: 7, title: { en: 'One full week', ar: 'أسبوع كامل' }, how: { en: 'Daily question 7 days in a row', ar: 'سؤال اليوم 7 أيام متتالية' } },
  { id: 'streak30', icon: 'bonfire', goal: 30, title: { en: 'Unstoppable', ar: 'لا يتوقف' }, how: { en: 'Daily question 30 days in a row', ar: 'سؤال اليوم 30 يومًا متتالية' } },
  { id: 'challenge30', icon: 'flash', goal: 30, title: { en: 'Sharp mind', ar: 'عقل حاد' }, how: { en: '30 correct daily questions', ar: '30 إجابة صحيحة في سؤال اليوم' } },
  { id: 'examPass', icon: 'ribbon-outline', goal: 1, title: { en: 'Exam ready', ar: 'جاهز للاختبار' }, how: { en: 'Score 70% or more in a mock exam', ar: '70% أو أكثر في اختبار تجريبي' } },
  { id: 'examAce', icon: 'trophy-outline', goal: 1, title: { en: 'Top scorer', ar: 'من الأوائل' }, how: { en: '90% or more in a 20+ question mock exam', ar: '90% أو أكثر في اختبار تجريبي من 20 سؤالًا أو أكثر' } },
  { id: 'firstQuestion', icon: 'help-buoy-outline', goal: 1, title: { en: 'Curious', ar: 'فضولي' }, how: { en: 'Ask your first question', ar: 'اطرح أول سؤال' } },
  { id: 'firstAnswer', icon: 'chatbubbles-outline', goal: 1, title: { en: 'Helper', ar: 'مُساعد' }, how: { en: 'Answer a question', ar: 'أجب عن سؤال' } },
  { id: 'accepted', icon: 'checkmark-done-outline', goal: 1, title: { en: 'Problem solver', ar: 'حلّال المشاكل' }, how: { en: 'Get an answer accepted', ar: 'تُقبل إجابتك' } },
  { id: 'invite1', icon: 'person-add-outline', goal: 1, title: { en: 'Connector', ar: 'صانع الروابط' }, how: { en: 'Invite 1 engineer', ar: 'ادعُ مهندسًا واحدًا' } },
  { id: 'invite3', icon: 'people-outline', goal: 3, title: { en: 'Team builder', ar: 'باني الفريق' }, how: { en: 'Invite 3 engineers', ar: 'ادعُ 3 مهندسين' } },
  { id: 'invite10', icon: 'planet-outline', goal: 10, title: { en: 'Ambassador', ar: 'سفير الكوكب' }, how: { en: 'Invite 10 engineers', ar: 'ادعُ 10 مهندسين' } },
];

const pct = (e: Pick<ExamRecord, 'total' | 'correct'>) => (e.total > 0 ? Math.round((e.correct / e.total) * 100) : 0);

/** Progress toward each badge (0…goal). */
export function badgeProgress(x: BadgeInput): Record<BadgeId, number> {
  const s = x.stats;
  const streak = Math.max(x.bestStreak, s?.streak ?? 0);
  return {
    streak3: streak,
    streak7: streak,
    streak30: streak,
    challenge30: s?.challengesCorrect ?? 0,
    examPass: x.exams.some((e) => pct(e) >= 70) ? 1 : 0,
    examAce: x.exams.some((e) => e.total >= 20 && pct(e) >= 90) ? 1 : 0,
    firstQuestion: s?.questions ?? 0,
    firstAnswer: s?.answers ?? 0,
    accepted: s?.accepted ?? 0,
    invite1: x.invites,
    invite3: x.invites,
    invite10: x.invites,
  };
}

export function earnedBadges(x: BadgeInput): BadgeDef[] {
  const p = badgeProgress(x);
  return BADGES.filter((b) => p[b.id] >= b.goal);
}
