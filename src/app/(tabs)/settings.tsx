import {
  BellRing,
  CircleQuestionMark,
  CloudUpload,
  FlaskConical,
  Gauge,
  LayoutGrid,
  Merge,
  MessageSquareText,
  Share,
  ShieldCheck,
  SunMoon,
  type LucideIcon,
} from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';

import { Mascot, moodFor, type MascotHandle } from '@/components/Mascot';
import {
  Alert,
  Card,
  Cell,
  InsetGroup,
  LargeTitleScreen,
  PressableScale,
  SymbolTile,
  Switch,
  Text,
  type AlertAction,
} from '@/components/ui';
import { exportCSV } from '@/lib/csv';
import { formatINR } from '@/lib/format';
import { Reveal } from '@/lib/gsap';
import { onDay, sum } from '@/lib/selectors';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { useSession } from '@/lib/useBackup';
import { simulateBankSms } from '@/lib/useNotificationIngest';
import { size, type ColorToken } from '@/lib/theme';
import { CATEGORIES, type ThemeSetting } from '@/lib/types';

import * as Notifications from '../../../modules/spendify-notifications';

const tile = (Icon: LucideIcon, color: ColorToken) => (
  <SymbolTile color={color} icon={(fg, px) => <Icon size={px} strokeWidth={2.25} color={fg} />} />
);

const THEME_LABEL: Record<ThemeSetting, string> = {
  system: 'System',
  dark: 'Dark',
  light: 'Light',
};

