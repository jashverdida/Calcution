import { Alert, ScrollView, Text, View } from 'react-native';
import { useSync } from '@/lib/offline';
import { Button } from '@/components/ui/button';
import { ListItem } from '@/components/ui/list-item';

/**
 * Changes made on this phone that have not reached the server yet. Failed ones were rejected by the
 * server (for example you no longer have permission); retry them or discard them.
 */
export default function SyncScreen() {
  const { queue, status, syncNow, retryFailed, discard } = useSync();

  function confirmDiscard(opId: string, label: string) {
    Alert.alert('Discard this change?', `${label}\n\nIt will not be sent to the server.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => void discard(opId) },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text>
        {status.offline
          ? 'No connection right now. Changes are saved on this phone and will be sent automatically.'
          : queue.length === 0
            ? 'Everything is in sync.'
            : 'Changes are sent automatically. You can also try now.'}
      </Text>
      <Button title="Sync now" onPress={() => void syncNow()} loading={status.syncing} />
      {status.failed > 0 ? (
        <Button
          title="Retry failed changes"
          variant="secondary"
          onPress={() => void retryFailed()}
        />
      ) : null}
      {queue.map((op) => (
        <View key={op.id}>
          <ListItem
            title={op.label}
            subtitle={
              op.status === 'failed' ? `Failed: ${op.error ?? 'rejected'}` : 'Waiting to sync'
            }
            right={
              <Button
                title="Discard"
                variant="secondary"
                onPress={() => confirmDiscard(op.id, op.label)}
              />
            }
          />
        </View>
      ))}
    </ScrollView>
  );
}
