import { Tabs } from 'expo-router';
import { View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { useLayout } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { useWorkout } from '@/hooks/use-workout';
import { TAB_COLOR } from '@/lib/tabs';
import { colors, fonts, tokenTheme } from '@/lib/theme/tokens';

const TABS: { name: string; title: string; icon: IconName; tint: string }[] = [
  { name: 'today', title: 'Today', icon: 'house', tint: colors.ink },
  { name: 'workout', title: 'Workout', icon: 'dumbbell', tint: tokenTheme(TAB_COLOR.workout).deep },
  { name: 'tasks', title: 'Tasks', icon: 'check', tint: tokenTheme(TAB_COLOR.tasks).deep },
  { name: 'lists', title: 'Lists', icon: 'cart', tint: tokenTheme(TAB_COLOR.lists).deep },
  { name: 'rewards', title: 'Stars', icon: 'star', tint: tokenTheme(TAB_COLOR.rewards).deep },
  { name: 'more', title: 'More', icon: 'list', tint: colors.ink },
];

function WorkoutTabIcon({ color, size, showDot }: { color: string; size: number; showDot: boolean }) {
  return (
    <View>
      <Icon name="dumbbell" size={size + 2} color={color} />
      {showDot ? (
        <View
          style={{
            position: 'absolute',
            top: -2,
            right: -6,
            width: 9,
            height: 9,
            borderRadius: 5,
            backgroundColor: tokenTheme(TAB_COLOR.workout).deep,
            borderWidth: 1.5,
            borderColor: colors.surface,
          }}
        />
      ) : null}
    </View>
  );
}

export default function TabsLayout() {
  const { wide } = useLayout();
  const { me } = useMember();
  const workout = useWorkout(me?.id);
  const workoutPending = Boolean(workout.ready && workout.incomplete);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarInactiveTintColor: colors.ink3,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.bold, fontSize: 12 },
        tabBarLabelPosition: wide ? 'beside-icon' : 'below-icon',
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarActiveTintColor: t.tint,
            tabBarAccessibilityLabel:
              t.name === 'workout' && workoutPending
                ? 'Workout, still open today'
                : t.title,
            tabBarIcon: ({ color, size }) =>
              t.name === 'workout' ? (
                <WorkoutTabIcon color={String(color)} size={size} showDot={workoutPending} />
              ) : (
                <Icon name={t.icon} size={size + 2} color={String(color)} />
              ),
          }}
        />
      ))}
    </Tabs>
  );
}
