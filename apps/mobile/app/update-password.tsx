import { useRouter } from 'expo-router';
import { useState } from 'react';
import { AuthShell } from '@/components/AuthShell';
import { Button, TextField } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';

export default function UpdatePassword() {
  const router = useRouter();
  const { setPasswordRecovery } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (password.length < 8) {
      setError('Use at least 8 characters.');
      return;
    }
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) {
      setError(e.message);
      return;
    }
    setPasswordRecovery(false);
    router.replace('/');
  };

  return (
    <AuthShell title="New password" detail="Pick something you’ll remember.">
      <TextField
        label="New password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        error={error}
      />
      <Button label="Save password" size="lg" block busy={busy} disabled={!password} onPress={() => void submit()} />
    </AuthShell>
  );
}
