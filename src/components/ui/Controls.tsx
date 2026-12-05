import { Search } from 'lucide-react-native';
import { Switch as RNSwitch, StyleSheet, TextInput, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Text } from './Text';

import { popIn } from '@/lib/motion';
import { useTheme } from '@/lib/ThemeProvider';
import { type, withAlpha } from '@/lib/theme';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}

// The platform switch is the HIG switch (51 × 31, knob stretch, spring) — tinted with our tokens.
export function Switch({ checked, onChange, label }: SwitchProps) {
  const { c } = useTheme();
  return (
    <RNSwitch
      accessibilityLabel={label}
      value={checked}
      onValueChange={onChange}
      trackColor={{ true: c.brand, false: c.switchOff }}
      thumbColor={c.white}
      // react-native-web tints the on-state thumb separately.
      {...({ activeThumbColor: c.white } as object)}
      ios_backgroundColor={c.switchOff}
    />
  );
}

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function SearchField({ value, onChange, placeholder = 'Search' }: SearchFieldProps) {
  const { c, scheme } = useTheme();
  return (
    <View style={[styles.field, { backgroundColor: c.field, borderColor: c.border }]}>
      <Search size={18} strokeWidth={2.5} color={c.label2} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.label2}
        accessibilityLabel={placeholder}
        inputMode="search"
        returnKeyType="search"
        clearButtonMode="while-editing"
        autoCorrect={false}
        keyboardAppearance={scheme}
        selectionColor={c.tint}
        style={[type.body, styles.input, { color: c.label }]}
      />
    </View>
  );
}

interface StatusPillProps {
  label: string;
  tone?: 'tint' | 'orange' | 'gray';
}

export function StatusPill({ label, tone = 'tint' }: StatusPillProps) {
  const { c } = useTheme();
  const reduced = useReducedMotion();
  const bg = tone === 'tint' ? c.tintSoft : withAlpha(c[tone], 0.16);
  return (
    <Animated.View
      entering={popIn(0.9, 200, 200, reduced)}
      style={[styles.pill, { backgroundColor: bg }]}>
      <Text variant="footnote" weight="600" color={tone}>
        {label}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  field: {
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: { flex: 1, height: 48, paddingVertical: 0, outlineStyle: 'none' } as object,
  fieldCell: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 12,
  },
  fieldInput: {
    flex: 1,
    textAlign: 'right',
    minHeight: 56,
    paddingVertical: 0,
    outlineStyle: 'none',
  } as object,
  tabular: { fontVariant: ['tabular-nums'] },
  fieldRule: {
    position: 'absolute',
    left: 18,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
  },
  pill: {
    height: 30,
    paddingHorizontal: 14,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
});

interface TextFieldCellProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  numeric?: boolean;
  // Email keyboard, no autocaps; `code` adds one-time-code autofill to a numeric field.
  email?: boolean;
  code?: boolean;
  // Masked entry; 'new' asks the password manager to suggest a strong password.
  password?: 'current' | 'new';
  autoFocus?: boolean;
  last?: boolean;
}

// Inset-group row with a label on the left and an editable value on the right.
export function TextFieldCell({
  label,
  value,
  onChange,
  placeholder,
  numeric,
  email,
  code,
  password,
  autoFocus,
  last,
}: TextFieldCellProps) {
  const { c, scheme } = useTheme();
  return (
    <View style={styles.fieldCell}>
      <Text>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.label2}
        accessibilityLabel={label}
        autoFocus={autoFocus}
        keyboardType={numeric ? 'number-pad' : email ? 'email-address' : 'default'}
        inputMode={numeric ? 'numeric' : email ? 'email' : 'text'}
        secureTextEntry={!!password}
        autoCapitalize={email || password ? 'none' : undefined}
        autoCorrect={email || password ? false : undefined}
        autoComplete={
          email
            ? 'email'
            : code
              ? 'one-time-code'
              : password === 'new'
                ? 'new-password'
                : password
                  ? 'current-password'
                  : undefined
        }
        textContentType={
          email
            ? 'emailAddress'
            : code
              ? 'oneTimeCode'
              : password === 'new'
                ? 'newPassword'
                : password
                  ? 'password'
                  : undefined
        }
        keyboardAppearance={scheme}
        selectionColor={c.tint}
        style={[type.body, styles.fieldInput, numeric && styles.tabular, { color: c.label }]}
      />
      {!last && <View style={[styles.fieldRule, { backgroundColor: c.separator }]} />}
    </View>
  );
}
