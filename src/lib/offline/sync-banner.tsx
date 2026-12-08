/**
 * Thin banner shown when changes could not be sent, or are waiting because the phone is offline or
 * sending is slow. A normal quick sync shows nothing, so the screen does not jump on every tap.
 * @module lib/offline/sync-banner
 */
import { useEffect, useState } from 'react';
import { Pressable, Text } from 'react-native';
import { useSync } from './sync-provider';
import { colors } from '@/theme';

/** How long an online sync may take before the banner appears. */
const SLOW_MS = 4000;

/** Props for {@link SyncBanner}. */
export interface SyncBannerProps {
  /** Called when the banner is tapped (open the Sync screen). */
  onPress: () => void;
}

/** Shows nothing when everything is in sync. */
export function SyncBanner({ onPress }: SyncBannerProps) {
  const { status } = useSync();
  const waiting = status.pending > 0;
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [waiting]);

  if (status.failed === 0 && !(waiting && (status.offline || slow))) return null;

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
