import type { Expense } from './types';

// Builds before Dec 2026 stamped every new expense with the demo date 26 Apr 2025 (keeping only the
// time of day). Recover the real moment: a notification's key ends in its post time; otherwise the
// id encodes when the app logged it (`exp_` + Date.now() in base 36 + 4 random chars).
const DEMO_DAY = { y: 2025, m: 3, d: 26 };

const onDemoDay = (iso: string) => {
  const d = new Date(iso);
  return d.getFullYear() === DEMO_DAY.y && d.getMonth() === DEMO_DAY.m && d.getDate() === DEMO_DAY.d;
};

function realTime(e: Expense): number | null {
  const posted = Number(e.notificationKey?.split('|').pop());
  if (posted > Date.UTC(2026, 0, 1)) return posted;
  const logged = parseInt(e.id.slice(4, 12), 36);
  if (/^exp_[0-9a-z]{8,}$/.test(e.id) && logged > Date.UTC(2026, 0, 1)) return logged;
  return null;
}

export function redateDemoDay(expenses: Expense[], now = Date.now()): Expense[] {
  return expenses.map((e) => {
    if (!onDemoDay(e.at)) return e;
    const t = realTime(e);
    // updatedAt bumps so backup sync carries the corrected date to other devices.
    return t ? { ...e, at: new Date(t).toISOString(), updatedAt: now } : e;
  });
}
