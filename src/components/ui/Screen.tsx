import { ChevronLeft } from 'lucide-react-native';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ScrollViewProps } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Glow } from './Glow';
import { Text } from './Text';

import { RevealPulse } from '@/lib/gsap';
import { useTheme } from '@/lib/ThemeProvider';
import { size } from '@/lib/theme';

const GLOW_H = 400;

interface LargeTitleScreenProps {
  title: string;
  eyebrow?: string;
  trailing?: ReactNode;
  // Rendered under the large title, before the scroll content (search, segmented control).
  accessory?: ReactNode;
  children: ReactNode;
  keyboardShouldPersistTaps?: ScrollViewProps['keyboardShouldPersistTaps'];
}

// LargeTitleBar + scroll container. Past 30 px the large title fades up and a centred
// Headline title fades into a 44 px sticky bar with a hairline — driven by scroll, not state.
export function LargeTitleScreen({
  title,
  eyebrow,
  trailing,
  accessory,
  children,
  keyboardShouldPersistTaps,
}: LargeTitleScreenProps) {
  const { c, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, 20);
  const y = useSharedValue(0);
  // Fixed behind the scroll; the sticky bar draws the same glow so it never cuts a band out.
  const glow = (
    <Glow
      x={0.78}
      y={-0.12}
      r={0.9}
      height={GLOW_H}
      style={{ opacity: scheme === 'dark' ? 0.6 : 0.2 }}
    />
  );

  // Coming back to this tab replays its entrance (not on the first focus: mount already does).
  const [pulse, setPulse] = useState(0);
  const mounted = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (mounted.current) setPulse((n) => n + 1);
      mounted.current = true;
    }, [])
  );
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  const large = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, 30], [1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(y.value, [0, 30], [0, -8], Extrapolation.CLAMP) }],
  }));
  const bar = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [30, 46], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <View style={styles.fill}>
      {glow}
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        keyboardDismissMode="on-drag"
        // Clear the floating tab bar, which overlays the bottom of the scroll view.
        contentContainerStyle={{
          paddingTop: top,
          paddingBottom: Math.max(insets.bottom, 12) + size.pill + 64,
        }}>
        <Animated.View style={[styles.titleRow, large]}>
          <View style={styles.titleText}>
            {eyebrow && (
              <Text variant="caption2" color="label2" upper>
                {eyebrow}
              </Text>
            )}
            <Text variant="largeTitle" accessibilityRole="header">
              {title}
            </Text>
          </View>
          {trailing}
        </Animated.View>
        {accessory && <View style={styles.accessory}>{accessory}</View>}
        <RevealPulse.Provider value={pulse}>{children}</RevealPulse.Provider>
      </Animated.ScrollView>
      <Animated.View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[
          styles.bar,
          {
            height: top + 44,
            paddingTop: top,
            backgroundColor: c.bg,
            borderBottomColor: c.separator,
          },
          bar,
        ]}>
        {glow}
        <Text variant="headline">{title}</Text>
      </Animated.View>
    </View>
  );
}

interface InlineNavBarProps {
  title: string;
  back: { label: string; href: Href };
  action?: { label: string; onPress: () => void };
}

export function InlineNavBar({ title, back, action }: InlineNavBarProps) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const top = Math.max(insets.top, 20);
  return (
    <View
      style={[
        styles.inline,
        {
          paddingTop: top,
          height: top + 52,
        },
      ]}>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`Back to ${back.label}`}
        hitSlop={8}
        onPress={() => (router.canGoBack() ? router.back() : router.replace(back.href))}
        style={styles.back}>
        <View style={[styles.backDisc, { backgroundColor: c.bg2 }]}>
          <ChevronLeft size={22} strokeWidth={2.6} color={c.label} />
        </View>
      </Pressable>
      <Text variant="headline" align="center" numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.actionCol}>
        {action && (
          <Pressable
            accessibilityRole="button"
            hitSlop={8}
            onPress={action.onPress}
            style={styles.action}>
            <Text color="tint" weight="700">
              {action.label}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

interface SheetNavBarProps {
  title: string;
  onCancel: () => void;
  onDone: () => void;
  doneLabel?: string;
  doneDisabled?: boolean;
}

// Modal sheet header: Cancel · title · Done (bold).
export function SheetNavBar({
  title,
  onCancel,
  onDone,
  doneLabel = 'Done',
  doneDisabled,
}: SheetNavBarProps) {
  return (
    <View style={[styles.inline, styles.sheet]}>
      <View style={styles.sheetCol}>
        <Pressable accessibilityRole="button" hitSlop={8} onPress={onCancel} style={styles.action}>
          <Text color="tint">Cancel</Text>
        </Pressable>
      </View>
      <Text variant="headline" align="center" numberOfLines={1} accessibilityRole="header">
        {title}
      </Text>
      <View style={styles.actionCol}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: doneDisabled }}
          disabled={doneDisabled}
          hitSlop={8}
          onPress={onDone}
          style={styles.action}>
          <Text color={doneDisabled ? 'label2' : 'tint'} weight="600">
            {doneLabel}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  sheet: { height: 56, paddingTop: 8 },
  sheetCol: { flex: 1, alignItems: 'flex-start' },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: size.inset,
    paddingTop: 10,
    paddingBottom: 16,
    gap: 12,
  },
  titleText: { flex: 1, gap: 4 },
  accessory: { paddingHorizontal: size.inset, paddingBottom: 16, gap: 12 },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  inline: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  back: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 44 },
  backDisc: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionCol: { flex: 1, alignItems: 'flex-end' },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 },
});
