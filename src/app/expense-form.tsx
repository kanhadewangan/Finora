import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { categoryIcon } from '@/components/categoryIcon';
import {
  Button,
  InsetGroup,
  PressableScale,
  SheetNavBar,
  Text,
  TextFieldCell,
} from '@/components/ui';
import { Reveal } from '@/lib/gsap';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/ThemeProvider';
import { categoryColor, size, type } from '@/lib/theme';
import { CATEGORIES, categoryLabel, type Category } from '@/lib/types';

// Add (no id) or edit (?id=) an expense. Presented as a form sheet: the amount is the hero,
// then the merchant, then category chips.
export default function ExpenseForm() {
  const { c, scheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const existing = useStore((s) => s.expenses.find((e) => e.id === id));
  const addExpense = useStore((s) => s.addExpense);
  const updateExpense = useStore((s) => s.updateExpense);

  const [merchant, setMerchant] = useState(existing?.merchant ?? '');
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '');
  const [category, setCategory] = useState<Category>(existing?.category ?? 'food');

  const value = parseInt(amount.replace(/\D/g, ''), 10);
  const valid = merchant.trim().length > 0 && value > 0;
  const close = () => (router.canGoBack() ? router.back() : router.replace('/expenses'));

  const save = () => {
    if (!valid) return;
    const name = merchant.trim();
    const patch = { merchant: name, initial: name[0].toUpperCase(), amount: value, category };
    if (existing) {
      updateExpense(existing.id, patch);
    } else {
      addExpense({
        ...patch,
        at: new Date().toISOString(),
        status: 'paid',
        source: 'manual',
        paymentMethod: 'Cash',
        countInTotals: true,
      });
    }
    close();
  };

  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <SheetNavBar
        title={existing ? 'Edit Expense' : 'New Expense'}
        onCancel={close}
        onDone={save}
        doneLabel={existing ? 'Done' : 'Add'}
        doneDisabled={!valid}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 32 }}>
        <Reveal style={styles.amount}>
          <Text variant="amountXL" color={value > 0 ? 'label' : 'label2'}>
            ₹
          </Text>
          <TextInput
            value={amount}
            onChangeText={(t) => setAmount(t.replace(/\D/g, '').slice(0, 7))}
            placeholder="0"
            placeholderTextColor={c.label2}
            accessibilityLabel="Amount in rupees"
            autoFocus={!existing}
            keyboardType="number-pad"
            inputMode="numeric"
            keyboardAppearance={scheme}
            selectionColor={c.tint}
            // Sized to its digits so the ₹ and the number stay centred together.
            style={[
              type.amountXL,
              styles.amountInput,
              { color: c.label, width: Math.max(1, amount.length) * 35 + 6 },
            ]}
          />
        </Reveal>
        <Reveal index={1}>
          <InsetGroup>
            <TextFieldCell
              key="merchant"
              label="Merchant"
              value={merchant}
              onChange={setMerchant}
              placeholder="Swiggy"
              last
            />
          </InsetGroup>
        </Reveal>
        <Reveal index={2} style={styles.section}>
          <Text variant="caption2" color="label2" upper accessibilityRole="header">
            Category
          </Text>
          <View role="radiogroup" style={styles.chips}>
            {CATEGORIES.map((cat) => {
              const Icon = categoryIcon[cat];
              const on = category === cat;
              return (
                <PressableScale
                  key={cat}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={categoryLabel[cat]}
                  onPress={() => setCategory(cat)}
                  style={[styles.chip, { backgroundColor: on ? c.segOn : c.bg2 }]}>
                  <Icon size={18} strokeWidth={2.5} color={on ? c.onSeg : c[categoryColor[cat]]} />
                  <Text variant="subheadline" weight="700" color={on ? 'onSeg' : 'label'}>
                    {categoryLabel[cat]}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        </Reveal>
        <Reveal index={3} style={styles.section}>
          <View style={!valid && styles.disabled}>
            <Button label={existing ? 'Save Changes' : 'Add Expense'} onPress={save} />
          </View>
        </Reveal>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  amount: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 28,
    paddingHorizontal: size.inset,
  },
  amountInput: {
    height: 64,
    paddingVertical: 0,
    outlineStyle: 'none',
  } as object,
  section: { paddingHorizontal: size.inset, gap: 12, marginBottom: 28 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 23,
  },
  disabled: { opacity: 0.4 },
});
