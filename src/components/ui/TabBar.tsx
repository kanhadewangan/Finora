import type { BottomTabBarProps } from 'expo-router/tabs';
import { useRouter } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { PressableScale } from './Pressables';
import { TabIcon, type TabName } from './TabIcons';

import { SpendBuddy } from '@/components/SpendBuddy';
import { bouncySpring } from '@/lib/motion';
import { useTheme } from '@/lib/ThemeProvider';
import { size, withAlpha } from '@/lib/theme';

const LABELS: Record<TabName, string> = {
  home: 'Home',
  expenses: 'Expenses',
  insights: 'Insights',
  settings: 'Settings',
};

const PAD = (size.pill - size.pillDisc) / 2;
const HAS_HERO_PENNY = ['home', 'settings'];

function Tab({ name, active, onPress }: { name: TabName; active: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const pop = useSharedValue(1);

  // The icon dips and springs back as the blue disc lands under it. (UI thread: a tab press
  // is exactly when the JS thread is busy rendering the next screen.)
  useEffect(() => {
    if (!active || reduced) return;
    pop.value = withSequence(withTiming(0.72, { duration: 70 }), withSpring(1, bouncySpring));
  }, [active, pop, reduced]);
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={LABELS[name]}
      accessibilityState={{ selected: active }}
      aria-current={active ? 'page' : undefined}
      onPress={onPress}
      style={styles.tab}>
      <Animated.View style={icon}>
        <TabIcon
          name={name}
          filled={active}
          color={active ? c.onBrand : c.pillIcon}
          cutout={c.brand}
          size={24}
        />
      </Animated.View>
    </Pressable>
  );
}

// Floating dock: a night capsule whose blue disc slides under the active tab, plus the
// add-expense button. Penny perches on the button on the list tabs; Home and Settings already
// show Penny in their hero cards.
export function TabBar({ state, navigation, insets }: BottomTabBarProps) {
  const { c } = useTheme();
  const router = useRouter();
  const [width, setWidth] = useState(0);
  const slot = width ? (width - PAD * 2) / state.routes.length : 0;

  const x = useSharedValue(0);
  useEffect(() => {
    if (width) x.value = withSpring(state.index * slot, { stiffness: 380, damping: 26, mass: 0.9 });
  }, [state.index, slot, width, x]);
  const disc = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dock, { paddingBottom: Math.max(insets.bottom - 6, 12) }]}>
      {!HAS_HERO_PENNY.includes(state.routes[state.index].name) && (
        <View pointerEvents="box-none" style={styles.buddy}>
          <SpendBuddy />
        </View>
      )}
      <View pointerEvents="box-none" style={styles.bar}>
        <View
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={[styles.pill, { backgroundColor: c.pill }]}>
          {/* Hairline edge as an overlay, so it doesn't shift the disc. */}
          <View pointerEvents="none" style={[styles.edge, { borderColor: c.onNightFaint }]} />
          <View role="navigation" aria-label="Main" style={styles.row}>
            {width > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.disc,
                  { left: PAD + (slot - size.pillDisc) / 2, backgroundColor: c.brand },
                  disc,
                ]}
              />
            )}
            {state.routes.map((route, i) => {
              const active = state.index === i;
              return (
                <Tab
                  key={route.key}
                  name={route.name as TabName}
                  active={active}
                  onPress={() => {
                    const event = navigation.emit({
                      type: 'tabPress',
                      target: route.key,
                      canPreventDefault: true,
                    });
                    if (!active && !event.defaultPrevented)
                      navigation.navigate(route.name, route.params);
                  }}
                />
              );
            })}
          </View>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Add expense"
          scaleTo={0.9}
          onPress={() => router.push('/expense-form')}
          style={[
            styles.add,
            { backgroundColor: c.brand, boxShadow: `0px 10px 28px ${withAlpha(c.brand, 0.45)}` },
          ]}>
          <Plus size={26} strokeWidth={3} color={c.onBrand} />
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18 },
  // Penny stands on the add button's top edge.
  buddy: { zIndex: 1, marginBottom: -10, paddingRight: 3 },
  bar: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  pill: {
    flex: 1,
    height: size.pill,
    borderRadius: size.pill / 2,
    borderCurve: 'continuous',
    boxShadow: '0px 10px 28px rgba(0,0,0,0.28)',
  },
  edge: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: size.pill / 2,
    borderCurve: 'continuous',
    borderWidth: 1,
  },
  row: { flex: 1, flexDirection: 'row', paddingHorizontal: PAD, alignItems: 'center' },
  disc: {
    position: 'absolute',
    top: PAD,
    width: size.pillDisc,
    height: size.pillDisc,
    borderRadius: size.pillDisc / 2,
  },
  tab: { flex: 1, height: size.pill, alignItems: 'center', justifyContent: 'center' },
  add: {
    width: size.pill,
    height: size.pill,
    borderRadius: size.pill / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
