import { Redirect, Stack } from 'expo-router';
import { useGate } from '@/hooks/use-gate';
import { colors } from '@/lib/theme/tokens';

export default function AppLayout() {
  const { phase } = useGate();
  if (phase !== 'ready' && phase !== 'loading') return <Redirect href="/" />;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="calendar" />
      <Stack.Screen name="meals" />
      <Stack.Screen name="recipes" />
      <Stack.Screen name="verify-session" options={{ presentation: 'fullScreenModal' }} />
    </Stack>
  );
}
