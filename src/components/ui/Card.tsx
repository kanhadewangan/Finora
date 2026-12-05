import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Glow } from './Glow';

import { useTheme } from '@/lib/ThemeProvider';
import { radius } from '@/lib/theme';

interface CardProps {
  // 'glow' is the brand card: night ground lit from the top-left, onNight text, in both themes.
  tone?: 'bg2' | 'bg3' | 'glow';
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// The one card surface: glass with a hairline edge, or the lit brand card.
export function Card({ tone = 'bg2', style, children }: CardProps) {
  const { c } = useTheme();
  const glow = tone === 'glow';
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: glow ? c.night : c[tone],
          borderColor: glow ? c.onNightFaint : c.border,
        },
        style,
      ]}>
      {glow && <Glow x={0.08} y={-0.2} r={1.05} />}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.hero,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
  },
});
