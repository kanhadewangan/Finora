/*
  Penny, Finora's mascot, as a live SVG: her paths, gradients, moods and timings come from the app
  (spendify/src/components/Mascot.tsx), her colours from its light scheme (src/lib/theme.ts).

    <div data-penny data-penny-mood="happy" aria-hidden="true"></div>   mounted on load; the host's width sets her size
    data-penny-follow: her eyes follow a mouse pointer
    import { mountPenny, pennyFor, moodFor } from './assets/finora/penny/penny.js';
    mountPenny(el, { mood, size }) -> { setMood(m), hop({ coin, alarmed }), wave(), lookAt(pageX, pageY), destroy(), mood }

  Events, on any element (Penny in the same section or footer reacts):
    new CustomEvent('finora:spend', { bubbles: true, detail: { amount, merchant, category } })
      she hops with a coin; worried or over, she hops with an alarmed shake instead
    new CustomEvent('finora:ignored', { bubbles: true })   a small alarmed tilt

  Loops (breathe, sway, blink, glance) run only on screen, get the kit's pause button, and hold her
  resting pose on phones, under reduced motion and with <html data-motion="off">. A hop or wave under
  reduced motion is an opacity pulse.
*/
import { pausable, reduced } from '../../ui/ui.js';

// The app's thresholds (Mascot.tsx): orange from 85 %, red past 100 %.
export const moodFor = used => (used > 1 ? 'over' : used >= 0.85 ? 'worried' : used >= 0.5 ? 'ok' : 'happy');

// theme.ts, light scheme
const C = {
  brand: '#3D72F5', brandHi: '#86A6FF', brandDeep: '#2350D6', glow: '#D4DFFF', navy: '#0E1D5C', night: '#05060A',
  onNight: '#F4F6FB', ink: '#081029', coral: '#FF8A7A', white: '#FFFFFF', black: '#000000',
  red: '#E5483A', orange: '#F29A1F', yellow: '#F2C21A',
};

