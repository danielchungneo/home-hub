import { useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Course, MealSlot } from '@hub/shared';
import { Body, Button, Chip, Display, Empty, IconTile, Label, Panel, Screen, Sheet, TextField, useToast } from '@/components/ui';
import { Icon } from '@/components/Icon';
import { useMealCalendars, useUpsertMealPlan } from '@/hooks/use-meals';
import { useRecipes, useToggleRecipeFavorite } from '@/hooks/use-recipes';
import { addDays, DAY_SHORT, localDate, startOfWeek } from '@/lib/format';
import { MEAL_SLOTS } from '@/lib/meal-slots';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';
import type { Recipe } from '@/lib/types';

type Filter = 'All' | Course | 'Favorites' | 'Quick';

export default function RecipesScreen() {
  const recipesQ = useRecipes();
  const favorite = useToggleRecipeFavorite();
  const calendars = useMealCalendars();
  const upsert = useUpsertMealPlan();
  const toast = useToast();
  const family = (calendars.data ?? []).find((c) => c.memberId == null) ?? (calendars.data ?? [])[0];

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [open, setOpen] = useState<Recipe | null>(null);
  const [servings, setServings] = useState(4);
  const [planning, setPlanning] = useState(false);
  const [cookStep, setCookStep] = useState<number | null>(null);
  const [planDate, setPlanDate] = useState(localDate());
  const [planSlot, setPlanSlot] = useState<MealSlot>('dinner');

  const list = useMemo(() => {
    let rows = recipesQ.data ?? [];
    const q = query.trim().toLowerCase();
    if (q) rows = rows.filter((r) => r.title.toLowerCase().includes(q) || r.tags.some((t) => t.toLowerCase().includes(q)));
    if (filter === 'Favorites') rows = rows.filter((r) => r.favorite);
    else if (filter === 'Quick') rows = rows.filter((r) => r.prepMin + r.cookMin <= 30);
    else if (filter !== 'All') rows = rows.filter((r) => r.course === filter);
    return rows;
  }, [recipesQ.data, query, filter]);

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i)), []);

  const openRecipe = (r: Recipe) => {
    setOpen(r);
    setServings(r.servings);
    setPlanning(false);
    setCookStep(null);
  };

  const scale = open ? servings / Math.max(1, open.servings) : 1;

  const addToPlan = async () => {
    if (!open || !family) return;
    await upsert.mutateAsync({ calendarId: family.id, date: planDate, slot: planSlot, recipeId: open.id, title: null });
    toast(`Added ${open.title} to the plan`);
    setPlanning(false);
  };

  return (
    <Screen title="Recipes" eyebrow={`${list.length} in the box`} tab="clay" back onRefresh={() => recipesQ.refetch()}>
      <TextField value={query} onChangeText={setQuery} placeholder="Search recipes" returnKeyType="search" />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {(['All', 'Breakfast', 'Dinner', 'Sweets', 'Drinks', 'Favorites', 'Quick'] as Filter[]).map((f) => (
          <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      {!recipesQ.data ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : list.length === 0 ? (
        <Empty icon="pot" color="clay" title="No recipes match" detail="Try another filter or import one from the wall QR." />
      ) : (
        <View style={styles.grid}>
          {list.map((r) => (
            <Pressable key={r.id} onPress={() => openRecipe(r)} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
              {r.imageUrl ? (
                <Image source={{ uri: r.imageUrl }} style={styles.photo} accessibilityIgnoresInvertColors />
              ) : (
                <View style={[styles.photo, { backgroundColor: memberTheme(r.color).tint, alignItems: 'center', justifyContent: 'center' }]}>
                  <Icon name={r.icon} size={48} color={memberTheme(r.color).deep} />
                </View>
              )}
              <View style={{ padding: space[3], gap: 4 }}>
                <Body weight="heavy" numberOfLines={2}>
                  {r.title}
                </Body>
                <Body size="xs" color={colors.ink3}>
                  {r.course} · {r.prepMin + r.cookMin} min
                  {r.favorite ? ' · ★' : ''}
                </Body>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      <Sheet
        visible={Boolean(open) && cookStep === null}
        onClose={() => setOpen(null)}
        title={open?.title ?? ''}
        eyebrow={open ? `${open.course} · ${open.prepMin + open.cookMin} min` : undefined}
        footer={
          open ? (
            <>
              <Button
                label={open.favorite ? 'Favorited' : 'Favorite'}
                icon={open.favorite ? 'heart-solid' : 'heart'}
                variant="secondary"
                block
                onPress={() => favorite.mutate({ id: open.id, favorite: !open.favorite })}
              />
              <Button label="Add to meal plan" icon="calendar" variant="secondary" block onPress={() => setPlanning(true)} />
              <Button label="Start cooking" icon="utensils" size="lg" block onPress={() => setCookStep(0)} />
            </>
          ) : null
        }
      >
        {open ? (
          <View style={{ gap: space[5] }}>
            {open.imageUrl ? <Image source={{ uri: open.imageUrl }} style={styles.hero} accessibilityIgnoresInvertColors /> : null}
            {open.from ? (
              <Body size="sm" color={colors.ink3}>
                {open.from}
              </Body>
            ) : null}

            <View style={styles.servings}>
              <Label>Servings</Label>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[3] }}>
                <Button label="−" variant="rail" onPress={() => setServings((n) => Math.max(1, n - 1))} />
                <Display size="sm">{servings}</Display>
                <Button label="+" variant="rail" onPress={() => setServings((n) => Math.min(24, n + 1))} />
              </View>
            </View>

            <View style={{ gap: space[2] }}>
              <Label>Ingredients</Label>
              {open.ingredients.map((ing, i) => (
                <Body key={`${ing.name}-${i}`} size="sm">
                  {ing.qty ? `${+(ing.qty * scale).toFixed(2)} ` : ''}
                  {ing.unit ? `${ing.unit} ` : ''}
                  {ing.name}
                </Body>
              ))}
            </View>

            <View style={{ gap: space[3] }}>
              <Label>Steps</Label>
              {open.steps.map((step, i) => (
                <Panel key={i} pad="sm" style={{ gap: space[2] }}>
                  <Body weight="heavy">Step {i + 1}</Body>
                  <Body size="sm">{step.text}</Body>
                  {step.tip ? (
                    <Body size="sm" color={colors.ink3}>
                      Tip: {step.tip}
                    </Body>
                  ) : null}
                </Panel>
              ))}
            </View>
          </View>
        ) : null}
      </Sheet>

      <Sheet visible={planning} onClose={() => setPlanning(false)} title="Add to meal plan" eyebrow={open?.title} footer={<Button label="Add to plan" size="lg" block busy={upsert.isPending} disabled={!family} onPress={() => void addToPlan()} />}>
        <Label>Day</Label>
        <View style={styles.wrap}>
          {weekDays.map((d, i) => {
            const key = localDate(d);
            return <Chip key={key} label={DAY_SHORT[i]!} selected={planDate === key} onPress={() => setPlanDate(key)} />;
          })}
        </View>
        <Label>Slot</Label>
        <View style={styles.wrap}>
          {MEAL_SLOTS.map((s) => (
            <Chip key={s.id} label={s.label} selected={planSlot === s.id} tone={memberTheme(s.color).deep} onPress={() => setPlanSlot(s.id)} />
          ))}
        </View>
      </Sheet>

      <Sheet
        visible={cookStep !== null && Boolean(open)}
        onClose={() => setCookStep(null)}
        title={open?.title ?? ''}
        eyebrow={open && cookStep !== null ? `Step ${(cookStep ?? 0) + 1} of ${open.steps.length}` : undefined}
        footer={
          open && cookStep !== null ? (
            <View style={{ flexDirection: 'row', gap: space[3] }}>
              <Button label="Back" variant="rail" disabled={cookStep === 0} onPress={() => setCookStep((s) => Math.max(0, (s ?? 0) - 1))} />
              <Button
                label={cookStep >= open.steps.length - 1 ? 'Done' : 'Next'}
                size="lg"
                style={{ flex: 1 }}
                onPress={() => {
                  if (cookStep >= open.steps.length - 1) setCookStep(null);
                  else setCookStep(cookStep + 1);
                }}
              />
            </View>
          ) : null
        }
      >
        {open && cookStep !== null && open.steps[cookStep] ? (
          <View style={{ gap: space[4] }}>
            <Display size="md">{open.steps[cookStep]!.text}</Display>
            {open.steps[cookStep]!.tip ? <Body color={colors.ink2}>Tip: {open.steps[cookStep]!.tip}</Body> : null}
            {open.steps[cookStep]!.timerMin ? (
              <Panel pad="sm" style={{ backgroundColor: memberTheme('honey').tint }}>
                <Body weight="heavy">{open.steps[cookStep]!.timerMin} min timer</Body>
              </Panel>
            ) : null}
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rail: { gap: space[2] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[3] },
  card: {
    width: '48%',
    flexGrow: 1,
    maxWidth: '49%',
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    overflow: 'hidden',
  },
  photo: { width: '100%', height: 120 },
  hero: { width: '100%', height: 200, borderRadius: radii['2xl'] },
  servings: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
});
