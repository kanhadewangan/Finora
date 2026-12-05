import { useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useMV, useTimeline } from '@/lib/gsap';
import { useTheme } from '@/lib/ThemeProvider';
import type { ColorToken } from '@/lib/theme';

// Soft light pooled at the bottom of a night card. Each blob is a radial bloom (centre and radius
// as fractions of the card) that drifts in from `from` (dx, dy in pt) once, when the card mounts.
const BLOBS: {
  color: ColorToken;
  x: number;
  y: number;
  r: number;
  o: number;
  from: [number, number];
}[] = [
  { color: 'cyan', x: 0.08, y: 0.98, r: 0.42, o: 0.75, from: [-70, 50] },
  { color: 'brand', x: 0.5, y: 0.9, r: 0.55, o: 0.9, from: [90, 60] },
  { color: 'glow', x: 0.72, y: 1.04, r: 0.38, o: 0.95, from: [70, 80] },
  { color: 'pink', x: 0.95, y: 0.62, r: 0.3, o: 0.55, from: [60, -70] },
];

function Blob({ blob, p }: { blob: (typeof BLOBS)[number]; p: ReturnType<typeof useMV> }) {
  const { c } = useTheme();
  const id = `aurora${useId().replace(/\W/g, '')}`;
  const [dx, dy] = blob.from;
  const style = useAnimatedStyle(() => ({
    opacity: p.sv.value,
    transform: [{ translateX: dx * (1 - p.sv.value) }, { translateY: dy * (1 - p.sv.value) }],
  }));
  const pct = (n: number) => `${n * 100}%`;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx={pct(blob.x)} cy={pct(blob.y)} r={pct(blob.r)}>
            <Stop offset={0} stopColor={c[blob.color]} stopOpacity={blob.o} />
            <Stop offset={0.5} stopColor={c[blob.color]} stopOpacity={blob.o * 0.35} />
            <Stop offset={1} stopColor={c[blob.color]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

// The aurora plus a lit rim up the card's lower sides and bottom, fading in from transparent like
// light catching the edge. `radius` matches the card's bottom corners.
export function Aurora({ radius }: { radius: number }) {
  const { c } = useTheme();
  const id = `rim${useId().replace(/\W/g, '')}`;
  const [box, setBox] = useState({ w: 0, h: 0 });
  const p = useMV(0);
  useTimeline((tl) => tl.to(p, { v: 1, duration: 2.6, ease: 'power3.out', delay: 0.15 }), []);
  const rim = useAnimatedStyle(() => ({ opacity: p.sv.value }));
  const { w, h } = box;
  const e = 0.75; // half the stroke, so the line sits inside the card's clip
  const top = h * 0.3;
  const edge = `M${e} ${top}V${h - radius}A${radius - e} ${radius - e} 0 0 0 ${radius} ${h - e}H${w - radius}A${radius - e} ${radius - e} 0 0 0 ${w - e} ${h - radius}V${top}`;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(ev) =>
        setBox({ w: ev.nativeEvent.layout.width, h: ev.nativeEvent.layout.height })
      }>
      {BLOBS.map((b) => (
        <Blob key={b.color} blob={b} p={p} />
      ))}
      {w > 0 && (
        <Animated.View style={[StyleSheet.absoluteFill, rim]}>
          <Svg width={w} height={h}>
            <Defs>
              <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={0} y1={top} x2={0} y2={h}>
                <Stop offset={0} stopColor={c.glow} stopOpacity={0} />
                <Stop offset={1} stopColor={c.glow} stopOpacity={0.75} />
              </LinearGradient>
            </Defs>
            <Path d={edge} stroke={`url(#${id})`} strokeWidth={1.5} fill="none" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}
