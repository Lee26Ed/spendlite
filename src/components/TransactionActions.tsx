import { router } from 'expo-router';

import { Fab } from '@/components/ui';

export function TransactionActions() {
  return (
    <>
      <Fab secondary icon="star-outline" label="Open favorites" onPress={() => router.push('/favorites')} />
      <Fab label="Add transaction" onPress={() => router.push('/transaction-form')} />
    </>
  );
}
