import { Fragment, useEffect, useId, useImperativeHandle, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { gsap, useMV, useTimeline } from '@/lib/gsap';
import { useTheme } from '@/lib/ThemeProvider';

export type Mood = 'happy' | 'ok' | 'worried' | 'over';

// Same thresholds as the Home limit bar: orange from 85 %, red past 100 %.
export const moodFor = (used: number): Mood =>
  used > 1 ? 'over' : used >= 0.85 ? 'worried' : used >= 0.5 ? 'ok' : 'happy';

export interface MascotHandle {
  hop: (alarmed?: boolean) => void;
  wave: () => void;
}

interface MascotProps {
  size?: number;
  mood?: Mood;
  // Wave hello once after mounting.
  greet?: boolean;
  shadow?: boolean;
  ref?: Ref<MascotHandle>;
}

// Penny's drawing on a 120-unit canvas. Paths are baked in canvas coordinates: no clip paths,
// SVG transforms or focal points, which react-native-svg draws differently per platform.
const BODY =
  'M60 18C86.5 18 103.5 39 103.5 67C103.5 93 88 107.5 60 107.5C32 107.5 16.5 93 16.5 67C16.5 39 33.5 18 60 18Z';
// Rims of light hugging the inside of her outline: the blue key light top-right, the bounce left.
const KEY_RIM =
  'M47.6 19.7C48.6 19.5 51.6 18.7 53.6 18.4C55.5 18.1 57.2 18 59.2 18C61.2 18 63.6 18.1 65.6 18.3C67.7 18.6 69.8 19 71.7 19.5C73.6 20 75.5 20.7 77.3 21.4C79.1 22.2 80.7 23 82.4 24.1C84.2 25.2 86.1 26.6 87.6 27.9C89.2 29.2 90.4 30.4 91.7 32C93 33.6 94.5 35.5 95.6 37.3C96.7 39 97.6 40.7 98.4 42.5C99.3 44.4 100.1 46.4 100.7 48.3C101.3 50.1 101.7 51.7 102.1 53.6C102.5 55.6 102.9 58.1 103.2 60.2C103.4 62.2 103.5 64.1 103.5 66.1C103.5 68.2 103.4 70.5 103.3 72.5C103.1 74.5 102.5 77.4 102.4 78.3C102.5 77.4 102.9 74.5 103 72.5C103.1 70.4 103 68.2 102.9 66.1C102.8 64.1 102.5 62.3 102.2 60.3C101.8 58.2 101.3 55.8 100.8 53.9C100.3 52 99.8 50.6 99.1 48.8C98.4 47 97.6 45.1 96.7 43.3C95.8 41.6 94.9 40.1 93.8 38.4C92.7 36.7 91.3 34.9 90 33.4C88.8 32 87.6 30.8 86.2 29.6C84.8 28.3 83 26.9 81.4 25.8C79.8 24.8 78.3 23.9 76.6 23.1C74.9 22.3 73.2 21.5 71.3 20.9C69.5 20.3 67.5 19.8 65.5 19.4C63.5 19 61.2 18.8 59.2 18.7C57.2 18.6 55.5 18.5 53.6 18.7C51.7 18.9 48.6 19.5 47.6 19.7Z';
const BOUNCE_RIM =
  'M40.7 104.6C39.7 104.1 36.4 102.9 34.5 101.9C32.6 100.8 30.9 99.7 29.2 98.3C27.5 96.8 25.7 95 24.4 93.3C23 91.6 21.9 89.8 20.9 87.9C20 86 19.1 83.8 18.5 81.7C17.9 79.7 17.4 77.7 17.1 75.5C16.8 73.3 16.6 70.9 16.5 68.6C16.5 66.3 16.5 63.9 16.7 61.8C16.8 59.7 17 58.2 17.4 56C17.8 53.9 18.4 51.2 19.1 49C19.7 46.9 20.4 45.2 21.3 43.2C22.1 41.3 23.9 38.3 24.4 37.3C23.9 38.3 22.3 41.3 21.5 43.3C20.7 45.3 20.2 47.1 19.7 49.2C19.1 51.3 18.6 54.1 18.4 56.2C18.1 58.3 18 59.9 17.9 61.9C17.9 64 17.9 66.4 18 68.6C18.1 70.8 18.3 73.1 18.7 75.2C19 77.4 19.4 79.3 20 81.3C20.6 83.3 21.3 85.4 22.2 87.3C23.1 89.2 24 90.9 25.2 92.6C26.5 94.4 28.1 96.2 29.6 97.7C31.2 99.2 32.8 100.4 34.7 101.6C36.5 102.7 39.7 104.1 40.7 104.6Z';
const SHEEN =
  'M86.5 41.7C84.6 44 79.5 42.9 75 39.1C70.6 35.4 68.5 30.5 70.5 28.3C72.4 26 77.5 27.1 82 30.9C86.4 34.6 88.5 39.5 86.5 41.7Z';
const ARM_L =
  'M20.4 58.6C17.2 63.7 12.1 67.7 9.3 72.5C7.3 76 8.4 79.8 11.3 81.5C14.2 83.2 18.1 82.2 20.1 78.7C22.9 73.9 23.8 67.5 26.6 62.2Z';
const ARM_L_RIM =
  'M19.3 60.2C19 60.5 18.2 61.7 17.6 62.4C17 63.1 16.4 63.8 15.7 64.5C15.1 65.2 14.5 65.9 13.8 66.6C13.2 67.4 12.5 68.2 11.9 68.9C11.3 69.6 10.8 70.3 10.3 71.1C9.8 71.8 9.2 72.6 8.8 73.5C8.5 74.4 8.3 75.4 8.3 76.4C8.3 77.3 8.5 78.2 8.9 79C9.4 79.8 10 80.7 10.8 81.2C11.5 81.7 13 82.1 13.4 82.3C13 82 11.6 81.5 11 80.9C10.4 80.3 10 79.4 9.7 78.6C9.5 77.9 9.5 77.1 9.6 76.3C9.6 75.6 9.8 74.8 10.1 74.1C10.4 73.3 10.9 72.6 11.4 71.8C11.8 71.1 12.3 70.4 12.8 69.6C13.3 68.9 13.9 68 14.5 67.2C15.1 66.5 15.6 65.7 16.2 64.9C16.7 64.1 17.2 63.3 17.8 62.5C18.3 61.8 19.1 60.6 19.3 60.2Z';
// The right arm's -30° rest pose is drawn in, so the wave rotates from 0.
const ARM_R =
  'M93.4 62.2C96.2 67.5 97.1 73.9 99.9 78.7C101.9 82.2 105.8 83.2 108.7 81.5C111.6 79.8 112.7 76 110.7 72.5C107.9 67.7 102.8 63.7 99.6 58.6Z';
const ARM_R_LIT =
  'M111.5 77.8C111.5 77.4 111.7 76.3 111.7 75.5C111.6 74.7 111.3 73.9 111 73.2C110.7 72.5 110.2 71.7 109.7 71.1C109.3 70.4 108.8 69.8 108.3 69.2C107.8 68.6 107.3 68 106.8 67.3C106.3 66.7 105.7 66.1 105.2 65.5C104.6 64.9 104 64.3 103.5 63.7C103 63.1 102.5 62.6 102 62C101.6 61.3 100.9 60.5 100.6 60C100.2 59.5 99.9 59 99.7 58.8C99.8 59 100 59.6 100.3 60.2C100.5 60.8 101 61.8 101.4 62.5C101.8 63.2 102.1 63.9 102.6 64.5C103 65.2 103.5 65.9 104 66.6C104.5 67.2 105.1 67.8 105.6 68.4C106.1 69 106.7 69.5 107.2 70.1C107.7 70.6 108.2 71.1 108.8 71.7C109.3 72.3 109.9 72.9 110.3 73.5C110.8 74.2 111.1 74.8 111.3 75.5C111.5 76.2 111.5 77.4 111.5 77.8Z';
const HAPPY_EYES = [
  'M39.6 65.2C39.2 60.2 41.9 56 45.5 56C49.1 56 51.8 60.2 51.4 65.2C51.2 66.4 50 66.7 49 66.2C47.8 65.5 46.7 65.1 45.5 65.1C44.3 65.1 43.2 65.5 42 66.2C41 66.7 39.8 66.4 39.6 65.2Z',
  'M68.6 65.2C68.2 60.2 70.9 56 74.5 56C78.1 56 80.8 60.2 80.4 65.2C80.2 66.4 79 66.7 78 66.2C76.8 65.5 75.7 65.1 74.5 65.1C73.3 65.1 72.2 65.5 71 66.2C70 66.7 68.8 66.4 68.6 65.2Z',
];
const MOUTH = 'M49 77.5C54.5 80.2 65.5 80.2 71 77.5C70 87 65 90.8 60 90.8C55 90.8 50 87 49 77.5Z';
const TONGUE =
  'M55.8 86.6C55.8 86.4 56.2 85.8 56.6 85.6C57 85.3 57.8 85.1 58.4 85C59 84.8 59.7 84.8 60.4 84.8C61.1 84.8 61.8 85 62.4 85.1C63 85.3 63.8 85.6 64 85.9C64.3 86.2 64 86.8 63.7 87.1C63.4 87.4 62.8 87.7 62.3 87.9C61.8 88.2 61.3 88.3 60.8 88.4C60.3 88.4 59.7 88.4 59.2 88.4C58.7 88.3 58.2 88.2 57.7 87.9C57.2 87.7 56.6 87.3 56.3 87.1C56 86.9 55.7 86.9 55.8 86.6Z';
const DROP =
  'M21.5 30C21.5 30 17.6 35.3 17.6 38C17.6 40.3 19.4 42 21.5 42C23.6 42 25.4 40.3 25.4 38C25.4 35.3 21.5 30 21.5 30Z';
const STEM = 'M60 22C59.7 18.5 60 15.6 60.9 13.4';

// Gradient vectors as fractions of the shape's bounding box: x1, y1, x2, y2.
type Vec = [number, number, number, number];
const KEY_VEC: Vec = [-0.135, 1.028, 0.794, 0.166];
const ARM_L_VEC: Vec = [0.829, 0.076, 0.16, 0.968];
const ARM_R_VEC: Vec = [0.877, 0.493, 0.288, 0.755];

// The sprout carries the mood: leaves perk up when she's happy and droop, narrowing, as the
// day's budget runs out. l/r: leaf, lv/rv: vein, re: the right leaf's lit edge.
interface Sprout {
  l: string;
  lv: string;
  lg: Vec;
  r: string;
  re: string;
  rv: string;
  rg: Vec;
}
const SPROUTS: Record<Mood, Sprout> = {
  happy: {
    l: 'M59 13.5C56.8 8.1 50 3.5 41.4 3.1C42.2 9.8 48.7 14.4 59 13.5Z',
    lv: 'M57.7 12.6Q50.9 7.3 43.4 4.4',
    lg: [1, 1, -0.8, -0.8],
    r: 'M61.2 13C62.3 5.2 70 -0.5 81.4 -1.8C81.3 6 74.6 12.5 61.2 13Z',
    re: 'M61.2 13C62.3 5.2 70 -0.5 81.4 -1.8',
    rv: 'M62.6 11.8Q69.7 4.2 79.7 -0.7',
    rg: [0, 1, 1, 0],
  },
  ok: {
    l: 'M59 13.5C56 8.5 48.5 5 40 6C41.8 12.5 49 16 59 13.5Z',
    lv: 'M57.6 12.8Q50 8.6 42.2 6.9',
    lg: [1, 0.904, -0.8, -0.723],
    r: 'M61.2 13C63.5 5.5 72 1 83.5 1.5C82.2 9.2 74.5 14.6 61.2 13Z',
    re: 'M61.2 13C63.5 5.5 72 1 83.5 1.5',
    rv: 'M62.8 12Q71 5.6 81.6 2.4',
    rg: [0, 1, 1, 0],
  },
  worried: {
    l: 'M59 13.5C55.4 9.2 47.6 7.5 39.3 11C41.9 16 49.4 17.2 59 13.5Z',
    lv: 'M57.5 13Q49.5 10.4 41.6 11',
    lg: [1, 0.673, -0.8, -0.045],
    r: 'M61.2 13C65.1 6.7 74.3 6.3 85.4 13.4C82.4 18 73.8 18.3 61.2 13Z',
    re: 'M61.2 13C65.1 6.7 74.3 6.3 85.4 13.4',
    rv: 'M63 12.4Q72.4 9.5 83.4 12.8',
    rg: [0, 0.551, 1, 0.595],
  },
  over: {
    l: 'M59 13.5C55.4 9.4 47.6 8.1 39.3 12C41.9 16.4 49.5 17.1 59 13.5Z',
    lv: 'M57.5 13Q49.5 10.7 41.6 11.8',
    lg: [1, 0.625, -0.8, 0.182],
    r: 'M61.2 13C66.2 8.1 75.8 11.2 86.2 23.7C82 25.3 72.9 21.3 61.2 13Z',
    re: 'M61.2 13C66.2 8.1 75.8 11.2 86.2 23.7',
    rv: 'M63.1 12.8Q73.1 13 84.1 21.7',
    rg: [0, 0.166, 1, 0.986],
  },
};

// [x, y, w, h] of each rig layer on the canvas; its Svg draws in canvas coordinates. The eyes,
// coin and shadow boxes are centred on the point they scale about.
type Box = [number, number, number, number];
const FULL: Box = [0, 0, 120, 120];
const TORSO: Box = [8, 17, 97, 95];
// Taller than the canvas: perky leaves reach above its top edge.
const SPROUT: Box = [34, -6, 56, 30];
const ARM: Box = [91, 56, 23, 29];
const EYES: Box = [35, 53, 50, 23];
const COIN: Box = [69, 13, 20, 20];
const SHADOW: Box = [28, 104.5, 64, 12];

const pivot = ([x, y, w, h]: Box, px: number, py: number) =>
  `${((px - x) / w) * 100}% ${((py - y) / h) * 100}%`;
const SPROUT_PIVOT = pivot(SPROUT, 60, 20);
const ARM_PIVOT = pivot(ARM, 98, 63);

// Eye beads: radii, then the key light's glint and a faint lower spark as [dx, y, r].
type Dot = [number, number, number];
const EYE: Record<Mood, { rx: number; ry: number; glint: Dot; spark: Dot }> = {
  // Happy's beads are half-moons (HAPPY_EYES), so only the glints are used.
  happy: { rx: 0, ry: 0, glint: [2.3, 59.7, 2.3], spark: [-2.7, 63.6, 0.9] },
  ok: { rx: 6.3, ry: 8.1, glint: [2.3, 61.1, 2.4], spark: [-2.4, 68.6, 1.1] },
  worried: { rx: 6.3, ry: 8.1, glint: [2.3, 61.1, 2.4], spark: [-2.4, 68.6, 1.1] },
  over: { rx: 4.1, ry: 4.7, glint: [1.5, 62.5, 1.6], spark: [-1.6, 66.9, 0.7] },
};
const CHEEK: Record<Mood, number> = { happy: 0.5, ok: 0.38, worried: 0.22, over: 0 };

const RUPEE =
  'M76.2 18.5H82.2M76.2 21H82.2M76.2 18.5H78.3C80.1 18.5 81 19.6 81 21C81 22.4 79.9 23.4 78.2 23.4H76.6L80.9 27.4';

type StopSpec = [offset: number, color: string, opacity?: number];
const ramp = (stops: StopSpec[]) =>
  stops.map(([offset, color, opacity = 1]) => (
    <Stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
  ));
const vec = ([x1, y1, x2, y2]: Vec) => ({ x1, y1, x2, y2 });

// "Penny": Finora's guide, a blue sprout-blob drawn with light instead of outlines. One blue
// key light (top-right) shapes her in every mood; the mood shows in her face and her sprout.
// Every moving part is its own layer whose transform GSAP drives: she breathes, blinks, looks
// around and sways her sprout on a loop, and hops (flipping a coin) or waves on request.
export function Mascot({ size = 120, mood = 'happy', greet, shadow = true, ref }: MascotProps) {
  const { c, scheme } = useTheme();
  const reduced = useReducedMotion();
  const u = size / 120;
  // Gradient ids are global on web, and useId's punctuation breaks url(#…).
  const uid = useId().replace(/\W/g, '');
  const id = (name: string) => name + uid;
  const url = (name: string) => `url(#${name}${uid})`;

  const breathe = useMV(0);
  const hopY = useMV(0);
  const squash = useMV(0);
  const tilt = useMV(0);
  const blink = useMV(1);
  const lookX = useMV(0);
  const lookY = useMV(0);
  const arm = useMV(0);
  const sway = useMV(-1);
  const coin = useMV(0);

  useTimeline(
    (tl) => {
      tl.to(breathe, { v: 1, duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: 1 });
    },
    [],
    { loop: true }
  );
  useTimeline(
    (tl) => {
      tl.to(sway, { v: 1, duration: 2.3, ease: 'sine.inOut', yoyo: true, repeat: 1 });
    },
    [],
    { loop: true }
  );
  useTimeline(
    (tl) => {
      const shut = { v: 0.08, duration: 0.07, ease: 'power1.in' };
      const open = { v: 1, duration: 0.12, ease: 'power1.out' };
      tl.to(blink, shut, 2.6).to(blink, open).to(blink, shut, 5.4).to(blink, open);
      tl.to(blink, shut, '+=0.08').to(blink, open).to({}, { duration: 1.2 });
    },
    [],
    { loop: true }
  );
  useTimeline(
    (tl) => {
      const glance = { duration: 0.35, ease: 'power2.inOut' };
      tl.to(lookX, { v: 1, ...glance }, 1.4).to(lookY, { v: -0.6, ...glance }, '<');
      tl.to(lookX, { v: -1, ...glance }, 3.4).to(lookY, { v: 0.4, ...glance }, '<');
      tl.to(lookX, { v: 0, ...glance }, 5).to(lookY, { v: 0, ...glance }, '<');
      tl.to({}, { duration: 2 });
    },
    [],
    { loop: true }
  );

  const wave = () => {
    if (reduced) return;
    gsap.killTweensOf(arm);
    gsap
      .timeline()
      .to(arm, { v: 1, duration: 0.32, ease: 'back.out(2.4)' })
      .to(arm, { v: 0.78, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 5 })
      .to(arm, { v: 0, duration: 0.4, ease: 'power2.inOut' });
  };

  const hop = (alarmed = false) => {
    if (reduced) return;
    gsap.killTweensOf([hopY, squash, tilt, coin]);
    const tl = gsap.timeline();
    // Anticipate, jump, stretch, land, settle.
    tl.to(squash, { v: 1, duration: 0.12, ease: 'power2.out' })
      .to(squash, { v: -0.7, duration: 0.14, ease: 'power2.out' })
      .to(hopY, { v: 1, duration: 0.24, ease: 'power2.out' }, '<')
      .to(hopY, { v: 0, duration: 0.2, ease: 'power2.in' })
      .to(squash, { v: 0.9, duration: 0.08 }, '>-0.04')
      .to(squash, { v: 0, duration: 0.7, ease: 'elastic.out(1.1, 0.35)' });
    if (alarmed) {
      tl.to(tilt, { v: -11, duration: 0.06 }, 0.5)
        .to(tilt, { v: 11, duration: 0.07, yoyo: true, repeat: 4 })
        .to(tilt, { v: 0, duration: 0.3, ease: 'elastic.out(1, 0.4)' });
    } else {
      tl.fromTo(coin, { v: 0 }, { v: 1, duration: 0.85, ease: 'none' }, 0.2);
    }
  };

  useImperativeHandle(ref, () => ({ hop, wave }));

  useEffect(() => {
    if (!greet) return;
    const t = setTimeout(wave, 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [greet]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -hopY.sv.value * 26 * u },
      { rotate: `${tilt.sv.value}deg` },
      { scaleX: 1 - 0.02 * breathe.sv.value + 0.12 * squash.sv.value },
      { scaleY: 1 + 0.035 * breathe.sv.value - 0.14 * squash.sv.value },
    ],
  }));
  // The shadow's gradient carries its strength; it fades and shrinks as she leaves the ground.
  const shadowStyle = useAnimatedStyle(() => ({
    opacity: 1 - 0.5 * hopY.sv.value,
    transform: [{ scaleX: 1 - 0.3 * hopY.sv.value + 0.1 * squash.sv.value }],
  }));
  const eyesStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.sv.value }] }));
  const pupilsStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: lookX.sv.value * 3 * u }, { translateY: lookY.sv.value * 2.5 * u }],
  }));
  // The pivot lives in the animated style: on Android a static transformOrigin plus an animated
  // rotation left the sprout invisible.
  const armStyle = useAnimatedStyle(() => ({
    transformOrigin: ARM_PIVOT,
    transform: [{ rotate: `${-122 * arm.sv.value}deg` }],
  }));
  const sproutStyle = useAnimatedStyle(() => ({
    transformOrigin: SPROUT_PIVOT,
    transform: [{ rotate: `${sway.sv.value * 7 - squash.sv.value * 10}deg` }],
  }));
  const coinStyle = useAnimatedStyle(() => {
    const p = coin.sv.value;
    return {
      opacity: p > 0.02 && p < 0.98 ? 1 : 0,
      transform: [
        { translateY: -Math.sin(Math.PI * p) * 46 * u },
        { translateX: p * 10 * u },
        { scaleX: Math.cos(p * Math.PI * 4) },
      ],
    };
  });

  const full = { width: size, height: size };
  const frame = ([x, y, w, h]: Box) => ({ left: x * u, top: y * u, width: w * u, height: h * u });
  const draw = ([x, y, w, h]: Box) => ({
    width: w * u,
    height: h * u,
    viewBox: `${x} ${y} ${w} ${h}`,
  });

  const sprout = SPROUTS[mood];
  // Worried and over turn the leaves orange or red (tips lit yellow or coral), and the stem goes
  // navy: warm paint touching her blue anti-aliases to violet.
  const warm = mood === 'worried' || mood === 'over';
  const hue = mood === 'over' ? c.red : c.orange;
  const leaf = ramp([
    [0, warm ? hue : c.brandDeep],
    [0.45, warm ? hue : c.brand],
    [1, mood === 'over' ? c.coral : warm ? c.yellow : c.glow],
  ]);
  // Red leaves on a night screen sit in a ring of the ground, at least a pixel wide at any size,
  // so they never anti-alias into the blue glow behind them.
  const ring = mood === 'over' && scheme === 'dark';
  const eye = EYE[mood];
  const cheek = CHEEK[mood];
  const line = {
    stroke: c.ink,
    strokeWidth: 3.2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={full}>
      {shadow && (
        <Animated.View style={[styles.abs, frame(SHADOW), shadowStyle]}>
          <Svg {...draw(SHADOW)}>
            <Defs>
              <RadialGradient id={id('shadow')}>
                {ramp([
                  [0, c.black, 0.5],
                  [0.6, c.black, 0.22],
                  [1, c.black, 0],
                ])}
              </RadialGradient>
            </Defs>
            <Ellipse cx={60} cy={110.5} rx={30} ry={4.6} fill={url('shadow')} />
          </Svg>
        </Animated.View>
      )}
      <Animated.View style={[styles.abs, full, styles.fromGround, bodyStyle]}>
        {mood === 'happy' && (
          // A blue glow, strongest around her head and gone by her feet.
          <Svg style={styles.abs} {...draw(FULL)}>
            <Defs>
              <RadialGradient id={id('aura')} cy={0.42}>
                {ramp([
                  [0.55, c.brand, 0.3],
                  [0.72, c.brand, 0.18],
                  [0.86, c.brand, 0.07],
                  [1, c.brand, 0],
                ])}
              </RadialGradient>
            </Defs>
            <Rect
              width={120}
              height={120}
              fill={url('aura')}
              opacity={scheme === 'light' ? 0.4 : 1}
            />
          </Svg>
        )}
        <Animated.View style={[styles.abs, frame(COIN), coinStyle]}>
          <Svg {...draw(COIN)}>
            <Defs>
              <LinearGradient id={id('coin')} x1={1} y1={0} x2={0} y2={1}>
                {ramp([
                  [0, c.white],
                  [0.45, c.yellow],
                  [1, c.orange],
                ])}
              </LinearGradient>
            </Defs>
            <Circle cx={79} cy={23} r={9.5} fill={c.orange} />
            <Circle cx={79.6} cy={22.4} r={8.4} fill={url('coin')} />
            <Circle
              cx={79.6}
              cy={22.4}
              r={6.3}
              stroke={c.orange}
              strokeWidth={0.8}
              fill="none"
              opacity={0.7}
            />
            <Path d={RUPEE} {...line} strokeWidth={1.3} opacity={0.3} />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.abs, frame(SPROUT), sproutStyle]}>
          <Svg {...draw(SPROUT)}>
            <Defs>
              <LinearGradient id={id('leafL')} {...vec(sprout.lg)}>
                {leaf}
              </LinearGradient>
              <LinearGradient id={id('leafR')} {...vec(sprout.rg)}>
                {leaf}
              </LinearGradient>
            </Defs>
            <Path d={STEM} {...line} stroke={warm ? c.navy : c.brandDeep} strokeWidth={2.8} />
            {ring && (
              <Path
                d={sprout.l + sprout.r}
                {...line}
                stroke={c.bg}
                strokeWidth={Math.max(3, 2.4 / u)}
              />
            )}
            <Path d={sprout.l} fill={url('leafL')} />
            <Path
              d={sprout.lv}
              {...line}
              stroke={warm ? c.white : c.brandHi}
              strokeWidth={0.8}
              opacity={0.45}
            />
            <Path d={sprout.r} fill={url('leafR')} />
            <Path d={sprout.re} {...line} stroke={c.onNight} strokeWidth={1.2} opacity={0.9} />
            <Path d={sprout.rv} {...line} stroke={c.white} strokeWidth={0.8} opacity={0.45} />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.abs, frame(ARM), armStyle]}>
          <Svg {...draw(ARM)}>
            <Defs>
              <LinearGradient id={id('armR')} {...vec(ARM_R_VEC)}>
                {ramp([
                  [0, c.brandHi],
                  [1, c.brandDeep],
                ])}
              </LinearGradient>
            </Defs>
            <Path d={ARM_R} fill={url('armR')} />
            <Path d={ARM_R_LIT} fill={c.glow} opacity={0.85} />
          </Svg>
        </Animated.View>
        <Svg style={[styles.abs, frame(TORSO)]} {...draw(TORSO)}>
          <Defs>
            <RadialGradient id={id('body')} cx={0.764} cy={0.117} r={1.103}>
              {ramp([
                [0, c.glow],
                [0.17, c.brandHi],
                [0.5, c.brand],
                [0.78, c.brandDeep],
                [1, c.navy],
              ])}
            </RadialGradient>
            <LinearGradient id={id('ao')} x1={0} y1={0.737} x2={0} y2={1}>
              {ramp([
                [0, c.navy, 0],
                [1, c.navy, 0.6],
              ])}
            </LinearGradient>
            <LinearGradient id={id('key')} {...vec(KEY_VEC)}>
              {ramp([
                [0.55, c.glow, 0.35],
                [0.8, c.white, 0.85],
                [1, c.white],
              ])}
            </LinearGradient>
            <RadialGradient id={id('sheen')}>
              {ramp([
                [0, c.white, 0.45],
                [1, c.white, 0],
              ])}
            </RadialGradient>
            <RadialGradient id={id('cheek')}>
              {ramp([
                [0, c.glow, cheek],
                [1, c.glow, 0],
              ])}
            </RadialGradient>
            <LinearGradient id={id('foot')} x1={0} y1={0} x2={0} y2={1}>
              {ramp([
                [0, c.brandDeep],
                [1, c.navy],
              ])}
            </LinearGradient>
            <LinearGradient id={id('armL')} {...vec(ARM_L_VEC)}>
              {ramp([
                [0, c.brandDeep],
                [1, c.navy],
              ])}
            </LinearGradient>
            <LinearGradient id={id('drop')} x1={0} y1={0} x2={0} y2={1}>
              {ramp([
                [0, c.white],
                [1, c.brandHi],
              ])}
            </LinearGradient>
          </Defs>
          <Path d={ARM_L} fill={url('armL')} />
          <Path d={ARM_L_RIM} fill={c.brandHi} opacity={0.6} />
          <Ellipse cx={45} cy={106.6} rx={9.2} ry={4.3} fill={url('foot')} />
          <Ellipse cx={75} cy={106.6} rx={9.2} ry={4.3} fill={url('foot')} />
          <Path d={BODY} fill={url('body')} />
          <Path d={BODY} fill={url('ao')} />
          <Path d={BOUNCE_RIM} fill={c.brandHi} opacity={0.6} />
          <Path d={KEY_RIM} fill={url('key')} />
          <Path d={SHEEN} fill={url('sheen')} />
          {cheek > 0 && (
            <>
              <Ellipse cx={34.5} cy={78.5} rx={6.6} ry={4} fill={url('cheek')} />
              <Ellipse cx={85.5} cy={78.5} rx={6.6} ry={4} fill={url('cheek')} />
            </>
          )}
          {mood === 'happy' && (
            <>
              <Path d={MOUTH} fill={c.night} />
              <Path d={TONGUE} fill={c.coral} />
            </>
          )}
          {mood === 'ok' && <Path d="M52.5 80.5Q60 86.5 67.5 80.5" {...line} />}
          {mood === 'worried' && (
            <>
              <Path d="M51 83.5Q55.5 79.8 60 83.5Q64.5 87.2 69 83.5" {...line} />
              <Path
                d="M37 53Q42.5 51.2 48 46.6M83 53Q77.5 51.2 72 46.6"
                {...line}
                strokeWidth={3.4}
              />
              <Path d={DROP} fill={url('drop')} />
            </>
          )}
          {mood === 'over' && (
            <>
              <Ellipse cx={60} cy={85} rx={4.8} ry={5.8} fill={c.night} />
              <Path d="M36 49Q41.5 44.6 48 43.6M84 49Q78.5 44.6 72 43.6" {...line} />
            </>
          )}
        </Svg>
        <Animated.View style={[styles.abs, frame(EYES), eyesStyle]}>
          {mood === 'over' && (
            // Shock: the whites pop open around small pupils, which dart inside them.
            <Svg style={styles.abs} {...draw(EYES)}>
              <Defs>
                <LinearGradient id={id('white')} x1={0} y1={0} x2={0} y2={1}>
                  {ramp([
                    [0, c.glow],
                    [0.35, c.white],
                  ])}
                </LinearGradient>
              </Defs>
              <Ellipse cx={45.5} cy={64.5} rx={8} ry={9} fill={url('white')} />
              <Ellipse cx={74.5} cy={64.5} rx={8} ry={9} fill={url('white')} />
            </Svg>
          )}
          <Animated.View style={[styles.abs, pupilsStyle]}>
            <Svg {...draw(EYES)}>
              <Defs>
                <RadialGradient id={id('bead')} cy={0.86} r={0.72}>
                  {ramp([
                    [0, c.brandDeep],
                    [0.48, c.navy],
                    [1, c.ink],
                  ])}
                </RadialGradient>
              </Defs>
              {[45.5, 74.5].map((x, i) => (
                <Fragment key={x}>
                  {mood === 'happy' ? (
                    <Path d={HAPPY_EYES[i]} fill={url('bead')} />
                  ) : (
                    <Ellipse cx={x} cy={64.5} rx={eye.rx} ry={eye.ry} fill={url('bead')} />
                  )}
                  <Circle cx={x + eye.glint[0]} cy={eye.glint[1]} r={eye.glint[2]} fill={c.white} />
                  <Circle
                    cx={x + eye.spark[0]}
                    cy={eye.spark[1]}
                    r={eye.spark[2]}
                    fill={c.white}
                    opacity={0.55}
                  />
                </Fragment>
              ))}
            </Svg>
          </Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute', left: 0, top: 0 },
  fromGround: { transformOrigin: '50% 90%' },
});
