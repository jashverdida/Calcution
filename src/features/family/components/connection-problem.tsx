/**
 * Shown when the app cannot tell whether the user has a family because the server is unreachable
 * and nothing is saved yet (for example the very first launch with no signal).
 * @module features/family/components/connection-problem
 */
import { Text, View } from 'react-native';
import { Button } from '@/components/ui/button';
import { useFamily } from '../hooks/use-family';
import { colors } from '@/theme';

/** Explains the problem and offers a retry. */
export function ConnectionProblem() {
  const { refresh, error } = useFamily();
  return (
    <View style={{ flex: 1, padding: 16, gap: 12, justifyContent: 'center' }}>
      <Text style={{ fontSize: 20, fontWeight: '700' }}>Can&apos;t reach the server</Text>
      <Text>
        Connect to the internet once so the app can load your family. After that it works offline.
      </Text>
      {error ? <Text style={{ color: colors.muted }}>{error}</Text> : null}
      <Button title="Try again" onPress={() => void refresh()} />
    </View>
  );
}
