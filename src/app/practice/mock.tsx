// A timed mock exam: mixed questions from the user's subjects, 3 minutes a question, answers shown only at the end
// (like the real thing). Move freely between questions, flag some for later, submit any time.
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BackHeader } from '../../components/BackHeader';
import { Button, Card, Row, Screen, SectionTitle, Txt, haptic } from '../../components/ui';
import { fonts, radius, space, useColors, makeStyles } from '../../theme';
import { useApp } from '../../lib/store';
import { TRACKS } from '../../data/practice';
import { MINUTES_PER_Q, MOCK_SIZES, buildMock, readiness, scoreExam } from '../../lib/exam';
import { saveAnswers, saveExam } from '../../lib/practiceStore';
import { track } from '../../lib/analytics';
import { noteSuccess } from '../../lib/review';

const LETTERS = ['A', 'B', 'C', 'D'];
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export default function MockExam() {
  const colors = useColors();
  const styles = useStyles();
  const { t, tr, rtl, prefs } = useApp();
  const params = useLocalSearchParams<{ n?: string }>();
  const n = MOCK_SIZES.includes(Number(params.n) as (typeof MOCK_SIZES)[number]) ? Number(params.n) : 20;
  const [seed] = useState(() => Date.now() % 1e6);
  const qs = useMemo(() => buildMock(prefs.profile.discipline, n, seed), [prefs.profile.discipline, n, seed]);
  const total = qs.length * MINUTES_PER_Q * 60;

  const [answers, setAnswers] = useState<(number | null)[]>(() => qs.map(() => null));
  const [flags, setFlags] = useState<Set<number>>(new Set());
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(total);
  const [confirm, setConfirm] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof scoreExam> | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [review, setReview] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const submitted = useRef(false);
  const answersRef = useRef(answers);

  useEffect(() => {
    track('exam_start', String(n));
  }, [n]);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  /** Score and save once, from the button or when the clock runs out. */
  const finish = useRef((byTimer: boolean) => {});
  useEffect(() => {
    finish.current = (byTimer: boolean) => {
      if (submitted.current) return;
      submitted.current = true;
      const ans = answersRef.current;
      const r = scoreExam(qs, ans);
      setResult(r);
      setTimedOut(byTimer);
      haptic.success();
      const used = Math.min(total, Math.round((Date.now() - startedAt) / 1000));
      saveAnswers(qs.flatMap((q, k) => (ans[k] === null ? [] : [{ id: q.id, ok: ans[k] === q.answer }])));
      saveExam({ at: Date.now(), total: r.total, correct: r.correct, minutes: total / 60, used, byTrack: r.byTrack }).catch(() => {});
      track('exam_done', String(n));
      if (r.pct >= 70) noteSuccess();
    };
  });
  const submit = () => finish.current(false);

  // the clock
  useEffect(() => {
    if (result) return;
    const id = setInterval(() => {
      const s = Math.max(0, total - Math.round((Date.now() - startedAt) / 1000));
      setLeft(s);
      if (s === 0) {
        clearInterval(id);
        finish.current(true);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [result, total, startedAt]);

  if (!qs.length) return <Screen><BackHeader title={t('mockExam')} /></Screen>;

  // ── results ──
  if (result) {
    const r = readiness(result.pct);
    const pctColor = (p: number) => (p >= 70 ? colors.good : p >= 50 ? colors.accent : colors.bad);
    const topics = Object.entries(result.byTrack)
      .map(([id, [right, all]]) => ({ id, right, all, pct: Math.round((right / all) * 100) }))
      .sort((a, b) => a.pct - b.pct);
    return (
      <Screen>
        <BackHeader title={t('examResult')} />
        {timedOut ? (
          <Txt v="small" center color={colors.warn} style={{ marginBottom: space.sm }}>
            {t('timeUp')}
          </Txt>
        ) : null}
        <Card accent style={{ alignItems: 'center', paddingVertical: space.xl }}>
          <Txt v="number" color={pctColor(result.pct)}>
            {result.pct}%
          </Txt>
          <Txt style={{ marginTop: space.sm }}>{t('scoreLine', { score: result.correct, total: result.total })}</Txt>
          <Txt v="small" center style={{ marginTop: space.sm }}>
            {t(r === 'good' ? 'readyGood' : r === 'mid' ? 'readyMid' : 'readyLow')}
          </Txt>
        </Card>

        {result.pct >= 70 ? (
          <Button
            label={tr({ en: 'Share my certificate', ar: 'شارك شهادتي' })}
            icon={<Ionicons name="ribbon-outline" size={18} color={colors.onAccent} />}
            onPress={() => router.push({ pathname: '/certificate', params: { pct: String(result.pct), c: String(result.correct), n: String(result.total) } })}
            style={{ marginTop: space.md }}
          />
        ) : null}

        <SectionTitle title={t('resultsByTopic')} />
        <Card>
          {topics.map((x, k) => {
            const info = TRACKS.find((tt) => tt.id === x.id)!;
            return (
              <Pressable key={x.id} onPress={() => router.push(`/practice/${x.id}`)} accessibilityRole="button" style={[styles.line, k > 0 && styles.lineBorder]}>
                <Row gap={space.sm}>
                  <Txt style={{ flex: 1, fontSize: 14 }}>{tr(info.title)}</Txt>
                  <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 13, color: pctColor(x.pct) }}>
                    {x.right}/{x.all}
                  </Txt>
                </Row>
                <View style={styles.bar}>
                  <View style={[styles.barFill, { width: `${x.pct}%`, backgroundColor: pctColor(x.pct), alignSelf: rtl ? 'flex-end' : 'flex-start' }]} />
                </View>
              </Pressable>
            );
          })}
        </Card>

        <Button label={t('reviewAnswers')} variant="ghost" onPress={() => setReview((v) => !v)} style={{ marginTop: space.md }} />
        {review
          ? qs.map((q, k) => {
              const a = answers[k];
              const ok = a === q.answer;
              return (
                <Card key={q.id} style={{ marginTop: space.sm }}>
                  <Row gap={8} style={{ alignItems: 'flex-start' }}>
                    <Ionicons name={ok ? 'checkmark-circle' : 'close-circle'} size={18} color={ok ? colors.good : colors.bad} />
                    <Txt style={{ flex: 1, fontSize: 14.5, lineHeight: 22 }}>
                      {k + 1}. {tr(q.q)}
                    </Txt>
                  </Row>
                  {!ok ? (
                    <Txt v="small" style={{ marginTop: 6 }}>
                      {t('yourPick')}: {a === null ? t('noAnswer') : `${LETTERS[a]}. ${tr(q.options[a])}`}
                    </Txt>
                  ) : null}
                  <Txt v="small" color={colors.good} style={{ marginTop: 4 }}>
                    {t('correctAnswer')}: {LETTERS[q.answer]}. {tr(q.options[q.answer])}
                  </Txt>
                  <Txt v="small" style={{ marginTop: 6, fontSize: 12.5 }}>
                    {tr(q.explain)}
                  </Txt>
                </Card>
              );
            })
          : null}
        <Button label={t('doneBtn')} onPress={() => router.back()} style={{ marginTop: space.md }} />
      </Screen>
    );
  }

  // ── the exam ──
  const q = qs[i];
  const unanswered = answers.filter((a) => a === null).length;
  const low = left <= 60;
  return (
    <Screen>
      <BackHeader title={t('mockExam')} />
      <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
        <Txt v="label">{t('questionN', { n: i + 1, total: qs.length })}</Txt>
        <Row gap={6}>
          <Ionicons name="timer-outline" size={16} color={low ? colors.bad : colors.textMuted} />
          <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 15, color: low ? colors.bad : colors.text }} accessibilityLabel={`${t('timeLeft')} ${mmss(left)}`}>
            {mmss(left)}
          </Txt>
        </Row>
      </Row>

      {/* question map: answered, flagged, current */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, flexDirection: rtl ? 'row-reverse' : 'row' }}>
        {qs.map((_, k) => (
          <Pressable
            key={k}
            onPress={() => setI(k)}
            accessibilityLabel={t('questionN', { n: k + 1, total: qs.length })}
            style={[styles.dot, answers[k] !== null && styles.dotDone, flags.has(k) && styles.dotFlag, k === i && styles.dotNow]}
          >
            <Txt style={{ fontSize: 11, fontFamily: fonts.monoSemi, color: k === i ? colors.onAccent : colors.text }}>{k + 1}</Txt>
          </Pressable>
        ))}
      </ScrollView>

      <Card style={{ marginTop: space.md }}>
        <Txt v="small" style={{ fontSize: 11.5, marginBottom: 4 }}>
          {tr(TRACKS.find((x) => x.id === q.track)!.title)}
        </Txt>
        <Txt v="heading" style={{ fontSize: 17, lineHeight: 26 }}>
          {tr(q.q)}
        </Txt>
      </Card>
      <View style={{ marginTop: space.md, gap: 8 }}>
        {q.options.map((op, k) => (
          <Pressable
            key={k}
            onPress={() => {
              haptic.select();
              setAnswers((a) => a.map((x, j) => (j === i ? k : x)));
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected: answers[i] === k }}
            style={[styles.opt, { flexDirection: rtl ? 'row-reverse' : 'row' }, answers[i] === k && styles.optPick]}
          >
            <Txt style={{ fontFamily: fonts.monoSemi, width: 22, color: colors.textMuted }}>{LETTERS[k]}</Txt>
            <Txt style={{ flex: 1, fontSize: 15 }}>{tr(op)}</Txt>
          </Pressable>
        ))}
      </View>

      <Row gap={space.sm} style={{ marginTop: space.md }}>
        <Button label={t('prev')} variant="ghost" onPress={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0} style={{ flex: 1 }} />
        <Button
          label={flags.has(i) ? t('flagged') : t('flag')}
          variant="ghost"
          onPress={() =>
            setFlags((f) => {
              const nf = new Set(f);
              if (nf.has(i)) nf.delete(i);
              else nf.add(i);
              return nf;
            })
          }
          style={{ flex: 1 }}
        />
        <Button label={t('next')} onPress={() => setI((k) => Math.min(qs.length - 1, k + 1))} disabled={i === qs.length - 1} style={{ flex: 1 }} />
      </Row>

      {confirm ? (
        <Card style={{ marginTop: space.md }}>
          <Txt v="small" center style={{ color: colors.text }}>
            {t('unansweredN', { n: unanswered })}
          </Txt>
          <Row gap={space.sm} style={{ marginTop: space.sm }}>
            <Button label={t('cancel')} variant="ghost" onPress={() => setConfirm(false)} style={{ flex: 1 }} />
            <Button label={t('submitExam')} onPress={() => submit()} style={{ flex: 1 }} />
          </Row>
        </Card>
      ) : (
        <Button label={t('submitExam')} variant="ghost" onPress={() => (unanswered ? setConfirm(true) : submit())} style={{ marginTop: space.md }} />
      )}
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  line: { paddingVertical: 10 },
  lineBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  bar: { height: 5, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden', marginTop: 6 },
  barFill: { height: 5, borderRadius: 3 },
  dot: { width: 30, height: 30, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  dotDone: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  dotFlag: { borderColor: colors.warn, borderWidth: 2 },
  dotNow: { backgroundColor: colors.accent, borderColor: colors.accent },
  opt: { alignItems: 'center', gap: 10, padding: space.md, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, backgroundColor: colors.surface },
  optPick: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
}));
