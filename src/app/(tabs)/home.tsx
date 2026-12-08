import { Link, useRouter } from 'expo-router';
import { ArrowDown, ArrowUp } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';

import { ExpenseCell } from '@/components/ExpenseCell';
import { Mascot, moodFor, type MascotHandle, type Mood } from '@/components/Mascot';
import {
  Amount,
  Card,
  Cell,
  CircleButton,
  EmptyState,
  InsetGroup,
  LargeTitleScreen,
  ProgressBar,
  StackedBar,
  Text,
} from '@/components/ui';
import { addDays, dayKey, formatINR, formatLongDay, startOfDay } from '@/lib/format';
import { Reveal } from '@/lib/gsap';
import { onDay, statsSummary, sum, todaySummary } from '@/lib/selectors';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { categoryColor, radius, size } from '@/lib/theme';
import { categoryLabel } from '@/lib/types';

function SeeAll({ href, label }: { href: '/insights' | '/expenses' | '/budget'; label: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={label} hitSlop={12}>
        <Text variant="footnote" weight="700" color="tint">
          See all
        </Text>
      </Pressable>
    </Link>
  );
}

// What Penny says under the total, by mood.
const line = (mood: Mood, left: number) =>
  mood === 'over'
    ? `${formatINR(-left)} over today’s limit.`
    : mood === 'worried'
      ? `Careful, only ${formatINR(left)} left.`
      : mood === 'ok'
        ? `Past halfway. ${formatINR(left)} left.`
        : `Nice pace. ${formatINR(left)} left.`;

