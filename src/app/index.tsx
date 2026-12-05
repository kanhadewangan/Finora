import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { Lock } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascot, type MascotHandle } from '@/components/Mascot';
import { Glow, Text } from '@/components/ui';
import { gsap, Reveal, useMV, useTimeline } from '@/lib/gsap';
import { useHydrated, useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';

const LOGO = require('../../assets/brand/finora-logo.png');

// Launch: the blue glow blooms on the night screen, Penny drops into its light, and the Finora
// wordmark and copy rise line by line while a dash fills. Leaves once the store has hydrated. Night in
// both themes, like the native splash before it.
export default function Splash() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const hydrated = useHydrated();
  const onboarded = useStore((s) => s.settings.onboarded);
  const [minElapsed, setMinElapsed] = useState(false);
  const penny = useRef<MascotHandle>(null);

  const bloom = useMV(0);
  const drop = useMV(1);
  const load = useMV(0);
  const exit = useMV(0);

  useTimeline((tl) => {
    tl.to(bloom, { v: 1, duration: 1.3, ease: 'power2.out' }, 0)
      .to(load, { v: 1, duration: 2.1, ease: 'power1.inOut' }, 0.2)
      .to(drop, { v: 0, duration: 0.5, ease: 'power2.in' }, 0.3)
      .call(() => penny.current?.hop(), [], 0.8)
      .call(() => penny.current?.wave(), [], 1.5);
  }, []);

  useEffect(() => {
    SplashScreen.hideAsync();
    const t = setTimeout(() => setMinElapsed(true), 2300);
    return () => clearTimeout(t);
  }, []);

  // Exit once the entrance has played and the store has hydrated, whichever is later.
  useEffect(() => {
    if (!minElapsed || !hydrated) return;
    const tween = gsap.to(exit, {
      v: 1,
      duration: 0.4,
      ease: 'power2.in',
      onComplete: () => router.replace(onboarded ? '/home' : '/onboarding'),
    });
    return () => {
      tween.kill();
    };
  }, [minElapsed, hydrated, onboarded, router, exit]);

  const screen = useAnimatedStyle(() => ({ opacity: 1 - exit.sv.value }));
  const bloomStyle = useAnimatedStyle(() => ({
    opacity: bloom.sv.value,
    transform: [{ scale: 0.82 + 0.18 * bloom.sv.value }],
  }));
  const pennyStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, (1 - drop.sv.value) * 3),
    transform: [{ translateY: -drop.sv.value * 360 }, { scale: 1 + 0.2 * exit.sv.value }],
  }));
  const dash = useAnimatedStyle(() => ({ width: `${8 + 92 * load.sv.value}%` }));

  return (
    <Animated.View style={[styles.screen, { backgroundColor: c.night }, screen]}>
      <StatusBar style="light" />
      <Animated.View style={[StyleSheet.absoluteFill, bloomStyle]}>
        <Glow bright x={0.6} y={0.3} r={0.72} height={height * 0.72} />
      </Animated.View>

      <View style={[styles.stage, { paddingTop: insets.top }]}>
        <Animated.View style={pennyStyle}>
          <Mascot ref={penny} size={150} shadow={false} />
        </Animated.View>
      </View>

      <View style={[styles.copy, { paddingBottom: insets.bottom + 24 }]}>
        <Reveal delay={0.55} style={styles.brand}>
          <Image
            source={LOGO}
            style={styles.logo}
            accessibilityRole="header"
            accessibilityLabel="Finora"
          />
        </Reveal>
        <Reveal delay={0.55} index={1}>
          <Text variant="largeTitle" color="onNight">
            Every spend,
          </Text>
          <Text variant="largeTitle" color="onNight">
            logged{' '}
            <Text variant="largeTitle" color="brand">
              for you.
            </Text>
          </Text>
        </Reveal>
        <Reveal delay={0.55} index={2}>
          <Text variant="body" color="onNightSoft" style={styles.lede}>
            Order and payment alerts become your daily totals, without typing a thing.
          </Text>
        </Reveal>
        <Reveal delay={0.55} index={3} style={styles.footer}>
          <View
            accessibilityRole="progressbar"
            accessibilityLabel="Loading"
            style={[styles.track, { backgroundColor: c.onNightFaint }]}>
            <Animated.View style={[styles.dash, { backgroundColor: c.brand }, dash]} />
          </View>
          <View style={styles.lock}>
            <Lock size={12} strokeWidth={2.5} color={c.onNightSoft} />
            <Text variant="footnote" weight="600" color="onNightSoft">
              Read on this device
            </Text>
          </View>
        </Reveal>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  copy: { paddingHorizontal: 28, gap: 14 },
  brand: { marginBottom: 6 },
  // The wordmark's own aspect (assets/brand/finora-logo.png, 180 x 39).
  logo: { width: 180, height: 39 },
  lede: { maxWidth: 320 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  track: { width: 64, height: 5, borderRadius: 3, overflow: 'hidden' },
  dash: { height: 5, borderRadius: 3 },
  lock: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
