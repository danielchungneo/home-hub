import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Task } from '@hub/shared';
import { Body, CheckMark, IconTile } from '@/components/ui';
import { dueDayOf, dueLabel, scheduleLabel } from '@/lib/tasks';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';
import type { TaskTemplate } from '@/lib/types';

interface TaskCardProps {
  task: Task;
  template: TaskTemplate;
  done: boolean;
  color: string;
  showPoints: boolean;
  onToggle: () => void;
}

/** One task. The whole card toggles; claimed bounties get the gold edge. */
export function TaskCard({ task, template, done, color, showPoints, onToggle }: TaskCardProps) {
  const theme = memberTheme(color);
  const now = new Date();
  const dueDay = dueDayOf(task.schedule);
  const due = task.frequency === 'weekly' && dueDay != null && !done ? dueLabel(dueDay, now.getDay()) : null;
  const bounty = Boolean(task.bountyId);

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={`${template.title}${showPoints ? `, ${task.points} stars` : ''}${due ? `, ${due.text}` : ''}`}
      onPress={() => {
        void Haptics.impactAsync(done ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium);
        onToggle();
      }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: done ? theme.tint : colors.surface,
          borderColor: bounty ? colors.starGold : colors.border,
          borderWidth: bounty ? 2 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
      ]}
    >
      <IconTile icon={template.icon} color={color} size={48} tint={bounty ? colors.noteBreakfast : undefined} />
      <View style={styles.text}>
        <Body size="lg" weight="heavy" numberOfLines={2} style={done ? styles.doneText : undefined}>
          {template.title}
        </Body>
        <View style={styles.meta}>
          {showPoints && task.points > 0 ? (
            <Body size="sm" weight="heavy" color={theme.deep}>
              +{task.points} ★
            </Body>
          ) : null}
          <Body size="sm" color={colors.ink3}>
            {scheduleLabel(task.schedule, now)}
          </Body>
          {bounty ? (
            <View style={styles.bountyTag}>
              <Body size="xs" weight="heavy" color={colors.brassInk}>
                Bounty
              </Body>
            </View>
          ) : null}
        </View>
      </View>
      {due ? (
        <View
          style={[
            styles.due,
            due.tone === 'today' && { backgroundColor: theme.tint },
            due.tone === 'late' && { backgroundColor: memberTheme('clay').tint },
          ]}
        >
          <Body size="xs" weight="heavy" color={due.tone === 'late' ? colors.alert : due.tone === 'today' ? theme.deep : colors.ink3}>
            {due.text}
          </Body>
        </View>
      ) : null}
      <CheckMark checked={done} color={color} size={40} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    borderRadius: radii.lg,
    paddingHorizontal: space[3],
    paddingVertical: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  text: { flex: 1, gap: 2 },
  doneText: { color: colors.ink2 },
  meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space[2] },
  bountyTag: { backgroundColor: colors.star, borderRadius: radii.paper, paddingHorizontal: 6, paddingVertical: 1 },
  due: { backgroundColor: colors.surfaceSunken, borderRadius: radii.pill, paddingHorizontal: space[2], paddingVertical: 4 },
});
