// Self-checks for pure logic (forecast, stats, date fix, parser): `bun src/lib/checks.ts`
import { monthForecast, upcomingSales } from './forecast';
import { parseNotification } from './notifications';
import { redateDemoDay } from './redate';
import { statsSummary } from './selectors';
import type { Expense } from './types';

const same = (a: unknown, b: unknown) => {
  if (JSON.stringify(a) !== JSON.stringify(b))
    throw new Error(`${JSON.stringify(a)} != ${JSON.stringify(b)}`);
};
const assert = { deepEqual: same, equal: same, ok: (v: boolean) => same(v, true) };

const e = (at: string, amount: number, category: Expense['category'] = 'food'): Expense => ({
  id: at + amount,
  merchant: 'x',
  initial: 'X',
  category,
  amount,
  at: new Date(at).toISOString(),
  status: 'paid',
  source: 'manual',
  countInTotals: true,
});

// Day 20 of a 30-day month, ₹2,000 so far → ₹100/day → ₹3,000 projected.
let f = monthForecast(
  [e('2026-11-05T10:00', 1000), e('2026-11-20T09:00', 1000)],
  100,
  new Date('2026-11-20T12:00')
);
assert.deepEqual(
  [f.spent, f.projected, f.daysLeft, f.budget, f.fromHistory],
  [2000, 3000, 10, 3000, false]
);

// Day 2 with one big buy: use the ₹3,100 monthly history, not a 31× run-rate.
f = monthForecast(
  [e('2026-11-10T10:00', 3100), e('2026-12-01T10:00', 5000)],
  100,
  new Date('2026-12-02T12:00')
);
assert.equal(f.fromHistory, true);
assert.equal(f.projected, 5000 + 100 * 29);
assert.equal(f.lastMonth, 3100);

// No spending anywhere: nothing projected, nothing divided by zero.
f = monthForecast([], 100, new Date('2026-12-01T08:00'));
assert.deepEqual([f.spent, f.projected], [0, 0]);

// Sales: past ones dropped, running one is live, saving = shopping history × discount.
const s = upcomingSales([e('2026-11-03T10:00', 2000, 'shopping')], new Date('2026-12-14T12:00'));
assert.equal(s[0].store, 'Myntra');
assert.equal(s[0].live, true);
assert.equal(s[0].saving, 400);
assert.ok(s.every((x) => x.daysAway <= 90));
console.log('forecast ok');

// Home's Transactions tile counts the same month as its totals.
const st = statsSummary([e('2026-11-03T10:00', 500), e('2026-12-02T10:00', 200)], new Date('2026-12-05T12:00'));
assert.deepEqual([st.monthlyTotal, st.transactionCount], [200, 1]);
console.log('stats ok');

// Old builds dated everything 26 Apr 2025: recover from the notification post time, else the id.
const demo = (over: Partial<Expense>): Expense => ({ ...e('2025-04-26T21:09', 32), ...over });
const nov = Date.parse('2026-11-30T15:39:00Z');
const fixed = redateDemoDay(
  [
    demo({ id: 'exp_x', notificationKey: `0|com.phonepe|123|${nov}` }),
    demo({ id: `exp_${nov.toString(36)}ab12` }),
    demo({ id: 'exp_001' }),
    e('2026-12-01T10:00', 5),
  ],
  1
);
assert.deepEqual(fixed.map((x) => Date.parse(x.at)), [nov, nov, Date.parse(demo({}).at), Date.parse(e('2026-12-01T10:00', 5).at)]);
assert.deepEqual(fixed.map((x) => x.updatedAt), [1, 1, undefined, undefined]);
console.log('redate ok');

// Parser: "successful" after the payee is not part of the merchant name.
const myntra = parseNotification(
  { key: 'k', packageName: 'com.android.shell', appName: 'Shell', title: 'UPI payment', text: 'Payment of ₹1,299 to Myntra successful', postedAt: 1 },
  'notification'
);
assert.equal(myntra?.merchant, 'Myntra');
console.log('parser ok');
