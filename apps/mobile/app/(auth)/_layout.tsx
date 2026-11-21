import { Redirect, Stack } from 'expo-router';
import { useGate } from '@/hooks/use-gate';
import { colors } from '@/lib/theme/tokens';

export default function AuthLayout() {
  const { phase } = useGate();
  if (phase !== 'signedOut' && phase !== 'loading') return <Redirect href="/" />;
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
