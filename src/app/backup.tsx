import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GoogleMark } from '@/components/GoogleMark';
import { Mascot, type MascotHandle } from '@/components/Mascot';
import {
  Alert,
  Button,
  Card,
  Cell,
  EmptyState,
  InlineNavBar,
  InsetGroup,
  Text,
  TextFieldCell,
} from '@/components/ui';
import { formatShortDate, formatTime } from '@/lib/format';
import { signInWithGoogle } from '@/lib/googleSignIn';
import { Reveal } from '@/lib/gsap';
import { useStore } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { resetSync, syncNow, useSyncStatus } from '@/lib/sync';
import { useTheme } from '@/lib/ThemeProvider';
import { radius, size, withAlpha } from '@/lib/theme';
import { useSession } from '@/lib/useBackup';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Matches Supabase → Authentication → Providers → Email → Minimum password length.
const MIN_PASSWORD = 8;
const BACK = { label: 'Settings', href: '/settings' } as const;
const WHAT =
  'Only your expenses and settings are backed up — never the text of your notifications. Sign in with the same email on another phone to restore.';

function lastSynced(at: number | null) {
  if (!at) return 'Never';
  const d = new Date(at);
  const today = new Date().toDateString() === d.toDateString();
  return today ? `Today, ${formatTime(d)}` : `${formatShortDate(d)}, ${formatTime(d)}`;
}

