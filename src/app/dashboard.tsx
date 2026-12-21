// App progress (owner only, Me → App progress): is the app growing? Totals from the database, no personal data.
// Pull down to refresh. The numbers compare this week with last week so progress is visible at a glance.
import { Ionicons } from '@expo/vector-icons';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackHeader } from '../components/BackHeader';
import { BlueprintGrid, Card, Loader, Row, SectionTitle, Txt } from '../components/ui';
import { column, fonts, radius, space, useColors, makeStyles } from '../theme';
import { useApp, useLoad } from '../lib/store';
import { fmtNum } from '../lib/format';
import { countryName, flag } from '../lib/countries';
import { findTool } from '../tools/defs';
import { trend } from '../lib/growth';

function Arrow({ now, before }: { now: number; before: number }) {
  const colors = useColors();
  const { t } = useApp();
  const tr0 = trend(now, before);
  const color = tr0.dir === 'up' ? colors.good : tr0.dir === 'down' ? colors.bad : colors.textMuted;
  return (
    <Row gap={4}>
      <Ionicons name={tr0.dir === 'up' ? 'trending-up' : tr0.dir === 'down' ? 'trending-down' : 'remove'} size={16} color={color} />
      <Txt v="small" style={{ fontSize: 12, color }}>
        {tr0.pct === null ? t('dashNew') : `${tr0.pct > 0 ? '+' : ''}${tr0.pct}%`} {t('dashVsLastWeek')}
      </Txt>
    </Row>
  );
}

function Tile({ icon, value, label }: { icon: keyof typeof Ionicons.glyphMap; value: number; label: string }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.tile}>
      <Ionicons name={icon} size={18} color={colors.accent} />
      <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 20, marginTop: 6 }}>{fmtNum(value, 0)}</Txt>
      <Txt v="small" numberOfLines={2} style={{ fontSize: 11.5 }}>
        {label}
      </Txt>
    </View>
  );
}

/** Daily bars, oldest first (mirrored in Arabic). */
function Bars({ values, color }: { values: number[]; color: string }) {
  const styles = useStyles();
  const { rtl } = useApp();
  const max = Math.max(1, ...values);
  return (
    <View style={[styles.bars, { flexDirection: rtl ? 'row-reverse' : 'row' }]}>
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, height: `${Math.max(3, (v / max) * 100)}%`, backgroundColor: color, opacity: i === values.length - 1 ? 1 : 0.7, borderRadius: 2 }} />
      ))}
    </View>
  );
}

