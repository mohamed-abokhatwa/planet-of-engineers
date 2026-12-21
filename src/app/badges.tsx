// All badges, earned ones first, with progress toward the rest.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { View } from 'react-native';
import { BackHeader } from '../components/BackHeader';
import { Button, Card, Loader, Row, Screen, Txt } from '../components/ui';
import { radius, space, useColors } from '../theme';
import { useApp } from '../lib/store';
import { useBadges } from '../lib/useBadges';
import { BADGES } from '../lib/badges';

export default function BadgesScreen() {
  const colors = useColors();
  const { tr, rtl } = useApp();
  const { progress, earned } = useBadges();

  if (!progress) return <Screen><BackHeader title={tr({ en: 'Badges', ar: 'الأوسمة' })} /><Loader /></Screen>;
  const list = [...BADGES].sort((a, b) => Number(progress[b.id] >= b.goal) - Number(progress[a.id] >= a.goal));

  return (
    <Screen>
      <BackHeader title={tr({ en: 'Badges', ar: 'الأوسمة' })} />
      <Txt v="small" center style={{ marginBottom: space.md }}>
        {tr({ en: `${earned.length} of ${BADGES.length} earned`, ar: `حصلت على ${earned.length} من ${BADGES.length}` })}
      </Txt>
      {list.map((b) => {
        const p = Math.min(progress[b.id], b.goal);
        const done = p >= b.goal;
        return (
          <Card key={b.id} style={{ marginBottom: space.sm, opacity: done ? 1 : 0.85 }}>
            <Row gap={space.md}>
              <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? colors.accent : colors.surfaceRaised }}>
                <Ionicons name={b.icon as never} size={22} color={done ? colors.onAccent : colors.textFaint} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 15, color: done ? colors.text : colors.textMuted }}>{tr(b.title)}</Txt>
                <Txt v="small" style={{ fontSize: 12 }}>{tr(b.how)}</Txt>
                {!done && b.goal > 1 ? (
                  <View style={{ height: 5, borderRadius: radius.pill, backgroundColor: colors.surfaceRaised, marginTop: 6, overflow: 'hidden' }}>
                    <View style={{ height: 5, width: `${Math.round((p / b.goal) * 100)}%`, backgroundColor: colors.accent, alignSelf: rtl ? 'flex-end' : 'flex-start' }} />
                  </View>
                ) : null}
              </View>
              {done ? <Ionicons name="checkmark-circle" size={20} color={colors.good} /> : <Txt v="mono" style={{ fontSize: 12 }}>{p}/{b.goal}</Txt>}
            </Row>
          </Card>
        );
      })}
      <Button label={tr({ en: 'Invite friends', ar: 'ادعُ أصدقاءك' })} variant="outline" onPress={() => router.push('/invite')} style={{ marginTop: space.md }} />
    </Screen>
  );
}
