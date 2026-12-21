// Profile photo, recovery key and "restore my account" — shared by the Me tab and onboarding.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Pressable, Share, TextInput, View } from 'react-native';
import { Avatar } from './People';
import { Sheet } from './Sheet';
import { Button, Row, Txt, haptic } from './ui';
import { fonts, radius, space, useColors, makeStyles } from '../theme';
import { useApp } from '../lib/store';
import { primeAvatar } from '../lib/avatars';

/** Your avatar with a camera badge; tap to choose, change or remove your photo. */
export function MyPhoto({ size = 60 }: { size?: number }) {
  const colors = useColors();
  const styles = useStyles();
  const { tr, api, prefs, setProfile } = useApp();
  const p = prefs.profile;
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = async (uri: string | null) => {
    setBusy(true);
    setError(null);
    try {
      const url = await api.setAvatar(uri);
      await setProfile({ avatarUrl: url });
      primeAvatar(p.handle, url);
      haptic.success();
      setOpen(false);
    } catch (e) {
      const m = (e as Error).message;
      setError(
        tr(
          m.includes('suspended')
            ? { en: 'Your account is suspended, so the photo cannot be changed now.', ar: 'حسابك موقوف، لذلك لا يمكن تغيير الصورة الآن.' }
            : { en: 'Could not save the photo. Check your connection and try again.', ar: 'تعذر حفظ الصورة. تحقق من الاتصال وحاول مرة أخرى.' },
        ),
      );
    }
    setBusy(false);
  };

  const pick = async (camera: boolean) => {
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.85, allowsEditing: true, aspect: [1, 1] };
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
    }
    const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled && res.assets[0]) await apply(res.assets[0].uri);
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={tr({ en: 'Profile photo', ar: 'الصورة الشخصية' })}
        hitSlop={6}
      >
        <Avatar handle={p.handle || 'PE'} discipline={p.discipline} size={size} uri={p.avatarUrl ?? null} />
        <View style={[styles.badge, { backgroundColor: colors.accent }]}>
          <Ionicons name="camera" size={12} color={colors.onAccent} />
        </View>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={tr({ en: 'Profile photo', ar: 'الصورة الشخصية' })}>
        <View style={{ alignItems: 'center', marginBottom: space.md }}>
          <Avatar handle={p.handle || 'PE'} discipline={p.discipline} size={110} uri={p.avatarUrl ?? null} />
        </View>
        <Txt v="small" center style={{ marginBottom: space.md }}>
          {tr({
            en: 'Shown on your posts, your engineer card and leaderboards. Use a clear, respectful photo; photos reported by other engineers are removed.',
            ar: 'تظهر على مشاركاتك وكارت المهندس ولوحات المتصدرين. استخدم صورة واضحة ولائقة؛ الصور التي يبلغ عنها المهندسون تُحذف.',
          })}
        </Txt>
        <Button label={tr({ en: 'Choose from photos', ar: 'اختيار من الصور' })} loading={busy} onPress={() => pick(false)} icon={<Ionicons name="images-outline" size={18} color={colors.onAccent} />} />
        <Button label={tr({ en: 'Take a photo', ar: 'التقاط صورة' })} variant="outline" disabled={busy} onPress={() => pick(true)} style={{ marginTop: space.sm }} icon={<Ionicons name="camera-outline" size={18} color={colors.accent} />} />
        {p.avatarUrl ? (
          <Button label={tr({ en: 'Remove photo', ar: 'إزالة الصورة' })} variant="ghost" disabled={busy} onPress={() => apply(null)} style={{ marginTop: space.sm }} />
        ) : null}
        {error ? (
          <Txt v="small" center style={{ marginTop: space.sm, color: colors.bad }}>
            {error}
          </Txt>
        ) : null}
      </Sheet>
    </>
  );
}

