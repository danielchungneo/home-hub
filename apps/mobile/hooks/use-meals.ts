import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  groceryQtyToString,
  guessGroceryAisle,
  ingredientToGroceryQty,
  isShoppableIngredient,
  mergeGroceryQty,
  normalizeIngredientName,
  parseGroceryQty,
  type GroceryQty,
  type MealSlot,
} from '@hub/shared';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { invalidate } from '@/hooks/optimistic';
import { toMealCalendarRow, toMealPlanRow, type MealPlanRow } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';
import type { Recipe } from '@/lib/types';

export function useMealCalendars() {
  const { data: profile } = useProfile();
  useLive('meal_calendars', 'mealCalendars');
  return useQuery({
    queryKey: queryKeys.mealCalendars(),
    enabled: Boolean(profile),
    queryFn: async () =>
      (
        await run(() =>
          supabase.from('meal_calendars').select('*, lists(name)').order('member_id', { ascending: true, nullsFirst: true }),
        )
      ).map(toMealCalendarRow),
  });
}

export function useMealPlan(from: string, to: string) {
  const { data: profile } = useProfile();
  useLive('meal_plan', 'mealPlan');
  return useQuery({
    queryKey: queryKeys.mealPlan(from, to),
    enabled: Boolean(profile),
    queryFn: async () =>
      (await run(() => supabase.from('meal_plan').select('*').gte('date', from).lte('date', to).order('date'))).map(toMealPlanRow),
  });
}

export function useUpsertMealPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      calendarId: string;
      date: string;
      slot: MealSlot;
      recipeId?: string | null;
      title?: string | null;
      clear?: boolean;
    }) => {
      if (input.clear) {
        await run(() =>
          supabase.from('meal_plan').delete().eq('calendar_id', input.calendarId).eq('date', input.date).eq('slot', input.slot),
        );
        return;
      }
      const household = await run(() => supabase.from('households').select('id').limit(1).maybeSingle());
      if (!household) throw new Error('No household');
      try {
        await run(() =>
          supabase.from('meal_plan').upsert(
            {
              household_id: household.id,
              calendar_id: input.calendarId,
              date: input.date,
              slot: input.slot,
              recipe_id: input.recipeId ?? null,
              title: input.title ?? null,
            },
            { onConflict: 'calendar_id,date,slot' },
          ),
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (/meal_plan_household_id_date_slot|duplicate key|unique/i.test(message)) {
          throw new Error('That slot is already filled on another meal plan');
        }
        throw err;
      }
    },
    onSettled: () => invalidate(queryClient, 'mealPlan'),
  });
}

/** Push this week's planned recipe ingredients onto the calendar's grocery list. */
export function useAddWeekIngredients() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ entries, recipes, listId }: { entries: MealPlanRow[]; recipes: Recipe[]; listId: string }) => {
      const lists = await run(() =>
        supabase.from('lists').select('id, name, list_items(id, text, quantity)').eq('id', listId).limit(1),
      );
      const groceries = lists[0];
      if (!groceries) throw new Error('No grocery list found');

      type Agg = { text: string; qty: GroceryQty | { display: string } | null; category: string };
      const byName = new Map<string, Agg>();
      for (const entry of entries) {
        if (!entry.recipeId) continue;
        const recipe = recipes.find((r) => r.id === entry.recipeId);
        if (!recipe) continue;
        for (const ing of recipe.ingredients) {
          if (!isShoppableIngredient(ing.name)) continue;
          const key = normalizeIngredientName(ing.name);
          if (!key) continue;
          const nextQty = ingredientToGroceryQty(ing);
          const existing = byName.get(key);
          if (!existing) {
            byName.set(key, { text: ing.name, qty: nextQty, category: guessGroceryAisle(ing.name) });
            continue;
          }
          existing.qty = mergeGroceryQty(
            existing.qty && !('display' in existing.qty) ? existing.qty : parseGroceryQty(groceryQtyToString(existing.qty)),
            nextQty,
          );
        }
      }

      const existingByKey = new Map(
        (groceries.list_items ?? []).map((i) => [normalizeIngredientName(i.text), { id: i.id, text: i.text, quantity: i.quantity as string | null }]),
      );
      const toInsert: { list_id: string; text: string; quantity: string | null; category: string }[] = [];
      const toUpdate: { id: string; quantity: string }[] = [];

      for (const [key, value] of byName) {
        const qtyText = groceryQtyToString(value.qty) ?? null;
        const onList = existingByKey.get(key);
        if (!onList) {
          toInsert.push({ list_id: groceries.id, text: value.text, quantity: qtyText, category: value.category });
          continue;
        }
        const merged = mergeGroceryQty(
          parseGroceryQty(onList.quantity),
          value.qty && !('display' in value.qty) ? value.qty : parseGroceryQty(qtyText),
        );
        const mergedText = groceryQtyToString(merged);
        if (mergedText && mergedText !== (onList.quantity ?? '')) toUpdate.push({ id: onList.id, quantity: mergedText });
      }

      if (toInsert.length) await run(() => supabase.from('list_items').insert(toInsert));
      for (const row of toUpdate) await run(() => supabase.from('list_items').update({ quantity: row.quantity }).eq('id', row.id));
      return { added: toInsert.length, updated: toUpdate.length };
    },
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}
