import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Card,
  Cell,
  InlineNavBar,
  InsetGroup,
  ProgressBar,
  Text,
  TextFieldCell,
} from '@/components/ui';
import { addDays, dayKey, formatINR, formatLongDay, startOfDay } from '@/lib/format';
import { Reveal } from '@/lib/gsap';
import { onDay, sum } from '@/lib/selectors';
import { useStore } from '@/lib/store';
import { size } from '@/lib/theme';

const DAYS = 14;

// Daily budget: set the limit, see today against it, and how each recent day did.
// The limit and every expense live in the store, which backup syncs to Supabase.
export default function Budget() {
  const insets = useSafeAreaInsets();
  const expenses = useStore((s) => s.expenses);
  const limit = useStore((s) => s.settings.dailyLimit);
  const updateSettings = useStore((s) => s.updateSettings);
  const [draft, setDraft] = useState(String(limit || ''));

  // shortcut: past days are judged against today's limit, not the limit in force that day.
  const days = useMemo(() => {
    const today = startOfDay(new Date());
    return Array.from({ length: DAYS }, (_, i) => {
      const d = addDays(today, -i);
      return { d, spent: sum(onDay(expenses, d)) };
    });
  }, [expenses]);

  const spent = days[0].spent;
  const used = limit ? spent / limit : 0;
  const over = spent > limit;
  const n = Number(draft);
  const valid = Number.isInteger(n) && n > 0 && n <= 10_000_000;

  return (
    <View style={styles.fill}>
      <InlineNavBar
        title="Daily Budget"
        back={{ label: 'Home', href: '/home' }}
        action={
          valid && n !== limit
            ? { label: 'Save', onPress: () => updateSettings({ dailyLimit: n }) }
            : undefined
        }
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <Reveal style={styles.heroWrap}>
          <Card tone="glow" style={styles.hero}>
            <Text variant="caption2" color="onNightSoft" upper>
              Spent today
            </Text>
            <Text variant="title1" color="onNight" tabular>
              {formatINR(spent)} of {formatINR(limit)}
            </Text>
            <ProgressBar
              value={used}
              color={over ? 'red' : 'onNight'}
              track="onNightFaint"
              accessibilityLabel={`${Math.round(used * 100)}% of daily budget used`}
            />
            <Text variant="footnote" weight="600" color="onNightSoft" tabular>
              {over
                ? `${formatINR(spent - limit)} over budget`
                : `${formatINR(limit - spent)} left today`}
            </Text>
          </Card>
        </Reveal>

        <Reveal index={1}>
          <InsetGroup
            header="Budget"
            footer={
              valid
                ? 'Tap Save to apply. Synced to your backup when signed in.'
                : 'Enter a whole amount above ₹0.'
            }>
            <TextFieldCell
              key="limit"
              label="Per day (₹)"
              value={draft}
              onChange={(t) => setDraft(t.replace(/\D/g, ''))}
              placeholder="3000"
              numeric
              last
            />
          </InsetGroup>
        </Reveal>

        <Reveal index={2}>
          <InsetGroup header={`Last ${DAYS} days`}>
            {days.map(({ d, spent: s }, i) => (
              <Cell
                key={dayKey(d)}
                title={i === 0 ? 'Today' : formatLongDay(d)}
                subtitle={
                  s > limit ? `${formatINR(s - limit)} over` : `${formatINR(limit - s)} under`
                }
                value={
                  <Text color={s > limit ? 'red' : 'label'} weight="600" tabular>
                    {formatINR(s)}
                  </Text>
                }
                last={i === DAYS - 1}
              />
            ))}
          </InsetGroup>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  heroWrap: { marginHorizontal: size.inset, marginTop: 8, marginBottom: 28 },
  hero: { padding: 22, gap: 10 },
});