/** Me → Account: create a recovery key that brings the account back on a new phone. */
export function RecoveryCard() {
  const colors = useColors();
  const styles = useStyles();
  const { tr, api } = useApp();
  const [has, setHas] = useState<boolean | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (api.mode !== 'live') return;
    api.hasRecoveryKey().then(setHas).catch(() => setHas(false));
  }, [api]);

  if (api.mode !== 'live') return null;

  const create = async () => {
    setBusy(true);
    setError(false);
    try {
      setKey(await api.createRecoveryKey());
      setHas(true);
      haptic.success();
    } catch {
      setError(true);
    }
    setBusy(false);
  };

  return (
    <View>
      <Row gap={10}>
        <Ionicons name="key-outline" size={18} color={colors.cyan} />
        <Txt style={{ flex: 1 }}>{tr({ en: 'Account recovery key', ar: 'مفتاح استرجاع الحساب' })}</Txt>
        {has ? <Ionicons name="checkmark-circle" size={18} color={colors.good} /> : null}
      </Row>
      <Txt v="small" style={{ marginTop: 6 }}>
        {tr(
          has
            ? { en: 'You have a key. Keep it safe; with your username it restores this account on a new phone. Creating a new key cancels the old one.', ar: 'لديك مفتاح. احتفظ به؛ مع اسم المستخدم يعيد حسابك على هاتف جديد. إنشاء مفتاح جديد يلغي القديم.' }
            : { en: 'Your account has no email or password. Create a key now so you can restore your account, posts and reputation if you change or reset your phone.', ar: 'حسابك بدون بريد أو كلمة مرور. أنشئ مفتاحًا الآن لتستطيع استعادة حسابك ومشاركاتك وسمعتك إذا غيّرت هاتفك أو أعدت ضبطه.' },
        )}
      </Txt>
      <Button
        label={tr(has ? { en: 'Create a new key', ar: 'إنشاء مفتاح جديد' } : { en: 'Create my recovery key', ar: 'إنشاء مفتاح الاسترجاع' })}
        variant={has ? 'outline' : 'solid'}
        loading={busy}
        onPress={create}
        style={{ marginTop: space.md }}
      />
      {error ? (
        <Txt v="small" style={{ marginTop: 6, color: colors.bad }}>
          {tr({ en: 'Could not create a key. Check your connection.', ar: 'تعذر إنشاء المفتاح. تحقق من الاتصال.' })}
        </Txt>
      ) : null}
      <Sheet visible={!!key} onClose={() => setKey(null)} title={tr({ en: 'Your recovery key', ar: 'مفتاح الاسترجاع' })}>
        <Txt v="small" center>
          {tr({ en: 'Save it now (screenshot, notes or password manager). It is shown only once.', ar: 'احفظه الآن (لقطة شاشة أو الملاحظات أو مدير كلمات المرور). يظهر مرة واحدة فقط.' })}
        </Txt>
        <View style={styles.keyBox}>
          <Txt selectable style={{ fontFamily: fonts.monoSemi, fontSize: 22, letterSpacing: 1, color: colors.text, textAlign: 'center', writingDirection: 'ltr' }}>
            {key}
          </Txt>
        </View>
        <Row gap={space.sm}>
          <Button
            label={tr(copied ? { en: 'Copied', ar: 'تم النسخ' } : { en: 'Copy', ar: 'نسخ' })}
            variant="outline"
            onPress={async () => {
              await Clipboard.setStringAsync(key ?? '').catch(() => {});
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            style={{ flex: 1 }}
          />
          <Button
            label={tr({ en: 'Share', ar: 'مشاركة' })}
            variant="outline"
            onPress={() => Share.share({ message: `Planet of Engineers recovery key: ${key}` }).catch(() => {})}
            style={{ flex: 1 }}
          />
        </Row>
        <Button label={tr({ en: 'I saved it', ar: 'حفظته' })} onPress={() => setKey(null)} style={{ marginTop: space.md }} />
      </Sheet>
    </View>
  );
}

/** Onboarding: bring an existing account to this phone with username + recovery key. */
export function RestoreSheet({ visible, onClose, onRestored, replacing }: { visible: boolean; onClose: () => void; onRestored: () => void; replacing?: string }) {
  const colors = useColors();
  const styles = useStyles();
  const { tr, api, adoptProfile } = useApp();
  const [handle, setHandle] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const go = async () => {
    setBusy(true);
    setError(null);
    const r = await api.claimAccount(handle.replace(/^@/, ''), key);
    setBusy(false);
    if (r.ok) {
      haptic.success();
      adoptProfile(r.profile);
      onRestored();
      return;
    }
    setError(
      tr(
        r.reason === 'locked'
          ? { en: 'Too many attempts for this username. Try again tomorrow.', ar: 'محاولات كثيرة لهذا الاسم. حاول غدًا.' }
          : r.reason === 'invalid'
            ? { en: 'Username or key is not right.', ar: 'اسم المستخدم أو المفتاح غير صحيح.' }
            : { en: 'No connection. Try again.', ar: 'لا يوجد اتصال. حاول مرة أخرى.' },
      ),
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={tr({ en: 'Restore my account', ar: 'استرجاع حسابي' })}>
      <Txt v="small" center style={{ marginBottom: space.md }}>
        {tr({ en: 'Enter your username and the recovery key you saved from Me → Account.', ar: 'أدخل اسم المستخدم ومفتاح الاسترجاع الذي حفظته من أنا ← الحساب.' })}
      </Txt>
      {replacing ? (
        <Txt v="small" center style={{ marginBottom: space.md, color: colors.warn }}>
          {tr({
            en: `The account on this phone (@${replacing}) will be replaced. To keep it, save its recovery key first (Me → Account).`,
            ar: `سيُستبدل الحساب الموجود على هذا الهاتف (@${replacing}). للاحتفاظ به احفظ مفتاح استرجاعه أولًا (أنا ← الحساب).`,
          })}
        </Txt>
      ) : null}
      <Row style={styles.input} gap={4}>
        <Txt v="mono" style={{ color: colors.accent, fontSize: 16 }}>@</Txt>
        <TextInput
          value={handle}
          onChangeText={(v) => setHandle(v.replace(/\s/g, ''))}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="eng_ahmed"
          placeholderTextColor={colors.textFaint}
          style={styles.text}
          accessibilityLabel={tr({ en: 'Username', ar: 'اسم المستخدم' })}
        />
      </Row>
      <View style={[styles.input, { marginTop: space.sm }]}>
        <TextInput
          value={key}
          onChangeText={(v) => setKey(v.toUpperCase())}
          autoCapitalize="characters"
          autoCorrect={false}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          placeholderTextColor={colors.textFaint}
          style={[styles.text, { fontFamily: fonts.mono, letterSpacing: 1 }]}
          accessibilityLabel={tr({ en: 'Recovery key', ar: 'مفتاح الاسترجاع' })}
        />
      </View>
      {error ? (
        <Txt v="small" center style={{ marginTop: space.sm, color: colors.bad }}>
          {error}
        </Txt>
      ) : null}
      <Button
        label={tr({ en: 'Restore', ar: 'استرجاع' })}
        loading={busy}
        disabled={handle.length < 3 || key.replace(/[^A-Za-z0-9]/g, '').length !== 16}
        onPress={go}
        style={{ marginTop: space.md }}
      />
    </Sheet>
  );
}

const useStyles = makeStyles((colors) => ({
  badge: { position: 'absolute', right: -4, bottom: -4, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: colors.surface },
  keyBox: { marginVertical: space.md, padding: space.md, borderRadius: radius.md, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentTint },
  input: { borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, paddingHorizontal: space.md, backgroundColor: colors.field, minHeight: 48, justifyContent: 'center' },
  text: { flex: 1, color: colors.text, fontFamily: fonts.sans, fontSize: 16, paddingVertical: 12 },
}));

const SEEN_KEY = 'poe.firstSeen.v1';
const LATER_KEY = 'poe.keyReminderLater.v1';
const DAY = 86400000;

/**
 * Planet screen: a gentle reminder to save a recovery key. Shown two days after first use, or as soon as the
 * user has some reputation to lose, until they create a key. "Later" hides it for a week.
 */
export function KeyReminder({ reputation }: { reputation: number }) {
  const colors = useColors();
  const { tr, api } = useApp();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (api.mode !== 'live') return;
    let alive = true;
    (async () => {
      const now = Date.now();
      let seen = Number(await AsyncStorage.getItem(SEEN_KEY).catch(() => null));
      if (!seen) {
        seen = now;
        AsyncStorage.setItem(SEEN_KEY, String(now)).catch(() => {});
      }
      const later = Number(await AsyncStorage.getItem(LATER_KEY).catch(() => null)) || 0;
      if (now - later < 7 * DAY) return;
      if (now - seen < 2 * DAY && reputation < 10) return;
      const has = await api.hasRecoveryKey().catch(() => true);
      if (alive && !has) setShow(true);
    })();
    return () => {
      alive = false;
    };
  }, [api, reputation]);

  if (!show) return null;
  return (
    <View style={{ marginTop: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.accentLine, backgroundColor: colors.accentTint }}>
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        <Ionicons name="key-outline" size={20} color={colors.accent} />
        <View style={{ flex: 1 }}>
          <Txt style={{ fontFamily: fonts.sansSemi }}>{tr({ en: 'Never lose your account', ar: 'لا تفقد حسابك أبدًا' })}</Txt>
          <Txt v="small" style={{ marginTop: 4 }}>
            {tr({
              en: 'Your account has no email or password. Save a recovery key so you can bring your posts and reputation to a new phone.',
              ar: 'حسابك بدون بريد أو كلمة مرور. احفظ مفتاح الاسترجاع لتنقل مشاركاتك وسمعتك إلى هاتف جديد.',
            })}
          </Txt>
          <Row gap={16} style={{ marginTop: 10 }}>
            <Pressable
              onPress={() => {
                haptic.select();
                router.navigate('/(tabs)/me');
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Txt style={{ color: colors.accent, fontFamily: fonts.sansSemi }}>{tr({ en: 'Save my key', ar: 'احفظ مفتاحي' })}</Txt>
            </Pressable>
            <Pressable
              onPress={() => {
                AsyncStorage.setItem(LATER_KEY, String(Date.now())).catch(() => {});
                setShow(false);
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Txt v="small">{tr({ en: 'Later', ar: 'لاحقًا' })}</Txt>
            </Pressable>
          </Row>
        </View>
      </Row>
    </View>
  );
}
