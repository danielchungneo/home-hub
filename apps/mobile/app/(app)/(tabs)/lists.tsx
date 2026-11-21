import * as Haptics from 'expo-haptics';
import { useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Share, StyleSheet, View, type TextInputInstance } from 'react-native';
import { MEMBER_COLOR_PRESETS, type ListItem, type MemberColor } from '@hub/shared';
import { Icon, type IllustrationName } from '@/components/Icon';
import {
  Body,
  Button,
  CheckMark,
  Chip,
  Empty,
  IconButton,
  IconTile,
  Label,
  Panel,
  Screen,
  Sheet,
  TextField,
  useToast,
} from '@/components/ui';
import { useMember } from '@/context/member-context';
import {
  useAddListItem,
  useClearChecked,
  useCreateList,
  useDeleteList,
  useDeleteListItem,
  useListShareToken,
  useLists,
  useToggleListItem,
} from '@/hooks/use-lists';
import { category, categoryOrder, guessCategory, isGroceriesList } from '@/lib/lists';
import { colors, memberTheme, radii, space, touch } from '@/lib/theme/tokens';

const SHOP_URL = (process.env.EXPO_PUBLIC_LIST_SHOP_URL ?? 'https://chung-smart-home.vercel.app/shop').replace(/\/$/, '');
const LIST_ICONS: IllustrationName[] = ['cart', 'bag', 'key', 'sparkle', 'stroller', 'utensils', 'list', 'plant'];

export default function ListsScreen() {
  const lists = useLists();
  const add = useAddListItem();
  const toggle = useToggleListItem();
  const remove = useDeleteListItem();
  const clear = useClearChecked();
  const deleteList = useDeleteList();
  const share = useListShareToken();
  const { requirePin } = useMember();
  const toast = useToast();
  const input = useRef<TextInputInstance>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [creating, setCreating] = useState(false);

  const all = useMemo(() => lists.data ?? [], [lists.data]);
  const list = all.find((l) => l.id === activeId) ?? all[0];
  const theme = memberTheme(list?.color);

  const inCart = list?.items.filter((i) => i.checked) ?? [];
  const groups = useMemo(() => {
    const map = new Map<string, ListItem[]>();
    for (const item of list?.items ?? []) {
      if (!item.checked) map.set(item.category, [...(map.get(item.category) ?? []), item]);
    }
    return [...map.entries()].sort(([a], [b]) => categoryOrder(a) - categoryOrder(b));
  }, [list]);

  const guess = draft.trim() ? guessCategory(draft, list?.name) : null;

  const submit = () => {
    const text = draft.trim();
    if (!text || !list) return;
    add.mutate({ listId: list.id, text, category: guessCategory(text, list.name) });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDraft('');
    input.current?.focus();
  };

  const onShare = async () => {
    if (!list) return;
    try {
      const token = await share.mutateAsync(list.id);
      await Share.share({ message: `${list.name} list: ${SHOP_URL}/?token=${encodeURIComponent(token)}` });
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't make a share link");
    }
  };

  const onDelete = () => {
    if (!list) return;
    const name = list.name;
    requirePin({
      title: `Delete ${name}?`,
      detail: 'A parent PIN is needed to delete a list.',
      onSuccess: () =>
        Alert.alert(`Delete ${name}?`, 'This removes the list and everything on it.', [
          { text: 'Keep it', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: () => {
              deleteList.mutate(list.id);
              setActiveId(null);
              toast(`Deleted ${name}`);
            },
          },
        ]),
    });
  };

  const itemRow = (item: ListItem, last: boolean) => (
    <Pressable
      key={item.id}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: item.checked }}
      accessibilityLabel={item.qty ? `${item.text}, ${item.qty}` : item.text}
      accessibilityActions={[{ name: 'delete', label: 'Remove' }]}
      onAccessibilityAction={() => list && remove.mutate({ listId: list.id, id: item.id })}
      onPress={() => {
        if (!list) return;
        void Haptics.selectionAsync();
        toggle.mutate({ listId: list.id, id: item.id, checked: !item.checked });
      }}
      onLongPress={() =>
        list &&
        Alert.alert(item.text, undefined, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: () => remove.mutate({ listId: list.id, id: item.id }) },
        ])
      }
      style={({ pressed }) => [styles.item, !last && styles.itemDivider, pressed && { opacity: 0.6 }]}
    >
      <CheckMark checked={item.checked} color={list?.color ?? 'slate'} size={32} round />
      <Body
        weight="bold"
        color={item.checked ? colors.ink3 : colors.ink}
        style={[{ flex: 1 }, item.checked && { textDecorationLine: 'line-through' }]}
      >
        {item.text}
      </Body>
      {item.qty ? (
        <Body size="sm" color={colors.ink3}>
          {item.qty}
        </Body>
      ) : null}
    </Pressable>
  );

  return (
    <Screen
      title={list?.name ?? 'Lists'}
      eyebrow="Lists"
      tab="fjord"
      onRefresh={() => lists.refetch()}
      right={
        list ? (
          <>
            <IconButton icon="share" label={`Share ${list.name}`} onPress={() => void onShare()} disabled={share.isPending} />
            {!isGroceriesList(list.name) ? <IconButton icon="trash" label={`Delete ${list.name}`} onPress={onDelete} /> : null}
          </>
        ) : null
      }
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {all.map((l) => (
          <Chip
            key={l.id}
            label={l.name}
            icon={l.icon}
            count={l.items.filter((i) => !i.checked).length}
            selected={l.id === list?.id}
            tone={memberTheme(l.color).deep}
            onPress={() => setActiveId(l.id)}
          />
        ))}
        <Chip label="New list" icon="plus" onPress={() => setCreating(true)} />
      </ScrollView>

      {lists.isPending ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : !list ? (
        <Empty icon="cart" color="fjord" title="No lists yet" detail="Start one for groceries, the hardware store or gifts.">
          <Button label="New list" icon="plus" onPress={() => setCreating(true)} />
        </Empty>
      ) : (
        <>
          <View style={styles.addRow}>
            <View style={{ flex: 1 }}>
              <TextField
                ref={input}
                value={draft}
                onChangeText={setDraft}
                placeholder={`Add to ${list.name}`}
                returnKeyType="done"
                submitBehavior="submit"
                onSubmitEditing={submit}
                hint={guess ? `Goes in ${guess}` : undefined}
              />
            </View>
            <IconButton icon="plus" label="Add item" variant="member" tone={theme.deep} size={touch.primary} onPress={submit} disabled={!draft.trim()} />
          </View>

          {groups.length ? (
            groups.map(([name, items]) => {
              const cat = category(name);
              return (
                <Panel key={name} pad="sm" style={{ gap: space[1] }}>
                  <View style={styles.catHead}>
                    <IconTile icon={cat.icon} color={cat.color ?? 'slate'} size={32} />
                    <Label>{name}</Label>
                  </View>
                  {items.map((item, i) => itemRow(item, i === items.length - 1))}
                </Panel>
              );
            })
          ) : (
            <Empty icon="tick" color={list.color} title="All set" detail="Nothing left on this list." />
          )}

          {inCart.length ? (
            <Panel pad="sm" style={{ gap: space[1], backgroundColor: colors.surfaceMuted }}>
              <View style={styles.catHead}>
                <Icon name="cart" size={24} color={colors.ink3} />
                <Label style={{ flex: 1 }}>In the cart · {inCart.length}</Label>
                <Button label="Clear completed" variant="ghost" onPress={() => clear.mutate(list.id)} />
              </View>
              {inCart.map((item, i) => itemRow(item, i === inCart.length - 1))}
            </Panel>
          ) : null}
        </>
      )}

      <NewListSheet
        visible={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setActiveId(id);
          setCreating(false);
        }}
      />
    </Screen>
  );
}

