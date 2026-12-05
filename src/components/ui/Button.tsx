import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { PressableScale } from './Pressables';
import { Text } from './Text';

import { useTheme } from '@/lib/ThemeProvider';
import { size as sizes, withAlpha, type ColorToken } from '@/lib/theme';

type Variant = 'filled' | 'tinted' | 'gray' | 'plain' | 'destructive';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: Variant;
  size?: 'lg' | 'md';
  capsule?: boolean;
  icon?: ReactNode;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const look: Record<Variant, { bg?: ColorToken; fg: ColorToken }> = {
  filled: { bg: 'brand', fg: 'onBrand' },
  tinted: { bg: 'tintSoft', fg: 'tint' },
  gray: { bg: 'fill2', fg: 'label' },
  plain: { fg: 'tint' },
  destructive: { fg: 'red' },
};

export function Button({
  label,
  onPress,
  variant = 'filled',
  size = 'lg',
  capsule,
  icon,
  accessibilityLabel,
  style,
}: ButtonProps) {
  const { c } = useTheme();
  const { bg, fg } = look[variant];
  const height = capsule ? sizes.capsule : size === 'lg' ? sizes.buttonLg : sizes.buttonMd;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      dimTo={variant === 'filled' ? 0.88 : 1}
      hitSlop={capsule ? 4 : 0}
      style={[
        {
          height,
          minWidth: 48,
          borderRadius: height / 2,
          paddingHorizontal: capsule ? 18 : 22,
          backgroundColor: bg ? c[bg] : 'transparent',
          flexDirection: 'row',
          gap: 8,
          alignItems: 'center',
          justifyContent: 'center',
        },
        variant === 'filled' && { boxShadow: `0px 10px 28px ${withAlpha(c.brand, 0.35)}` },
        style,
      ]}>
      {variant === 'filled' && (
        // Lit from the right, like the glow behind it.
        <LinearGradient
          colors={[c.brandDeep, c.brand, c.brandHi]}
          locations={[0, 0.55, 1]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={[StyleSheet.absoluteFill, { borderRadius: height / 2 }]}
        />
      )}
      {icon}
      <Text variant={capsule ? 'subheadline' : 'headline'} weight="700" color={fg}>
        {label}
      </Text>
    </PressableScale>
  );
}

interface CircleButtonProps {
  onPress?: () => void;
  accessibilityLabel: string;
  accessibilityRole?: 'button' | 'link';
  size?: number;
  background?: ColorToken;
  children: ReactNode;
}

// Round icon / monogram control (38 px trailing button, 34 px period arrows).
export function CircleButton({
  onPress,
  accessibilityLabel,
  accessibilityRole = 'button',
  size = 38,
  background = 'fill2',
  children,
}: CircleButtonProps) {
  const { c } = useTheme();
  return (
    <PressableScale
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={(44 - size) / 2}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: c[background],
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      {children}
    </PressableScale>
  );
}
