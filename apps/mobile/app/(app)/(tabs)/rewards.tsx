import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { RewardAisle } from '@hub/shared';
import { Icon } from '@/components/Icon';
import { PersonRail } from '@/components/PersonRail';
import { Avatar, Body, Button, Chip, Display, Empty, IconTile, Label, Panel, Progress, Screen, Sheet, Stars, useLayout, useToast } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { useStarShop } from '@/hooks/use-rewards';
import { colors, memberTheme, radii, shadow, space } from '@/lib/theme/tokens';
import type { Reward } from '@/lib/types';

const AISLES: ('Everything' | RewardAisle)[] = ['Everything', 'Treats', 'Time off', 'Family fun'];

export default function StarShopScreen() {
  const shop = useStarShop();
  const { me, members, active, setActiveId, isParent, requirePin, who } = useMember();
  const toast = useToast();
  const { wide } = useLayout();
  const [aisle, setAisle] = useState<(typeof AISLES)[number]>('Everything');
  const [open, setOpen] = useState<Reward | null>(null);
  const [buying, setBuying] = useState(false);

  // Kids shop as themselves; a parent's phone can shop for anyone who earns stars.
  const shoppers = useMemo(
    () => members.filter((m) => m.earnsPoints && (isParent || !me || m.id === me.id)),
    [members, isParent, me],
  );
  const shopper = shoppers.find((m) => m.id === active?.id) ?? shoppers[0] ?? null;
  const balance = shopper ? shop.balance(shopper.id) : 0;
  const goalId = shopper ? shop.wishlist[shopper.id] : null;
  const goal = shop.rewards.find((r) => r.id === goalId) ?? null;
  const theme = memberTheme(shopper?.color);

  const shelf = shop.rewards.filter((r) => aisle === 'Everything' || r.aisle === aisle);

  const buy = async (reward: Reward) => {
    if (!shopper) return;
    setBuying(true);
    try {
      await shop.buy(shopper.id, reward);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast(`${reward.title} is waiting for a parent to approve`);
      setOpen(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "That didn't go through");
    } finally {
      setBuying(false);
    }
  };

  const approve = (id: string, title: string) =>
    requirePin({
      title: `Approve ${title}?`,
      detail: 'A parent PIN is needed to approve rewards.',
      onSuccess: () => {
        shop.approve(id);
        toast(`Approved ${title}`);
      },
    });

  const card = (r: Reward) => {
    const cost = shop.price(r);
    const onSale = cost !== r.cost;
    const t = memberTheme(r.color);
    return (
      <Pressable
        key={r.id}
        accessibilityRole="button"
        accessibilityLabel={`${r.title}, ${cost} stars`}
        onPress={() => setOpen(r)}
        style={({ pressed }) => [styles.card, wide && styles.cardWide, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
      >
        <View style={[styles.cardArt, { backgroundColor: t.tint }]}>
          <Icon name={r.icon} size={56} color={t.deep} />
          {goalId === r.id ? (
            <View style={styles.heart}>
              <Icon name="heart-solid" size={18} color={theme.deep} />
            </View>
          ) : null}
        </View>
        <View style={{ padding: space[3], gap: 4 }}>
          <Body weight="heavy" numberOfLines={2}>
            {r.title}
          </Body>
          <View style={styles.priceRow}>
            <Stars value={cost} size="sm" />
            {onSale ? (
              <Body size="xs" color={colors.ink3} style={{ textDecorationLine: 'line-through' }}>
                {r.cost}
              </Body>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <Screen title="Star Shop" eyebrow="Spend your stars" tab="honey" onRefresh={shop.refresh}>
      {shoppers.length > 1 ? (
        <PersonRail
          people={shoppers}
          selectedId={shopper?.id ?? null}
          onSelect={setActiveId}
          sub={(m) => `${shop.balance(m.id)} ★`}
          label="Who's shopping"
        />
      ) : null}

      {!shop.ready ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : !shopper ? (
        <Empty icon="star" color="honey" title="Nobody earns stars yet" detail="Turn on stars for someone in Settings on the kiosk." />
      ) : (
        <>
          <View style={[styles.wallet, { backgroundColor: theme.tint }]}>
            <View style={styles.walletTop}>
              <Avatar initial={shopper.initial} color={shopper.color} size={52} />
              <View style={{ flex: 1 }}>
                <Label color={theme.deep}>{shopper.name}'s wallet</Label>
                <Stars value={balance} size="xl" />
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Body size="xs" weight="bold" color={colors.ink3}>
                  This week
                </Body>
                <Stars value={shop.earnedThisWeek(shopper.id)} size="sm" sign />
              </View>
            </View>
            {goal ? (
              <View style={{ gap: space[2] }}>
                <Body size="sm" weight="bold" color={colors.ink2}>
                  Saving for {goal.title} · {Math.max(0, shop.price(goal) - balance)} to go
                </Body>
                <Progress value={balance / Math.max(1, shop.price(goal))} color={theme.deep} track={colors.surface} />
              </View>
            ) : (
              <Body size="sm" color={colors.ink2}>
                Tap the heart on a reward to start saving for it.
              </Body>
            )}
          </View>

          {shop.pending.length ? (
            <Panel style={{ gap: space[3] }}>
              <Label>Waiting for a parent</Label>
              {shop.pending.map((p) => {
                const reward = shop.rewards.find((r) => r.id === p.rewardId);
                const person = who(p.memberId);
                const title = reward?.title ?? 'Reward';
                return (
                  <View key={p.id} style={styles.pendingRow}>
                    {person ? <Avatar initial={person.initial} color={person.color} size={40} /> : null}
                    <View style={{ flex: 1 }}>
                      <Body weight="heavy">{title}</Body>
                      <Body size="sm" color={colors.ink3}>
                        {person?.name ?? 'Someone'} · {p.cost} ★ held
                      </Body>
                    </View>
                    <Button label="Not now" variant="ghost" onPress={() => requirePin({ title: `Decline ${title}?`, detail: 'Stars go back to the wallet.', onSuccess: () => shop.decline(p.id) })} />
                    <Button label="Approve" variant="success" locked={!isParent} onPress={() => approve(p.id, title)} />
                  </View>
                );
              })}
            </Panel>
          ) : null}

          {shop.deal ? (
            <Pressable accessibilityRole="button" onPress={() => setOpen(shop.deal!.reward)} style={styles.deal}>
              <IconTile icon={shop.deal.reward.icon} color={shop.deal.reward.color} size={64} tint={colors.paper} />
              <View style={{ flex: 1, gap: 2 }}>
                <Label color={colors.brassInk}>Deal of the week · ends {shop.deal.ends}</Label>
                <Display size="sm">{shop.deal.reward.title}</Display>
                <View style={styles.priceRow}>
                  <Stars value={shop.deal.cost} size="md" />
                  <Body size="sm" color={colors.ink3} style={{ textDecorationLine: 'line-through' }}>
                    {shop.deal.reward.cost}
                  </Body>
                </View>
              </View>
            </Pressable>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[2] }}>
            {AISLES.map((a) => (
              <Chip key={a} label={a} selected={aisle === a} onPress={() => setAisle(a)} />
            ))}
          </ScrollView>

          {shelf.length ? (
            <View style={styles.grid}>{shelf.map(card)}</View>
          ) : (
            <Empty icon="bag" color="honey" title="Nothing on this shelf" detail="A parent can stock the shop from the kiosk." />
          )}
        </>
      )}

      <Sheet
        visible={Boolean(open)}
        onClose={() => setOpen(null)}
        title={open?.title ?? ''}
        eyebrow={open?.aisle}
        footer={
          open && shopper ? (
            <>
              <Button
                label={goalId === open.id ? 'Saving for this' : 'Save for this'}
                icon={goalId === open.id ? 'heart-solid' : 'heart'}
                variant="secondary"
                block
                onPress={() => shop.toggleWish(shopper.id, open.id)}
              />
              <Button
                label={balance >= shop.price(open) ? `Buy for ${shop.price(open)} ★` : `${shop.price(open) - balance} more stars to go`}
                variant="member"
                tone={theme.deep}
                size="lg"
                block
                busy={buying}
                disabled={balance < shop.price(open)}
                onPress={() => void buy(open)}
              />
            </>
          ) : null
        }
      >
        {open ? (
          <>
            <View style={[styles.sheetArt, { backgroundColor: memberTheme(open.color).tint }]}>
              <Icon name={open.icon} size={120} color={memberTheme(open.color).deep} />
            </View>
            {open.blurb ? <Body color={colors.ink2}>{open.blurb}</Body> : null}
            {shopper ? (
              <Body size="sm" color={colors.ink3}>
                {shopper.name} has {balance} ★. A parent approves before it's yours, and the stars are held until then.
              </Body>
            ) : null}
          </>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wallet: { borderRadius: radii['2xl'], padding: space[5], gap: space[4] },
  walletTop: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
  pendingRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], flexWrap: 'wrap' },
  deal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    backgroundColor: colors.noteBreakfast,
    borderRadius: radii['2xl'],
    padding: space[4],
    ...shadow.card,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: space[2] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  card: {
    width: '48%',
    flexGrow: 1,
    maxWidth: '49%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  cardWide: { width: '23%', maxWidth: '24%' },
  cardArt: { height: 120, alignItems: 'center', justifyContent: 'center' },
  heart: {
    position: 'absolute',
    top: space[2],
    right: space[2],
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetArt: { height: 200, borderRadius: radii['2xl'], alignItems: 'center', justifyContent: 'center' },
});
