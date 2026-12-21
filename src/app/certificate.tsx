// A shareable "practice certificate" after a good mock exam (70% or more). Clearly marked as practice in the app,
// not an official qualification.
import { Ionicons } from '@expo/vector-icons';
import * as Sharing from 'expo-sharing';
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Platform, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { BackHeader } from '../components/BackHeader';
import { PlanetMark } from '../components/PlanetMark';
import { BlueprintGrid, Button, Screen, Txt, haptic } from '../components/ui';
import { fonts, radius, space, useColors } from '../theme';
import { useApp } from '../lib/store';
import { track } from '../lib/analytics';
import { SITE } from '../lib/links';

export default function CertificateScreen() {
  const colors = useColors();
  const { tr, prefs, disc, locale } = useApp();
  const q = useLocalSearchParams<{ pct?: string; c?: string; n?: string }>();
  const pct = Math.max(0, Math.min(100, Number(q.pct) || 0));
  const correct = Number(q.c) || 0;
  const total = Number(q.n) || 0;
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [busy, setBusy] = useState(false);
  const p = prefs.profile;
  const date = new Date().toLocaleDateString(locale === 'ar' ? 'ar' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const title = tr({ en: 'Practice certificate', ar: 'شهادة تدريب' });

  const share = async () => {
    if (!ref.current) return;
    setBusy(true);
    try {
      const uri = await captureRef(ref as unknown as Parameters<typeof captureRef>[0], { format: 'png', quality: 1, result: 'tmpfile' });
      track('share', 'certificate');
      haptic.success();
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: title });
    } catch {
      haptic.error();
    }
    setBusy(false);
  };

  return (
    <Screen>
      <BackHeader title={title} />
      <View ref={ref} collapsable={false} style={{ borderRadius: radius.xl, padding: space.lg, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.accent, overflow: 'hidden', alignItems: 'center' }}>
        <BlueprintGrid />
        <PlanetMark size={56} />
        <Txt style={{ fontFamily: fonts.monoSemi, fontSize: 11, letterSpacing: 2, color: colors.cyan, marginTop: space.sm }}>PLANET OF ENGINEERS</Txt>
        <Txt v="heading" center style={{ marginTop: space.md }}>{title}</Txt>
        <Txt v="small" center style={{ marginTop: space.sm }}>{tr({ en: 'This is to certify that', ar: 'نشهد بأن' })}</Txt>
        <Txt center style={{ fontFamily: fonts.sansBold, fontSize: 22, color: colors.text, marginTop: 4, writingDirection: 'ltr' }} numberOfLines={1} adjustsFontSizeToFit>
          @{p.handle}
        </Txt>
        <Txt v="small" center color={colors.accent}>{disc(p.discipline)}</Txt>
        <Txt v="small" center style={{ marginTop: space.md }}>
          {tr({ en: 'passed an engineering mock exam with', ar: 'اجتاز اختبارًا هندسيًا تجريبيًا بنتيجة' })}
        </Txt>
        <Txt v="number" color={colors.good} style={{ marginTop: 4 }}>{pct}%</Txt>
        <Txt v="mono" center style={{ fontSize: 12 }}>
          {correct}/{total} · {date}
        </Txt>
        <Txt v="small" center style={{ marginTop: space.md, fontSize: 11, color: colors.textFaint }}>
          {tr({ en: 'Practice result in the app, not an official qualification', ar: 'نتيجة تدريبية داخل التطبيق وليست شهادة رسمية' })}
        </Txt>
        <Txt v="mono" center style={{ fontSize: 10.5, color: colors.textMuted, marginTop: 4 }}>{SITE.replace('https://', '')}</Txt>
      </View>
      {Platform.OS !== 'web' ? (
        <Button label={tr({ en: 'Share', ar: 'مشاركة' })} icon={<Ionicons name="share-outline" size={18} color={colors.onAccent} />} onPress={share} loading={busy} style={{ marginTop: space.lg }} />
      ) : null}
    </Screen>
  );
}
