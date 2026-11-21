import { Redirect, Stack, type Href } from 'expo-router';
import { PHASE_HOME, useGate } from '@/hooks/use-gate';
import { colors } from '@/lib/theme/tokens';

export default function OnboardingLayout() {
  const { phase } = useGate();
  if (!['join', 'kiosk', 'who', 'loading'].includes(phase)) {
    const home = PHASE_HOME[phase];
    return <Redirect href={(home ?? '/') as Href} />;
  }
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}