// Backup & Sync: sign in with email + password or an emailed code; then expenses and settings
// sync on their own.
export default function Backup() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const lastSyncedAt = useStore((s) => s.sync.lastSyncedAt);
  const { syncing, error: syncError } = useSyncStatus();

  const [mode, setMode] = useState<'password' | 'code'>('password');
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  // Which code we're waiting for: a sign-in code, or the confirmation code after creating an account.
  const [codeType, setCodeType] = useState<'email' | 'signup'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<'signout' | 'delete' | null>(null);

  // Penny hops each time a sync lands.
  const penny = useRef<MascotHandle>(null);
  const lastSeen = useRef(lastSyncedAt);
  useEffect(() => {
    if (lastSeen.current === lastSyncedAt) return;
    lastSeen.current = lastSyncedAt;
    penny.current?.hop();
  }, [lastSyncedAt]);

  if (!supabase) {
    return (
      <View style={styles.fill}>
        <InlineNavBar title="Backup & Sync" back={BACK} />
        <EmptyState
          title="Backup Isn’t Set Up"
          message="This build has no backup server configured. Your data is kept on this device only."
        />
      </View>
    );
  }
  const sb = supabase;

  const attempt = async (fn: () => Promise<{ error: Error | null }>) => {
    setBusy(true);
    setError(null);
    const { error: e } = await fn();
    setBusy(false);
    if (e) setError(e.message);
    return !e;
  };

  const validEmail = () => {
    const to = email.trim().toLowerCase();
    if (EMAIL.test(to)) return to;
    setError('Enter a valid email address.');
    return null;
  };

  const awaitCode = (to: string, type: 'email' | 'signup') => {
    setCodeType(type);
    setSentTo(to);
    setCode('');
  };

  const sendCode = async () => {
    const to = validEmail();
    if (to && (await attempt(() => sb.auth.signInWithOtp({ email: to })))) awaitCode(to, 'email');
  };

  const signIn = async () => {
    const to = validEmail();
    if (!to) return;
    if (!password) return setError('Enter your password.');
    await attempt(() => sb.auth.signInWithPassword({ email: to, password }));
  };

  const createAccount = async () => {
    const to = validEmail();
    if (!to) return;
    if (password.length < MIN_PASSWORD) {
      return setError(`Use at least ${MIN_PASSWORD} characters for your password.`);
    }
    setBusy(true);
    setError(null);
    const { data, error: e } = await sb.auth.signUp({ email: to, password });
    setBusy(false);
    if (e) return setError(e.message);
    // With "Confirm email" on, Supabase sends a code and returns no session until it's entered.
    if (!data.session) awaitCode(to, 'signup');
  };

  const google = async () => {
    setBusy(true);
    setError(null);
    const e = await signInWithGoogle();
    setBusy(false);
    if (e) setError(e);
  };

  const verify = () =>
    attempt(() => sb.auth.verifyOtp({ email: sentTo!, token: code, type: codeType }));

  const signOut = async () => {
    await sb.auth.signOut();
    resetSync();
    setSentTo(null);
    setPassword('');
  };

  const deleteAccount = async () => {
    if (await attempt(async () => sb.rpc('delete_my_account'))) {
      await sb.auth.signOut({ scope: 'local' });
      resetSync();
      setSentTo(null);
    }
  };

  const message = error ?? syncError;

  return (
    <View style={styles.fill}>
      <InlineNavBar title="Backup & Sync" back={BACK} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <Reveal style={styles.heroWrap}>
          <Card tone="glow" style={styles.hero}>
            <View style={styles.heroText}>
              <Text variant="caption2" color="onNightSoft" upper>
                {session ? 'Last synced' : sentTo ? 'One more step' : 'Optional'}
              </Text>
              <Text variant="title1" color="onNight" accessibilityRole="header">
                {session
                  ? syncing
                    ? 'Syncing…'
                    : lastSynced(lastSyncedAt)
                  : sentTo
                    ? 'Enter your code.'
                    : 'Keep your spends safe.'}
              </Text>
              <Text variant="subheadline" color="onNightSoft">
                {session
                  ? 'Your expenses back up automatically and stay in sync on every phone you sign in to.'
                  : 'Back up your expenses and keep them in sync across phones.'}
              </Text>
            </View>
            <View style={styles.penny}>
              <Mascot
                ref={penny}
                size={96}
                mood={message ? 'worried' : 'happy'}
                greet
                shadow={false}
              />
            </View>
          </Card>
        </Reveal>

        {message && (
          <View
            accessibilityLiveRegion="polite"
            style={[styles.error, { backgroundColor: withAlpha(c.red, 0.14) }]}>
            <Text variant="footnote" weight="600" color="red">
              {message}
            </Text>
          </View>
        )}

        {session ? (
          <Reveal index={1}>
            <InsetGroup header="Account" footer={WHAT}>
              <Cell key="account" title="Signed in as" value={session.user.email} />
            </InsetGroup>
            <View style={styles.actions}>
              <Button
                label={syncing ? 'Syncing…' : 'Back Up Now'}
                onPress={() => !syncing && syncNow()}
              />
              <Button label="Sign Out" variant="gray" onPress={() => setConfirm('signout')} />
              <Button
                label="Delete Backup & Account"
                variant="destructive"
                size="md"
                onPress={() => setConfirm('delete')}
              />
            </View>
          </Reveal>
        ) : sentTo ? (
          <Reveal index={1}>
            <InsetGroup
              footer={
                codeType === 'signup'
                  ? `To confirm your account, enter the code we sent to ${sentTo}. Already have an account? Go back and sign in.`
                  : `We sent a code to ${sentTo}. It can take a minute to arrive.`
              }>
              <TextFieldCell
                key="code"
                label="Code"
                value={code}
                onChange={(t) => setCode(t.replace(/\D/g, ''))}
                placeholder="123456"
                numeric
                code
                autoFocus
                last
              />
            </InsetGroup>
            <View style={styles.actions}>
              <Button
                label={busy ? 'Checking…' : 'Verify'}
                onPress={() => !busy && code.length >= 6 && verify()}
              />
              <Button label="Back" variant="plain" size="md" onPress={() => setSentTo(null)} />
            </View>
          </Reveal>
        ) : (
          <Reveal index={1}>
            <View style={styles.actions}>
              <Button
                label={busy ? 'Please wait…' : 'Continue with Google'}
                variant="gray"
                icon={<GoogleMark />}
                onPress={() => !busy && google()}
              />
            </View>
            <InsetGroup header={creating ? 'Create an account' : 'Sign in'} footer={WHAT}>
              <TextFieldCell
                key="email"
                label="Email"
                value={email}
                onChange={setEmail}
                placeholder="you@example.com"
                email
                last={mode === 'code'}
              />
              {mode === 'password' && (
                <TextFieldCell
                  key="password"
                  label="Password"
                  value={password}
                  onChange={setPassword}
                  placeholder={creating ? `${MIN_PASSWORD}+ characters` : 'Required'}
                  password={creating ? 'new' : 'current'}
                  last
                />
              )}
            </InsetGroup>
            {mode === 'password' ? (
              <View style={styles.actions}>
                <Button
                  label={busy ? 'Please wait…' : creating ? 'Create Account' : 'Sign In'}
                  onPress={() => !busy && (creating ? createAccount() : signIn())}
                />
                <Button
                  label={creating ? 'Have an account? Sign In' : 'New here? Create an Account'}
                  variant="plain"
                  size="md"
                  onPress={() => {
                    setCreating(!creating);
                    setError(null);
                  }}
                />
                <Button
                  label="Email Me a Code Instead"
                  variant="plain"
                  size="md"
                  onPress={() => {
                    setMode('code');
                    setError(null);
                  }}
                />
              </View>
            ) : (
              <View style={styles.actions}>
                <Button
                  label={busy ? 'Sending…' : 'Send Code'}
                  onPress={() => !busy && sendCode()}
                />
                <Button
                  label="Use a Password Instead"
                  variant="plain"
                  size="md"
                  onPress={() => {
                    setMode('password');
                    setError(null);
                  }}
                />
              </View>
            )}
          </Reveal>
        )}
      </ScrollView>

      <Alert
        visible={confirm !== null}
        onDismiss={() => setConfirm(null)}
        title={confirm === 'delete' ? 'Delete Backup & Account?' : 'Sign Out?'}
        message={
          confirm === 'delete'
            ? 'Your backup and account are permanently deleted. Expenses on this phone are kept.'
            : 'Expenses on this phone are kept. They stop syncing until you sign in again.'
        }
        actions={[
          { label: 'Cancel', role: 'cancel' },
          confirm === 'delete'
            ? { label: 'Delete', role: 'destructive', onPress: deleteAccount }
            : { label: 'Sign Out', onPress: signOut },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  heroWrap: { marginHorizontal: size.inset, marginTop: 8, marginBottom: 28 },
  hero: { flexDirection: 'row', alignItems: 'flex-end', padding: 22, paddingRight: 8 },
  heroText: { flex: 1, gap: 8 },
  penny: { marginBottom: -12 },
  actions: { paddingHorizontal: size.inset, gap: 6, marginTop: -6, marginBottom: 24 },
  error: {
    marginHorizontal: size.inset,
    marginTop: -12,
    marginBottom: 20,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: radius.button,
    borderCurve: 'continuous',
  },
});
