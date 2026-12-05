import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  Alert,
  Amount,
  Cell,
  EmptyState,
  Glow,
  InlineNavBar,
  InsetGroup,
  LetterTile,
  Switch,
  Text,
} from '@/components/ui';
import { formatINR, formatShortDate, formatTime } from '@/lib/format';
import { Reveal } from '@/lib/gsap';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { categoryColor, radius, size, type ColorToken } from '@/lib/theme';
import { categoryLabel, type Expense, type Status } from '@/lib/types';

// The chip sits on the lit stub, so it is glass with the status colour as its text.
const STATUS: Record<Status, { label: string; color: ColorToken }> = {
  delivered: { label: '✓ Delivered', color: 'brandHi' },
  paid: { label: '✓ Paid', color: 'brandHi' },
  placed: { label: 'Order Placed', color: 'orange' },
  refunded: { label: 'Refunded', color: 'white' },
};

const NOTCH = 22;

// One printed line of the receipt.
function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.line}>
      <Text variant="subheadline" color={strong ? 'label' : 'label2'} style={styles.lineLabel}>
        {label}
      </Text>
      <Text variant="subheadline" weight="700" tabular align="right" style={styles.lineValue}>
        {value}
      </Text>
    </View>
  );
}

export default function ExpenseDetail() {
  const { c } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const found = useStore((s) => s.expenses.find((e) => e.id === id));
  const updateExpense = useStore((s) => s.updateExpense);
  const removeExpense = useStore((s) => s.removeExpense);
  const [confirming, setConfirming] = useState(false);

  // Keep rendering the deleted expense while the screen pops.
  const [deleted, setDeleted] = useState<Expense | null>(null);
  const e = found ?? deleted;

  if (!e) {
    return (
      <View style={styles.fill}>
        <InlineNavBar title="Expense" back={{ label: 'Expenses', href: '/expenses' }} />
        <EmptyState
          title="Expense Not Found"
          message="It may have been deleted."
          action={{ label: 'Back to Expenses', onPress: () => router.replace('/expenses') }}
        />
      </View>
    );
  }

  const at = new Date(e.at);
  const status = STATUS[e.status];
  const hasOrder = !!e.vendor || !!e.items?.length;
  const note =
    e.source === 'notification'
      ? 'Amounts are read on-device. The notification itself never leaves your phone.'
      : e.source === 'sms'
        ? 'Read on-device from a bank SMS. The message itself never leaves your phone.'
        : undefined;

  return (
    <View style={styles.fill}>
      <InlineNavBar
        title="Expense"
        back={{ label: 'Expenses', href: '/expenses' }}
        action={{
          label: 'Edit',
          onPress: () => router.push({ pathname: '/expense-form', params: { id: e.id } }),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        {/* The receipt: what was paid on the lit stub, the printed lines on the tear-off. */}
        <Reveal style={styles.receipt}>
          <View style={[styles.stub, { backgroundColor: c.night }]}>
            <Glow x={0.5} y={-0.25} r={0.95} />
            <LetterTile initial={e.initial} color={e.tile ?? categoryColor[e.category]} size={64} />
            <View style={styles.heroText}>
              <Text variant="title2" color="onNight" align="center" accessibilityRole="header">
                {e.merchant}
              </Text>
              <Text variant="footnote" weight="600" color="onNightSoft" align="center">
                {categoryLabel[e.category]} · {formatShortDate(at)}, {formatTime(at)}
              </Text>
            </View>
            <Amount value={e.amount} size="xl" color="onNight" />
            <View style={[styles.status, { backgroundColor: c.onNightFaint }]}>
              <Text variant="footnote" weight="700" color={status.color}>
                {status.label}
              </Text>
            </View>
          </View>
          <View style={[styles.lines, { backgroundColor: c.bg2 }]}>
            {/* Punched notches and a dashed tear line where the stub meets the lines. */}
            <View style={[styles.notch, styles.notchLeft, { backgroundColor: c.bg }]} />
            <View style={[styles.notch, styles.notchRight, { backgroundColor: c.bg }]} />
            <View style={[styles.tear, { borderColor: c.fill }]} />
            {hasOrder && (
              <>
                <Text variant="caption2" color="label2" upper accessibilityRole="header">
                  Order
                </Text>
                {e.vendor && <Line label="Restaurant" value={e.vendor} />}
                {e.items?.map((item) => (
                  <Line
                    key={item.name}
                    label={`${item.qty} × ${item.name}`}
                    value={formatINR(item.amount)}
                    strong
                  />
                ))}
                <View style={[styles.rule, { backgroundColor: c.separator }]} />
              </>
            )}
            <Text variant="caption2" color="label2" upper accessibilityRole="header">
              Payment
            </Text>
            <Line label="Method" value={e.paymentMethod ?? '—'} />
            {e.orderId && <Line label="Order ID" value={e.orderId} />}
            <Line
              label="Detected from"
              value={
                e.source === 'notification'
                  ? `${e.sourceApp} notification`
                  : e.source === 'sms'
                    ? `SMS from ${e.sourceApp}`
                    : 'Added manually'
              }
            />
          </View>
        </Reveal>

        <Reveal index={1}>
          <InsetGroup footer={note}>
            <Cell
              key="count"
              title="Count in daily total"
              trailing={
                <Switch
                  label="Count in daily total"
                  checked={e.countInTotals}
                  onChange={(v) => updateExpense(e.id, { countInTotals: v })}
                />
              }
            />
          </InsetGroup>
        </Reveal>

        <Reveal index={2}>
          <InsetGroup>
            <Cell
              key="delete"
              title="Delete Expense"
              titleColor="red"
              centered
              onPress={() => setConfirming(true)}
            />
          </InsetGroup>
        </Reveal>
      </ScrollView>

      <Alert
        visible={confirming}
        onDismiss={() => setConfirming(false)}
        title="Delete Expense?"
        message={`${e.merchant} · ${formatINR(e.amount)} will be removed from your totals.`}
        actions={[
          { label: 'Cancel', role: 'cancel' },
          {
            label: 'Delete',
            role: 'destructive',
            onPress: () => {
              setDeleted(e);
              removeExpense(e.id);
              if (router.canGoBack()) router.back();
              else router.replace('/expenses');
            },
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  receipt: {
    marginHorizontal: size.inset,
    marginTop: 8,
    marginBottom: 28,
    borderRadius: radius.hero,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  stub: { alignItems: 'center', paddingTop: 28, paddingBottom: 30, paddingHorizontal: 18, gap: 12 },
  heroText: { gap: 2, alignItems: 'center' },
  status: {
    height: 30,
    paddingHorizontal: 14,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lines: { paddingTop: 26, paddingBottom: 22, paddingHorizontal: 22, gap: 12 },
  notch: {
    position: 'absolute',
    top: -NOTCH / 2,
    width: NOTCH,
    height: NOTCH,
    borderRadius: NOTCH / 2,
  },
  notchLeft: { left: -NOTCH / 2 },
  notchRight: { right: -NOTCH / 2 },
  tear: {
    position: 'absolute',
    top: 0,
    left: NOTCH,
    right: NOTCH,
    borderTopWidth: 2,
    borderStyle: 'dashed',
  },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: 16 },
  lineLabel: { flexShrink: 1 },
  lineValue: { marginLeft: 'auto', flexShrink: 0, maxWidth: '62%' },
  rule: { height: StyleSheet.hairlineWidth, marginVertical: 4 },
});
