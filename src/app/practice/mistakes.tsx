// Review my mistakes: every question whose last answer was wrong, until it is answered right.
import { useMemo } from 'react';
import { PracticeRun } from '../../components/PracticeRun';
import { Loader, Screen } from '../../components/ui';
import { useApp, useLoad } from '../../lib/store';
import { PRACTICE } from '../../data/practice';
import { loadStats } from '../../lib/practiceStore';
import { mistakeIds } from '../../lib/exam';

export default function Mistakes() {
  const { t } = useApp();
  const stats = useLoad(() => loadStats());
  const qs = useMemo(() => {
    if (!stats.data) return null;
    const ids = new Set(mistakeIds(stats.data));
    return PRACTICE.filter((q) => ids.has(q.id));
  }, [stats.data]);
  if (!qs)
    return (
      <Screen>
        <Loader />
      </Screen>
    );
  return <PracticeRun title={t('reviewMistakes')} questions={qs} empty={t('noMistakes')} />;
}