// Mascot.tsx, on its 120-unit canvas
const BODY = 'M60 18C86.5 18 103.5 39 103.5 67C103.5 93 88 107.5 60 107.5C32 107.5 16.5 93 16.5 67C16.5 39 33.5 18 60 18Z';
const KEY_RIM = 'M47.6 19.7C48.6 19.5 51.6 18.7 53.6 18.4C55.5 18.1 57.2 18 59.2 18C61.2 18 63.6 18.1 65.6 18.3C67.7 18.6 69.8 19 71.7 19.5C73.6 20 75.5 20.7 77.3 21.4C79.1 22.2 80.7 23 82.4 24.1C84.2 25.2 86.1 26.6 87.6 27.9C89.2 29.2 90.4 30.4 91.7 32C93 33.6 94.5 35.5 95.6 37.3C96.7 39 97.6 40.7 98.4 42.5C99.3 44.4 100.1 46.4 100.7 48.3C101.3 50.1 101.7 51.7 102.1 53.6C102.5 55.6 102.9 58.1 103.2 60.2C103.4 62.2 103.5 64.1 103.5 66.1C103.5 68.2 103.4 70.5 103.3 72.5C103.1 74.5 102.5 77.4 102.4 78.3C102.5 77.4 102.9 74.5 103 72.5C103.1 70.4 103 68.2 102.9 66.1C102.8 64.1 102.5 62.3 102.2 60.3C101.8 58.2 101.3 55.8 100.8 53.9C100.3 52 99.8 50.6 99.1 48.8C98.4 47 97.6 45.1 96.7 43.3C95.8 41.6 94.9 40.1 93.8 38.4C92.7 36.7 91.3 34.9 90 33.4C88.8 32 87.6 30.8 86.2 29.6C84.8 28.3 83 26.9 81.4 25.8C79.8 24.8 78.3 23.9 76.6 23.1C74.9 22.3 73.2 21.5 71.3 20.9C69.5 20.3 67.5 19.8 65.5 19.4C63.5 19 61.2 18.8 59.2 18.7C57.2 18.6 55.5 18.5 53.6 18.7C51.7 18.9 48.6 19.5 47.6 19.7Z';
const BOUNCE_RIM = 'M40.7 104.6C39.7 104.1 36.4 102.9 34.5 101.9C32.6 100.8 30.9 99.7 29.2 98.3C27.5 96.8 25.7 95 24.4 93.3C23 91.6 21.9 89.8 20.9 87.9C20 86 19.1 83.8 18.5 81.7C17.9 79.7 17.4 77.7 17.1 75.5C16.8 73.3 16.6 70.9 16.5 68.6C16.5 66.3 16.5 63.9 16.7 61.8C16.8 59.7 17 58.2 17.4 56C17.8 53.9 18.4 51.2 19.1 49C19.7 46.9 20.4 45.2 21.3 43.2C22.1 41.3 23.9 38.3 24.4 37.3C23.9 38.3 22.3 41.3 21.5 43.3C20.7 45.3 20.2 47.1 19.7 49.2C19.1 51.3 18.6 54.1 18.4 56.2C18.1 58.3 18 59.9 17.9 61.9C17.9 64 17.9 66.4 18 68.6C18.1 70.8 18.3 73.1 18.7 75.2C19 77.4 19.4 79.3 20 81.3C20.6 83.3 21.3 85.4 22.2 87.3C23.1 89.2 24 90.9 25.2 92.6C26.5 94.4 28.1 96.2 29.6 97.7C31.2 99.2 32.8 100.4 34.7 101.6C36.5 102.7 39.7 104.1 40.7 104.6Z';
const SHEEN = 'M86.5 41.7C84.6 44 79.5 42.9 75 39.1C70.6 35.4 68.5 30.5 70.5 28.3C72.4 26 77.5 27.1 82 30.9C86.4 34.6 88.5 39.5 86.5 41.7Z';
const ARM_L = 'M20.4 58.6C17.2 63.7 12.1 67.7 9.3 72.5C7.3 76 8.4 79.8 11.3 81.5C14.2 83.2 18.1 82.2 20.1 78.7C22.9 73.9 23.8 67.5 26.6 62.2Z';
const ARM_L_RIM = 'M19.3 60.2C19 60.5 18.2 61.7 17.6 62.4C17 63.1 16.4 63.8 15.7 64.5C15.1 65.2 14.5 65.9 13.8 66.6C13.2 67.4 12.5 68.2 11.9 68.9C11.3 69.6 10.8 70.3 10.3 71.1C9.8 71.8 9.2 72.6 8.8 73.5C8.5 74.4 8.3 75.4 8.3 76.4C8.3 77.3 8.5 78.2 8.9 79C9.4 79.8 10 80.7 10.8 81.2C11.5 81.7 13 82.1 13.4 82.3C13 82 11.6 81.5 11 80.9C10.4 80.3 10 79.4 9.7 78.6C9.5 77.9 9.5 77.1 9.6 76.3C9.6 75.6 9.8 74.8 10.1 74.1C10.4 73.3 10.9 72.6 11.4 71.8C11.8 71.1 12.3 70.4 12.8 69.6C13.3 68.9 13.9 68 14.5 67.2C15.1 66.5 15.6 65.7 16.2 64.9C16.7 64.1 17.2 63.3 17.8 62.5C18.3 61.8 19.1 60.6 19.3 60.2Z';
const ARM_R = 'M93.4 62.2C96.2 67.5 97.1 73.9 99.9 78.7C101.9 82.2 105.8 83.2 108.7 81.5C111.6 79.8 112.7 76 110.7 72.5C107.9 67.7 102.8 63.7 99.6 58.6Z';
const ARM_R_LIT = 'M111.5 77.8C111.5 77.4 111.7 76.3 111.7 75.5C111.6 74.7 111.3 73.9 111 73.2C110.7 72.5 110.2 71.7 109.7 71.1C109.3 70.4 108.8 69.8 108.3 69.2C107.8 68.6 107.3 68 106.8 67.3C106.3 66.7 105.7 66.1 105.2 65.5C104.6 64.9 104 64.3 103.5 63.7C103 63.1 102.5 62.6 102 62C101.6 61.3 100.9 60.5 100.6 60C100.2 59.5 99.9 59 99.7 58.8C99.8 59 100 59.6 100.3 60.2C100.5 60.8 101 61.8 101.4 62.5C101.8 63.2 102.1 63.9 102.6 64.5C103 65.2 103.5 65.9 104 66.6C104.5 67.2 105.1 67.8 105.6 68.4C106.1 69 106.7 69.5 107.2 70.1C107.7 70.6 108.2 71.1 108.8 71.7C109.3 72.3 109.9 72.9 110.3 73.5C110.8 74.2 111.1 74.8 111.3 75.5C111.5 76.2 111.5 77.4 111.5 77.8Z';
const HAPPY_EYES = [
  'M39.6 65.2C39.2 60.2 41.9 56 45.5 56C49.1 56 51.8 60.2 51.4 65.2C51.2 66.4 50 66.7 49 66.2C47.8 65.5 46.7 65.1 45.5 65.1C44.3 65.1 43.2 65.5 42 66.2C41 66.7 39.8 66.4 39.6 65.2Z',
  'M68.6 65.2C68.2 60.2 70.9 56 74.5 56C78.1 56 80.8 60.2 80.4 65.2C80.2 66.4 79 66.7 78 66.2C76.8 65.5 75.7 65.1 74.5 65.1C73.3 65.1 72.2 65.5 71 66.2C70 66.7 68.8 66.4 68.6 65.2Z',
];
const MOUTH = 'M49 77.5C54.5 80.2 65.5 80.2 71 77.5C70 87 65 90.8 60 90.8C55 90.8 50 87 49 77.5Z';
const TONGUE = 'M55.8 86.6C55.8 86.4 56.2 85.8 56.6 85.6C57 85.3 57.8 85.1 58.4 85C59 84.8 59.7 84.8 60.4 84.8C61.1 84.8 61.8 85 62.4 85.1C63 85.3 63.8 85.6 64 85.9C64.3 86.2 64 86.8 63.7 87.1C63.4 87.4 62.8 87.7 62.3 87.9C61.8 88.2 61.3 88.3 60.8 88.4C60.3 88.4 59.7 88.4 59.2 88.4C58.7 88.3 58.2 88.2 57.7 87.9C57.2 87.7 56.6 87.3 56.3 87.1C56 86.9 55.7 86.9 55.8 86.6Z';
const DROP = 'M21.5 30C21.5 30 17.6 35.3 17.6 38C17.6 40.3 19.4 42 21.5 42C23.6 42 25.4 40.3 25.4 38C25.4 35.3 21.5 30 21.5 30Z';
const STEM = 'M60 22C59.7 18.5 60 15.6 60.9 13.4';
const RUPEE = 'M76.2 18.5H82.2M76.2 21H82.2M76.2 18.5H78.3C80.1 18.5 81 19.6 81 21C81 22.4 79.9 23.4 78.2 23.4H76.6L80.9 27.4';
const KEY_VEC = [-0.135, 1.028, 0.794, 0.166];
const ARM_L_VEC = [0.829, 0.076, 0.16, 0.968];
const ARM_R_VEC = [0.877, 0.493, 0.288, 0.755];
// The sprout carries the mood. l/r: leaf, lv/rv: vein, re: the right leaf's lit edge, lg/rg: gradient
// vectors (x1 y1 x2 y2). Every mood's paths share their commands, so one morphs into another number by number.
const SPROUTS = {
  happy: { l: 'M59 13.5C56.8 8.1 50 3.5 41.4 3.1C42.2 9.8 48.7 14.4 59 13.5Z', lv: 'M57.7 12.6Q50.9 7.3 43.4 4.4', lg: '1 1 -0.8 -0.8',
    r: 'M61.2 13C62.3 5.2 70 -0.5 81.4 -1.8C81.3 6 74.6 12.5 61.2 13Z', re: 'M61.2 13C62.3 5.2 70 -0.5 81.4 -1.8', rv: 'M62.6 11.8Q69.7 4.2 79.7 -0.7', rg: '0 1 1 0' },
  ok: { l: 'M59 13.5C56 8.5 48.5 5 40 6C41.8 12.5 49 16 59 13.5Z', lv: 'M57.6 12.8Q50 8.6 42.2 6.9', lg: '1 0.904 -0.8 -0.723',
    r: 'M61.2 13C63.5 5.5 72 1 83.5 1.5C82.2 9.2 74.5 14.6 61.2 13Z', re: 'M61.2 13C63.5 5.5 72 1 83.5 1.5', rv: 'M62.8 12Q71 5.6 81.6 2.4', rg: '0 1 1 0' },
  worried: { l: 'M59 13.5C55.4 9.2 47.6 7.5 39.3 11C41.9 16 49.4 17.2 59 13.5Z', lv: 'M57.5 13Q49.5 10.4 41.6 11', lg: '1 0.673 -0.8 -0.045',
    r: 'M61.2 13C65.1 6.7 74.3 6.3 85.4 13.4C82.4 18 73.8 18.3 61.2 13Z', re: 'M61.2 13C65.1 6.7 74.3 6.3 85.4 13.4', rv: 'M63 12.4Q72.4 9.5 83.4 12.8', rg: '0 0.551 1 0.595' },
  over: { l: 'M59 13.5C55.4 9.4 47.6 8.1 39.3 12C41.9 16.4 49.5 17.1 59 13.5Z', lv: 'M57.5 13Q49.5 10.7 41.6 11.8', lg: '1 0.625 -0.8 0.182',
    r: 'M61.2 13C66.2 8.1 75.8 11.2 86.2 23.7C82 25.3 72.9 21.3 61.2 13Z', re: 'M61.2 13C66.2 8.1 75.8 11.2 86.2 23.7', rv: 'M63.1 12.8Q73.1 13 84.1 21.7', rg: '0 0.166 1 0.986' },
};
const LEAF = { happy: [C.brandDeep, C.brand, C.glow], ok: [C.brandDeep, C.brand, C.glow], worried: [C.orange, C.orange, C.yellow], over: [C.red, C.red, C.coral] };
// Eye beads: radii, then the key light's glint and a faint lower spark as [dx, y, r]; happy's beads are half-moons.
const EYE = {
  happy: { glint: [2.3, 59.7, 2.3], spark: [-2.7, 63.6, 0.9] },
  ok: { rx: 6.3, ry: 8.1, glint: [2.3, 61.1, 2.4], spark: [-2.4, 68.6, 1.1] },
  over: { rx: 4.1, ry: 4.7, glint: [1.5, 62.5, 1.6], spark: [-1.6, 66.9, 0.7] },
};
const CHEEK = { happy: 0.5, ok: 0.38, worried: 0.22, over: 0 };

