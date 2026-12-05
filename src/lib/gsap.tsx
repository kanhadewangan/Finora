import { gsap } from 'gsap';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { easeOut } from './motion';

export { gsap };

// A dropped frame (JS busy mounting a screen) must not make running tweens jump ahead:
// treat any frame longer than 80 ms as a normal 16 ms one.
gsap.ticker.lagSmoothing(80, 16);

// GSAP has no DOM to animate in React Native, so it tweens these plain objects instead:
// `gsap.to(m, { v: 1 })` writes each frame into a Reanimated shared value, which styles read.
export interface MV {
  v: number;
  sv: SharedValue<number>;
}

export function useMV(initial: number): MV {
  const sv = useSharedValue(initial);
  const [m] = useState<MV>(() => {
    let cur = initial;
    const mv = { sv } as MV;
    // Worklets that read `m.sv` capture `m`, and on native (dev) Reanimated then freezes it and
    // replaces every enumerable property with a read-only copy. So `v` and GSAP's per-target
    // cache are defined non-enumerable, and the cache is created now, before the freeze.
    Object.defineProperty(mv, 'v', {
      enumerable: false,
      get: () => cur,
      set: (x: number) => {
        cur = x;
        sv.value = x;
      },
    });
    // (`getCache` is in gsap.core at runtime but missing from its type definitions.)
    const { getCache } = gsap.core as unknown as { getCache: (target: object) => unknown };
    Object.defineProperty(mv, '_gsap', { value: getCache(mv), enumerable: false });
    return mv;
  });
  // Tweens must not outlive the component that owns the value.
  useEffect(() => () => gsap.killTweensOf(m), [m]);
  return m;
}

// Runs a timeline on mount (and when deps change) and kills it on unmount. Under reduced
// motion the timeline jumps straight to its end state; `loop` timelines are skipped entirely.
export function useTimeline(
  build: (tl: gsap.core.Timeline) => void,
  deps: unknown[],
  opts: { loop?: boolean } = {}
) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (opts.loop && reduced) return;
    const tl = gsap.timeline(opts.loop ? { repeat: -1 } : {});
    build(tl);
    if (reduced) tl.progress(1);
    return () => {
      tl.kill();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps]);
}

interface RevealProps {
  // Position in the screen's entrance sequence; each step waits 70 ms more.
  index?: number;
  delay?: number;
  from?: number;
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
}

// Bumped by a tab screen each time it regains focus, so its Reveals play again.
export const RevealPulse = createContext(0);

// Screen entrance: rise and fade in, staggered by `index`; replays (a little quicker) each time
// the enclosing tab regains focus. This one deliberately runs on the UI thread with Reanimated,
// not GSAP: entrances overlap with the screen mounting, when the JS thread is busy and a
// JS-driven tween visibly stutters.
export function Reveal({ index = 0, delay = 0, from = 22, style, children }: RevealProps) {
  const reduced = useReducedMotion();
  const pulse = useContext(RevealPulse);
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduced) {
      p.value = 1;
      return;
    }
    const again = pulse > 0;
    p.value = 0;
    p.value = withDelay(
      (again ? 0 : delay * 1000) + index * (again ? 45 : 70),
      withTiming(1, { duration: again ? 420 : 620, easing: easeOut })
    );
  }, [p, pulse, reduced, delay, index]);
  const animated = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 1.6),
    transform: [{ translateY: (1 - p.value) * from }],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
