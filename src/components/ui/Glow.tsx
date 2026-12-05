import { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/lib/ThemeProvider';

interface GlowProps {
  // Centre of the bloom and its radius, as fractions of the box (the centre may sit outside it).
  x?: number;
  y?: number;
  r?: number;
  // Adds the pale core of the splash; otherwise brand blue fading through navy.
  bright?: boolean;
  // Pins the glow to the top of its parent at this height; fills the parent otherwise.
  height?: number;
  style?: StyleProp<ViewStyle>;
}

const pct = (n: number) => `${n * 100}%`;

// The app's one light source: an electric-blue bloom fading to nothing. Bounding-box units
// stretch the circle into an ellipse that matches the box.
export function Glow({ x = 0.5, y = 0.2, r = 0.7, bright, height, style }: GlowProps) {
  const { c } = useTheme();
  // Gradient ids are global on web, and useId's punctuation breaks url(#…).
  const id = `glow${useId().replace(/\W/g, '')}`;
  return (
    <View
      pointerEvents="none"
      style={[height ? [styles.top, { height }] : StyleSheet.absoluteFill, style]}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx={pct(x)} cy={pct(y)} r={pct(r)} fx={pct(x)} fy={pct(y)}>
            <Stop offset={0} stopColor={bright ? c.glow : c.brand} />
            <Stop offset={0.26} stopColor={c.brand} stopOpacity={bright ? 1 : 0.85} />
            <Stop offset={0.6} stopColor={c.navy} stopOpacity={0.75} />
            <Stop offset={1} stopColor={c.navy} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ top: { position: 'absolute', top: 0, left: 0, right: 0 } });
