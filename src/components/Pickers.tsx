import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Sheet } from './Sheet';
import { Row, Txt, haptic } from './ui';
import { fonts, radius, space, useColors, makeStyles } from '../theme';
import { useApp } from '../lib/store';
import { FEATURED_COUNT, countryName, flag, searchCountries } from '../lib/countries';

/** A tappable field that shows the current value and opens a picker. */
export function SelectField({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  const colors = useColors();
  const styles = useStyles();
  const { rtl } = useApp();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.field}>
      <Row style={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt v="label" numberOfLines={1} style={{ marginBottom: 2 }}>
            {label}
          </Txt>
          {/* two lines so a long country name (Saudi Arabia, Bosnia and Herzegovina…) is shown in full */}
          <Txt numberOfLines={2}>{value}</Txt>
        </View>
        <Ionicons name="chevron-down" size={18} color={colors.textMuted} style={rtl ? { transform: [{ scaleX: -1 }] } : undefined} />
      </Row>
    </Pressable>
  );
}

/** Searchable country list in a bottom sheet. */
export function CountrySheet({ visible, onClose, onPick, selected }: { visible: boolean; onClose: () => void; onPick: (code: string) => void; selected: string }) {
  const colors = useColors();
  const styles = useStyles();
  const { t, locale, rtl } = useApp();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const found = searchCountries(q);
    if (q.trim()) return found;
    // Arab countries first, then the rest A–Z in the user's language, "Other" last.
    const head = found.slice(0, FEATURED_COUNT);
    const other = found[found.length - 1];
    const rest = found.slice(FEATURED_COUNT, -1).sort((a, b) => countryName(a.code, locale).localeCompare(countryName(b.code, locale), locale));
    return [...head, ...rest, other];
  }, [q, locale]);
  return (
    <Sheet visible={visible} onClose={onClose} title={t('country')}>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder={locale === 'ar' ? '🔍 ابحث عن دولتك' : '🔍 Search your country'}
        placeholderTextColor={colors.textFaint}
        style={[styles.search, { textAlign: rtl ? 'right' : 'left', fontFamily: rtl ? fonts.arabic : fonts.sans }]}
        autoCorrect={false}
      />
      <View style={{ maxHeight: 420 }}>
        <SheetList
          items={list.map((c) => ({ key: c.code, label: `${flag(c.code)}  ${countryName(c.code, locale)}`, active: c.code === selected }))}
          onPick={(k) => {
            onPick(k);
            setQ('');
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}

/** Simple option list for sheets. */
export function SheetList({ items, onPick }: { items: { key: string; label: string; active?: boolean }[]; onPick: (key: string) => void }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View>
      {items.map((it) => (
        <Pressable
          key={it.key}
          onPress={() => {
            haptic.select();
            onPick(it.key);
          }}
          style={styles.row}
          accessibilityRole="button"
          accessibilityState={{ selected: !!it.active }}
        >
          <Row style={{ justifyContent: 'space-between' }}>
            <Txt style={it.active ? { color: colors.accent } : undefined}>{it.label}</Txt>
            {it.active ? <Ionicons name="checkmark" size={18} color={colors.accent} /> : null}
          </Row>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  field: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: 10, backgroundColor: colors.field },
  search: { height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, color: colors.text, paddingHorizontal: space.md, marginBottom: space.sm },
  row: { paddingVertical: 13, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line },
}));