const NUM = /-?\d*\.?\d+/g;
// a path (or vector) part way from a to b: both have the same commands, so their numbers pair up
const mix = (a, b, k) => { const to = b.match(NUM); let i = 0; return a.replace(NUM, n => +(+n + (to[i++] - n) * k).toFixed(2)); };

// GSAP's eases, as Mascot.tsx names them
const ease = {
  none: t => t,
  p1o: t => 1 - (1 - t) ** 2,
  p2o: t => 1 - (1 - t) ** 3,
  p2i: t => t ** 3,
  p2io: t => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  sio: t => -(Math.cos(Math.PI * t) - 1) / 2,
  back: s => t => 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2,
  elastic: (a, p) => { const q = p / (2 * Math.PI) * Math.asin(1 / a); return t => (t === 1 ? 1 : a * 2 ** (-10 * t) * Math.sin((t - q) * 2 * Math.PI / p) + 1); },
};
// [value, to, seconds, ease, at, legs (a yoyo's repeat + 1), from]: start times as GSAP places them in Mascot.tsx
const HOP = [
  ['squash', 1, 0.12, ease.p2o, 0], ['squash', -0.7, 0.14, ease.p2o, 0.12], ['hopY', 1, 0.24, ease.p2o, 0.12],
  ['hopY', 0, 0.2, ease.p2i, 0.36], ['squash', 0.9, 0.08, ease.p1o, 0.52], ['squash', 0, 0.7, ease.elastic(1.1, 0.35), 0.6],
];
const COIN = [['coin', 1, 0.85, ease.none, 0.2, 1, 0]];
const shake = (deg, at, hold) => [['tilt', -deg, 0.06, ease.p1o, at], ['tilt', deg, 0.07, ease.p1o, hold, 5], ['tilt', 0, 0.3, ease.elastic(1, 0.4), hold + 0.35]];
const ALARM = shake(11, 0.5, 1.3);      // tilts as she lands, holds through the settle, then shakes
const TILT = shake(6, 0, 0.06);         // finora:ignored: the shake alone, smaller
const WAVE = [['arm', 1, 0.32, ease.back(2.4), 0], ['arm', 0.78, 0.14, ease.sio, 0.32, 6], ['arm', 0, 0.4, ease.p2io, 1.16]];

