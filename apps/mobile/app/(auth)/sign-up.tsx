import { Link } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { AuthShell } from '@/components/AuthShell';
import { Body, Button, TextField } from '@/components/ui';
import { authRedirectUri } from '@/lib/auth-links';
import { supabase } from '@/lib/supabase';
import { colors, space } from '@/lib/theme/tokens';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    setBusy(true);
    const { data, error: e } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: authRedirectUri() },
    });
    setBusy(false);
    if (e) setError(e.message);
    // With email confirmation on there's no session yet; the gate takes over once there is.
    else if (!data.session) setSent(true);
  };

  if (sent) {
    return (
      <AuthShell title="Check your email" detail={`We sent a link to ${email.trim()}. Open it on this phone to finish.`}>
        <Link href="/sign-in" style={styles.back}>
          <Body weight="bold">Back to sign in</Body>
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Join the family"
      detail="Make an account, then use the code from the wall to join your household."
      footer={
        <Link href="/sign-in" style={styles.back}>
          <Body weight="bold">I already have an account</Body>
        </Link>
      }
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        hint="At least 8 characters"
        error={error}
      />
      <Button label="Create account" size="lg" block busy={busy} disabled={!email || !password} onPress={() => void submit()} />
      <Body size="xs" color={colors.ink3} align="center">
        Your stars, lists and tasks stay with your household.
      </Body>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  back: { alignSelf: 'center', paddingVertical: space[3] },
});
