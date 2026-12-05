import { useRouter } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { categoryIcon } from '@/components/categoryIcon';
import {
  Amount,
  BarChart,
  Cell,
  CircleButton,
  EmptyState,
  Glow,
  InsetGroup,
  LargeTitleScreen,
  PressableHighlight,
  SegmentedControl,
  SymbolTile,
  Text,
} from '@/components/ui';
import { formatINR } from '@/lib/format';
import { Reveal, useMV, useTimeline } from '@/lib/gsap';
import {
  categorySplit,
  inRange,
  periodData,
  type CategoryShare,
  type Period,
} from '@/lib/selectors';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { categoryColor, radius, size } from '@/lib/theme';
import { categoryLabel } from '@/lib/types';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

// One category: its amount, and its share of the selected bucket as a bar that grows in.
function CategoryRow({ s, index, last }: { s: CategoryShare; index: number; last?: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const Icon = categoryIcon[s.category];
  const grow = useMV(0);
  useTimeline(
    (tl) => tl.to(grow, { v: 1, duration: 0.8, ease: 'expo.out', delay: 0.15 + index * 0.07 }),
    []
  );
  const bar = useAnimatedStyle(() => ({ width: `${grow.sv.value * s.pct}%` }));
  return (
    <PressableHighlight
      accessibilityRole="link"
      accessibilityLabel={`${categoryLabel[s.category]}, ${s.pct}%, ${formatINR(s.value)}`}
      onPress={() => router.push({ pathname: '/expenses', params: { category: s.category } })}>
      <View style={styles.row}>
        <SymbolTile
          size={44}
          color={categoryColor[s.category]}
          icon={(color, px) => <Icon size={px} strokeWidth={2.25} color={color} />}
        />
        <View style={styles.rowBody}>
          <View style={styles.rowTop}>
            <Text weight="600" numberOfLines={1} style={styles.flex}>
              {categoryLabel[s.category]}
            </Text>
            <Text weight="700" tabular>
              {formatINR(s.value)}
            </Text>
          </View>
          <View style={styles.rowTop}>
            <View style={[styles.track, { backgroundColor: c.fill2 }]}>
              <Animated.View
                style={[styles.share, { backgroundColor: c[categoryColor[s.category]] }, bar]}
              />
            </View>
            <Text variant="footnote" weight="600" color="label2" tabular style={styles.pct}>
              {s.pct}%
            </Text>
          </View>
        </View>
        <ChevronRight size={18} strokeWidth={2.5} color={c.chevron} />
      </View>
      {!last && <View style={[styles.rule, { backgroundColor: c.separator }]} />}
    </PressableHighlight>
  );
}

export default function Insights() {
  const { c } = useTheme();
  const expenses = useStore((s) => s.expenses);
  const isPro = useStore((s) => !!s.settings.isPro);
  const [period, setPeriod] = useState<Period>('week');
  const [offset, setOffset] = useState(0);
  const data = useMemo(() => periodData(expenses, period, offset), [expenses, period, offset]);
  const [picked, setPicked] = useState<{ key: string; index: number } | null>(null);

  // Selection resets to the default bucket whenever the period or range changes.
  const rangeKey = `${period}:${offset}`;
  const selected = picked?.key === rangeKey ? picked.index : data.defaultIndex;
  const bucket = data.buckets[selected];

  const split = useMemo(
    () => categorySplit(inRange(expenses, bucket.start, bucket.end)),
    [expenses, bucket.start, bucket.end]
  );
  const max = Math.max(...data.buckets.map((b) => b.value));

  const shift = (d: number) => {
    setOffset((o) => o + d);
    setPicked(null);
  };

  return (
    <LargeTitleScreen
      title="Insights"
      accessory={
        <SegmentedControl
          accessibilityLabel="Period"
          options={PERIODS}
          value={period}
          onChange={(p) => {
            setPeriod(p);
            setOffset(0);
            setPicked(null);
          }}
        />
      }>
      {/* One block: the period total under the glow, the chart that explains it underneath. */}
      <Reveal style={[styles.block, { borderColor: c.border }]}>
        <View style={[styles.hero, { backgroundColor: c.night }]}>
          <Glow x={0.5} y={-0.35} r={1.1} />
          <View style={styles.rangeRow}>
            <CircleButton
              size={40}
              background="onNightFaint"
              accessibilityLabel={`Previous ${period}`}
              onPress={() => shift(-1)}>
              <ChevronLeft size={18} strokeWidth={2.75} color={c.onNight} />
            </CircleButton>
            <Text variant="subheadline" weight="700" color="onNight" tabular>
              {data.range}
            </Text>
            <View style={offset >= 0 && styles.disabled}>
              <CircleButton
                size={40}
                background="onNightFaint"
                accessibilityLabel={`Next ${period}`}
                onPress={() => offset < 0 && shift(1)}>
                <ChevronRight size={18} strokeWidth={2.75} color={c.onNight} />
              </CircleButton>
            </View>
          </View>
          <View style={styles.totals}>
            <Text variant="caption2" color="onNightSoft" upper>
              Spent {data.noun}
            </Text>
            <Amount value={data.total} size="xl" color="onNight" animate />
          </View>
          <View
            accessible
            accessibilityLabel={`${bucket.title}: ${formatINR(bucket.value)}`}
            style={[styles.pick, { backgroundColor: c.onNightFaint }]}>
            <Text
              variant="footnote"
              weight="600"
              color="brandHi"
              numberOfLines={1}
              style={styles.flex}>
              {bucket.title}
            </Text>
            <Text variant="footnote" weight="700" color="white" tabular>
              {formatINR(bucket.value)}
            </Text>
          </View>
        </View>
        <View style={[styles.chart, { backgroundColor: c.bg2 }]}>
          <BarChart
            key={rangeKey}
            max={max}
            onSelect={(index) => setPicked({ key: rangeKey, index })}
            days={data.buckets.map((b, i) => ({
              key: b.key,
              label: b.label,
              title: b.title,
              value: b.value,
              selected: i === selected,
              empty: b.future || b.value === 0,
            }))}
          />
        </View>
      </Reveal>

      <Reveal index={1}>
        <InsetGroup>
          <Cell
            title="Monthly Outlook"
            subtitle="Month-end forecast and upcoming sales"
            value={
              <Text variant="caption2" weight="700" color="tint" upper>
                {isPro ? 'Pro' : 'Get Pro'}
              </Text>
            }
            href="/outlook"
            chevron
            last
          />
        </InsetGroup>
      </Reveal>

      {split.length > 0 ? (
        <Reveal index={1}>
          <InsetGroup
            key={`${rangeKey}:${selected}`}
            header={`Categories · ${bucket.title}`}
            animated>
            {split.map((s, i) => (
              <CategoryRow key={s.category} s={s} index={i} />
            ))}
          </InsetGroup>
        </Reveal>
      ) : (
        <EmptyState
          title="No Spending"
          message={`Nothing was spent ${bucket.future ? 'yet' : 'in this period'}.`}
          action={
            offset !== 0 ? { label: 'Back to Today', onPress: () => shift(-offset) } : undefined
          }
        />
      )}
    </LargeTitleScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  block: {
    marginHorizontal: size.inset,
    marginBottom: 28,
    borderRadius: radius.hero,
    borderCurve: 'continuous',
    borderWidth: 1,
    overflow: 'hidden',
  },
  hero: { padding: 20, gap: 18 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  disabled: { opacity: 0.35 },
  totals: { gap: 4 },
  pick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
  },
  chart: { padding: 20, paddingTop: 24 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: size.inset,
    paddingVertical: 14,
  },
  rowBody: { flex: 1, gap: 8 },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  share: { height: 6, borderRadius: 3, minWidth: 6 },
  pct: { minWidth: 34, textAlign: 'right' },
  rule: {
    position: 'absolute',
    left: size.inset + 44 + 14,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
});
