import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, Body, IconTile, Label, Panel, Row, Screen } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { colors, space } from '@/lib/theme/tokens';

const LINKS: { icon: IconName; color: string; title: string; detail: string; href: Href }[] = [
  { icon: 'calendar', color: 'fjord', title: 'Calendar', detail: 'Family events this week', href: '/calendar' },
  { icon: 'utensils', color: 'honey', title: 'Meals', detail: 'This week’s breakfast through snack', href: '/meals' },
  { icon: 'pot', color: 'clay', title: 'Recipes', detail: 'Browse, favorite, cook from your phone', href: '/recipes' },
];

const COMING: { icon: IconName; color: string; title: string; detail: string }[] = [
  { icon: 'music', color: 'plum', title: 'Jukebox', detail: 'Queue and speakers from anywhere' },
  { icon: 'photo', color: 'plum', title: 'Photos', detail: 'Send pictures to the wall' },
];

export default function MoreScreen() {
  const router = useRouter();
  const { me } = useMember();

  return (
    <Screen title="More">
      <Panel pad="sm">
        <Row onPress={() => router.push('/settings')} accessibilityLabel="Settings">
          {me ? <Avatar initial={me.initial} color={me.color} size={48} /> : <IconTile icon="gear" color="slate" size={48} />}
          <View style={{ flex: 1 }}>
            <Body weight="heavy">{me?.name ?? 'Settings'}</Body>
            <Body size="sm" color={colors.ink3}>
              Settings, household code, sign out
            </Body>
          </View>
          <Icon name="chevron-right" size={22} color={colors.ink3} />
        </Row>
      </Panel>

      <View style={{ gap: space[3] }}>
        <Label>Around the house</Label>
        <Panel pad="sm" style={{ gap: space[1] }}>
          {LINKS.map((c, i) => (
            <Row key={c.title} onPress={() => router.push(c.href)} accessibilityLabel={c.title} style={[styles.row, i < LINKS.length - 1 && styles.divider]}>
              <IconTile icon={c.icon} color={c.color} size={44} />
              <View style={{ flex: 1 }}>
                <Body weight="bold">{c.title}</Body>
                <Body size="sm" color={colors.ink3}>
                  {c.detail}
                </Body>
              </View>
              <Icon name="chevron-right" size={22} color={colors.ink3} />
            </Row>
          ))}
        </Panel>
      </View>

      <View style={{ gap: space[3] }}>
        <Label>Coming to the phone</Label>
        <Panel pad="sm" style={{ gap: space[1] }}>
          {COMING.map((c, i) => (
            <Row key={c.title} style={[styles.row, i < COMING.length - 1 && styles.divider]}>
              <IconTile icon={c.icon} color={c.color} size={44} />
              <View style={{ flex: 1 }}>
                <Body weight="bold">{c.title}</Body>
                <Body size="sm" color={colors.ink3}>
                  {c.detail}
                </Body>
              </View>
              <Body size="xs" weight="bold" color={colors.ink3}>
                Soon
              </Body>
            </Row>
          ))}
        </Panel>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { paddingHorizontal: space[2], paddingVertical: space[1] },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
});
