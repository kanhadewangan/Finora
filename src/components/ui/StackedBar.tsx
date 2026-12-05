import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { formatINR } from '@/lib/format';
import { useMV, useTimeline } from '@/lib/gsap';
import { useTheme } from '@/lib/ThemeProvider';
import { categoryColor } from '@/lib/theme';
import { categoryLabel, type Category } from '@/lib/types';

interface StackedBarProps {
  segments: { category: Category; value: number }[];
}

function Segment({ category, value, index }: { category: Category; value: number; index: number }) {
  const { c } = useTheme();
  const grow = useMV(0);
  useTimeline(
    (tl) => tl.to(grow, { v: 1, duration: 0.7, ease: 'back.out(1.6)', delay: 0.25 + index * 0.08 }),
    []
  );
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: grow.sv.value }] }));
  return (
    <Animated.View
      style={[
        styles.segment,
        { flexGrow: value, backgroundColor: c[categoryColor[category]] },
        style,
      ]}
    />
  );
}

// Category split as a row of rounded blocks, each popping up in turn.
export function StackedBar({ segments }: StackedBarProps) {
  const total = segments.reduce((t, s) => t + s.value, 0);
  const label = segments
    .map(
      (s) =>
        `${categoryLabel[s.category]} ${formatINR(s.value)}, ${Math.round((s.value / total) * 100)}%`
    )
    .join('; ');
  return (
    <View role="img" accessibilityLabel={`Spending by category: ${label}`} style={styles.bar}>
      {segments.map((s, i) => (
        <Segment key={s.category} index={i} {...s} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 28, flexDirection: 'row', gap: 4 },
  segment: { flexBasis: 0, minWidth: 10, height: 28, borderRadius: 9, transformOrigin: 'bottom' },
});
