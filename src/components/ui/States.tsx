import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { Button } from './Button';
import { Text } from './Text';

import { Mascot, type Mood } from '@/components/Mascot';
import { Reveal } from '@/lib/gsap';
import { useTheme } from '@/lib/ThemeProvider';
import { radius, size } from '@/lib/theme';

interface StateProps {
  title: string;
  message: string;
  action?: { label: string; onPress: () => void };
  mood?: Mood;
}

// Penny holds the empty and error states.
export function EmptyState({ title, message, action, mood = 'ok' }: StateProps) {
  return (
    <View style={styles.state}>
      <Reveal>
        <Mascot size={104} mood={mood} greet />
      </Reveal>
      <Reveal index={1} style={styles.text}>
        <Text variant="title2" align="center">
          {title}
        </Text>
        <Text variant="subheadline" color="label2" align="center">
          {message}
        </Text>
      </Reveal>
      {action && (
        <Reveal index={2}>
          <Button capsule variant="gray" label={action.label} onPress={action.onPress} />
        </Reveal>
      )}
    </View>
  );
}

export const ErrorState = (props: StateProps) => <EmptyState mood="worried" {...props} />;

// --fill blocks shaped like letter-tile cells, pulsing 0.6 ↔ 1 every 900 ms.
export function Skeleton({ rows }: { rows: number }) {
  const { c } = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(0.6, { duration: 900 }), -1, true);
  }, [pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      accessibilityLabel="Loading"
      accessibilityRole="progressbar"
      style={[styles.group, { backgroundColor: c.bg2 }, style]}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          <View style={[styles.tile, { backgroundColor: c.fill }]} />
          <View style={styles.lines}>
            <View style={[styles.line, { width: '45%', backgroundColor: c.fill }]} />
            <View style={[styles.line, styles.thin, { width: '30%', backgroundColor: c.fill }]} />
          </View>
          <View style={[styles.line, { width: 48, backgroundColor: c.fill }]} />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  state: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: 40, gap: 16 },
  text: { gap: 4, alignItems: 'center' },
  group: { marginHorizontal: size.inset, borderRadius: radius.group, marginBottom: 22 },
  row: { height: 70, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 18, gap: 14 },
  tile: { width: 44, height: 44, borderRadius: 22 },
  lines: { flex: 1, gap: 6 },
  line: { height: 12, borderRadius: 4 },
  thin: { height: 10 },
});
