import { Link, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BellRing, ChartNoAxesColumn, Cpu, type LucideIcon } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoogleMark } from '@/components/GoogleMark';
import { Mascot, type MascotHandle } from '@/components/Mascot';
import { Aurora, Button, Glow, InsetGroup, Text, TextFieldCell } from '@/components/ui';
import { signInWithGoogle } from '@/lib/googleSignIn';
import { Reveal, useMV, useTimeline } from '@/lib/gsap';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/ThemeProvider';
import { size } from '@/lib/theme';
import { useSession } from '@/lib/useBackup';

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: BellRing,
    title: 'Reads order and payment alerts',
    body: 'Swiggy, Zepto, Amazon, Uber and UPI apps. Amounts are picked up as they arrive.',
  },
  {
    icon: Cpu,
    title: 'Processed on your device',
    body: 'Alert text never leaves your phone. Backup is optional.',
  },
  {
    icon: ChartNoAxesColumn,
    title: 'Daily totals, no typing',
    body: 'See today’s spend by category without entering a single expense.',
  },
];

// The alerts Penny catches, drifting around it in the glow.
const CHIPS = [
  { label: 'Swiggy', amount: '₹349', left: '6%', top: 34, tilt: -7 },
  { label: 'Uber', amount: '₹182', left: '66%', top: 18, tilt: 6 },
  { label: 'UPI', amount: '₹1,200', left: '68%', top: 142, tilt: -4 },
] as const;

function Chip({
  chip,
  index,
  inset,
}: {
  chip: (typeof CHIPS)[number];
  index: number;
  inset: number;
}) {
  const { c } = useTheme();
  const enter = useMV(0);
  const float = useMV(0);
  useTimeline(
    (tl) => tl.to(enter, { v: 1, duration: 0.7, ease: 'back.out(2)', delay: 0.5 + index * 0.14 }),
    []
  );
  useTimeline(
    (tl) =>
      tl.to(float, {
        v: 1,
        duration: 1.8 + index * 0.4,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: 1,
      }),
    [],
    { loop: true }
  );
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, enter.sv.value * 2),
    transform: [
      { translateY: (1 - enter.sv.value) * 30 - float.sv.value * 8 },
      { scale: 0.6 + 0.4 * enter.sv.value },
      { rotate: `${chip.tilt}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        styles.chip,
        {
          left: chip.left,
          top: chip.top + inset,
          backgroundColor: c.onNightFaint,
          borderColor: c.onNightFaint,
        },
        style,
      ]}>
      <Text variant="footnote" weight="600" color="brandHi">
        {chip.label}
      </Text>
      <Text variant="footnote" weight="700" color="onNight" tabular>
        {chip.amount}
      </Text>
    </Animated.View>
  );
}

export default function Onboarding() {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const updateSettings = useStore((s) => s.updateSettings);
  const penny = useRef<MascotHandle>(null);
  const limit = useStore((s) => s.settings.dailyLimit);
  const [budget, setBudget] = useState('');
  const session = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const google = async () => {
    setBusy(true);
    setError(null);
    const e = await signInWithGoogle();
    setBusy(false);
    if (e) setError(e);
  };

  const next = () => {
    // Empty or out-of-range input keeps the current limit (default, or one restored from backup).
    const n = Number(budget);
    if (budget && Number.isInteger(n) && n > 0 && n <= 10_000_000) {
      updateSettings({ dailyLimit: n });
    }
    router.push('/consent');
  };

  return (
    <View style={styles.fill}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        <View
          importantForAccessibility="no-hide-descendants"
          style={[styles.stage, { backgroundColor: c.night, paddingTop: insets.top + 36 }]}>
          <Glow bright x={0.5} y={0.42} r={0.62} />
          <Aurora radius={44} />
          {CHIPS.map((chip, i) => (
            <Chip key={chip.label} chip={chip} index={i} inset={insets.top} />
          ))}
          <Pressable onPress={() => penny.current?.hop()}>
            <Mascot ref={penny} size={172} greet />
          </Pressable>
        </View>
        <View style={styles.copy}>
          <Reveal index={2}>
            <Text variant="largeTitle" accessibilityRole="header">
              {'Spend as usual.\nWe’ll '}
              <Text variant="largeTitle" color="tint">
                keep count.
              </Text>
            </Text>
          </Reveal>
          <View style={styles.features}>
            {FEATURES.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} index={3 + i} style={styles.feature}>
                <View style={[styles.disc, { backgroundColor: c.bg2, borderColor: c.border }]}>
                  <Icon size={22} strokeWidth={2.25} color={c.tint} />
                </View>
                <View style={styles.featureText}>
                  <Text variant="headline">{title}</Text>
                  <Text variant="subheadline" color="label2">
                    {body}
                  </Text>
                </View>
              </Reveal>
            ))}
          </View>
          <Reveal index={6}>
            <InsetGroup
              header="Daily budget"
              footer="Optional. Get a nudge when a day goes over. Change it any time in Settings.">
              <TextFieldCell
                label="Per day (₹)"
                value={budget}
                onChange={(t) => setBudget(t.replace(/\D/g, ''))}
                placeholder={String(limit)}
                numeric
                last
              />
            </InsetGroup>
          </Reveal>
        </View>
      </ScrollView>
      <Reveal index={7} style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        {supabase &&
          (session ? (
            <Text variant="footnote" color="label2" align="center">
              Backed up as {session.user.email}
            </Text>
          ) : (
            <Button
              label={busy ? 'Please wait…' : 'Continue with Google'}
              variant="gray"
              icon={<GoogleMark />}
              onPress={() => !busy && google()}
            />
          ))}
        {error && (
          <Text variant="footnote" color="red" align="center">
            {error}
          </Text>
        )}
        <Button label="Turn On Tracking" onPress={next} />
        <Text variant="footnote" color="label2" align="center">
          Change this any time in Settings.{' '}
          <Link href="/consent">
            <Text variant="footnote" color="tint" weight="600">
              How your data is managed
            </Text>
          </Link>
        </Text>
      </Reveal>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingBottom: 16 },
  stage: {
    alignItems: 'center',
    paddingBottom: 18,
    borderBottomLeftRadius: 44,
    borderBottomRightRadius: 44,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  chip: {
    position: 'absolute',
    flexDirection: 'row',
    gap: 8,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
  },
  copy: { paddingHorizontal: size.inset + 6, paddingTop: 28, gap: 26 },
  features: { gap: 20 },
  feature: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  disc: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { flex: 1, gap: 3 },
  bottom: { paddingHorizontal: size.inset + 6, paddingTop: 8, gap: 14 },
});