function NewListSheet({ visible, onClose, onCreated }: { visible: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const create = useCreateList();
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IllustrationName>('cart');
  const [color, setColor] = useState<MemberColor>('fjord');

  const submit = async () => {
    const id = await create.mutateAsync({ name: name.trim(), icon, color }).catch(() => null);
    if (!id) return;
    setName('');
    onCreated(id);
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="New list"
      footer={
        <>
          {create.error ? (
            <Body size="sm" weight="bold" color={colors.alert}>
              {create.error.message}
            </Body>
          ) : null}
          <Button label="Create list" size="lg" block disabled={!name.trim()} busy={create.isPending} onPress={() => void submit()} />
        </>
      }
    >
      <TextField label="Name" value={name} onChangeText={setName} placeholder="Hardware store" maxLength={28} autoFocus />
      <View style={{ gap: space[3] }}>
        <Label>Icon</Label>
        <View style={styles.wrap}>
          {LIST_ICONS.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityLabel={n}
              accessibilityState={{ selected: icon === n }}
              onPress={() => setIcon(n)}
              style={[styles.iconCell, icon === n && { backgroundColor: memberTheme(color).deep }]}
            >
              <Icon name={n} size={28} color={icon === n ? colors.onInk : colors.ink2} />
            </Pressable>
          ))}
        </View>
      </View>
      <View style={{ gap: space[3] }}>
        <Label>Color</Label>
        <View style={styles.wrap}>
          {MEMBER_COLOR_PRESETS.map((c) => (
            <Pressable
              key={c}
              accessibilityRole="radio"
              accessibilityLabel={c}
              accessibilityState={{ selected: color === c }}
              onPress={() => setColor(c)}
              style={[styles.swatch, { backgroundColor: memberTheme(c).deep }, color === c && styles.swatchOn]}
            />
          ))}
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  rail: { gap: space[2], paddingRight: space[5] },
  addRow: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  catHead: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingHorizontal: space[2], paddingTop: space[2] },
  item: {
    minHeight: touch.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[2],
  },
  itemDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.divider },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  iconCell: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: 44, height: 44, borderRadius: 22 },
  swatchOn: { borderWidth: 3, borderColor: colors.ink },
});
