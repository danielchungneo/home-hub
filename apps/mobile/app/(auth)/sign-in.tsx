import { Link } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { AuthShell } from '@/components/AuthShell';
import { Body, Button, TextField } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, space } from '@/lib/theme/tokens';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const passwordRef = useRef<TextInputInstance>(null);

  const submit = async () => {
    setError(null);
    setBusy(true);
    const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (e) setError(e.message === 'Invalid login credentials' ? 'That email and password don’t match.' : e.message);
  };

  return (
    <AuthShell
      title="Home Hub"
      detail="The family wall, in your pocket."
      footer={
        <View style={styles.links}>
          <Link href="/sign-up" style={styles.link}>
            <Body weight="bold">New here? Create an account</Body>
          </Link>
        </View>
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
        returnKeyType="next"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <TextField
        ref={passwordRef}
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        error={error}
      />
      <Button label="Sign in" size="lg" block busy={busy} disabled={!email || !password} onPress={() => void submit()} />
      <Link href="/forgot-password" style={styles.forgot}>
        <Body size="sm" weight="bold" color={colors.ink3}>
          Forgot your password?
        </Body>
      </Link>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  links: { alignItems: 'center', gap: space[3] },
  link: { paddingVertical: space[3] },
  forgot: { alignSelf: 'center', paddingVertical: space[2] },
});
