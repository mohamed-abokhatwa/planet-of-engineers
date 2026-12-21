import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlueprintGrid, Card, Loader, PressableScale, Row, SectionTitle, Txt, haptic } from '../../components/ui';
import { ChallengeCard } from '../../components/ChallengeCard';
import { QuestionCard } from '../../components/QuestionCard';
import { Avatar, LevelBadge } from '../../components/People';
import { PlanetMark } from '../../components/PlanetMark';
import { column, fonts, radius, space, useColors, makeStyles } from '../../theme';
import { useApp, useLoad } from '../../lib/store';
import { countryName, flag } from '../../lib/countries';
import { fmtNum } from '../../lib/format';
import { JOKES, jokeOrder } from '../../data/challenges';
import { findTool } from '../../tools/defs';
import { useFavourites } from '../../lib/toolPrefs';
import { SHOW_COUNTS_FROM, LEADERS_FROM } from '../../lib/growth';
import { MenuCard } from '../../components/Campus';
import { NoticeBanner } from '../../components/NoticeBanner';
import { KeyReminder } from '../../components/Account';

type Quick = { id: string; href: string; icon: keyof typeof Ionicons.glyphMap; title: { en: string; ar: string } };
const FIXED: Quick[] = [
  { id: 'calculator', href: '/calculator', icon: 'calculator-outline', title: { en: 'Calculator', ar: 'الحاسبة' } },
  { id: 'converter', href: '/converter', icon: 'swap-horizontal-outline', title: { en: 'Units', ar: 'الوحدات' } },
];
const toolQuick = (id: string): Quick | null => {
  const x = findTool(id);
  return x ? { id, href: `/tool/${id}`, icon: x.icon, title: x.title } : null;
};
// Shown until the user pins favourites: the most useful tools across disciplines.
const DEFAULT_TOOLS = ['beam', 'concrete', 'pump', 'vdrop', 'duct', 'pipesize'];

/** Favourites first, then the defaults; eight tiles in two rows. */
function quickTiles(favs: string[]): Quick[] {
  const ids = [...favs, ...DEFAULT_TOOLS.filter((d) => !favs.includes(d))];
  const tools = ids.map(toolQuick).filter((x): x is Quick => !!x);
  return [...FIXED, ...tools].slice(0, 8);
}

