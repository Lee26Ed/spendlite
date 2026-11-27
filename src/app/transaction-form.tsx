import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { CategoryInput, DateField } from '@/components/forms';
import { CalculatorButton } from '@/components/Calculator';
import { Button, Chip, EmptyState, Field, FormScroll, IconButton, Input, Row, Segmented, T } from '@/components/ui';
import { categorySuggestions } from '@/lib/categories';
import { centsToInput, parseMoney, today } from '@/lib/format';
import { occurrenceValues, repeatLabels } from '@/lib/recurring';
import { useData } from '@/lib/store';
import { colors, radius, space } from '@/lib/theme';
import type { RepeatFrequency, TxType } from '@/lib/types';

export default function TransactionForm() {
  const { ready } = useData();
  return ready ? <TransactionEditor /> : null;
}

function TransactionEditor() {
  const params = useLocalSearchParams<{ id?: string; accountId?: string; type?: TxType; scheduleId?: string; due?: string; favoriteId?: string }>();
  const { data, addTransaction, updateTransaction, deleteTransaction, addSchedule, reviewSchedule, addFavorite } = useData();
  const existing = data.transactions.find((t) => t.id === params.id);
  const schedule = data.recurring.find((s) => s.id === params.scheduleId && s.nextDate === params.due);
  const favorite = data.favorites.find((f) => f.id === params.favoriteId);
  const initial = schedule ? occurrenceValues(schedule) : existing ?? favorite;
  const accounts = data.accounts.filter((a) => !a.archived || a.id === existing?.accountId);
  const favoriteAccountArchived = !!favorite && !accounts.some((a) => a.id === favorite.accountId);

  const [type, setType] = useState<TxType>(initial?.type ?? params.type ?? 'expense');
  const [amount, setAmount] = useState(initial ? centsToInput(initial.amount) : '');
  const [accountId, setAccountId] = useState(favoriteAccountArchived ? '' : initial?.accountId ?? params.accountId ?? accounts[0]?.id ?? '');
  const [category, setCategory] = useState(initial?.category ?? '');
  const [date, setDate] = useState(() => schedule?.nextDate ?? existing?.date ?? today());
  const [note, setNote] = useState(initial?.note ?? '');
  const [repeat, setRepeat] = useState<RepeatFrequency | 'none'>('none');
  const [saveFavorite, setSaveFavorite] = useState(false);
  const [favoriteName, setFavoriteName] = useState('');
  const [error, setError] = useState('');

  const suggestions = useMemo(() => categorySuggestions(data, type), [data, type]);
  const canSaveFavorite = !params.id && !params.scheduleId && !params.favoriteId && repeat === 'none';

  if (params.scheduleId && !schedule) return <EmptyState icon="calendar-outline" title="This occurrence is no longer due" />;
  if (params.favoriteId && !favorite) return <EmptyState icon="star-outline" title="Favorite no longer available" />;

  if (!accounts.length) {
    return (
      <EmptyState
        icon="wallet-outline"
        title="No accounts yet"
        message="Create an account first, then record transactions in it."
        action={<Button title="New account" icon="add" onPress={() => router.replace('/account-form')} />}
      />
    );
  }

  const save = () => {
    const cents = parseMoney(amount);
    if (cents === null || cents <= 0) return setError('Enter an amount greater than zero.');
    if (!accounts.some((a) => a.id === accountId)) return setError('Pick an account.');
    const fields = {
      type,
      amount: cents,
      accountId,
      category: category.trim() || 'Other',
      note: note.trim() || undefined,
    };
    const values = { ...fields, date };
    if (schedule) reviewSchedule(schedule.id, schedule.nextDate, values);
    else if (existing) updateTransaction(existing.id, values);
    else if (repeat !== 'none') addSchedule(values, repeat);
    else addTransaction(values);
    if (canSaveFavorite && saveFavorite) {
      addFavorite({ ...fields, name: favoriteName.trim() || fields.note?.slice(0, 60) || fields.category });
    }
    router.back();
  };

  const remove = () => {
    if (!existing) return;
    Alert.alert('Delete transaction?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          deleteTransaction(existing.id);
          router.back();
        },
      },
    ]);
  };

  const accent = type === 'income' ? colors.incomeText : colors.expenseText;
  const debt = existing?.debtId ? data.debts.find((d) => d.id === existing.debtId) : undefined;
  const plan = existing?.planId ? data.plans.find((p) => p.id === existing.planId) : undefined;

  return (
    <FormScroll contentContainerStyle={{ padding: space.lg, gap: space.xl, paddingBottom: 48 }}>
      <Stack.Screen options={{
        title: schedule ? 'Edit occurrence' : existing ? 'Edit transaction' : 'New transaction',
        headerRight: () => (
          <Row gap={space.xs}>
            {canSaveFavorite && (
              <IconButton icon={saveFavorite ? 'star' : 'star-outline'} label="Save as favorite" selected={saveFavorite}
                color={saveFavorite ? colors.primary : colors.textMuted} onPress={() => setSaveFavorite((value) => !value)} />
            )}
            <CalculatorButton />
          </Row>
        ),
      }} />

      <Segmented<TxType | 'transfer'>
        options={[
          { key: 'expense', label: 'Expense', icon: 'arrow-up' },
          { key: 'income', label: 'Income', icon: 'arrow-down' },
          // Transfers have their own form; only offered when creating.
          ...(initial ? [] : [{ key: 'transfer' as const, label: 'Transfer', icon: 'swap-horizontal' as const }]),
        ]}
        value={type}
        onChange={(t) => {
          if (t === 'transfer') router.replace({ pathname: '/transfer-form', params: { fromAccountId: accountId } });
          else setType(t);
        }}
      />

      {debt ? (
        <T variant="caption">
          Recorded from a payment on “{debt.name}”. Edit or delete it from that debt so the loan balance stays right.
        </T>
      ) : null}
      {plan ? (
        <T variant="caption">Recorded from the plan “{plan.name}”. Un-ticking the item there removes this transaction.</T>
      ) : null}

      <View style={[s.amountBox, { borderColor: accent }]}>
        <T variant="label">{type === 'income' ? 'Amount received' : 'Amount spent'}</T>
        <Input
          value={amount}
          onChangeText={(v) => {
            setAmount(v);
            setError('');
          }}
          placeholder="0.00"
          keyboardType="decimal-pad"
          autoFocus={!initial}
          style={s.amountInput}
          accessibilityLabel="Amount"
        />
        {error ? <T style={{ color: colors.danger }}>{error}</T> : null}
      </View>

      <Field label="Account" hint={favoriteAccountArchived && !accountId ? 'The saved account is archived. Choose an active account.' : undefined}>
        <View style={s.wrap}>
          {accounts.map((a) => (
            <Chip key={a.id} label={a.name} color={a.color} selected={accountId === a.id} onPress={() => setAccountId(a.id)} />
          ))}
        </View>
      </Field>

      <Field label="Category">
        <CategoryInput value={category} onChange={setCategory} options={suggestions} />
      </Field>

      <DateField label={repeat === 'none' ? 'Date' : 'First due date'} value={date} onChange={(d) => setDate(d ?? today())} />

      {!existing && !schedule && (
        <Field label="Repeat" hint={repeat !== 'none' ? 'Review due occurrences in the Schedule tab in Activity. Confirm one to update your balance.' : undefined}>
          <View style={s.wrap}>
            <Chip label="Never" selected={repeat === 'none'} onPress={() => setRepeat('none')} />
            {(Object.keys(repeatLabels) as RepeatFrequency[]).map((frequency) => (
              <Chip key={frequency} label={repeatLabels[frequency]} selected={repeat === frequency} onPress={() => setRepeat(frequency)} />
            ))}
          </View>
        </Field>
      )}

      <Field label="Note">
        <Input value={note} onChangeText={setNote} placeholder="What was it for?" multiline />
      </Field>

      <View style={{ gap: space.sm }}>
        {canSaveFavorite && saveFavorite && (
          <Field label="Favorite name">
            <Input accessibilityLabel="Favorite name" value={favoriteName} onChangeText={setFavoriteName} maxLength={60} placeholder={note.trim().slice(0, 60) || category.trim() || 'Other'} />
          </Field>
        )}
        <Button title={schedule ? 'Confirm this occurrence' : existing ? 'Save changes' : repeat === 'none' ? 'Save transaction' : 'Save schedule'} icon="checkmark" onPress={save} />
        {existing ? <Button title="Delete" kind="danger" icon="trash-outline" onPress={remove} /> : null}
      </View>
    </FormScroll>
  );
}

const s = StyleSheet.create({
  amountBox: { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, padding: space.lg, gap: space.xs },
  amountInput: {
    color: colors.text,
    fontSize: 40,
    fontWeight: '700',
    paddingVertical: 4,
    paddingHorizontal: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    fontVariant: ['tabular-nums'],
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
