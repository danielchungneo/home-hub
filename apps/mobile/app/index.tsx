import { Redirect, type Href } from 'expo-router';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { Body, Button, Display } from '@/components/ui';
import { PHASE_HOME, useGate } from '@/hooks/use-gate';
import { supabase } from '@/lib/supabase';
import { colors, space } from '@/lib/theme/tokens';
import splash from '../assets/images/splash-icon.png';

/** Entry gate: setup → sign in → join household → pick who you are → tabs. */
export default function Gate() {
  const { phase, error } = useGate();
  const target = PHASE_HOME[phase];
  if (target) return <Redirect href={target as Href} />;

  return (
    <View style={styles.root}>
      <Image source={splash} style={styles.mark} accessibilityIgnoresInvertColors />
      {phase === 'loading' ? <ActivityIndicator color={colors.ink3} /> : null}
      {phase === 'setup' ? (
        <>
          <Display size="md" align="center">
            Almost there
          </Display>
          <Body color={colors.ink2} align="center">
            Copy apps/mobile/.env.example to .env and add the home-hub Supabase URL and publishable key, then restart Expo.
          </Body>
        </>
      ) : null}
      {phase === 'error' ? (
        <>
          <Display size="md" align="center">
            Couldn’t reach the house
          </Display>
          <Body color={colors.ink2} align="center">
            {error?.message ?? 'Something went wrong loading your household.'}
          </Body>
          <Button label="Sign out" variant="secondary" onPress={() => void supabase.auth.signOut()} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[8],
    gap: space[4],
  },
  mark: { width: 180, height: 180 },
});
