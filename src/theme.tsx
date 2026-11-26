import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Platform, StyleSheet, useColorScheme } from 'react-native';

export type ThemeName = 'dark' | 'light' | 'emerald';
export type ThemeMode = ThemeName | 'system';

// Blueprint, two ways. Dark: deep navy paper, faint drafting grid, safety-orange accent, cyan linework.
// Light: ivory paper, emerald ink and linework, a deep antique gold that stays readable on ivory.
// Emerald: deep night-green paper with antique-gold accent and sage linework (the Bil-Ghayb palette).
// Colours used with an alpha suffix (`${c}66`) must stay 6-digit hex.
const dark = {
  bg: '#07111F',
  bgDeep: '#040B15',
  surface: '#0C1A2C',
  surfaceRaised: '#11233A',
  line: 'rgba(120,170,230,0.14)',
  lineStrong: 'rgba(120,170,230,0.30)',
  grid: 'rgba(120,170,230,0.055)',
  gridMajor: 'rgba(120,170,230,0.10)',
  accent: '#FF7A1A',
  accentDeep: '#E25E00',
  accentSoft: 'rgba(255,122,26,0.14)',
  accentTint: 'rgba(255,122,26,0.10)',
  accentLine: 'rgba(255,122,26,0.55)',
  /** Text and icons placed on the accent colour. */
  onAccent: '#040B15',
  cyan: '#5CC8FF',
  cyanSoft: 'rgba(92,200,255,0.12)',
  cyanRange: 'rgba(92,200,255,0.45)',
  text: '#E6EDF6',
  textMuted: '#93A4BA',
  textFaint: '#5D6F86',
  good: '#4ADE80',
  goodSoft: 'rgba(74,222,128,0.10)',
  goodLine: 'rgba(74,222,128,0.6)',
  warn: '#FBBF24',
  bad: '#F87171',
  badSoft: 'rgba(248,113,113,0.10)',
  overlay: 'rgba(2,6,12,0.72)',
  white: '#FFFFFF',
  /** Input and chip backgrounds. */
  field: 'rgba(255,255,255,0.025)',
  zebra: 'rgba(255,255,255,0.025)',
  /** Card backgrounds over the grid. */
  panel: 'rgba(12,26,44,0.92)',
  panelAccent: 'rgba(30,22,18,0.6)',
  display: 'rgba(4,11,21,0.92)',
  tabBar: 'rgba(11,24,40,0.97)',
  tabBarSolid: '#0B1828',
};
export type Palette = { [K in keyof typeof dark]: string };

const light: Palette = {
  bg: '#F7F3EA',
  bgDeep: '#ECE5D6',
  surface: '#FFFDF8',
  surfaceRaised: '#F1EBDD',
  line: 'rgba(31,74,60,0.14)',
  lineStrong: 'rgba(31,74,60,0.28)',
  grid: 'rgba(31,107,79,0.06)',
  gridMajor: 'rgba(31,107,79,0.11)',
  accent: '#8A6A2C',
  accentDeep: '#6F5420',
  accentSoft: 'rgba(138,106,44,0.13)',
  accentTint: 'rgba(138,106,44,0.07)',
  accentLine: 'rgba(138,106,44,0.55)',
  onAccent: '#FFFFFF',
  cyan: '#1F6B4F',
  cyanSoft: 'rgba(31,107,79,0.10)',
  cyanRange: 'rgba(31,107,79,0.35)',
  text: '#10241C',
  textMuted: '#4A5E54',
  textFaint: '#6B7D72',
  good: '#15803D',
  goodSoft: 'rgba(21,128,61,0.10)',
  goodLine: 'rgba(21,128,61,0.55)',
  warn: '#B45309',
  bad: '#B42318',
  badSoft: 'rgba(180,35,24,0.08)',
  overlay: 'rgba(8,24,18,0.45)',
  white: '#FFFFFF',
  field: '#FFFDF8',
  zebra: 'rgba(31,74,60,0.035)',
  panel: 'rgba(255,253,248,0.95)',
  panelAccent: '#FBF4E4',
  display: '#FFFDF8',
  tabBar: 'rgba(255,253,248,0.97)',
  tabBarSolid: '#FFFDF8',
};

