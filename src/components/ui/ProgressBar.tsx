import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useMV, useTimeline } from '@/lib/gsap';
import { useTheme } from '@/lib/ThemeProvider';
import type { ColorToken } from '@/lib/theme';

interface ProgressBarProps {
  // 0–1; values above 1 render full.
  value: number;
  color?: ColorToken;
  track?: ColorToken;
  accessibilityLabel: string;
}

// 10 px track that fills from the left, in step with the hero amount count-up.
export function ProgressBar({
  value,
  color = 'tint',
  track = 'fill2',
  accessibilityLabel,
}: ProgressBarProps) {
  const { c } = useTheme();
  const fill = useMV(0);
  const target = Math.max(0, Math.min(1, value));

  useTimeline((tl) => tl.to(fill, { v: target, duration: 0.9, ease: 'expo.out' }), [target]);

  const style = useAnimatedStyle(() => ({ width: `${fill.sv.value * 100}%` }));

  return (
    <View
      role="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }}
      style={[styles.track, { backgroundColor: c[track] }]}>
      <Animated.View style={[styles.fill, { backgroundColor: c[color] }, style]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, minWidth: 10 },
});
