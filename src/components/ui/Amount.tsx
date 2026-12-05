import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { Text } from './Text';

import { formatINR } from '@/lib/format';
import { gsap } from '@/lib/gsap';
import type { ColorToken, TypeVariant } from '@/lib/theme';

interface AmountProps {
  value: number;
  size?: 'xl' | 'lg' | 'md';
  animate?: boolean;
  color?: ColorToken;
}

const variant: Record<NonNullable<AmountProps['size']>, TypeVariant> = {
  xl: 'amountXL',
  lg: 'amountL',
  md: 'title2',
};

// Counts from the previous value to the new one (GSAP, 0.9 s). Screen readers get only the
// final value.
export function Amount({ value, size = 'xl', animate, color = 'label' }: AmountProps) {
  const reduced = useReducedMotion();
  const counting = animate && !reduced;
  const [shown, setShown] = useState(0);
  const counter = useRef({ n: 0 });

  useEffect(() => {
    const c = counter.current;
    if (!counting) {
      c.n = value;
      return;
    }
    const tween = gsap.to(c, {
      n: value,
      duration: 0.9,
      ease: 'expo.out',
      onUpdate: () => setShown(c.n),
    });
    return () => {
      tween.kill();
    };
  }, [value, counting]);

  return (
    <Text
      variant={variant[size]}
      color={color}
      tabular
      accessibilityLabel={formatINR(value)}
      accessibilityLiveRegion="none"
      numberOfLines={1}
      adjustsFontSizeToFit>
      {formatINR(counting ? shown : value)}
    </Text>
  );
}
