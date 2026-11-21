import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { MealSlot } from '@hub/shared';
import { Body, Button, Chip, Display, Empty, IconTile, Label, Panel, Screen, Sheet, TextField, useToast } from '@/components/ui';
import { useAddWeekIngredients, useMealCalendars, useMealPlan, useUpsertMealPlan } from '@/hooks/use-meals';
import { useRecipes } from '@/hooks/use-recipes';
import { addDays, DAY_SHORT, localDate, startOfWeek } from '@/lib/format';
import { MEAL_SLOTS, mealSlot } from '@/lib/meal-slots';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';
import type { Recipe } from '@/lib/types';

type SlotTarget = { date: string; slot: MealSlot };

export default function MealsScreen() {
  const [weekOffset, setWeekOffset] = useState(0);
  const weekStart = useMemo(() => addDays(startOfWeek(new Date()), weekOffset * 7), [weekOffset]);
  const from = localDate(weekStart);
  const to = localDate(addDays(weekStart, 6));
  const calendars = useMealCalendars();
  const plan = useMealPlan(from, to);
  const recipes = useRecipes();
  const upsert = useUpsertMealPlan();
  const push = useAddWeekIngredients();
  const toast = useToast();

  const family = (calendars.data ?? []).find((c) => c.memberId == null) ?? (calendars.data ?? [])[0];
  const rows = useMemo(
    () => (plan.data ?? []).filter((r) => r.calendarId === family?.id),
    [plan.data, family?.id],
  );
  const recipeMap = useMemo(() => new Map((recipes.data ?? []).map((r) => [r.id, r])), [recipes.data]);

  const [editing, setEditing] = useState<SlotTarget | null>(null);
  const [mode, setMode] = useState<'pick' | 'write'>('pick');
  const [query, setQuery] = useState('');
  const [writeIn, setWriteIn] = useState('');

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = recipes.data ?? [];
    return (q ? list.filter((r) => r.title.toLowerCase().includes(q)) : list).slice(0, 12);
  }, [query, recipes.data]);

  const labelFor = (date: string, slot: MealSlot) => {
    const row = rows.find((r) => r.date === date && r.slot === slot);
    if (!row) return null;
    if (row.recipeId) return recipeMap.get(row.recipeId)?.title ?? 'Recipe';
    return row.title;
  };

  const placeRecipe = async (recipe: Recipe) => {
    if (!editing || !family) return;
    await upsert.mutateAsync({ calendarId: family.id, date: editing.date, slot: editing.slot, recipeId: recipe.id, title: null });
    toast(`Planned ${recipe.title}`);
    setEditing(null);
  };

  const placeWriteIn = async () => {
    const title = writeIn.trim();
    if (!editing || !family || !title) return;
    await upsert.mutateAsync({ calendarId: family.id, date: editing.date, slot: editing.slot, recipeId: null, title: title.slice(0, 40) });
    toast(`Planned ${title}`);
    setEditing(null);
  };

  const clearSlot = async () => {
    if (!editing || !family) return;
    await upsert.mutateAsync({ calendarId: family.id, date: editing.date, slot: editing.slot, clear: true });
    setEditing(null);
  };

  const pushGroceries = async () => {
    if (!family) return;
    try {
      const result = await push.mutateAsync({ entries: rows, recipes: recipes.data ?? [], listId: family.listId });
      toast(result.added || result.updated ? `Added ${result.added} · updated ${result.updated} on ${family.listName}` : 'Nothing new to add');
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't add ingredients");
    }
  };

  const tonight = rows.find((r) => r.date === localDate() && r.slot === 'dinner');
  const tonightTitle = tonight?.recipeId ? recipeMap.get(tonight.recipeId)?.title : tonight?.title;

  return (
    <Screen
      title="Meals"
      eyebrow={weekOffset === 0 ? 'This week' : from}
      tab="honey"
      back
      onRefresh={() => Promise.all([plan.refetch(), calendars.refetch(), recipes.refetch()])}
      right={
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <Chip label="Prev" onPress={() => setWeekOffset((w) => w - 1)} />
          <Chip label="This week" selected={weekOffset === 0} onPress={() => setWeekOffset(0)} />
          <Chip label="Next" onPress={() => setWeekOffset((w) => w + 1)} />
        </View>
      }
    >
      {tonightTitle ? (
        <Panel style={{ backgroundColor: memberTheme('clay').tint, gap: space[2] }}>
          <Label color={memberTheme('clay').deep}>Tonight’s dinner</Label>
          <Display size="md">{tonightTitle}</Display>
        </Panel>
      ) : null}

      {!plan.data || !calendars.data ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : !family ? (
        <Empty icon="utensils" color="honey" title="No meal plan yet" detail="Create a family meal calendar on the wall first." />
      ) : (
        <>
          <Button
            label={`Add week’s ingredients to ${family.listName}`}
            icon="cart"
            variant="secondary"
            block
            busy={push.isPending}
            onPress={() => void pushGroceries()}
          />

          {MEAL_SLOTS.map((slot) => (
            <View key={slot.id} style={{ gap: space[2] }}>
              <View style={styles.slotHead}>
                <IconTile icon={slot.icon} color={slot.color} size={36} />
                <Label>{slot.label}</Label>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
                {days.map((d, i) => {
                  const date = localDate(d);
                  const title = labelFor(date, slot.id);
                  const filled = Boolean(title);
                  return (
                    <Pressable
                      key={date}
                      accessibilityRole="button"
                      accessibilityLabel={`${slot.label} ${DAY_SHORT[i]}, ${title ?? 'empty'}`}
                      onPress={() => {
                        setEditing({ date, slot: slot.id });
                        setMode('pick');
                        setQuery('');
                        setWriteIn('');
                      }}
                      style={[styles.cell, filled && { backgroundColor: memberTheme(slot.color).tint }]}
                    >
                      <Body size="xs" weight="bold" color={colors.ink3}>
                        {DAY_SHORT[i]}
                      </Body>
                      <Body size="sm" weight="heavy" numberOfLines={3}>
                        {title ?? 'Add'}
                      </Body>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ))}
        </>
      )}

      <Sheet
        visible={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `${mealSlot(editing.slot).label} · ${editing.date.slice(5)}` : ''}
        eyebrow="Meal plan"
        footer={
          editing && labelFor(editing.date, editing.slot) ? (
            <Button label="Clear slot" variant="rail" block onPress={() => void clearSlot()} />
          ) : null
        }
      >
        <View style={styles.wrap}>
          <Chip label="Pick a recipe" selected={mode === 'pick'} onPress={() => setMode('pick')} />
          <Chip label="Write in" selected={mode === 'write'} onPress={() => setMode('write')} />
        </View>
        {mode === 'write' ? (
          <>
            <TextField label="What’s for this slot?" value={writeIn} onChangeText={setWriteIn} maxLength={40} autoFocus placeholder="Leftovers" />
            <Button label="Save" size="lg" block disabled={!writeIn.trim()} busy={upsert.isPending} onPress={() => void placeWriteIn()} />
          </>
        ) : (
          <>
            <TextField value={query} onChangeText={setQuery} placeholder="Search recipes" autoFocus />
            <View style={{ gap: space[2] }}>
              {matches.map((r) => (
                <Pressable key={r.id} onPress={() => void placeRecipe(r)} style={({ pressed }) => [styles.recipeRow, pressed && { opacity: 0.6 }]}>
                  <IconTile icon={r.icon} color={r.color} size={40} />
                  <Body weight="bold" style={{ flex: 1 }}>
                    {r.title}
                  </Body>
                </Pressable>
              ))}
            </View>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  slotHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  days: { gap: space[2], paddingRight: space[4] },
  cell: {
    width: 108,
    minHeight: 96,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    padding: space[3],
    gap: space[2],
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  recipeRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
});
