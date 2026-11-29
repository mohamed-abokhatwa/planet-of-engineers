import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Card, Row, Txt, haptic } from './ui';
import { DisciplineTag } from './People';
import { fonts, radius, space, useColors, makeStyles } from '../theme';
import { useApp } from '../lib/store';
import { CHALLENGES, CHALLENGES2 } from '../data/challenges';
import type { TodayChallenge } from '../lib/types';

const LETTERS = ['A', 'B', 'C', 'D'];

export function ChallengeCard({ today, streak, onAnswered }: { today: TodayChallenge; streak: number; onAnswered: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  const { t, tr, api, rtl } = useApp();
  const q = (today.bank === 2 ? CHALLENGES2 : CHALLENGES)[today.index];
  const [picked, setPicked] = useState<number | null>(today.answered?.choice ?? null);
  const [busy, setBusy] = useState(false);
  const done = picked !== null;
  const correct = done && picked === q.answer;
  // Once answered the card folds into one line so the rest of the Planet screen moves up; tap to open it again.
  const [open, setOpen] = useState(!today.answered);
  const fold = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (fold.current) clearTimeout(fold.current);
  }, []);

  const choose = async (i: number) => {
    if (done || busy) return;
    setBusy(true);
    setPicked(i);
    if (i === q.answer) haptic.success();
    else haptic.error();
    await api.answerChallenge(i).catch(() => {});
    setBusy(false);
    onAnswered();
    // leave time to read the explanation, then fold
    fold.current = setTimeout(() => setOpen(false), 9000);
  };

  if (done && !open) {
    return (
      <Pressable
        onPress={() => {
          haptic.select();
          if (fold.current) clearTimeout(fold.current);
          setOpen(true);
        }}
        accessibilityRole="button"
        accessibilityLabel={`${t('dailyChallenge')}: ${correct ? t('correct') : t('wrong')}`}
      >
        <Card accent style={{ paddingVertical: space.sm + 2 }}>
          <Row gap={10}>
            <Ionicons name={correct ? 'checkmark-circle' : 'close-circle'} size={22} color={correct ? colors.good : colors.bad} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Row gap={6}>
                <Txt v="label" color={colors.accent} numberOfLines={1} style={{ flexShrink: 1 }}>
                  {t('dailyChallenge')}
                </Txt>
                <Txt v="small" style={{ fontSize: 11.5, color: correct ? colors.good : colors.bad }}>
                  · {correct ? t('correct') : t('wrong')}
                </Txt>
              </Row>
              <Txt v="small" numberOfLines={1} style={{ fontSize: 12, marginTop: 1 }}>
                {tr({ en: 'Answer: ', ar: 'الإجابة: ' })}
                {tr(q.options[q.answer])} · {tr({ en: 'next question tomorrow', ar: 'السؤال التالي غدًا' })}
              </Txt>
            </View>
            <Row gap={4}>
              <Ionicons name="flame" size={15} color={streak > 0 ? colors.accent : colors.textFaint} />
              <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 13 }}>{streak}</Txt>
            </Row>
            <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
          </Row>
        </Card>
      </Pressable>
    );
  }

  return (
    <Card accent>
      <Row style={{ justifyContent: 'space-between', marginBottom: space.sm }}>
        <Row gap={8}>
          <Ionicons name="flash" size={16} color={colors.accent} />
          <Txt v="label" color={colors.accent}>
            {t('dailyChallenge')}
          </Txt>
        </Row>
        <Row gap={6}>
          <Ionicons name="flame" size={15} color={streak > 0 ? colors.accent : colors.textFaint} />
          <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 13 }}>{streak}</Txt>
          <Txt v="small" style={{ fontSize: 11 }}>{t('streak')}</Txt>
        </Row>
      </Row>
      <DisciplineTag discipline={q.discipline} />
      <Txt v="heading" style={{ marginTop: space.sm }}>
        {tr(q.q)}
      </Txt>
      <View style={{ marginTop: space.md, gap: 8 }}>
        {q.options.map((o, i) => {
          const isAnswer = i === q.answer;
          const isPicked = i === picked;
          const tone = !done ? null : isAnswer ? 'good' : isPicked ? 'bad' : 'dim';
          return (
            <Pressable
              key={i}
              onPress={() => choose(i)}
              disabled={done}
              accessibilityRole="button"
              accessibilityState={{ selected: isPicked, disabled: done }}
              style={[styles.opt, { flexDirection: rtl ? 'row-reverse' : 'row' }, tone === 'good' && styles.optGood, tone === 'bad' && styles.optBad, tone === 'dim' && { opacity: 0.5 }]}
            >
              <View style={[styles.letter, tone === 'good' && { backgroundColor: colors.good }, tone === 'bad' && { backgroundColor: colors.bad }]}>
                <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 12, lineHeight: 16, color: tone === 'good' || tone === 'bad' ? colors.onAccent : colors.textMuted }}>{LETTERS[i]}</Txt>
              </View>
              <Txt style={{ flex: 1, fontSize: 14.5 }}>{tr(o)}</Txt>
              {tone === 'good' ? <Ionicons name="checkmark-circle" size={18} color={colors.good} /> : tone === 'bad' ? <Ionicons name="close-circle" size={18} color={colors.bad} /> : null}
            </Pressable>
          );
        })}
      </View>
      {done ? (
        <View style={styles.explain}>
          <Txt style={{ fontFamily: rtl ? fonts.arabicBold : fonts.sansSemi, color: correct ? colors.good : colors.bad }}>{correct ? t('correct') : t('wrong')}</Txt>
          <Txt v="small" style={{ marginTop: 4, color: colors.text }}>
            {tr(q.explain)}
          </Txt>
          <Txt v="small" style={{ marginTop: space.sm, fontSize: 11.5 }}>
            {t('challengeDone')}
          </Txt>
          <Pressable onPress={() => setOpen(false)} hitSlop={8} accessibilityRole="button" style={{ marginTop: space.sm, alignSelf: rtl ? 'flex-end' : 'flex-start' }}>
            <Row gap={4}>
              <Ionicons name="chevron-up" size={14} color={colors.accent} />
              <Txt v="small" style={{ color: colors.accent, fontSize: 12 }}>
                {tr({ en: 'Minimise', ar: 'تصغير' })}
              </Txt>
            </Row>
          </Pressable>
        </View>
      ) : null}
    </Card>
  );
}

const useStyles = makeStyles((colors) => ({
  opt: { alignItems: 'center', gap: 10, padding: 11, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.field },
  optGood: { borderColor: colors.good, backgroundColor: colors.goodSoft },
  optBad: { borderColor: colors.bad, backgroundColor: colors.badSoft },
  letter: { width: 24, height: 24, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  explain: { marginTop: space.md, paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.lineStrong },
}));