const ROUND = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
const stops = list => list.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('');
const lin = (id, v, list, cls = '') => `<linearGradient${cls} id="${id}" x1="${v[0]}" y1="${v[1]}" x2="${v[2]}" y2="${v[3]}">${stops(list)}</linearGradient>`;
const rad = (id, attrs, list) => `<radialGradient id="${id}"${attrs}>${stops(list)}</radialGradient>`;
const r2 = n => +n.toFixed(2);

function draw(u, m) {
  const url = n => `url(#${u}${n})`, s = SPROUTS[m], leaf = LEAF[m].map((c, i) => [[0, 0.45, 1][i], c]);
  const eyes = [['happy', EYE.happy], ['ok worried', EYE.ok], ['over', EYE.over]].map(([ms, e]) => `<g data-m="${ms}">${[45.5, 74.5].map((x, i) =>
    (e.rx ? `<ellipse cx="${x}" cy="64.5" rx="${e.rx}" ry="${e.ry}" fill="${url('bead')}"/>` : `<path d="${HAPPY_EYES[i]}" fill="${url('bead')}"/>`) +
    `<circle cx="${r2(x + e.glint[0])}" cy="${e.glint[1]}" r="${e.glint[2]}" fill="${C.white}"/><circle cx="${r2(x + e.spark[0])}" cy="${e.spark[1]}" r="${e.spark[2]}" fill="${C.white}" opacity="0.55"/>`).join('')}</g>`).join('');
  return `<defs>${[
    rad(u + 'shadow', '', [[0, C.black, 0.5], [0.6, C.black, 0.22], [1, C.black, 0]]),
    rad(u + 'aura', ' cy="0.42"', [[0.55, C.brand, 0.3], [0.72, C.brand, 0.18], [0.86, C.brand, 0.07], [1, C.brand, 0]]),
    lin(u + 'coin', [1, 0, 0, 1], [[0, C.white], [0.45, C.yellow], [1, C.orange]]),
    lin(u + 'leafL', s.lg.split(' '), leaf, ' class="pn-leaf"'),
    lin(u + 'leafR', s.rg.split(' '), leaf, ' class="pn-leaf"'),
    lin(u + 'armR', ARM_R_VEC, [[0, C.brandHi], [1, C.brandDeep]]),
    rad(u + 'body', ' cx="0.764" cy="0.117" r="1.103"', [[0, C.glow], [0.17, C.brandHi], [0.5, C.brand], [0.78, C.brandDeep], [1, C.navy]]),
    lin(u + 'ao', [0, 0.737, 0, 1], [[0, C.navy, 0], [1, C.navy, 0.6]]),
    lin(u + 'key', KEY_VEC, [[0.55, C.glow, 0.35], [0.8, C.white, 0.85], [1, C.white]]),
    rad(u + 'sheen', '', [[0, C.white, 0.45], [1, C.white, 0]]),
    rad(u + 'cheek', '', [[0, C.glow], [1, C.glow, 0]]),
    lin(u + 'foot', [0, 0, 0, 1], [[0, C.brandDeep], [1, C.navy]]),
    lin(u + 'armL', ARM_L_VEC, [[0, C.brandDeep], [1, C.navy]]),
    lin(u + 'drop', [0, 0, 0, 1], [[0, C.white], [1, C.brandHi]]),
    lin(u + 'white', [0, 0, 0, 1], [[0, C.glow], [0.35, C.white]]),
    rad(u + 'bead', ' cy="0.86" r="0.72"', [[0, C.brandDeep], [0.48, C.navy], [1, C.ink]]),
  ].join('')}</defs>
<g class="pn-shadow"><ellipse cx="60" cy="110.5" rx="30" ry="4.6" fill="${url('shadow')}"/></g>
<g class="pn-hop"><g class="pn-tilt"><g class="pn-squash"><g class="pn-breathe">
<rect class="pn-aura" width="120" height="120" fill="${url('aura')}"/>
<g class="pn-coin"><circle cx="79" cy="23" r="9.5" fill="${C.orange}"/><circle cx="79.6" cy="22.4" r="8.4" fill="${url('coin')}"/><circle cx="79.6" cy="22.4" r="6.3" fill="none" stroke="${C.orange}" stroke-width="0.8" opacity="0.7"/><path d="${RUPEE}" ${ROUND} stroke="${C.ink}" stroke-width="1.3" opacity="0.3"/></g>
<g class="pn-sway"><g class="pn-sprout"><path class="pn-stem" d="${STEM}" ${ROUND} stroke-width="2.8"/><path data-k="l" d="${s.l}" fill="${url('leafL')}"/><path class="pn-lv" data-k="lv" d="${s.lv}" ${ROUND} stroke-width="0.8" opacity="0.45"/><path data-k="r" d="${s.r}" fill="${url('leafR')}"/><path data-k="re" d="${s.re}" ${ROUND} stroke="${C.onNight}" stroke-width="1.2" opacity="0.9"/><path data-k="rv" d="${s.rv}" ${ROUND} stroke="${C.white}" stroke-width="0.8" opacity="0.45"/></g></g>
<g class="pn-arm"><path d="${ARM_R}" fill="${url('armR')}"/><path d="${ARM_R_LIT}" fill="${C.glow}" opacity="0.85"/></g>
<path d="${ARM_L}" fill="${url('armL')}"/><path d="${ARM_L_RIM}" fill="${C.brandHi}" opacity="0.6"/>
<ellipse cx="45" cy="106.6" rx="9.2" ry="4.3" fill="${url('foot')}"/><ellipse cx="75" cy="106.6" rx="9.2" ry="4.3" fill="${url('foot')}"/>
<path d="${BODY}" fill="${url('body')}"/><path d="${BODY}" fill="${url('ao')}"/><path d="${BOUNCE_RIM}" fill="${C.brandHi}" opacity="0.6"/><path d="${KEY_RIM}" fill="${url('key')}"/><path d="${SHEEN}" fill="${url('sheen')}"/>
<g class="pn-cheeks"><ellipse cx="34.5" cy="78.5" rx="6.6" ry="4" fill="${url('cheek')}"/><ellipse cx="85.5" cy="78.5" rx="6.6" ry="4" fill="${url('cheek')}"/></g>
<g data-m="happy"><path d="${MOUTH}" fill="${C.night}"/><path d="${TONGUE}" fill="${C.coral}"/></g>
<g data-m="ok"><path d="M52.5 80.5Q60 86.5 67.5 80.5" ${ROUND} stroke="${C.ink}" stroke-width="3.2"/></g>
<g data-m="worried"><path d="M51 83.5Q55.5 79.8 60 83.5Q64.5 87.2 69 83.5" ${ROUND} stroke="${C.ink}" stroke-width="3.2"/><path d="M37 53Q42.5 51.2 48 46.6M83 53Q77.5 51.2 72 46.6" ${ROUND} stroke="${C.ink}" stroke-width="3.4"/><path d="${DROP}" fill="${url('drop')}"/></g>
<g data-m="over"><ellipse cx="60" cy="85" rx="4.8" ry="5.8" fill="${C.night}"/><path d="M36 49Q41.5 44.6 48 43.6M84 49Q78.5 44.6 72 43.6" ${ROUND} stroke="${C.ink}" stroke-width="3.2"/></g>
<g class="pn-blink"><g data-m="over"><ellipse cx="45.5" cy="64.5" rx="8" ry="9" fill="${url('white')}"/><ellipse cx="74.5" cy="64.5" rx="8" ry="9" fill="${url('white')}"/></g><g class="pn-look"><g class="pn-glance">${eyes}</g></g></g>
</g></g></g></g>`;
}

