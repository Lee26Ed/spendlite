import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { LockScreen } from '@/components/LockScreen';
import { Amount, Button, Row, SheetContent, T } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { useData } from '@/lib/store';
import { colors, space } from '@/lib/theme';

export default function FavoritesScreen() {
  const { status } = useAuth();
  const { data, removeFavorite } = useData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = data.favorites.find((favorite) => favorite.id === selectedId);
  if (status !== 'unlocked') return <LockScreen />;

  const close = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <SheetContent title={selected ? selected.name : 'Favorites'} onClose={close} swipeToDismiss>
      {selected ? (
        <View style={{ gap: space.sm }}>
          <Button title="Remove favorite" kind="danger" icon="trash-outline" onPress={() => {
            removeFavorite(selected.id);
            setSelectedId(null);
          }} />
          <Button title="Cancel" kind="secondary" onPress={() => setSelectedId(null)} />
        </View>
      ) : data.favorites.length ? (
        <View>
          {data.favorites.map((favorite) => (
            <Pressable
              key={favorite.id}
              accessibilityRole="button"
              accessibilityHint="Tap to use this favorite. Long press to remove it."
              accessibilityActions={[{ name: 'longpress', label: 'Remove favorite' }]}
              onAccessibilityAction={({ nativeEvent }) => {
                if (nativeEvent.actionName === 'longpress') setSelectedId(favorite.id);
              }}
              onLongPress={() => setSelectedId(favorite.id)}
              onPress={() => router.replace({ pathname: '/transaction-form', params: { favoriteId: favorite.id } })}
              style={({ pressed }) => [styles.item, pressed && { opacity: 0.7 }]}
            >
              <Row>
                <View style={{ flex: 1 }}>
                  <T numberOfLines={2}>{favorite.name}</T>
                  <T variant="caption">{data.accounts.find((account) => account.id === favorite.accountId)?.name}</T>
                </View>
                <Amount cents={favorite.amount} type={favorite.type} />
              </Row>
            </Pressable>
          ))}
        </View>
      ) : <T variant="muted">Tap the star when creating a transaction to save your first favorite.</T>}
    </SheetContent>
  );
}

const styles = StyleSheet.create({
  item: { minHeight: 52, justifyContent: 'center', paddingVertical: space.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
});
