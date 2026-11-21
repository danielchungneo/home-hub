import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Body } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { completeAuthFromUrl, isRecoveryUrl } from '@/lib/auth-links';
import { colors, space } from '@/lib/theme/tokens';

/** Email confirmation and password-reset links land here. */
export default function AuthCallback() {
  const router = useRouter();
  const url = Linking.useLinkingURL();
  const { setPasswordRecovery } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    // Mark recovery first so the gate doesn't flash the tabs before the new-password screen.
    if (isRecoveryUrl(url)) setPasswordRecovery(true);
    completeAuthFromUrl(url)
      .then(({ isRecovery }) => {
        if (cancelled) return;
        if (isRecovery) setPasswordRecovery(true);
        router.replace('/');
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setPasswordRecovery(false);
        setError(err instanceof Error ? err.message : 'That link didn’t work.');
        setTimeout(() => router.replace('/'), 2400);
      });
    return () => {
      cancelled = true;
    };
  }, [url, router, setPasswordRecovery]);

  return (
    <View style={styles.root}>
      <ActivityIndicator color={colors.ink3} size="large" />
      {error ? (
        <Body color={colors.ink2} align="center">
          {error}
        </Body>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center', gap: space[4], padding: space[8] },
});
