import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Cell, InlineNavBar, InsetGroup, ProgressBar, Text } from '@/components/ui';
import { monthForecast, upcomingSales, type UpcomingSale } from '@/lib/forecast';
import { formatINR, monthName } from '@/lib/format';
import { Reveal } from '@/lib/gsap';
import { useStore } from '@/lib/store';
import { size } from '@/lib/theme';

const PERKS = [
  ['Month-end forecast', 'Where this month is heading, from how you actually spend.'],
  ['Compared with last month', 'See early if this month is running hotter.'],
  [
    'Sales worth waiting for',
    'Big Billion Days, Great Indian Festival, EORS and more, with what you could save on what you usually buy.',
  ],
] as const;

function Paywall() {
  const updateSettings = useStore((s) => s.updateSettings);
  return (
    <>
      <Reveal style={styles.heroWrap}>
        <Card tone="glow" style={styles.hero}>
          <Text variant="caption2" color="onNightSoft" upper>
            Finora Pro
          </Text>
          <Text variant="title1" color="onNight">
            Know your month before it ends.
          </Text>
        </Card>
      </Reveal>
      <Reveal index={1}>
        <InsetGroup>
          {PERKS.map(([title, body]) => (
            <View key={title} style={styles.row}>
              <Text variant="headline">{title}</Text>
              <Text variant="subheadline" color="label2">
                {body}
              </Text>
            </View>
          ))}
        </InsetGroup>
      </Reveal>
      <Reveal index={2} style={styles.actions}>
        {/* shortcut: unlocks for free until Google Play billing is wired in. */}
        <Button label="Unlock Pro (test mode)" onPress={() => updateSettings({ isPro: true })} />
        <Text variant="footnote" color="label2" align="center">
          Payments aren’t live yet. This unlocks Pro on this phone for testing.
        </Text>
      </Reveal>
    </>
  );
}

function saleWhen(s: UpcomingSale) {
  if (s.live) return 'On now';
  return s.daysAway === 1 ? 'Tomorrow' : `In ${s.daysAway} days`;
}

function Outlook() {
  const expenses = useStore((s) => s.expenses);
  const limit = useStore((s) => s.settings.dailyLimit);
  const updateSettings = useStore((s) => s.updateSettings);
  const f = useMemo(() => monthForecast(expenses, limit), [expenses, limit]);
  const sales = useMemo(() => upcomingSales(expenses), [expenses]);

  const over = f.projected > f.budget;
  const vsLast = f.lastMonth ? (f.projected - f.lastMonth) / f.lastMonth : 0;

  return (
    <>
      <Reveal style={styles.heroWrap}>
        <Card tone="glow" style={styles.hero}>
          <Text variant="caption2" color="onNightSoft" upper>
            {monthName(new Date())} so far
          </Text>
          <Text variant="title1" color="onNight" tabular>
            {formatINR(f.spent)}
          </Text>
          <ProgressBar
            value={f.budget ? f.spent / f.budget : 0}
            color={over ? 'red' : 'onNight'}
            track="onNightFaint"
            accessibilityLabel={`${formatINR(f.spent)} of ${formatINR(f.budget)} monthly budget`}
          />
          <Text variant="footnote" weight="600" color="onNightSoft" tabular>
            On track for {formatINR(f.projected)} by month end · budget {formatINR(f.budget)}
          </Text>
        </Card>
      </Reveal>

      <Reveal index={1}>
        <InsetGroup
          header="Forecast"
          footer={
            f.fromHistory
              ? 'Early in the month, so this uses your last three months.'
              : `Based on your daily average so far, with ${f.daysLeft} days to go.`
          }>
          <Cell
            title="Projected total"
            value={
              <Text weight="600" color={over ? 'red' : 'label'} tabular>
                {formatINR(f.projected)}
              </Text>
            }
          />
          <Cell
            title="Monthly budget"
            subtitle={
              over
                ? `${formatINR(f.projected - f.budget)} over`
                : `${formatINR(f.budget - f.projected)} to spare`
            }
            value={<Text tabular>{formatINR(f.budget)}</Text>}
          />
          <Cell
            title="Last month"
            subtitle={
              f.lastMonth
                ? `${vsLast >= 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(vsLast * 100))}% on this pace`
                : 'No spending recorded'
            }
            value={<Text tabular>{formatINR(f.lastMonth)}</Text>}
            last
          />
        </InsetGroup>
      </Reveal>

      <Reveal index={2}>
        <InsetGroup
          header="Upcoming sales"
          footer="Expected dates; stores confirm them about two weeks ahead. Savings are a rough estimate from your last three months in each sale’s categories.">
          {sales.length ? (
            sales.map((s) => (
              <View key={s.store + s.start} style={styles.row}>
                <View style={styles.saleTop}>
                  <Text variant="headline">
                    {s.store} {s.name}
                  </Text>
                  <Text variant="footnote" weight="600" color={s.live ? 'orange' : 'tint'}>
                    {saleWhen(s)}
                  </Text>
                </View>
                <Text variant="subheadline" color="label2">
                  {s.saving > 0
                    ? `You spend about ${formatINR(s.monthlySpend)} a month on ${s.categories.join(' & ')}. Timing big buys for this sale could save around ${formatINR(s.saving)}.`
                    : `Usually around ${Math.round(s.typicalDiscount * 100)}% off on ${s.categories.join(' & ')}.`}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.row}>
              <Text color="label2">No big sales in the next three months.</Text>
            </View>
          )}
        </InsetGroup>
      </Reveal>

      <Reveal index={3} style={styles.actions}>
        <Button
          label="Turn Off Pro (test mode)"
          variant="plain"
          size="md"
          onPress={() => updateSettings({ isPro: false })}
        />
      </Reveal>
    </>
  );
}

export default function OutlookScreen() {
  const insets = useSafeAreaInsets();
  const isPro = useStore((s) => !!s.settings.isPro);
  return (
    <View style={styles.fill}>
      <InlineNavBar title="Monthly Outlook" back={{ label: 'Insights', href: '/insights' }} />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {isPro ? <Outlook /> : <Paywall />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  heroWrap: { marginHorizontal: size.inset, marginTop: 8, marginBottom: 28 },
  hero: { padding: 20, gap: 12 },
  row: { paddingHorizontal: size.inset, paddingVertical: 12, gap: 3 },
  saleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    gap: 8,
  },
  actions: { paddingHorizontal: size.inset + 6, gap: 10 },
});