export default function Dashboard() {
  const colors = useColors();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { t, tr, locale, rtl } = useApp();
  const dash = useLoad((a) => a.ownerDashboard());
  const d = dash.data;

  return (
    <View style={styles.fill}>
      <BlueprintGrid />
      <ScrollView
        contentContainerStyle={[{ paddingTop: insets.top + space.md, paddingBottom: insets.bottom + 60, paddingHorizontal: space.md + 4 }, column]}
        refreshControl={<RefreshControl tintColor={colors.accent} refreshing={dash.loading && !!d} onRefresh={() => dash.reload()} />}
      >
        <BackHeader title={t('dashTitle')} />
        {!d ? (
          dash.loading ? (
            <Loader />
          ) : (
            <Card>
              <Txt v="small">{t('dashUnavailable')}</Txt>
            </Card>
          )
        ) : (
          <>
            {/* The one number: total engineers, and this week vs last week */}
            <Card accent style={{ alignItems: 'center', paddingVertical: space.lg }}>
              <Txt v="label">{t('dashTotal')}</Txt>
              <Txt v="number" color={colors.accent} style={{ marginTop: 4 }}>
                {fmtNum(d.users_total, 0)}
              </Txt>
              <Txt style={{ marginTop: 4 }}>{t('dashNewWeek', { n: d.users_7d, today: d.users_today })}</Txt>
              <View style={{ marginTop: 6 }}>
                <Arrow now={d.users_7d} before={d.users_prev_7d} />
              </View>
            </Card>

            <SectionTitle title={t('dashNewPerDay')} />
            <Card>
              <Bars values={d.daily.map((x) => x.new)} color={colors.accent} />
              <Txt v="small" center style={{ fontSize: 11, marginTop: 6 }}>
                {t('dashLast30', { n: d.users_30d })}
              </Txt>
            </Card>

            <SectionTitle title={t('dashActive')} />
            <Card>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <View>
                  <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 22 }}>{fmtNum(d.active_today, 0)}</Txt>
                  <Txt v="small" style={{ fontSize: 11.5 }}>
                    {t('dashActiveToday')}
                  </Txt>
                </View>
                <View style={{ alignItems: rtl ? 'flex-start' : 'flex-end' }}>
                  <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 16 }}>{fmtNum(d.active_7d_avg, 1)}</Txt>
                  <Txt v="small" style={{ fontSize: 11.5 }}>
                    {t('dashActiveAvg')}
                  </Txt>
                  <Arrow now={d.active_7d_avg} before={d.active_prev_7d_avg} />
                </View>
              </Row>
              <View style={{ marginTop: space.md }}>
                <Bars values={d.daily.map((x) => x.active)} color={colors.cyan} />
              </View>
            </Card>

            <SectionTitle title={t('dashThisWeek')} />
            <View style={styles.grid}>
              <Tile icon="construct-outline" value={d.tools_7d} label={t('dashTools')} />
              <Tile icon="document-text-outline" value={d.pdf_7d} label={t('dashPdf')} />
              <Tile icon="share-social-outline" value={d.shares_7d} label={t('dashShares')} />
              <Tile icon="ribbon-outline" value={d.exams_7d} label={t('dashExams')} />
              <Tile icon="help-buoy-outline" value={d.questions_7d} label={t('dashQuestions')} />
              <Tile icon="chatbubbles-outline" value={d.answers_7d} label={t('dashAnswers')} />
              <Tile icon="flash-outline" value={d.challenge_7d} label={t('dashChallenge')} />
              <Tile icon="compass-outline" value={d.salaries_total} label={t('dashSalaries')} />
            </View>

            <SectionTitle title={t('dashTopTools')} />
            <Card>
              {d.top_tools.length ? (
                d.top_tools.map((x, i) => (
                  <Row key={x.k} style={[styles.line, i > 0 && styles.lineBorder, { justifyContent: 'space-between' }]}>
                    <Txt style={{ flex: 1, fontSize: 14 }}>{findTool(x.k) ? tr(findTool(x.k)!.title) : x.k}</Txt>
                    <Txt v="mono" style={{ fontSize: 13 }}>
                      {fmtNum(x.n, 0)}
                    </Txt>
                  </Row>
                ))
              ) : (
                <Txt v="small">{t('dashNoData')}</Txt>
              )}
            </Card>

            <SectionTitle title={t('dashWhere')} />
            <Card>
              {d.top_countries.map((x, i) => (
                <Row key={x.k} style={[styles.line, i > 0 && styles.lineBorder, { justifyContent: 'space-between' }]}>
                  <Txt style={{ flex: 1, fontSize: 14 }}>
                    {flag(x.k)} {countryName(x.k, locale)}
                  </Txt>
                  <Txt v="mono" style={{ fontSize: 13 }}>
                    {fmtNum(x.n, 0)}
                  </Txt>
                </Row>
              ))}
              <Txt v="small" style={{ fontSize: 11.5, marginTop: space.sm }}>
                {t('dashCountries', { n: d.countries, s: d.students })}
              </Txt>
              {d.platforms.length ? (
                <Txt v="small" style={{ fontSize: 11.5, marginTop: 4 }}>
                  {d.platforms.map((x) => `${x.k === 'ios' ? 'iPhone' : x.k === 'android' ? 'Android' : 'Web'} ${Math.round((x.n / d.platforms.reduce((a, y) => a + y.n, 0)) * 100)}%`).join(' · ')}
                </Txt>
              ) : null}
            </Card>

            <Txt v="small" center style={{ marginTop: space.md, fontSize: 11 }}>
              {t('dashNote')}
            </Txt>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, backgroundColor: colors.bg },
  bars: { height: 70, alignItems: 'flex-end', gap: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: { flexBasis: '47%', flexGrow: 1, padding: space.md, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.lineStrong, backgroundColor: colors.panel },
  line: { paddingVertical: 9 },
  lineBorder: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
}));
