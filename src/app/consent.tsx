import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, InlineNavBar, InsetGroup, Text } from '@/components/ui';
import { Reveal } from '@/lib/gsap';
import { useStore } from '@/lib/store';
import { size } from '@/lib/theme';

import * as Notifications from '../../modules/spendify-notifications';

// Shown before Android's notification-access screen, so people know exactly what they're granting.
const SECTIONS: { header: string; rows: { title: string; body: string }[] }[] = [
  {
    header: 'What Finora reads',
    rows: [
      {
        title: 'Notifications that mention a ₹ amount',
        body: 'From any app: food, shopping, cabs, UPI and bank apps. Every other notification is ignored and never stored.',
      },
      {
        title: 'Even when Finora is closed',
        body: 'Android keeps the reader running in the background. Payment alerts wait on your phone until you next open Finora, then become expenses.',
      },
      {
        title: 'Bank SMS, only if you ask',
        body: 'Off unless you turn on SMS Access in Settings.',
      },
    ],
  },
  {
    header: 'What it keeps',
    rows: [
      {
        title: 'Only the expense',
        body: 'Amount, merchant, category, time and payment method. The notification text itself is thrown away once it’s read.',
      },
      {
        title: 'On this phone',
        body: 'Nothing is sent anywhere unless you sign in to back up.',
      },
      {
        title: 'Backup is yours',
        body: 'Signed in with Google, your expenses and settings are copied to a private backup only your account can read. Delete it any time in Settings → Backup.',
      },
    ],
  },
  {
    header: 'You stay in control',
    rows: [
      {
        title: 'Switch it off any time',
        body: 'Settings → Notification Access, or Android’s notification access settings.',
      },
      {
        title: 'Edit or delete anything',
        body: 'Every logged expense can be changed or removed.',
      },
    ],
  },
];

export default function Consent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const updateSettings = useStore((s) => s.updateSettings);

  const finish = (allow: boolean) => {
    if (Notifications.isSupported) {
      // The real grant happens in Android settings; the switch syncs when the app comes back.
      updateSettings({ notificationAccess: Notifications.hasAccess(), onboarded: true });
      if (allow) Notifications.openAccessSettings();
    } else {
      updateSettings({ notificationAccess: allow, onboarded: true });
    }
    router.replace('/home');
  };

  return (
    <View style={styles.fill}>
      <InlineNavBar title="Your Data" back={{ label: 'Back', href: '/onboarding' }} />
      <ScrollView contentContainerStyle={styles.content}>
        <Reveal style={styles.intro}>
          <Text variant="title2" accessibilityRole="header">
            Before you turn on tracking
          </Text>
          <Text variant="subheadline" color="label2">
            Finora needs Android’s notification access to log spends for you. Here’s exactly what that
            means.
          </Text>
        </Reveal>
        {SECTIONS.map((s, i) => (
          <Reveal key={s.header} index={i + 1}>
            <InsetGroup header={s.header}>
              {s.rows.map((r) => (
                // Full text, not Cell: consent copy must never be truncated.
                <View key={r.title} style={styles.row}>
                  <Text variant="headline">{r.title}</Text>
                  <Text variant="subheadline" color="label2">
                    {r.body}
                  </Text>
                </View>
              ))}
            </InsetGroup>
          </Reveal>
        ))}
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: insets.bottom + 16 }]}>
        <Button label="Allow Notification Access" onPress={() => finish(true)} />
        <Button label="Not Now" variant="plain" size="md" onPress={() => finish(false)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingBottom: 16 },
  intro: { paddingHorizontal: size.inset + 6, paddingTop: 8, paddingBottom: 4, gap: 8 },
  row: { paddingHorizontal: size.inset, paddingVertical: 12, gap: 3 },
  bottom: { paddingHorizontal: size.inset + 6, paddingTop: 8, gap: 6 },
});
