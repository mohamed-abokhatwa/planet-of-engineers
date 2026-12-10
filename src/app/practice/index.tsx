// Exam prep (1.3): mock exams, weak topics, mistakes, history and practice by subject. Everything works offline;
// progress stays on the phone.
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackHeader } from '../../components/BackHeader';
import { Button, Card, Chip, PressableScale, Row, Screen, SectionTitle, Txt } from '../../components/ui';
import { fonts, radius, space, useColors, makeStyles } from '../../theme';
import { useApp, useLoad } from '../../lib/store';
import { TRACKS, trackQuestions, tracksFor } from '../../data/practice';
import { loadBests, loadHistory, loadStats } from '../../lib/practiceStore';
import { MINUTES_PER_Q, MOCK_SIZES, mistakeIds, weakTopics } from '../../lib/exam';

export default function ExamPrep() {
  const colors = useColors();
  const styles = useStyles();
  const { t, tr, prefs, rtl, locale } = useApp();
  const bests = useLoad(() => loadBests());
  const stats = useLoad(() => loadStats());
  const history = useLoad(() => loadHistory());
  const [size, setSize] = useState<number>(20);

  // come back from a run or an exam → show the new numbers
  useFocusEffect(
    useCallback(() => {
      bests.reload();
      stats.reload();
      history.reload();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const weak = stats.data ? weakTopics(stats.data).slice(0, 3) : [];
  const mistakes = stats.data ? mistakeIds(stats.data).length : 0;
  const chevron = rtl ? 'chevron-back' : 'chevron-forward';
  const pctColor = (p: number) => (p >= 70 ? colors.good : p >= 50 ? colors.accent : colors.bad);

  return (
    <Screen>
      <BackHeader title={t('examPrep')} />
      <Txt v="small" style={{ marginBottom: space.md }}>
        {t('examPrepSub')}
      </Txt>

      {/* Mock exam */}
      <Card accent>
        <Row gap={space.sm}>
          <Ionicons name="timer-outline" size={22} color={colors.accent} />
          <Txt v="heading" style={{ flex: 1, fontSize: 17 }}>
            {t('mockExam')}
          </Txt>
        </Row>
        <Txt v="small" style={{ marginTop: 6 }}>
          {t('mockExamSub')}
        </Txt>
        <Row gap={8} style={{ marginTop: space.md }}>
          {MOCK_SIZES.map((n) => (
            <Chip key={n} small label={String(n)} active={size === n} onPress={() => setSize(n)} />
          ))}
        </Row>
        <Button label={t('startMock', { n: size, m: size * MINUTES_PER_Q })} onPress={() => router.push(`/practice/mock?n=${size}`)} style={{ marginTop: space.md }} />
      </Card>

      {/* Weak topics and mistakes */}
      <SectionTitle title={t('weakTopics')} />
      <Card>
        {weak.length ? (
          <>
            <Txt v="small" style={{ marginBottom: space.sm }}>
              {t('weakSub')}
            </Txt>
            {weak.map((w, i) => {
              const info = TRACKS.find((x) => x.id === w.track)!;
              return (
                <Pressable key={w.track} onPress={() => router.push(`/practice/${w.track}`)} accessibilityRole="button" style={[styles.line, i > 0 && styles.lineBorder]}>
                  <Row gap={space.sm}>
                    <Txt style={{ flex: 1, fontSize: 14.5 }}>{tr(info.title)}</Txt>
                    <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 13, color: pctColor(w.pct) }}>{t('accuracyN', { n: w.pct })}</Txt>
                    <Ionicons name={chevron} size={16} color={colors.textFaint} />
                  </Row>
                  <View style={styles.track}>
                    <View style={[styles.fill, { width: `${w.pct}%`, backgroundColor: pctColor(w.pct), alignSelf: rtl ? 'flex-end' : 'flex-start' }]} />
                  </View>
                </Pressable>
              );
            })}
          </>
        ) : (
          <Txt v="small">{t('weakNone')}</Txt>
        )}
        <Pressable
          onPress={() => mistakes && router.push('/practice/mistakes')}
          disabled={!mistakes}
          accessibilityRole="button"
          style={[styles.line, styles.lineBorder, { marginTop: weak.length ? 0 : space.sm }]}
        >
          <Row gap={space.sm}>
            <Ionicons name="refresh-circle-outline" size={20} color={mistakes ? colors.accent : colors.textFaint} />
            <View style={{ flex: 1 }}>
              <Txt style={{ fontSize: 14.5, color: mistakes ? colors.text : colors.textFaint }}>{t('reviewMistakes')}</Txt>
              <Txt v="small" style={{ fontSize: 12 }}>
                {mistakes ? t('mistakesN', { n: mistakes }) : t('noMistakes')}
              </Txt>
            </View>
            {mistakes ? <Ionicons name={chevron} size={16} color={colors.textFaint} /> : null}
          </Row>
        </Pressable>
      </Card>

      {/* History */}
      <SectionTitle title={t('history')} />
      <Card>
        {history.data?.length ? (
          history.data.slice(0, 5).map((h, i) => {
            const pct = Math.round((h.correct / h.total) * 100);
            return (
              <Row key={h.at} gap={space.sm} style={[styles.line, i > 0 && styles.lineBorder]}>
                <Txt v="small" style={{ flex: 1, fontSize: 13 }}>
                  {new Date(h.at).toLocaleDateString(locale === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'short' })} · {t('questionsN', { n: h.total })}
                </Txt>
                <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 14, color: pctColor(pct) }}>{pct}%</Txt>
              </Row>
            );
          })
        ) : (
          <Txt v="small">{t('noHistory')}</Txt>
        )}
      </Card>

      {/* Practice by subject */}
      <SectionTitle title={t('byTopic')} />
      {tracksFor(prefs.profile.discipline).map((tr0) => {
        const best = bests.data?.[tr0.id];
        return (
          <PressableScale key={tr0.id} onPress={() => router.push(`/practice/${tr0.id}`)} accessibilityLabel={tr(tr0.title)} style={{ marginBottom: space.sm }}>
            <Card>
              <Row gap={space.md}>
                <Ionicons name={tr0.icon as keyof typeof Ionicons.glyphMap} size={22} color={colors.accent} />
                <View style={{ flex: 1 }}>
                  <Txt v="heading" style={{ fontSize: 15.5 }}>
                    {tr(tr0.title)}
                  </Txt>
                  <Txt v="small" style={{ fontSize: 12 }}>
                    {tr(tr0.level)} · {t('questionsN', { n: trackQuestions(tr0.id).length })}
                  </Txt>
                </View>
                <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 13, color: best === undefined ? colors.textFaint : best >= 80 ? colors.good : colors.accent }}>
                  {best === undefined ? t('notStarted') : t('bestN', { n: best })}
                </Txt>
                <Ionicons name={chevron} size={18} color={colors.textFaint} />
              </Row>
            </Card>
          </PressableScale>
        );
      })}
      <Txt v="small" center style={{ marginTop: space.md, fontSize: 11.5 }}>
        {t('examNote')}
      </Txt>
    </Screen>
  );
}

const useStyles = makeStyles((colors) => ({
  line: { paddingVertical: 10 },
  lineBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  track: { height: 5, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden', marginTop: 6 },
  fill: { height: 5, borderRadius: 3 },
  radius: { borderRadius: radius.md },
}));
