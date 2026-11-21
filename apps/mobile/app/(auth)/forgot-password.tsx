import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { AuthShell } from '@/components/AuthShell';
import { Body, Button, TextField } from '@/components/ui';
import { authRedirectUri } from '@/lib/auth-links';
import { supabase } from '@/lib/supabase';
import { space } from '@/lib/theme/tokens';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    setBusy(true);
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: authRedirectUri() });
    setBusy(false);
    if (e) setError(e.message);
    else setSent(true);
  };

  return (
    <AuthShell
      title={sent ? 'Check your email' : 'Reset password'}
      detail={sent ? `If ${email.trim()} has an account, a reset link is on its way.` : 'We’ll email you a link to pick a new one.'}
      footer={
        <Link href="/sign-in" style={styles.back}>
          <Body weight="bold">Back to sign in</Body>
        </Link>
      }
    >
      {sent ? (
        <Body align="center">Open the link on this phone.</Body>
      ) : (
        <>
          <TextField
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            error={error}
          />
          <Button label="Send reset link" size="lg" block busy={busy} disabled={!email} onPress={() => void submit()} />
        </>
      )}
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'center', paddingVertical: space[3] },
});
