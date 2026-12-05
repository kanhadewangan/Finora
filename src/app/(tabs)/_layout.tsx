import { Tabs } from 'expo-router';
import { Easing } from 'react-native';

import { TabBar } from '@/components/ui';
import { useTheme } from '@/lib/ThemeProvider';

// Tab switch: the incoming tab fades in and rises 14 px over 280 ms while its sections replay
// their staggered entrance (LargeTitleScreen). No horizontal slide.
export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: c.bg },
        animation: 'fade',
        transitionSpec: {
          animation: 'timing',
          config: { duration: 280, easing: Easing.out(Easing.cubic) },
        },
        sceneStyleInterpolator: ({ current }) => ({
          sceneStyle: {
            opacity: current.progress.interpolate({
              inputRange: [-1, 0, 1],
              outputRange: [0, 1, 0],
            }),
            transform: [
              {
                translateY: current.progress.interpolate({
                  inputRange: [-1, 0, 1],
                  outputRange: [14, 0, 14],
                }),
              },
            ],
          },
        }),
      }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="expenses" />
      <Tabs.Screen name="insights" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}