// One at-a-glance figure on the lit profile card.
function Glance({ label, value }: { label: string; value: string }) {
  return (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={styles.glance}>
      <Text variant="caption2" color="onNightSoft" upper numberOfLines={1}>
        {label}
      </Text>
      <Text variant="headline" color="onNight" tabular numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

interface Sheet {
  title: string;
  message?: string;
  actions: AlertAction[];
}

export default function Settings() {
  const { c } = useTheme();
  const settings = useStore((s) => s.settings);
  const expenses = useStore((s) => s.expenses);
  const updateSettings = useStore((s) => s.updateSettings);
  const [sheet, setSheetState] = useState<Sheet | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const setSheet = (next: Sheet) => {
    setSheetState(next);
    setSheetOpen(true);
  };
  const device = Platform.OS === 'ios' ? 'iPhone' : 'device';
  const session = useSession();
  const penny = useRef<MascotHandle>(null);
  // Same mood as the tab-bar buddy: today's spend against the daily limit.
  const mood = moodFor(
    settings.dailyLimit ? sum(onDay(expenses, new Date())) / settings.dailyLimit : 0
  );

  // Bank SMS: ask for READ_SMS. Android only lets the user revoke it in system settings.
  const openAppSettings = { label: 'Open Settings', onPress: () => Linking.openSettings() };
  const toggleSms = async () => {
    if (settings.smsAccess) {
      return setSheet({
        title: 'SMS Access',
        message:
          'Finora reads bank SMS that mention a rupee amount, on this phone only. To stop, remove the SMS permission in Android settings.',
        actions: [openAppSettings, { label: 'Cancel', role: 'cancel' }],
      });
    }
    const granted = await Notifications.requestSmsAccess();
    updateSettings({ smsAccess: granted });
    if (!granted) {
      setSheet({
        title: 'SMS Access Is Off',
        message: 'To log spends from bank SMS, allow SMS in Android settings → Permissions.',
        actions: [openAppSettings, { label: 'Not Now', role: 'cancel' }],
      });
    }
  };

  return (
    <LargeTitleScreen title="Settings">
      <Reveal style={styles.heroWrap}>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={`${settings.profile.name}, local profile`}
          scaleTo={0.98}
          onPress={() => {
            penny.current?.hop();
            setSheet({
              title: 'Local Profile',
              message: `Finora doesn’t need an account. Your profile and expenses live only on this ${device}.`,
              actions: [{ label: 'OK', role: 'cancel' }],
            });
          }}>
          <Card tone="glow" style={styles.hero}>
            <View style={styles.profile}>
              <View style={[styles.avatar, { backgroundColor: c.brand }]}>
                <Text variant="title2" color="onBrand">
                  {settings.profile.initials}
                </Text>
              </View>
              <View style={styles.profileText}>
                <Text variant="title2" color="onNight" numberOfLines={2}>
                  {settings.profile.name}
                </Text>
                <Text variant="footnote" weight="600" color="onNightSoft">
                  Local profile · No account needed
                </Text>
              </View>
            </View>
            <View style={[styles.glances, { borderTopColor: c.onNightFaint }]}>
              <Glance label="Alerts" value={settings.notificationAccess ? 'On' : 'Off'} />
              <View style={[styles.rule, { backgroundColor: c.onNightFaint }]} />
              <Glance label="Daily limit" value={formatINR(settings.dailyLimit)} />
              <View style={[styles.rule, { backgroundColor: c.onNightFaint }]} />
              <Glance label="Backup" value={session ? 'On' : 'Off'} />
            </View>
          </Card>
        </PressableScale>
        <View pointerEvents="none" style={styles.penny}>
          <Mascot ref={penny} size={92} mood={mood} greet shadow={false} />
        </View>
      </Reveal>

      <Reveal index={1}>
        <InsetGroup
          header="Tracking"
          footer="When a bank SMS and an app alert describe the same payment, Finora keeps one entry.">
          <Cell
            key="access"
            leading={tile(BellRing, 'red')}
            leadingSize={size.icon}
            title="Notification Access"
            value={settings.notificationAccess ? 'On' : 'Off'}
            chevron
            // Android grants this in system settings; elsewhere it stays the onboarding prompt.
            {...(Notifications.isSupported
              ? { onPress: Notifications.openAccessSettings }
              : { href: '/onboarding' as const })}
          />
          {Notifications.isSupported && (
            <Cell
              key="sms"
              leading={tile(MessageSquareText, 'brand')}
              leadingSize={size.icon}
              title="SMS Access"
              value={settings.smsAccess ? 'On' : 'Off'}
              chevron
              onPress={toggleSms}
            />
          )}
          {__DEV__ && (
            <Cell
              key="simulate-sms"
              leading={tile(FlaskConical, 'gray')}
              leadingSize={size.icon}
              title="Simulate Bank SMS (dev)"
              titleColor="tint"
              onPress={simulateBankSms}
            />
          )}
          <Cell
            key="limits"
            leading={tile(Gauge, 'orange')}
            leadingSize={size.icon}
            title="Spending Limits"
            value={`${formatINR(settings.dailyLimit)} / day`}
            chevron
            href="/budget"
          />
          <Cell
            key="categories"
            leading={tile(LayoutGrid, 'blue')}
            leadingSize={size.icon}
            title="Categories"
            value={String(CATEGORIES.length)}
            chevron
            href="/insights"
          />
          <Cell
            key="merge"
            leading={tile(Merge, 'pink')}
            leadingSize={size.icon}
            title="Merge duplicate alerts"
            trailing={
              <Switch
                label="Merge duplicate alerts"
                checked={settings.mergeDuplicates}
                onChange={(v) => updateSettings({ mergeDuplicates: v })}
              />
            }
          />
        </InsetGroup>
      </Reveal>

      <Reveal index={2}>
        <InsetGroup header="App">
          <Cell
            key="appearance"
            leading={tile(SunMoon, 'yellow')}
            leadingSize={size.icon}
            title="Appearance"
            value={THEME_LABEL[settings.theme]}
            chevron
            onPress={() =>
              setSheet({
                title: 'Appearance',
                actions: [
                  ...(['light', 'dark', 'system'] as ThemeSetting[]).map((theme) => ({
                    label: `${THEME_LABEL[theme]}${settings.theme === theme ? ' ✓' : ''}`,
                    onPress: () => updateSettings({ theme }),
                  })),
                  { label: 'Cancel', role: 'cancel' as const },
                ],
              })
            }
          />
          <Cell
            key="backup"
            leading={tile(CloudUpload, 'blue')}
            leadingSize={size.icon}
            title="Backup & Sync"
            value={session ? 'On' : 'Off'}
            chevron
            href="/backup"
          />
          <Cell
            key="export"
            leading={tile(Share, 'gray')}
            leadingSize={size.icon}
            title="Export Data"
            value="CSV"
            chevron
            onPress={() => exportCSV(expenses)}
          />
          <Cell
            key="help"
            leading={tile(CircleQuestionMark, 'cyan')}
            leadingSize={size.icon}
            title="Help & Support"
            chevron
            onPress={() =>
              setSheet({
                title: 'Help & Support',
                message:
                  'Finora logs expenses from order and payment notifications. Turn on Notification Access, then spend as usual — totals update on their own.',
                actions: [{ label: 'OK', role: 'cancel' }],
              })
            }
          />
        </InsetGroup>
      </Reveal>

      <Reveal index={3}>
        <Card style={styles.privacy}>
          <View style={[styles.shield, { backgroundColor: c.brand }]}>
            <ShieldCheck size={24} strokeWidth={2.25} color={c.onBrand} />
          </View>
          <Text variant="title2" accessibilityRole="header">
            {session ? 'Your backup is private to you.' : `Your data stays on this ${device}.`}
          </Text>
          <Text variant="subheadline" color="label2">
            Notifications are read and parsed on-device and never uploaded. Backup is optional and
            stores only your expenses. No tracking. Export or delete your data at any time.
          </Text>
        </Card>
      </Reveal>

      <Alert
        visible={sheetOpen}
        title={sheet?.title ?? ''}
        message={sheet?.message}
        actions={sheet?.actions ?? []}
        onDismiss={() => setSheetOpen(false)}
      />
    </LargeTitleScreen>
  );
}

const styles = StyleSheet.create({
  // Room above the card for Penny, who stands on its top edge.
  heroWrap: { marginHorizontal: size.inset, marginTop: 46, marginBottom: 28 },
  hero: { padding: 20, paddingTop: 30, gap: 18 },
  penny: { position: 'absolute', right: 14, top: -68 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileText: { flex: 1, gap: 2 },
  glances: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 16,
    borderTopWidth: 1,
  },
  glance: { flex: 1, gap: 3 },
  rule: { width: 1, height: 30 },
  privacy: { marginHorizontal: size.inset, padding: 22, gap: 10 },
  shield: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
});
