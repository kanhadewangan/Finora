const { test, expect } = require('@playwright/test');

// assets/finora/demo/parser.js is the app's src/lib/notifications.ts with its types stripped. Every
// expected result below is what the app's own TypeScript returns for the same alert, so a port that
// drifts from the app fails here. The module runs in the browser, as it does on the site.
const AT = Date.parse('2026-12-02T10:30:00Z');
const app = (packageName, appName, title, text) => ({ key: 'k1', packageName, appName, title, text, postedAt: AT });
const sms = (sender, text) => ({ key: 'k1', packageName: 'sms', appName: sender, title: sender, text, postedAt: AT });

const cases = [
  ['a Swiggy order', app('in.swiggy.android', 'Swiggy', 'Order confirmed', '₹349 paid. Your food is being prepared.'), 'notification',
    { merchant: 'Swiggy', initial: 'S', category: 'food', amount: 349, at: '2026-12-02T10:30:00.000Z', status: 'paid', source: 'notification', sourceApp: 'Swiggy', paymentMethod: undefined, countInTotals: true, notificationKey: 'k1' }],
  ['a Zepto order', app('com.zeptoconsumerapp', 'Zepto', 'Order placed', '₹212 paid. Arriving in 9 minutes.'), 'notification',
    { merchant: 'Zepto', category: 'groceries', amount: 212, paymentMethod: undefined }],
  ['Google Pay paying a VPA', app('com.google.android.apps.nbu.paisa.user', 'Google Pay', 'Payment successful', '₹540 paid to zepto@ybl'), 'notification',
    { merchant: 'Zepto', category: 'groceries', amount: 540, paymentMethod: 'UPI · Google Pay' }],
  ['Google Pay paying a named shop', app('com.google.android.apps.nbu.paisa.user', 'Google Pay', 'Payment successful', '₹120 paid to Chaipoint'), 'notification',
    { merchant: 'Chaipoint', category: 'food', amount: 120, paymentMethod: 'UPI · Google Pay' }],
  ['an HDFC SMS "debited by" to a VPA', sms('VM-HDFCBK-S', 'Your A/c XX1234 is debited by 85.00 on 02-12-26 to VPA chaipoint@ybl. UPI Ref 512345678901'), 'sms',
    { merchant: 'Chaipoint', category: 'food', amount: 85, paymentMethod: 'Bank SMS', source: 'sms', sourceApp: 'HDFCBK' }],
  ['an HDFC SMS "debited from" to a VPA', sms('VM-HDFCBK-S', 'Rs.899.00 debited from a/c **1234 on 02-12-26 to VPA amazon@apl (UPI Ref No 512345678901).'), 'sms',
    { merchant: 'Amazon', category: 'shopping', amount: 899, paymentMethod: 'Bank SMS', sourceApp: 'HDFCBK' }],
  ['an ICICI SMS naming the payee "credited"', sms('VM-ICICIB-S', 'ICICI Bank Acct XX123 debited for Rs 899.00 on 02-Dec-26; Amazon Pay credited. UPI:512345678901.'), 'sms',
    { merchant: 'Amazon', category: 'shopping', amount: 899, paymentMethod: 'Bank SMS', sourceApp: 'ICICIB' }],
  ['an Uber trip', app('com.ubercab', 'Uber', 'Trip complete', '₹182 paid for your trip. Thanks for riding with Uber.'), 'notification',
    { merchant: 'Uber', category: 'travel', amount: 182, paymentMethod: undefined }],
  ['an amount in Indian grouping', app('com.phonepe.app', 'PhonePe', 'Payment successful', 'Paid ₹1,23,456.78 to Croma Electronics'), 'notification',
    { merchant: 'Croma Electronics', category: 'shopping', amount: 123457, paymentMethod: 'UPI · PhonePe' }],
  ['money credited to you', sms('VM-HDFCBK-S', 'Rs.500.00 credited to a/c **1234 on 02-12-26 by VPA rahul@okaxis (UPI Ref No 512345678902).'), 'sms', null],
  ['money received', app('com.phonepe.app', 'PhonePe', 'Money received', 'Rahul sent you ₹500'), 'notification', null],
  ['an alert with no amount', app('in.swiggy.android', 'Swiggy', 'Your order is on the way', 'Arriving in 25 minutes.'), 'notification', null],
  ['a failed payment (IGNORE)', app('net.one97.paytm', 'Paytm', 'Payment failed', 'Your payment of ₹1,299 to Myntra failed. Any amount debited will be refunded.'), 'notification', null],
  ['an OTP (IGNORE)', sms('AX-HDFCBK-S', '482913 is your OTP for a payment of Rs.1,299.00 at Myntra.'), 'sms', null],
  ['an amount with no word for spending', app('net.one97.paytm', 'Paytm', 'Electricity bill', 'Bill of ₹1,240 generated for your account'), 'notification', null],
];

test('the demo parser logs each alert as the app does', async ({ page }) => {
  await page.goto('/assets/finora/demo/parser.js'); // any page on the site's origin can import the module
  const { got, apps } = await page.evaluate(async (cases) => {
    const m = await import('/assets/finora/demo/parser.js');
    return { got: cases.map(([, n, source]) => m.parseNotification(n, source)), apps: Object.keys({ ...m.MERCHANT_APPS, ...m.UPI_APPS }).length };
  }, cases);
  cases.forEach(([name, , , want], i) => (want ? expect(got[i], name).toMatchObject(want) : expect(got[i], name).toBeNull()));
  expect(apps, 'the page says Finora reads 17 apps').toBe(17);
});
