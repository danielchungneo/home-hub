import { useRouter } from 'expo-router';
import { AuthShell } from '@/components/AuthShell';
import { Button } from '@/components/ui';

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <AuthShell title="Nothing here" detail="That page has moved or never existed.">
      <Button label="Go home" size="lg" block onPress={() => router.replace('/')} />
    </AuthShell>
  );
}
