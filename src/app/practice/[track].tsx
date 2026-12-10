// Practice one subject: every question in it, shuffled, with the explanation after each answer.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { PracticeRun } from '../../components/PracticeRun';
import { useApp } from '../../lib/store';
import { TRACKS, trackQuestions, type TrackId } from '../../data/practice';
import { saveBest } from '../../lib/practiceStore';
import { track } from '../../lib/analytics';

export default function PracticeTopic() {
  const { track: id } = useLocalSearchParams<{ track: string }>();
  const { tr } = useApp();
  const info = TRACKS.find((x) => x.id === id);
  const qs = useMemo(() => (info ? trackQuestions(info.id) : []), [info]);
  useEffect(() => {
    if (info) track('practice', info.id);
  }, [info]);
  return <PracticeRun title={info ? tr(info.title) : ''} questions={qs} onFinish={(pct) => info && saveBest(info.id as TrackId, pct).catch(() => {})} />;
}
