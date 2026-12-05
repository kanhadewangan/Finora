import { addDays, startOfDay } from './format';
import { inRange, sum } from './selectors';
import type { Category, Expense } from './types';

// Monthly outlook (Pro): this month so far, where it's heading, and sales worth waiting for.

const DAY = 86_400_000;
const monthStart = (d: Date, offset = 0) => new Date(d.getFullYear(), d.getMonth() + offset, 1);

export interface MonthForecast {
  spent: number;
  projected: number;
  lastMonth: number;
  // Daily limit × days in month.
  budget: number;
  daysLeft: number;
  // True while there's too little of this month to project from, so history is used instead.
  fromHistory: boolean;
}

// Average total of the previous `n` months that had any spending; 0 when none did.
function historyAvg(expenses: Expense[], today: Date, n: number, cats?: Category[]) {
  const totals = Array.from({ length: n }, (_, i) => {
    const list = inRange(expenses, monthStart(today, -i - 1), monthStart(today, -i));
    return sum(cats ? list.filter((e) => cats.includes(e.category)) : list);
  }).filter((t) => t > 0);
  return totals.length ? totals.reduce((a, b) => a + b, 0) / totals.length : 0;
}

export function monthForecast(
  expenses: Expense[],
  dailyLimit: number,
  today = new Date()
): MonthForecast {
  const start = monthStart(today);
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const elapsed = today.getDate();
  const daysLeft = daysInMonth - elapsed;
  const spent = sum(inRange(expenses, start, addDays(startOfDay(today), 1)));
  const history = historyAvg(expenses, today, 3);

  // One big purchase in the first few days would wildly inflate a run-rate, so lean on history.
  const fromHistory = elapsed < 7 && history > 0;
  const rate = fromHistory ? history / daysInMonth : spent / elapsed;

  return {
    spent,
    projected: Math.round(spent + rate * daysLeft),
    lastMonth: sum(inRange(expenses, monthStart(today, -1), start)),
    budget: dailyLimit * daysInMonth,
    daysLeft,
    fromHistory,
  };
}

export interface Sale {
  name: string;
  store: string;
  start: string; // YYYY-MM-DD, local
  end: string;
  categories: Category[];
  // Rough average saving on what people actually buy, not the "up to 80% off" headline.
  typicalDiscount: number;
}

// shortcut: hand-kept list of expected windows (retailers confirm dates ~2 weeks ahead); move to
// a Supabase table when it needs updating without an app release.
export const SALES: Sale[] = [
  {
    name: 'End of Reason Sale',
    store: 'Myntra',
    start: '2026-12-12',
    end: '2026-12-17',
    categories: ['shopping'],
    typicalDiscount: 0.2,
  },
  {
    name: 'Great Republic Day Sale',
    store: 'Amazon',
    start: '2027-01-13',
    end: '2027-01-19',
    categories: ['shopping', 'groceries'],
    typicalDiscount: 0.15,
  },
  {
    name: 'Republic Day Sale',
    store: 'Flipkart',
    start: '2027-01-13',
    end: '2027-01-19',
    categories: ['shopping'],
    typicalDiscount: 0.15,
  },
  {
    name: 'Big Saving Days',
    store: 'Flipkart',
    start: '2027-03-10',
    end: '2027-03-15',
    categories: ['shopping'],
    typicalDiscount: 0.12,
  },
  {
    name: 'End of Reason Sale',
    store: 'Myntra',
    start: '2027-06-01',
    end: '2027-06-07',
    categories: ['shopping'],
    typicalDiscount: 0.2,
  },
  {
    name: 'Prime Day',
    store: 'Amazon',
    start: '2027-07-12',
    end: '2027-07-14',
    categories: ['shopping', 'groceries'],
    typicalDiscount: 0.15,
  },
  {
    name: 'Big Billion Days',
    store: 'Flipkart',
    start: '2027-09-22',
    end: '2027-09-30',
    categories: ['shopping'],
    typicalDiscount: 0.2,
  },
  {
    name: 'Great Indian Festival',
    store: 'Amazon',
    start: '2027-09-22',
    end: '2027-10-20',
    categories: ['shopping', 'groceries'],
    typicalDiscount: 0.2,
  },
];

export interface UpcomingSale extends Sale {
  daysAway: number; // 0 while running
  live: boolean;
  // What the user typically spends in this sale's categories per month, and the share of it a
  // well-timed purchase could save.
  monthlySpend: number;
  saving: number;
}

const parse = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export function upcomingSales(
  expenses: Expense[],
  today = new Date(),
  within = 90
): UpcomingSale[] {
  const t = startOfDay(today).getTime();
  return SALES.filter((s) => parse(s.end).getTime() >= t)
    .map((s) => {
      const daysAway = Math.max(0, Math.round((parse(s.start).getTime() - t) / DAY));
      const monthlySpend = Math.round(historyAvg(expenses, today, 3, s.categories));
      return {
        ...s,
        daysAway,
        live: daysAway === 0,
        monthlySpend,
        saving: Math.round(monthlySpend * s.typicalDiscount),
      };
    })
    .filter((s) => s.daysAway <= within)
    .sort((a, b) => a.daysAway - b.daysAway);
}
