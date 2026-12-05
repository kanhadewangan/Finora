import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { ExpenseCell } from '@/components/ExpenseCell';
import {
  Amount,
  Card,
  EmptyState,
  InsetGroup,
  LargeTitleScreen,
  SearchField,
  SegmentedControl,
  Skeleton,
  Text,
} from '@/components/ui';
import { formatINR } from '@/lib/format';
import { Reveal } from '@/lib/gsap';
import { rowLayout } from '@/lib/motion';
import { groupByDay, matches } from '@/lib/selectors';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { size } from '@/lib/theme';
import { CATEGORIES, categoryLabel, type Category } from '@/lib/types';
import { useDebounced } from '@/lib/useDebounced';

type Filter = 'all' | Category;

const BASE: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'food', label: 'Food' },
  { value: 'shopping', label: 'Shopping' },
  { value: 'groceries', label: 'Groceries' },
];

// Simulated first load (600 ms), once per app session.
let firstOpen = true;

export default function Expenses() {
  const { c } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const expenses = useStore((s) => s.expenses);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const q = useDebounced(query, 150);
  const [loading, setLoading] = useState(firstOpen);

  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => {
      firstOpen = false;
      setLoading(false);
    }, 600);
    return () => clearTimeout(t);
  }, [loading]);

  // Insights links here with ?category=… — adopt it whenever it changes.
  const [seenParam, setSeenParam] = useState<string | undefined>();
  if (params.category !== seenParam) {
    setSeenParam(params.category);
    const cat = params.category as Category | undefined;
    if (cat && CATEGORIES.includes(cat)) setFilter(cat);
  }

  const options = useMemo(
    () =>
      BASE.some((o) => o.value === filter)
        ? BASE
        : [...BASE, { value: filter, label: categoryLabel[filter as Category] }],
    [filter]
  );

  const groups = useMemo(
    () =>
      groupByDay(
        expenses.filter((e) => (filter === 'all' || e.category === filter) && matches(e, q))
      ),
    [expenses, filter, q]
  );
  const count = groups.reduce((n, g) => n + g.items.length, 0);
  const total = groups.reduce((n, g) => n + g.total, 0);
  const scope = filter === 'all' ? 'All spending' : categoryLabel[filter];

  return (
    <LargeTitleScreen
      title="Expenses"
      keyboardShouldPersistTaps="handled"
      accessory={
        <>
          <SearchField value={query} onChange={setQuery} placeholder="Search" />
          <SegmentedControl
            accessibilityLabel="Filter by category"
            options={options}
            value={filter}
            onChange={(v) => {
              setFilter(v);
              if (params.category) router.setParams({ category: undefined });
            }}
          />
        </>
      }>
      {loading ? (
        <Skeleton rows={6} />
      ) : groups.length === 0 ? (
        <EmptyState
          title="No Matches"
          message={
            q
              ? `No expenses match “${q}”.`
              : `No ${categoryLabel[filter as Category] ?? ''} expenses yet.`
          }
          action={
            q
              ? { label: 'Clear Search', onPress: () => setQuery('') }
              : { label: 'Show All', onPress: () => setFilter('all') }
          }
        />
      ) : (
        <>
          {/* What the list below adds up to, for the current filter and search. */}
          <Reveal style={styles.summaryWrap}>
            <Card style={styles.summary}>
              <View
                accessible
                accessibilityLabel={`${scope}: ${formatINR(total)} across ${count} ${count === 1 ? 'expense' : 'expenses'}`}
                style={styles.summaryRow}>
                <View style={styles.summaryText}>
                  <Text variant="caption2" color="label2" upper numberOfLines={1}>
                    {q ? `Matching “${q}”` : scope}
                  </Text>
                  <Amount value={total} size="lg" animate />
                </View>
                <View style={[styles.count, { backgroundColor: c.brand }]}>
                  <Text variant="title2" color="onBrand">
                    {count}
                  </Text>
                  <Text variant="caption2" color="onNightSoft" upper>
                    {count === 1 ? 'spend' : 'spends'}
                  </Text>
                </View>
              </View>
            </Card>
          </Reveal>
          {/* Re-keyed on the segment so rows re-stagger; search keeps keys so rows collapse in place. */}
          <View key={filter}>
            {groups.map((g) => (
              <View key={g.key}>
                <Animated.View layout={rowLayout} style={styles.day}>
                  <Text variant="title2" accessibilityRole="header" numberOfLines={1}>
                    {g.title}
                  </Text>
                  <View
                    style={[styles.dayTotal, { backgroundColor: c.bg2, borderColor: c.border }]}>
                    <Text variant="footnote" weight="700" tabular>
                      {formatINR(g.total)}
                    </Text>
                  </View>
                </Animated.View>
                <InsetGroup animated>
                  {g.items.map((e) => (
                    <ExpenseCell key={e.id} expense={e} />
                  ))}
                </InsetGroup>
              </View>
            ))}
          </View>
        </>
      )}
    </LargeTitleScreen>
  );
}

const styles = StyleSheet.create({
  summaryWrap: { marginHorizontal: size.inset, marginBottom: 28 },
  summary: { padding: 10, paddingLeft: 22 },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  summaryText: { flex: 1, gap: 4 },
  count: {
    minWidth: 84,
    height: 84,
    paddingHorizontal: 14,
    borderRadius: 22,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: size.headerInset,
    paddingBottom: 12,
  },
  dayTotal: {
    borderWidth: 1,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
