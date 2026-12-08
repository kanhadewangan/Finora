// #try: an alert, picked from the examples or pasted, runs through Finora's own parser (parser.js, the
// app's src/lib/notifications.ts) and shows as the expense the app would log. Nothing leaves the page.
// Each new result is announced (aria-live) and sent to Penny as finora:spend or finora:ignored.
import { AMOUNT, IGNORE, MERCHANT_APPS, UPI_APPS, parseNotification } from './parser.js';

const CATEGORY = { food: 'Food', groceries: 'Groceries', shopping: 'Shopping', travel: 'Travel', others: 'Others' };
// shortcut: every pasted SMS gets the app's own sample sender ID; it only sets sourceApp, which the demo does not show.
const SENDER = 'VM-HDFCBK-S';

const section = document.getElementById('try');
const from = section.querySelector('#try-from');
const text = section.querySelector('#try-text');
const out = section.querySelector('#try-result');
const field = (k) => out.querySelector(`[data-try="${k}"]`);
const presets = [...section.querySelectorAll('[data-from]')];

// "Sent by": the 17 apps the parser knows, then bank SMS and any other app
for (const [label, apps] of [
  ['Food, groceries, shopping and rides', MERCHANT_APPS],
  ['UPI apps', UPI_APPS],
  ['Other', { sms: 'Bank SMS', other: 'Another app' }],
]) {
  const group = document.createElement('optgroup');
  group.label = label;
  for (const [value, name] of Object.entries(apps)) group.append(new Option(name, value));
  from.append(group);
}

// The alert as the app captures it: an SMS is its sender and body (useNotificationIngest feeds
// source 'sms'); an app's alert is its title, here the first line, then its text.
function capture() {
  const now = Date.now();
  if (from.value === 'sms') {
    return [{ key: `sms:${now}`, packageName: 'sms', appName: SENDER, title: SENDER, text: text.value, postedAt: now }, 'sms'];
  }
  const [title, ...rest] = text.value.split('\n');
  const appName = MERCHANT_APPS[from.value] ?? UPI_APPS[from.value] ?? 'Another app';
  return [{ key: String(now), packageName: from.value, appName, title, text: rest.join('\n'), postedAt: now }, 'notification'];
}

// Why parseNotification returned null, asked in its own order: an ignored word, then the amount, then a word for spending.
function whyNot({ title, text: said }) {
  const body = `${title}. ${said}`;
  const word = body.match(IGNORE)?.[1];
  if (word) {
    return /^(credited|received|refund|cashback)/i.test(word)
      ? ['Money came in', `It says “${word}”. Finora logs only money you spend.`]
      : ['Not a payment', `It says “${word}”, so it is not a finished payment.`];
  }
  const amount = Number(body.match(AMOUNT)?.[1].replace(/,/g, '') ?? 0);
  if (!amount || !Number.isFinite(amount)) return ['No ₹ amount', 'Finora needs an amount such as ₹450, Rs.450 or INR 450.'];
  return ['Not a payment', 'Nothing in it says money was paid, debited or sent.'];
}

let shown = '';
function update(quiet) {
  const [n, source] = capture();
  const e = parseNotification(n, source);
  const [merchant, sub] = e ? [e.merchant, `${CATEGORY[e.category]} · just now`] : whyNot(n);
  const view = {
    status: e ? 'Logged as an expense' : 'Not logged',
    initial: e ? e.initial : '',
    merchant,
    sub,
    amount: e ? `₹${e.amount.toLocaleString('en-IN')}` : '',
    method: e?.paymentMethod ?? '',
  };
  const key = JSON.stringify(view);
  if (key === shown) return; // typing that changes nothing is not a new result
  shown = key;
  for (const k in view) field(k).textContent = view[k];
  field('initial').dataset.cat = e ? e.category : '';
  field('amount').hidden = !e;
  field('meta').hidden = !e?.paymentMethod; // a shopping or food app's own alert carries no method
  out.toggleAttribute('data-logged', !!e);
  if (quiet) return;
  field('body').animate({ opacity: [0, 1] }, { duration: 200, easing: 'ease-out' });
  out.dispatchEvent(
    e
      ? new CustomEvent('finora:spend', { bubbles: true, detail: { amount: e.amount, merchant: e.merchant, category: e.category } })
      : new CustomEvent('finora:ignored', { bubbles: true })
  );
}

const press = (btn) => presets.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
const pick = (btn) => {
  from.value = btn.dataset.from;
  text.value = btn.dataset.text;
};
for (const btn of presets) {
  btn.addEventListener('click', () => {
    press(btn);
    pick(btn);
    update();
  });
}
let timer = 0;
text.addEventListener('input', () => {
  press(null);
  clearTimeout(timer);
  timer = setTimeout(update, 150);
});
from.addEventListener('change', () => {
  press(null);
  update();
});

// open on the example the page marks pressed, quietly (no announcement or event at load)
pick(presets.find((b) => b.getAttribute('aria-pressed') === 'true'));
update(true);
