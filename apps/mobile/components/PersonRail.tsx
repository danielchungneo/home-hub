import * as Haptics from 'expo-haptics';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Avatar, Body } from '@/components/ui';
import type { HubMember } from '@/lib/mappers';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';

interface PersonRailProps {
  people: HubMember[];
  selectedId: string | null | undefined;
  onSelect: (id: string) => void;
  /** Small line under each name ("3 left", "120 ★"). */
  sub?: (m: HubMember) => string | undefined;
  label?: string;
}

/** Rail of person pills; the selected one fills with that person's color. */
export function PersonRail({ people, selectedId, onSelect, sub, label = 'Show' }: PersonRailProps) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.track} accessibilityLabel={label}>
      {people.map((m) => {
        const selected = m.id === selectedId;
        const { deep } = memberTheme(m.color);
        const line = sub?.(m);
        return (
          <Pressable
            key={m.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={line ? `${m.name}, ${line}` : m.name}
            onPress={() => {
              void Haptics.selectionAsync();
              onSelect(m.id);
            }}
            style={({ pressed }) => [
              styles.pill,
              { backgroundColor: selected ? deep : 'transparent', transform: [{ scale: pressed ? 0.96 : 1 }] },
            ]}
          >
            <View style={selected ? styles.ring : undefined}>
              <Avatar initial={m.initial} color={m.color} size={36} />
            </View>
            <View>
              <Body weight="heavy" color={selected ? colors.onInk : colors.ink}>
                {m.name}
              </Body>
              {line ? (
                <Body size="xs" weight="bold" color={selected ? colors.onInk : colors.ink3}>
                  {line}
                </Body>
              ) : null}
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: colors.rail,
    borderRadius: radii.pill,
    padding: space[1],
    gap: space[1],
  },
  pill: {
    minHeight: 52,
    borderRadius: radii.pill,
    paddingLeft: space[1],
    paddingRight: space[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  ring: { borderRadius: 20, borderWidth: 2, borderColor: colors.onInk },
});
