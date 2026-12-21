// Invite friends (1.4): share a ready message with your username and the app link, see how many joined through
// you, and (for new accounts) say who invited you.
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';
import { BackHeader } from '../components/BackHeader';
import { Field } from '../components/Campus';
import { Button, Card, Row, Screen, SectionTitle, Txt, haptic } from '../components/ui';
import { space, useColors } from '../theme';
import { useApp } from '../lib/store';
import { useBadges } from '../lib/useBadges';
import { BADGES } from '../lib/badges';
import { inviteLink } from '../lib/links';
import { shareText, whatsappText } from '../lib/shareText';
import type { InviteClaim } from '../data/api';

const CLAIM_MSG: Record<Exclude<InviteClaim, 'ok'>, { en: string; ar: string }> = {
  already: { en: 'You already said who invited you.', ar: 'سبق أن أدخلت من دعاك.' },
  not_found: { en: 'No engineer with this username.', ar: 'لا يوجد مهندس بهذا الاسم.' },
  self: { en: 'That is your own username.', ar: 'هذا اسم المستخدم الخاص بك.' },
  too_old: { en: 'This is only for accounts in their first 30 days.', ar: 'هذا متاح فقط للحسابات في أول 30 يومًا.' },
  no_profile: { en: 'Finish your profile first.', ar: 'أكمل ملفك أولًا.' },
  unavailable: { en: 'Not available yet. Try again later.', ar: 'غير متاح حاليًا. حاول لاحقًا.' },
};

export default function InviteScreen() {
  const colors = useColors();
  const { tr, prefs, locale, api } = useApp();
  const handle = prefs.profile.handle;
  const b = useBadges();
  const inv = b.data?.invites ?? null;
  const count = inv?.count ?? 0;
  const [who, setWho] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const link = inviteLink(handle);
  const message =
    locale === 'ar'
      ? `انضم إليّ في كوكب المهندسين 🌍\nأدوات هندسية مجانية، تقارير PDF، اختبارات تجريبية، ومجتمع مهندسين من كل الدول.\nبعد التثبيت اكتب اسمي @${handle} في "من دعاك؟" داخل صفحة أنا.\n${link}`
      : `Join me on Planet of Engineers 🌍\nFree engineering calculators, PDF reports, mock exams and engineers from every country.\nAfter installing, enter my username @${handle} under "Who invited you?" in the Me tab.\n${link}`;

  const claim = async () => {
    if (!who.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await api.claimInvite(who);
      if (r === 'ok') {
        haptic.success();
        setMsg({ ok: true, text: tr({ en: 'Thanks! Your friend gets the credit.', ar: 'شكرًا! تم احتسابك لصديقك.' }) });
        b.reload();
      } else {
        haptic.error();
        setMsg({ ok: false, text: tr(CLAIM_MSG[r]) });
      }
    } catch {
      haptic.error();
      setMsg({ ok: false, text: tr(CLAIM_MSG.unavailable) });
    }
    setBusy(false);
  };

  return (
    <Screen>
      <BackHeader title={tr({ en: 'Invite friends', ar: 'ادعُ أصدقاءك' })} />
      <Card accent style={{ alignItems: 'center', paddingVertical: space.lg }}>
        <Ionicons name="people" size={30} color={colors.accent} />
        <Txt v="number" style={{ marginTop: space.sm }}>{count}</Txt>
        <Txt v="small" center>{tr({ en: 'engineers joined through you', ar: 'مهندسين انضموا عن طريقك' })}</Txt>
      </Card>

      <Txt v="small" style={{ marginTop: space.md }}>
        {tr({
          en: 'Send the message to colleagues and classmates. When they install the app and enter your username, it counts for you.',
          ar: 'أرسل الرسالة لزملائك. عندما يثبّتون التطبيق ويكتبون اسم المستخدم الخاص بك، يُحتسب لك.',
        })}
      </Txt>
      <Button label="WhatsApp" icon={<Ionicons name="logo-whatsapp" size={18} color={colors.onAccent} />} onPress={() => whatsappText(message, 'invite')} style={{ marginTop: space.md }} />
      <Button label={tr({ en: 'Share invite', ar: 'مشاركة الدعوة' })} variant="outline" icon={<Ionicons name="share-outline" size={18} color={colors.accent} />} onPress={() => shareText(message, 'invite')} style={{ marginTop: space.sm }} />

      <SectionTitle title={tr({ en: 'Invite badges', ar: 'أوسمة الدعوة' })} />
      <Card>
        {BADGES.filter((x) => x.id.startsWith('invite')).map((x, k) => {
          const done = count >= x.goal;
          return (
            <Row key={x.id} gap={space.sm} style={{ paddingVertical: 8, borderTopWidth: k ? 1 : 0, borderColor: colors.line }}>
              <Ionicons name={x.icon as never} size={20} color={done ? colors.accent : colors.textFaint} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 14.5 }}>{tr(x.title)}</Txt>
                <Txt v="small" style={{ fontSize: 12 }}>{tr(x.how)}</Txt>
              </View>
              <Txt v="mono" style={{ fontSize: 12, color: done ? colors.good : colors.textMuted }}>
                {Math.min(count, x.goal)}/{x.goal}
              </Txt>
            </Row>
          );
        })}
      </Card>

      {inv?.invited_by ? (
        <Txt v="small" center style={{ marginTop: space.lg }}>
          {tr({ en: 'You were invited by', ar: 'دعاك' })} <Txt v="small" style={{ color: colors.accent, writingDirection: 'ltr' }}>@{inv.invited_by}</Txt>
        </Txt>
      ) : inv?.can_claim ? (
        <>
          <SectionTitle title={tr({ en: 'Who invited you?', ar: 'من دعاك؟' })} />
          <Card>
            <Field label={tr({ en: 'Their username', ar: 'اسم المستخدم' })} value={who} onChangeText={setWho} placeholder="@username" maxLength={21} ltr />
            <Button label={tr({ en: 'Confirm', ar: 'تأكيد' })} onPress={claim} loading={busy} disabled={!who.trim()} style={{ marginTop: space.md }} />
            {msg ? (
              <Txt v="small" center color={msg.ok ? colors.good : colors.bad} style={{ marginTop: space.sm }}>
                {msg.text}
              </Txt>
            ) : null}
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
