// Everything the badges need, loaded together for the Me screen, the badges screen and the engineer card.
import { useApp, useLoad } from './store';
import { loadBestStreak, loadHistory } from './practiceStore';
import { BADGES, badgeProgress, type BadgeInput } from './badges';

export function useBadges() {
  const { api } = useApp();
  const res = useLoad(async (a) => {
    const [stats, invites, exams] = await Promise.all([
      a.meStats().catch(() => null),
      a.myInvites().catch(() => null),
      loadHistory(),
    ]);
    const bestStreak = await loadBestStreak(stats?.streak ?? 0);
    const input: BadgeInput = { stats, bestStreak, exams, invites: invites?.count ?? 0 };
    return { input, invites, progress: badgeProgress(input) };
  }, api.mode);
  const progress = res.data?.progress;
  const earned = progress ? BADGES.filter((b) => progress[b.id] >= b.goal) : [];
  return { ...res, earned, progress };
}
