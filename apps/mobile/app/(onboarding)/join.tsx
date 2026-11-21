import { Redirect, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { AuthShell } from '@/components/AuthShell';
import { Body, Button, TextField } from '@/components/ui';
import { PHASE_HOME, useGate } from '@/hooks/use-gate';
import { useJoinHousehold } from '@/hooks/use-household';
import { supabase } from '@/lib/supabase';
import { colors, fonts, space } from '@/lib/theme/tokens';

export default function Join() {
  const router = useRouter();
  const { phase } = useGate();
  const join = useJoinHousehold();
  const [code, setCode] = useState('');

  // Join already created the profile — send them on to pick who they are.
  if (phase === 'who' || phase === 'ready') {
    return <Redirect href={(PHASE_HOME[phase] ?? '/who') as Href} />;
  }

  if (phase === 'kiosk') {
    return (
      <AuthShell title="That’s the wall’s account" detail="The kiosk signs in with its own device login. Sign in with your own email on your phone.">
        <Button label="Sign out" size="lg" block onPress={() => void supabase.auth.signOut()} />
      </AuthShell>
    );
  }

  const submit = () => {
    if (code.length !== 8) return;
    join.mutate(code, {
      onSuccess: () => router.replace('/who'),
    });
  };

  return (
    <AuthShell
      title="Join your household"
      detail="Ask a parent for the household code. It’s in Settings on the wall."
      footer={
        <Button label="Sign out" variant="rail" pill style={{ alignSelf: 'center' }} onPress={() => void supabase.auth.signOut()} />
      }
    >
      <TextField
        label="Household code"
        value={code}
        onChangeText={(v) => setCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
        autoCapitalize="characters"
        autoCorrect={false}
        placeholder="8 letters and numbers"
        style={styles.code}
        returnKeyType="go"
        onSubmitEditing={submit}
        error={join.error?.message ?? null}
      />
      <Button label="Join" size="lg" block busy={join.isPending} disabled={code.length !== 8} onPress={submit} />
      <Body size="xs" color={colors.ink3} align="center">
        Joining shares this household’s lists, tasks and stars with your account.
      </Body>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  code: { fontFamily: fonts.heavy, letterSpacing: 4, textAlign: 'center', fontSize: 22, paddingVertical: space[2] },
});