export default function PlanetScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { t, tr, locale, disc, prefs, api, touch, rtl } = useApp();
  const insets = useSafeAreaInsets();
  const planet = useLoad((a) => a.planet());
  const today = useLoad((a) => a.todayChallenge());
  const me = useLoad((a) => a.meStats());
  const sos = useLoad((a) => a.listQuestions('new', null));
  const leaders = useLoad((a) => a.leaderboard(null));
  // a different shuffled order every day, so jokes don't repeat until all of them have been seen
  const [order] = useState(() => jokeOrder(Math.floor(Date.now() / 864e5)));
  const [jokePos, setJokePos] = useState(0);
  const joke = order[jokePos % order.length];
  const p = prefs.profile;
  const favs = useFavourites();
  const quick = quickTiles(favs);
  // Counts and rankings only appear once they are big enough to mean something.
  const showCounts = (planet.data?.total ?? 0) >= SHOW_COUNTS_FROM;
  const ranked = (leaders.data ?? []).filter((r) => r.points > 0);

  return (
    <View style={styles.fill}>
      <BlueprintGrid />
      <ScrollView
        contentContainerStyle={[{ paddingTop: insets.top + space.md, paddingBottom: insets.bottom + 120, paddingHorizontal: space.md + 4 }, column]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl tintColor={colors.accent} refreshing={false} onRefresh={touch} />}
      >
        {api.mode === 'demo' && (
          <View style={styles.demo}>
            <Txt v="small" center style={{ fontSize: 11, lineHeight: 16 }}>
              {t('demoBanner')}
            </Txt>
          </View>
        )}

        {/* Compact header: greeting, your place on the planet and your level in one card */}
        <Card style={{ paddingVertical: space.sm + 2, overflow: 'hidden' }}>
          <Row gap={space.sm + 2}>
            <PlanetMark size={46} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Txt v="small" numberOfLines={1} style={{ fontSize: 12 }}>
                {t('hello', { name: p.handle })}
              </Txt>
              {showCounts && planet.data ? (
                <>
                  <Row gap={6} style={{ alignItems: 'baseline' }}>
                    <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 18, lineHeight: 23, color: colors.accent }}>{fmtNum(planet.data.total, 0)}</Txt>
                    <Txt v="small" numberOfLines={1} style={{ flexShrink: 1, fontSize: 11.5 }}>
                      {t('onPlanet')}
                    </Txt>
                  </Row>
                  <Txt v="small" numberOfLines={2} style={{ fontSize: 11.5 }}>
                    {flag(p.country)} {fmtNum(planet.data.myCountryCount, 0)} · {countryName(p.country, locale)}
                    {'  ·  '}
                    {fmtNum(planet.data.myDisciplineCount, 0)} {t('inDiscipline', { discipline: disc(p.discipline) })}
                  </Txt>
                </>
              ) : (
                <>
                  <Txt v="heading" numberOfLines={1} style={{ fontSize: 17 }}>
                    {t('appName')}
                  </Txt>
                  <Txt v="small" numberOfLines={2} style={{ fontSize: 11.5 }}>
                    {flag(p.country)} {countryName(p.country, locale)} · {disc(p.discipline)}
                  </Txt>
                </>
              )}
            </View>
            <Pressable onPress={() => router.navigate('/(tabs)/me')} accessibilityLabel={t('tabMe')} style={{ alignItems: 'center', gap: 4 }}>
              <Avatar handle={p.handle || 'PE'} discipline={p.discipline} size={38} uri={p.avatarUrl ?? null} />
              {me.data ? <LevelBadge reputation={me.data.reputation} /> : null}
            </Pressable>
          </Row>
        </Card>

        <NoticeBanner />

        <KeyReminder reputation={me.data?.reputation ?? 0} />

        {/* Tools first: what people come for */}
        <SectionTitle title={t('quickTools')} action={t('seeAll')} onAction={() => router.navigate('/(tabs)/tools')} />
        <Row gap={space.sm} style={{ flexWrap: 'wrap' }}>
          {quick.map((tool) => (
            <PressableScale
              key={tool.id}
              containerStyle={{ flexBasis: '22%', flexGrow: 1, maxWidth: '25%' }}
              onPress={() => router.push(tool.href as never)}
              accessibilityLabel={tr(tool.title)}
            >
              <View style={styles.quick}>
                <Ionicons name={tool.icon} size={22} color={favs.includes(tool.id) ? colors.accent : colors.cyan} />
                <Txt v="small" center numberOfLines={2} style={{ marginTop: 6, fontSize: 11.5, lineHeight: 16, color: colors.text }}>
                  {tr(tool.title)}
                </Txt>
              </View>
            </PressableScale>
          ))}
        </Row>
        {!favs.length ? (
          <Txt v="small" style={{ marginTop: 6, fontSize: 11.5, color: colors.textFaint }}>
            {t('favouritesHint')}
          </Txt>
        ) : null}

        {/* Exam prep */}
        <View style={{ marginTop: space.md }}>
          <MenuCard icon="ribbon-outline" title={t('examPrep')} sub={t('examPrepCardSub')} onPress={() => router.push('/practice')} />
        </View>

        {/* Daily challenge */}
        <View style={{ marginTop: space.md }}>
          {today.data ? <ChallengeCard key={today.data.day} today={today.data} streak={me.data?.streak ?? 0} onAnswered={() => me.reload()} /> : <Loader />}
        </View>

        <View style={{ marginTop: space.md }}>
          <MenuCard
            icon="school-outline"
            title={t('campus')}
            sub={p.role === 'student' ? (p.universityName ?? t('campusCardBody')) : p.mentor && me.data?.askedToMe ? t('askedToMeSub', { n: me.data.askedToMe }) : t('campusCardBody')}
            badge={p.mentor ? me.data?.askedToMe : undefined}
            onPress={() => router.navigate('/(tabs)/campus')}
          />
        </View>

        {/* Latest SOS, or an invitation to ask the first question */}
        <SectionTitle title={t('latestSos')} action={sos.data?.length ? t('seeAll') : undefined} onAction={() => router.navigate('/(tabs)/sos')} />
        {!sos.data ? (
          <Loader />
        ) : sos.data.length ? (
          sos.data.slice(0, 2).map((q) => <QuestionCard key={q.id} q={q} />)
        ) : (
          <Card>
            <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
              <Ionicons name="help-buoy-outline" size={24} color={colors.accent} />
              <View style={{ flex: 1 }}>
                <Txt v="small" style={{ color: colors.text }}>
                  {t('sosEmptyHome')}
                </Txt>
                <Pressable onPress={() => router.push('/ask')} accessibilityRole="button" style={{ marginTop: space.sm }}>
                  <Txt v="small" color={colors.accent}>
                    {t('askNow')} →
                  </Txt>
                </Pressable>
              </View>
            </Row>
          </Card>
        )}

        {/* Leaderboard, once enough people are on it */}
        {ranked.length >= LEADERS_FROM ? (
          <>
            <SectionTitle title={t('leaderboard')} action={t('seeAll')} onAction={() => router.push('/leaderboard')} />
            <Card>
              {ranked.slice(0, 3).map((r, i) => (
                <Row key={r.handle} gap={space.md} style={[styles.leader, i > 0 && styles.leaderBorder]}>
                  <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 16, width: 22, color: i === 0 ? colors.accent : colors.textMuted }}>{i + 1}</Txt>
                  <Avatar handle={r.handle} discipline={r.discipline} size={30} />
                  <Txt numberOfLines={1} style={{ flex: 1, fontFamily: fonts.sansMedium, fontSize: 14, writingDirection: 'ltr' }}>
                    @{r.handle} {flag(r.country)}
                  </Txt>
                  <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 14 }}>
                    {r.points} <Txt v="small" style={{ fontSize: 11 }}>{t('points')}</Txt>
                  </Txt>
                </Row>
              ))}
            </Card>
          </>
        ) : null}

        {/* Where engineers are, once there are enough of them */}
        {showCounts ? (
          <>
            <SectionTitle title={t('topCountries')} />
            <Card>
              {(planet.data?.countries ?? []).slice(0, 6).map((c, i, arr) => (
                <View key={c.country} style={{ marginBottom: i < arr.length - 1 ? 10 : 0 }}>
                  <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
                    <Txt style={{ fontSize: 13.5 }}>
                      {flag(c.country)} {countryName(c.country, locale)}
                    </Txt>
                    <Txt v="mono" style={{ fontSize: 12 }}>{fmtNum(c.count, 0)}</Txt>
                  </Row>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${(c.count / arr[0].count) * 100}%`, alignSelf: rtl ? 'flex-end' : 'flex-start' }]} />
                  </View>
                </View>
              ))}
            </Card>
          </>
        ) : null}

        {/* Coffee break */}
        <SectionTitle title={t('coffeeBreak')} />
        <Card>
          <Row gap={space.md} style={{ alignItems: 'flex-start' }}>
            <Ionicons name="cafe-outline" size={26} color={colors.accent} />
            <Txt style={{ flex: 1, fontSize: 16, lineHeight: 26 }}>{tr(JOKES[joke])}</Txt>
          </Row>
          <Pressable
            onPress={() => {
              haptic.light();
              setJokePos((j) => j + 1);
            }}
            style={{ marginTop: space.sm, alignSelf: rtl ? 'flex-start' : 'flex-end' }}
            accessibilityRole="button"
          >
            <Txt v="small" color={colors.accent}>
              {t('nextJoke')} →
            </Txt>
          </Pressable>
        </Card>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  demo: { alignSelf: 'center', paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.pill, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line, marginBottom: space.md },
  quick: { height: 88, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, backgroundColor: colors.panel, alignItems: 'center', justifyContent: 'center', padding: 6 },
  leader: { paddingVertical: 9 },
  leaderBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  barTrack: { height: 6, borderRadius: 3, backgroundColor: colors.surfaceRaised, overflow: 'hidden' },
  barFill: { height: 6, borderRadius: 3, backgroundColor: colors.cyan },
}));
