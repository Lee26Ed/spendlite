import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { Amount, Button, Card, EmptyState, IconButton, Row, T } from '@/components/ui';
import { formatDate, today } from '@/lib/format';
import { occurrenceValues, repeatLabels } from '@/lib/recurring';
import { useData } from '@/lib/store';
import { space } from '@/lib/theme';
import type { RecurringTransaction } from '@/lib/types';

export function RecurringActivity() {
  const { data, reviewSchedule, stopSchedule } = useData();
  const [day, setDay] = useState(today);
  const [stopping, setStopping] = useState<string | null>(null);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      setDay(today());
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, midnight.getTime() - now.getTime());
    };
    refresh();
    const sub = AppState.addEventListener('change', (state) => { if (state === 'active') refresh(); });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []);

  if (!data.recurring.length) {
    return <EmptyState icon="calendar-outline" title="No scheduled transactions" message="Choose Repeat when creating an income or expense to see its schedule here." />;
  }

  const accounts = new Map(data.accounts.map((a) => [a.id, a]));
  const schedules = [...data.recurring].sort((a, b) => a.nextDate.localeCompare(b.nextDate));
  const isDue = (s: RecurringTransaction) => s.nextDate <= day && !accounts.get(s.accountId)?.archived;
  const due = schedules.filter(isDue);
  const upcoming = schedules.filter((s) => !isDue(s));

  const card = (s: RecurringTransaction) => (
    <Card key={s.id} style={{ gap: space.sm }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <View style={{ flex: 1 }}>
          <T variant="heading">{s.note || s.category}</T>
          <T variant="muted">{accounts.get(s.accountId)?.name} · {repeatLabels[s.frequency]}</T>
        </View>
        <Amount cents={s.amount} type={s.type} />
      </Row>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="caption">{accounts.get(s.accountId)?.archived ? 'Paused · archived account' : `Due ${formatDate(s.nextDate)}`}</T>
        <IconButton icon="stop-circle-outline" label="Stop repeating" onPress={() => setStopping(s.id)} />
      </Row>
      {stopping === s.id ? (
        <View style={{ gap: space.sm }}>
          <T>Stop all pending and future occurrences?</T>
          <Row style={{ flexWrap: 'wrap' }}>
            <Button title="Cancel" kind="secondary" onPress={() => setStopping(null)} />
            <Button title="Stop repeating" kind="danger" onPress={() => { stopSchedule(s.id); setStopping(null); }} />
          </Row>
        </View>
      ) : isDue(s) && (
        <Row style={{ flexWrap: 'wrap' }}>
          <Button title="Confirm" onPress={() => reviewSchedule(s.id, s.nextDate, occurrenceValues(s))} />
          <Button title="Edit" kind="secondary" onPress={() => router.push({ pathname: '/transaction-form', params: { scheduleId: s.id, due: s.nextDate } })} />
          <Button title="Skip" kind="ghost" onPress={() => reviewSchedule(s.id, s.nextDate, null)} />
        </Row>
      )}
    </Card>
  );

  return (
    <View style={{ gap: space.sm }}>
      {due.length > 0 && <T variant="heading">Due for review</T>}
      {due.map(card)}
      {due.length > 0 && upcoming.length > 0 && <T variant="heading">Other schedules</T>}
      {upcoming.map(card)}
    </View>
  );
}
