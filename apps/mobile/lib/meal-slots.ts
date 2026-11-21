import type { MealSlot, MemberColor } from '@hub/shared';
import type { IconName } from '@/components/Icon';

export const MEAL_SLOTS: { id: MealSlot; label: string; icon: IconName; color: MemberColor }[] = [
  { id: 'breakfast', label: 'Breakfast', icon: 'sunrise', color: 'honey' },
  { id: 'lunch', label: 'Lunch', icon: 'sun', color: 'fjord' },
  { id: 'dinner', label: 'Dinner', icon: 'utensils', color: 'clay' },
  { id: 'snack', label: 'Snack', icon: 'plant', color: 'moss' },
];

export const mealSlot = (id: MealSlot) => MEAL_SLOTS.find((s) => s.id === id) ?? MEAL_SLOTS[0]!;