function Stat({ label, value, count }: { label: string; value: number; count?: boolean }) {
  const { c } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${count ? value : formatINR(value)}`}
      style={[styles.stat, { backgroundColor: c.bg2, borderColor: c.border }]}>
      <Text variant="caption2" color="label2" upper>
        {label}
      </Text>
      {count ? <Text variant="title2">{value}</Text> : <Amount value={value} size="md" animate />}
    </View>
  );
}

// Local midnight of today; moves to the new day at midnight and when the app returns to the
// foreground (timers don't run while it's backgrounded).
function useToday() {
  const [today, setToday] = useState(() => startOfDay(new Date()));
  useEffect(() => {
    const check = () =>
      setToday((d) =>
        startOfDay(new Date()).getTime() === d.getTime() ? d : startOfDay(new Date())
      );
    const timer = setTimeout(check, addDays(today, 1).getTime() - Date.now() + 1000);
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [today]);
  return today;
}

export default function Home() {
  const { c } = useTheme();
  const router = useRouter();
  const expenses = useStore((s) => s.expenses);
  const initials = useStore((s) => s.settings.profile.initials);
  const limit = useStore((s) => s.settings.dailyLimit);
  const today = useToday();
  const t = useMemo(() => todaySummary(expenses, today), [expenses, today]);
  const stats = useMemo(() => statsSummary(expenses, today), [expenses, today]);
  const days = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, -i);
      return { d, spent: sum(onDay(expenses, d)) };
    });
  }, [expenses, today]);

  const used = limit ? t.total / limit : 0;
  const left = limit - t.total;
  const mood = moodFor(used);
  const up = (t.deltaPct ?? 0) >= 0;
  const Arrow = up ? ArrowUp : ArrowDown;

  // Penny hops whenever today's total changes: a coin flip normally, a shake near the limit.
  const penny = useRef<MascotHandle>(null);
  const lastTotal = useRef(t.total);
  useEffect(() => {
    if (lastTotal.current === t.total) return;
    lastTotal.current = t.total;
    penny.current?.hop(mood === 'worried' || mood === 'over');
  }, [t.total, mood]);

  return (
    <LargeTitleScreen
      eyebrow={formatLongDay(today)}
      title="Today"
      trailing={
        <CircleButton
          accessibilityRole="link"
          accessibilityLabel="Settings and profile"
          background="bg2"
          size={44}
          onPress={() => router.navigate('/settings')}>
          <Text variant="subheadline" weight="700">
            {initials}
          </Text>
        </CircleButton>
      }>
      <Reveal style={styles.heroWrap}>
        <Card tone="glow" style={styles.hero}>
          <Text variant="caption2" color="onNightSoft" upper>
            Spent today
          </Text>
          <View style={styles.amount}>
            <Amount value={t.total} size="xl" color="onNight" animate />
          </View>
          {t.deltaPct !== null && (
            <View
              accessible
              accessibilityLabel={`${up ? 'Up' : 'Down'} ${Math.abs(t.deltaPct)}% from ${formatINR(t.yesterday)} yesterday`}
              style={styles.delta}>
              <View style={[styles.badge, { backgroundColor: c.onNightFaint }]}>
                <Arrow size={13} strokeWidth={3} color={c.brandHi} />
                <Text variant="footnote" weight="700" color="onNight" tabular>
                  {Math.abs(t.deltaPct)}%
                </Text>
              </View>
              <Text variant="footnote" weight="600" color="onNightSoft" tabular>
                vs {formatINR(t.yesterday)} yesterday
              </Text>
            </View>
          )}
          {limit > 0 && (
            <Pressable
              accessibilityRole="link"
              accessibilityHint="Opens your daily budget"
              onPress={() => router.navigate('/budget')}
              style={styles.limit}>
              <Text variant="headline" color="onNight">
                {line(mood, left)}
              </Text>
              <ProgressBar
                value={used}
                color={mood === 'over' ? 'red' : 'onNight'}
                track="onNightFaint"
                accessibilityLabel={`${Math.round(used * 100)}% of ${formatINR(limit)} daily limit`}
              />
              <Text variant="footnote" weight="600" color="onNightSoft" tabular>
                {Math.round(used * 100)}% of {formatINR(limit)} daily limit
              </Text>
            </Pressable>
          )}
        </Card>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Penny, your spending buddy"
          onPress={() => {
            penny.current?.hop();
            penny.current?.wave();
          }}
          style={styles.penny}>
          <Mascot ref={penny} size={116} mood={mood} greet shadow={false} />
        </Pressable>
      </Reveal>

      <Reveal index={1} style={styles.stats}>
        <Stat label="This week" value={stats.weeklyTotal} />
        <Stat label="This month" value={stats.monthlyTotal} />
        <Stat label="Daily average" value={stats.avgDaily} />
        <Stat label="Transactions" value={stats.transactionCount} count />
      </Reveal>

      <Reveal index={2}>
        <InsetGroup
          header="Day by day"
          headerTrailing={<SeeAll href="/budget" label="See the last 14 days" />}>
          {days.map(({ d, spent }, i) => (
            <Cell
              key={dayKey(d)}
              title={i === 0 ? 'Today' : i === 1 ? 'Yesterday' : formatLongDay(d)}
              value={
                <Text weight="600" color={limit && spent > limit ? 'red' : 'label'} tabular>
                  {formatINR(spent)}
                </Text>
              }
              last={i === days.length - 1}
            />
          ))}
        </InsetGroup>
      </Reveal>

      {t.split.length > 0 ? (
        <>
          <Reveal index={3}>
            <InsetGroup
              header="By category"
              headerTrailing={<SeeAll href="/insights" label="See all categories" />}>
              <View key="split" style={styles.split}>
                <StackedBar segments={t.split} />
                <View style={styles.legend}>
                  {t.split.slice(0, 4).map((s) => (
                    <View key={s.category} style={styles.legendItem}>
                      <View
                        style={[styles.dot, { backgroundColor: c[categoryColor[s.category]] }]}
                      />
                      <Text variant="subheadline" style={styles.legendName} numberOfLines={1}>
                        {categoryLabel[s.category]}
                      </Text>
                      <Text variant="subheadline" weight="700" tabular>
                        {formatINR(s.value)}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            </InsetGroup>
          </Reveal>
          <Reveal index={4}>
            <InsetGroup
              header="Recent"
              headerTrailing={<SeeAll href="/expenses" label="See all expenses" />}
              animated>
              {t.recent.map((e) => (
                <ExpenseCell key={e.id} expense={e} />
              ))}
            </InsetGroup>
          </Reveal>
        </>
      ) : (
        <EmptyState
          title="No Spending Yet"
          message="Expenses from today’s order and payment alerts will appear here."
          action={{ label: 'Add Expense', onPress: () => router.push('/expense-form') }}
        />
      )}
    </LargeTitleScreen>
  );
}

const styles = StyleSheet.create({
  // Room above the card for Penny, who stands on its top edge.
  heroWrap: { marginHorizontal: size.inset, marginTop: 34, marginBottom: 12 },
  hero: { padding: 22, paddingTop: 24 },
  penny: { position: 'absolute', right: 10, top: -62 },
  amount: { marginTop: 6, paddingRight: 96 },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
  },
  limit: { gap: 10, marginTop: 26 },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginHorizontal: size.inset,
    marginBottom: 28,
  },
  stat: {
    flexBasis: '46%',
    flexGrow: 1,
    borderRadius: radius.group,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 18,
    gap: 6,
  },
  split: { padding: 18, gap: 18 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12, columnGap: 18 },
  legendItem: { width: '46%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendName: { flex: 1 },
});