const live = new WeakMap();
let count = 0;

export function mountPenny(el, { mood = 'happy', size } = {}) {
  if (live.has(el)) return live.get(el).api;
  if (!SPROUTS[mood]) mood = 'happy';
  if (size) el.style.width = `${size}px`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'penny');
  svg.setAttribute('viewBox', '0 0 120 120');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.innerHTML = draw(`pn${++count}-`, mood);
  const $ = c => svg.querySelector(`.pn-${c}`);
  const L = { hop: $('hop'), tilt: $('tilt'), squash: $('squash'), shadow: $('shadow'), sprout: $('sprout'), coin: $('coin'), arm: $('arm'), look: $('look') };
  const P = Object.fromEntries([...svg.querySelectorAll('[data-k]')].map(p => [p.dataset.k, p]));
  const [gl, gr] = svg.querySelectorAll('.pn-leaf');
  let cur = { ...SPROUTS[mood] }, from = null, to = null;

  // the mood's colours and faces; CSS transitions run the change (cross-fades, leaf colours)
  const paint = m => {
    const warm = m === 'worried' || m === 'over';
    svg.dataset.mood = m;
    svg.querySelectorAll('.pn-leaf stop').forEach((s, i) => { s.style.stopColor = LEAF[m][i % 3]; });
    $('stem').style.stroke = warm ? C.navy : C.brandDeep;
    $('lv').style.stroke = warm ? C.white : C.brandHi;
    $('aura').style.opacity = m === 'happy' ? 0.4 : 0;
    $('cheeks').style.opacity = CHEEK[m];
    for (const g of svg.querySelectorAll('[data-m]')) {
      const on = g.dataset.m.split(' ').includes(m);
      g.style.opacity = on ? 1 : 0;
      g.style.transitionDuration = on ? '300ms' : '180ms';
    }
  };
  const drawSprout = () => {
    for (const k of ['l', 'lv', 'r', 're', 'rv']) P[k].setAttribute('d', cur[k]);
    for (const [g, k] of [[gl, 'lg'], [gr, 'rg']]) cur[k].split(' ').forEach((n, i) => g.setAttribute(['x1', 'y1', 'x2', 'y2'][i], n));
  };

  // one-shot motion: Mascot.tsx's timelines on plain values, each tween starting from where its value is
  const v = { hopY: 0, squash: 0, tilt: 0, coin: 0, arm: 0, morph: 0 };
  let tweens = [], raf = 0;
  const render = () => {
    const { hopY: h, squash: s, coin: p } = v;
    L.hop.style.transform = `translateY(${-26 * h}px)`;
    L.tilt.style.transform = `rotate(${v.tilt}deg)`;
    L.squash.style.transform = `scale(${1 + 0.12 * s}, ${1 - 0.14 * s})`;
    L.shadow.style.transform = `scaleX(${1 - 0.3 * h + 0.1 * s})`;
    L.shadow.style.opacity = 1 - 0.5 * h;
    L.sprout.style.transform = `rotate(${-10 * s}deg)`;
    L.coin.style.transform = `translate(${10 * p}px, ${-46 * Math.sin(Math.PI * p)}px) scaleX(${Math.cos(4 * Math.PI * p)})`;
    L.coin.style.opacity = p > 0.02 && p < 0.98 ? 1 : 0;
    L.arm.style.transform = `rotate(${-122 * v.arm}deg)`;
    if (to) {
      for (const k in cur) cur[k] = mix(from[k], to[k], v.morph);
      drawSprout();
      if (v.morph >= 1) to = null;
    }
  };
  const tick = now => {
    for (const t of tweens) {
      const ms = now - t.start;
      if (ms < 0) continue;
      if (t.from == null) t.from = v[t.k];
      const total = t.dur * t.legs, at = Math.min(ms, total) / t.dur;
      const leg = Math.min(Math.floor(at), t.legs - 1), k = at - leg;
      v[t.k] = t.from + (t.to - t.from) * t.ease(leg % 2 ? 1 - k : k);   // a yoyo runs back on odd legs
      t.done = ms >= total;
    }
    tweens = tweens.filter(t => !t.done);
    render();
    raf = tweens.length ? requestAnimationFrame(tick) : 0;
  };
  const play = (steps, kill) => {
    const now = performance.now();
    tweens = tweens.filter(t => !kill.includes(t.k));
    for (const [k, target, s, e, at = 0, legs = 1, start] of steps) tweens.push({ k, to: target, dur: s * 1000, ease: e, start: now + at * 1000, legs, from: start });
    tweens.sort((a, b) => a.start - b.start);
    if (!raf) raf = requestAnimationFrame(tick);
  };
  // reduced motion: an opacity change in place of travel and scale
  const pulse = () => L.hop.animate({ opacity: [1, 0.55, 1] }, { duration: 450, easing: 'ease-out' });

  // the loops: CSS (penny.css) runs them while .is-live; off screen, paused or still they rest
  const still = reduced() || matchMedia('(max-width: 639px)').matches || document.documentElement.dataset.motion === 'off';
  let onScreen = false, paused = false;
  const sync = () => svg.classList.toggle('is-live', !still && onScreen && !paused);
  const io = new IntersectionObserver(es => { onScreen = es[es.length - 1].isIntersecting; sync(); });
  const unpause = still ? () => {} : pausable(el.closest('[data-ui-pause-host], .panel__screen, .panel, .frame') || el.parentElement, {
    pause: () => { paused = true; sync(); },
    resume: () => { paused = false; sync(); },
  });

  const api = {
    get mood() { return mood; },
    setMood(m) {
      if (!SPROUTS[m] || m === mood) return;
      mood = m;
      paint(m);
      if (reduced()) { cur = { ...SPROUTS[m] }; to = null; drawSprout(); L.sprout.animate({ opacity: [0.2, 1] }, 300); return; }
      from = { ...cur };
      to = SPROUTS[m];
      v.morph = 0;   // a frame can render before the tween starts; it must not show the last morph's end
      play([['morph', 1, 0.45, ease.p2o, 0, 1, 0]], ['morph']);
    },
    hop({ coin = true, alarmed = false } = {}) {
      if (reduced()) return void pulse();
      play([...HOP, ...(alarmed ? ALARM : []), ...(coin ? COIN : [])], ['hopY', 'squash', 'tilt', 'coin']);
    },
    wave() {
      if (reduced()) return void pulse();
      play(WAVE, ['arm']);
    },
    lookAt(x, y) {
      if (x == null) { svg.classList.remove('is-looking'); L.look.style.transform = ''; return; }
      const r = svg.getBoundingClientRect();
      const dx = x - (r.left + scrollX + r.width / 2), dy = y - (r.top + scrollY + r.height * 64.5 / 120);
      const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (2 * r.width));   // full glance from two of her widths away
      svg.classList.add('is-looking');
      L.look.style.transform = `translate(${3 * k * dx / d}px, ${2.5 * k * dy / d}px)`;
    },
    destroy() {
      io.disconnect();
      unpause();
      cancelAnimationFrame(raf);
      document.removeEventListener('pointermove', follow);
      document.removeEventListener('pointerout', away);
      svg.remove();
      live.delete(el);
    },
  };
  // eyes on a mouse pointer (a touch would leave them stuck where it lifted)
  const follow = e => { if (e.pointerType === 'mouse' && onScreen) api.lookAt(e.pageX, e.pageY); };
  const away = e => { if (!e.relatedTarget) api.lookAt(); };
  if (el.hasAttribute('data-penny-follow') && !reduced()) {
    document.addEventListener('pointermove', follow, { passive: true });
    document.addEventListener('pointerout', away);
  }

  paint(mood);
  el.append(svg);
  io.observe(svg);
  live.set(el, { api, tilt: () => (reduced() ? pulse() : play(TILT, ['tilt'])) });
  return api;
}

export const pennyFor = el => live.get(el?.closest?.('[data-penny]'))?.api;

// the Penny in the event target's section (or footer)
const near = e => { const host = e.target.closest?.('section, footer')?.querySelector('[data-penny]'); return host && live.get(host); };
document.addEventListener('finora:spend', e => {
  const p = near(e);
  if (p) p.api.hop(p.api.mood === 'worried' || p.api.mood === 'over' ? { alarmed: true, coin: false } : {});
});
document.addEventListener('finora:ignored', e => near(e)?.tilt());

for (const el of document.querySelectorAll('[data-penny]')) mountPenny(el, { mood: el.dataset.pennyMood });
