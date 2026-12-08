/**
 * Thin banner shown above the app when changes are waiting to be sent or could not be sent.
 * @module lib/offline/sync-banner
 */
import { Pressable, Text } from 'react-native';
import { useSync } from './sync-provider';
import { colors } from '@/theme';

/** Props for {@link SyncBanner}. */
export interface SyncBannerProps {
  /** Called when the banner is tapped (open the Sync screen). */
  onPress: () => void;
}

/** Shows nothing when everything is in sync. */
export function SyncBanner({ onPress }: SyncBannerProps) {
  const { status } = useSync();
  if (status.pending === 0 && status.failed === 0) return null;

  const failedOnly = status.pending === 0;
  const text = failedOnly
    ? `${status.failed} change${status.failed === 1 ? '' : 's'} couldn't sync. Tap to review.`
    : status.offline
      ? `Offline · ${status.pending} change${status.pending === 1 ? '' : 's'} waiting to sync`
      : status.syncing
        ? `Syncing ${status.pending} change${status.pending === 1 ? '' : 's'}...`
        : `${status.pending} change${status.pending === 1 ? '' : 's'} waiting to sync`;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        paddingVertical: 8,
        paddingHorizontal: 12,
        backgroundColor: status.failed > 0 ? colors.danger : colors.warning,
      }}
    >
      <Text style={{ color: colors.onPrimary, fontWeight: '600' }}>
        {text}
        {status.failed > 0 && !failedOnly ? ` · ${status.failed} failed` : ''}
      </Text>
    </Pressable>
  );
}