const emerald: Palette = {
  bg: '#08130F',
  bgDeep: '#050C0A',
  surface: '#0F201A',
  surfaceRaised: '#152B23',
  line: 'rgba(214,186,124,0.16)',
  lineStrong: 'rgba(214,186,124,0.34)',
  grid: 'rgba(214,186,124,0.045)',
  gridMajor: 'rgba(214,186,124,0.085)',
  accent: '#D6BA7C',
  accentDeep: '#A8884A',
  accentSoft: 'rgba(214,186,124,0.16)',
  accentTint: 'rgba(214,186,124,0.10)',
  accentLine: 'rgba(214,186,124,0.55)',
  onAccent: '#050C0A',
  cyan: '#9CC9A4',
  cyanSoft: 'rgba(156,201,164,0.12)',
  cyanRange: 'rgba(156,201,164,0.45)',
  text: '#EDE6D6',
  textMuted: '#A4B0A6',
  textFaint: '#76877C',
  good: '#6FD08C',
  goodSoft: 'rgba(111,208,140,0.10)',
  goodLine: 'rgba(111,208,140,0.6)',
  warn: '#F2A65A',
  bad: '#E08A78',
  badSoft: 'rgba(224,138,120,0.10)',
  overlay: 'rgba(3,8,6,0.72)',
  white: '#FFFFFF',
  field: 'rgba(255,255,255,0.025)',
  zebra: 'rgba(255,255,255,0.025)',
  panel: 'rgba(15,32,26,0.92)',
  panelAccent: 'rgba(40,34,20,0.6)',
  display: 'rgba(5,12,10,0.92)',
  tabBar: 'rgba(13,28,22,0.97)',
  tabBarSolid: '#0D1C16',
};

export const PALETTES: Record<ThemeName, Palette> = { dark, light, emerald };

type ThemeValue = { name: ThemeName; colors: Palette };
const ThemeContext = createContext<ThemeValue>({ name: 'emerald', colors: emerald });

/** Resolves the user's choice (dark, light, emerald or follow the phone) and provides the palette. */
export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: ReactNode }) {
  const system = useColorScheme();
  const name: ThemeName = mode === 'system' ? (system === 'light' ? 'light' : 'emerald') : mode;
  const value = useMemo(() => ({ name, colors: PALETTES[name] }), [name]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
export const useColors = () => useContext(ThemeContext).colors;

/** Style sheets that follow the theme. Built once per theme and cached. */
type StylesIn = Parameters<typeof StyleSheet.create>[0];
export function makeStyles<T extends StylesIn>(build: (colors: Palette) => T & StylesIn) {
  const cache: Partial<Record<ThemeName, Readonly<T>>> = {};
  return function useStyles(): Readonly<T> {
    const { name, colors } = useContext(ThemeContext);
    return (cache[name] ??= StyleSheet.create(build(colors)));
  };
}

export const fonts = {
  sans: 'IBMPlexSans_400Regular',
  sansMedium: 'IBMPlexSans_500Medium',
  sansSemi: 'IBMPlexSans_600SemiBold',
  sansBold: 'IBMPlexSans_700Bold',
  mono: 'IBMPlexMono_500Medium',
  monoSemi: 'IBMPlexMono_600SemiBold',
  arabic: 'IBMPlexSansArabic_400Regular',
  arabicMedium: 'IBMPlexSansArabic_500Medium',
  arabicBold: 'IBMPlexSansArabic_700Bold',
} as const;

/** Content never gets wider than this, so it reads well on iPad. */
export const CONTENT_MAX = 640;
export const column = { width: '100%', maxWidth: CONTENT_MAX, alignSelf: 'center' } as const;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

const darkShadow = Platform.select({
  ios: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
  android: { elevation: 6 },
  default: {},
});
const shadows = {
  emerald: darkShadow,
  dark: Platform.select({
    ios: { shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 8 } },
    android: { elevation: 6 },
    default: {},
  }),
  light: Platform.select({
    ios: { shadowColor: '#10241C', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
    android: { elevation: 4 },
    default: { boxShadow: '0 6px 20px rgba(16,36,28,0.10)' },
  }),
};
export const useShadow = () => shadows[useContext(ThemeContext).name];
