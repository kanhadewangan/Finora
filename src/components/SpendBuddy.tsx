import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, useReducedMotion } from 'react-native-reanimated';

import { Mascot, moodFor, type MascotHandle, type Mood } from './Mascot';
// Direct import: the ui barrel re-exports TabBar, which renders this component.
import { Text } from './ui/Text';

import { formatINR } from '@/lib/format';
import { popIn, reducedExit } from '@/lib/motion';
import { onDay, sum } from '@/lib/selectors';
import { useHydrated, useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { radius } from '@/lib/theme';

export const BUDDY = 58;

const RANK: Record<Mood, number> = { happy: 0, ok: 1, worried: 2, over: 3 };

const haptic = (mood: Mood, crossed: boolean) => {
  if (Platform.OS === 'web') return;
  if (crossed && mood === 'over') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  else if (crossed && mood === 'worried')
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
};

// A little companion perched on the tab bar. Its face follows today's spend against the daily
// limit; it hops and comments on every new spend, and shakes when the limit gets close or breaks.
export function SpendBuddy() {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const hydrated = useHydrated();
  const expenses = useStore((s) => s.expenses);
  const limit = useStore((s) => s.settings.dailyLimit);

  const total = useMemo(() => sum(onDay(expenses, new Date())), [expenses]);
  const used = limit ? total / limit : 0;
  const mood = moodFor(used);
  const left = limit - total;

  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout>>(undefined);
  const seen = useRef<Set<string> | null>(null);
  const lastMood = useRef(mood);

  const penny = useRef<MascotHandle>(null);

  const say = (text: string) => {
    clearTimeout(hide.current);
    setMessage({ id: Date.now(), text });
    AccessibilityInfo.announceForAccessibility(text);
    hide.current = setTimeout(() => setMessage(null), 4000);
  };
  useEffect(() => () => clearTimeout(hide.current), []);

  const react = (worse: boolean) => penny.current?.hop(worse);

  // Watch for spends added after the persisted store has loaded.
  useEffect(() => {
    if (!hydrated) return;
    const ids = new Set(expenses.map((e) => e.id));
    const prev = seen.current;
    seen.current = ids;
    const prevMood = lastMood.current;
    lastMood.current = mood;
    if (!prev) return;

    const added = expenses.find((e) => !prev.has(e.id));
    const crossed = RANK[mood] > RANK[prevMood];

    if (added) {
      const spent = `${formatINR(added.amount)} at ${added.merchant}`;
      const text =
        mood === 'over'
          ? crossed
            ? `Whoa! ${spent} puts you ${formatINR(-left)} over today's limit.`
            : `${spent}. You're now ${formatINR(-left)} over today's limit.`
          : mood === 'worried'
            ? `Careful! ${spent}. Only ${formatINR(left)} left for today.`
            : `Logged ${spent}. ${formatINR(left)} left today.`;
      haptic(mood, crossed);
      react(mood === 'over' || mood === 'worried');
      say(text);
    } else if (RANK[mood] < RANK[prevMood] && prevMood === 'over') {
      react(false);
      say(`Phew, back under today's limit. ${formatINR(left)} left.`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expenses, hydrated]);

  const status = () =>
    mood === 'over'
      ? `${formatINR(total)} spent today, ${formatINR(-left)} over your ${formatINR(limit)} limit.`
      : `${formatINR(total)} of ${formatINR(limit)} spent today. ${formatINR(left)} left.`;

  return (
    <View pointerEvents="box-none" style={styles.wrap}>
      {message && (
        <Animated.View
          key={message.id}
          pointerEvents="none"
          entering={popIn(0.85, 220, 0, reduced)}
          exiting={reduced ? reducedExit : FadeOut.duration(200)}
          style={[styles.bubble, { backgroundColor: c.label }]}>
          <Text variant="footnote" weight="600" color="bg">
            {message.text}
          </Text>
        </Animated.View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Spending buddy. ${status()}`}
        hitSlop={8}
        onPress={() => {
          react(false);
          say(status());
        }}>
        <Mascot ref={penny} size={BUDDY} mood={mood} shadow={false} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'flex-end' },
  bubble: {
    position: 'absolute',
    bottom: BUDDY + 6,
    right: 0,
    width: 236,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: radius.button,
    borderBottomRightRadius: 6,
    borderCurve: 'continuous',
  },
});
