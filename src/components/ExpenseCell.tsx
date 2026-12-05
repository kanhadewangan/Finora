import { Cell, LetterTile, Text } from './ui';

import { formatINR, formatTime } from '@/lib/format';
import { categoryColor } from '@/lib/theme';
import { categoryLabel, type Expense } from '@/lib/types';

// The merchant row shared by Home and Expenses: tile, merchant, category and time, and the
// amount as the row's strongest text. Entries left out of totals are struck through.
export function ExpenseCell({ expense: e, last }: { expense: Expense; last?: boolean }) {
  const time = formatTime(new Date(e.at));
  return (
    <Cell
      last={last}
      leading={<LetterTile initial={e.initial} color={e.tile ?? categoryColor[e.category]} />}
      leadingSize={44}
      title={e.merchant}
      subtitle={`${categoryLabel[e.category]} · ${time}`}
      value={
        <Text
          variant="headline"
          weight="700"
          tabular
          numberOfLines={1}
          color={e.countInTotals ? 'label' : 'label2'}
          style={!e.countInTotals && { textDecorationLine: 'line-through' }}>
          {formatINR(e.amount)}
        </Text>
      }
      href={`/expenses/${e.id}`}
      accessibilityLabel={`${e.merchant}, ${categoryLabel[e.category]}, ${time}, ${formatINR(e.amount)}${e.countInTotals ? '' : ', not counted'}`}
    />
  );
}
