// Shared shapes pinned to the mobile icon set, so `<Icon name={task.icon} />` stays typed.
import type {
  Recipe as SharedRecipe,
  Reward as SharedReward,
  ShoppingList as SharedShoppingList,
  TaskTemplate as SharedTaskTemplate,
} from '@hub/shared';
import type { IconName } from '@/components/Icon';

export type { Bounty, Frequency, LedgerEntry, Member, Redemption, RewardDeal, Schedule, Task } from '@hub/shared';
export type TaskTemplate = SharedTaskTemplate<IconName>;
export type Reward = SharedReward<IconName>;
export type ShoppingList = SharedShoppingList<IconName>;
export type Recipe = SharedRecipe<IconName>;
