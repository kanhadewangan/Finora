# Finora (Spendify)

An expense tracker for India that logs your spending for you. Finora reads the payment and order alerts on your phone (Swiggy, Zepto, Amazon, Uber, UPI apps, bank SMS), turns each one into an expense, and shows where your money went today, this week and this month. Built with Expo / React Native; the automatic capture is Android-only.

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/onboarding.png" width="220" alt="Onboarding with Google sign-in and daily budget"><br><sub>Onboarding</sub></td>
    <td align="center"><img src="docs/screenshots/consent.png" width="220" alt="Your Data consent page"><br><sub>Consent: what's read and kept</sub></td>
    <td align="center"><img src="docs/screenshots/home.png" width="220" alt="Today screen"><br><sub>Today</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/expenses.png" width="220" alt="Expenses list"><br><sub>Expenses</sub></td>
    <td align="center"><img src="docs/screenshots/insights.png" width="220" alt="Insights chart"><br><sub>Insights</sub></td>
    <td align="center"><img src="docs/screenshots/outlook.png" width="220" alt="Monthly Outlook (Pro)"><br><sub>Monthly Outlook (Pro)</sub></td>
  </tr>
</table>

The expenses in these screenshots came from payment alerts posted on an Android emulator and picked up by the app live.

## Features

- **Automatic logging.** A notification listener catches alerts that mention a ₹ amount. It keeps running while the app is closed; captured alerts wait on the phone and become expenses the next time Finora opens. Bank SMS can be added from Settings → SMS Access.
- **Today, Expenses, Insights.** Spend against a daily limit, a searchable list grouped by day, and Day / Week / Month charts by category.
- **Daily budget.** Set it during onboarding or on the Daily Budget screen; Home warns when a day goes over.
- **Backup & sync (optional).** Sign in with Google to back up expenses and settings to Supabase and sync them across devices.
- **Monthly Outlook (Pro).** Month-end forecast, comparison with last month, and upcoming Indian sales (Myntra EORS, Amazon / Flipkart Republic Day, Big Billion Days, Great Indian Festival…) with an estimated saving based on what you usually spend in those categories.
- **Consent first.** Before asking for notification access, a **Your Data** page explains what is read, what is kept and what is backed up.

## Privacy

- Only notifications that mention a ₹ amount are kept, and only until they're turned into an expense. Every other notification is ignored and never stored.
- Only the expense is saved (amount, merchant, category, time, payment method), never the alert text.
- Nothing leaves the phone unless the user signs in to back up. Backed-up rows are protected by row-level security, so each account can read only its own data, and users can delete their backup and account from Settings → Backup.

## Getting started

The notification listener is a native module (`modules/spendify-notifications`), so the app needs a development or release build. It doesn't run in Expo Go.

```sh
bun install                 # or npm install
cp .env.example .env        # optional: fill in Supabase to enable backup
npx expo run:android        # build and run a dev build on a device or emulator
```

Without the Supabase values in `.env`, the app runs fully offline and hides backup.

Fast release build for a phone (arm64 only, about 45 s when only JS changed):

```sh
npx expo prebuild -p android --no-install
cd android && ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
adb install -r app/build/outputs/apk/release/app-release.apk
```

### Backup (Supabase)

The app expects a Supabase project with:

- tables `expenses` (per-user rows: `id`, `data`, `updated_at`, `deleted`, `synced_at`) and `user_settings`, both with row-level security limiting each row to its owner
- RPC functions `push_changes(expenses, settings)` (newest edit wins) and `delete_my_account()`
- **Google** enabled under Authentication → Providers, using a Google Cloud *Web application* OAuth client whose redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`
- `spendify://auth-callback` listed under Authentication → URL Configuration → Redirect URLs. Without it, sign-in ends on the Site URL (e.g. localhost) instead of returning to the app.

Put the project URL and publishable key in `.env`. Never commit the Google client secret; `supabase/config.jsonc` reads it from env.

### Pro

Pro is currently a **local test flag** (`settings.isPro`) that can be unlocked free from the paywall. Google Play billing isn't wired in yet. The sale calendar is a hand-kept list of expected dates in `src/lib/forecast.ts`; retailers confirm exact dates about two weeks ahead.

## Checks

```sh
bun src/lib/checks.ts       # forecast, stats, date-repair and parser self-checks
npm run lint
npx tsc --noEmit
```

## Project layout

```
src/
  app/                        Expo Router routes
    index.tsx                 animated splash → onboarding or Today
    onboarding.tsx            Google sign-in, daily budget, Turn On Tracking
    consent.tsx               "Your Data" page before notification access
    (tabs)/home.tsx           Today
    (tabs)/expenses.tsx       search, category filter, grouped by day
    (tabs)/insights.tsx       Day / Week / Month charts, Monthly Outlook entry
    (tabs)/settings.tsx       tracking, SMS access, appearance, CSV export, backup
    budget.tsx                daily budget and the last 14 days
    outlook.tsx               Monthly Outlook (Pro) and paywall
    backup.tsx                sign in, sync status, delete backup & account
    expenses/[id].tsx         expense detail
    expense-form.tsx          add / edit sheet
  components/                 Mascot (Penny), SpendBuddy, ExpenseCell, ui/ design system
  lib/
    notifications.ts          turns alerts and bank SMS into expenses
    useNotificationIngest.ts  drains captured alerts and SMS into the store
    store.ts                  Zustand store persisted to AsyncStorage (with migrations)
    sync.ts, supabase.ts      two-way backup
    forecast.ts               monthly forecast and the sale calendar
    redate.ts                 repairs expenses that old builds dated 26 Apr 2025
    selectors.ts              totals, category splits, day groups, insight periods
    theme.ts, motion.ts, gsap.tsx   tokens and animation
modules/spendify-notifications/   Android notification listener and SMS reader (Kotlin)
```
