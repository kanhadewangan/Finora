import type { TextStyle } from 'react-native';

import type { Category } from './types';

// §1 Design tokens. Components read colours from here (via useTheme), never raw hex.
// "Night & Blue": a near-black ground lit by one electric-blue glow (see Glow), glass cards with
// hairline borders, and blue as the one brand colour. `night`/`onNight*` and `brand*` are the
// same in both themes (hero cards, splash, mascot, tab bar).
const shared = {
  brand: '#3D72F5',
  brandHi: '#86A6FF',
  brandDeep: '#2350D6',
  onBrand: '#FFFFFF',
  // Glow stops: pale core to deep navy.
  glow: '#D4DFFF',
  navy: '#0E1D5C',
  night: '#05060A',
  onNight: '#F4F6FB',
  onNightSoft: 'rgba(244,246,251,0.64)',
  onNightFaint: 'rgba(244,246,251,0.12)',
  // Penny's brows and mouth lines.
  ink: '#081029',
  // Penny's tongue and the lit tip of her red leaf: coral, as pink beside ink reads violet.
  coral: '#FF8A7A',
  white: '#FFFFFF',
  black: '#000000',
};

const dark = {
  ...shared,
  bg: '#05060A',
  bg2: '#101218',
  bg3: '#181B23',
  fill: '#232733',
  fill2: '#181B23',
  field: '#101218',
  border: 'rgba(244,246,251,0.09)',
  label: '#F4F6FB',
  label2: '#8C92A4',
  chevron: '#4E5466',
  separator: 'rgba(244,246,251,0.08)',
  tint: '#5B8CFF',
  tintSoft: 'rgba(91,140,255,0.16)',
  red: '#FF5D5D',
  orange: '#FFAE42',
  blue: '#5AB0FF',
  cyan: '#5FD9E8',
  pink: '#FF8FB1',
  gray: '#8A90A2',
  yellow: '#FFD84D',
  segBg: '#101218',
  segOn: '#3D72F5',
  onSeg: '#FFFFFF',
  switchOff: '#232733',
  scrim: 'rgba(0,0,0,0.6)',
  // Floating tab bar capsule.
  pill: '#11131A',
  pillIcon: 'rgba(244,246,251,0.55)',
  // Film grain laid over every screen (ThemeProvider).
  grain: '#FFFFFF',
};

export type Palette = typeof dark;

const light: Palette = {
  ...shared,
  bg: '#F2F4F9',
  bg2: '#FFFFFF',
  bg3: '#E9ECF4',
  fill: '#DCE1EC',
  fill2: '#E9ECF4',
  field: '#FFFFFF',
  border: 'rgba(11,15,30,0.07)',
  label: '#0B0F1E',
  label2: '#646B80',
  chevron: '#B7BDCC',
  separator: 'rgba(11,15,30,0.08)',
  tint: '#2457E6',
  tintSoft: 'rgba(36,87,230,0.10)',
  red: '#E5483A',
  orange: '#F29A1F',
  blue: '#1E90E8',
  cyan: '#1FB3C6',
  pink: '#EC5C8B',
  gray: '#8A90A2',
  yellow: '#F2C21A',
  segBg: '#E9ECF4',
  segOn: '#3D72F5',
  onSeg: '#FFFFFF',
  switchOff: '#DCE1EC',
  scrim: 'rgba(11,15,30,0.35)',
  pill: '#0B0F1E',
  pillIcon: 'rgba(244,246,251,0.6)',
  grain: '#0B0F1E',
};

export const palettes = { dark, light };
export type Scheme = keyof typeof palettes;

export type ColorToken = keyof Palette;

export const categoryColor: Record<Category, ColorToken> = {
  food: 'orange',
  shopping: 'blue',
  groceries: 'cyan',
  travel: 'pink',
  others: 'gray',
};

// Letter-tile text: black on light fills, white on saturated ones.
const darkText: ColorToken[] = ['orange', 'cyan', 'yellow', 'pink', 'brandHi'];
export const tileTextColor = (fill: ColorToken): ColorToken =>
  darkText.includes(fill) ? 'black' : 'white';

// Display face (titles, amounts) is Bricolage Grotesque, loaded in app/_layout; body text is
// the system font. Custom faces carry their weight in the family name, so no fontWeight there.
const display = 'BricolageGrotesque_700Bold';
const displayXL = 'BricolageGrotesque_800ExtraBold';

export const type = {
  hero: { fontFamily: displayXL, fontSize: 44, lineHeight: 46, letterSpacing: -1.4 },
  largeTitle: { fontFamily: displayXL, fontSize: 38, lineHeight: 42, letterSpacing: -1.1 },
  title1: { fontFamily: displayXL, fontSize: 30, lineHeight: 34, letterSpacing: -0.8 },
  title2: { fontFamily: display, fontSize: 23, lineHeight: 28, letterSpacing: -0.5 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.3 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400', letterSpacing: -0.2 },
  subheadline: { fontSize: 15, lineHeight: 21, fontWeight: '500', letterSpacing: -0.1 },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400', letterSpacing: 0 },
  caption2: { fontSize: 11, lineHeight: 14, fontWeight: '600', letterSpacing: 0.6 },
  amountXL: {
    fontFamily: displayXL,
    fontSize: 56,
    lineHeight: 58,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  amountL: {
    fontFamily: displayXL,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 36 } as const;

export const radius = {
  group: 22,
  hero: 30,
  button: 18,
  seg: 22,
  segThumb: 18,
  tile: 14,
  icon: 10,
} as const;

export const size = {
  inset: 18,
  headerInset: 24,
  buttonLg: 58,
  buttonMd: 48,
  capsule: 38,
  seg: 44,
  tile: 44,
  icon: 36,
  pill: 64,
  pillDisc: 48,
  cell: 56,
  cellSubtitle: 70,
} as const;

// Soft fill for a solid token, e.g. a status pill background.
export function withAlpha(color: string, alpha: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
