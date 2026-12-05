import '../../global.css';

import {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/bricolage-grotesque';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';

import { ThemeProvider, useTheme } from '@/lib/ThemeProvider';
import { useAutoSync } from '@/lib/useBackup';
import { useNotificationAccessSync, useNotificationIngest } from '@/lib/useNotificationIngest';

SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { c } = useTheme();
  useNotificationAccessSync();
  useNotificationIngest();
  useAutoSync();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="index" options={{ animation: 'none' }} />
      <Stack.Screen name="onboarding" options={{ animation: 'fade', gestureEnabled: false }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade', animationDuration: 350 }} />
      {/* Push to Detail/Backup: slide in from the right over the shifted page, on Android too
          (its default is a quick fade that reads as a cut). */}
      <Stack.Screen name="expenses/[id]" options={{ animation: 'ios_from_right' }} />
      <Stack.Screen name="backup" options={{ animation: 'ios_from_right' }} />
      <Stack.Screen name="budget" options={{ animation: 'ios_from_right' }} />
      <Stack.Screen name="consent" options={{ animation: 'ios_from_right' }} />
      <Stack.Screen name="outlook" options={{ animation: 'ios_from_right' }} />
      <Stack.Screen
        name="expense-form"
        options={{
          presentation: 'formSheet',
          sheetAllowedDetents: [0.92],
          sheetGrabberVisible: true,
          sheetCornerRadius: 30,
          contentStyle: { backgroundColor: c.bg },
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  // The native splash stays up until the display face is ready (or failed: system font then).
  const [loaded, error] = useFonts({ BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <ReducedMotionConfig mode={ReduceMotion.System} />
      <ThemeProvider>
        <RootStack />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
