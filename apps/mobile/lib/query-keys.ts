// One place for every query key. The first segment matches the kiosk's keys so the
// Realtime helper can invalidate by table the same way.
export const queryKeys = {
  profile: (userId: string | undefined) => ['profile', userId] as const,
  household: () => ['household'] as const,
  members: () => ['members'] as const,

  tasks: () => ['tasks'] as const,
  taskTemplates: () => ['taskTemplates'] as const,
  bounties: () => ['bounties'] as const,
  completions: (period: string) => ['completions', period] as const,

  rewards: () => ['rewards'] as const,
  ledger: () => ['ledger'] as const,
  redemptions: () => ['redemptions'] as const,
  rewardDeal: () => ['rewardDeal'] as const,
  wishlist: () => ['wishlist'] as const,

  lists: () => ['lists'] as const,

  calendarSources: () => ['calendarSources'] as const,
  events: (startIso: string, endIso: string) => ['events', startIso, endIso] as const,

  recipes: () => ['recipes'] as const,
  mealCalendars: () => ['mealCalendars'] as const,
  mealPlan: (from: string, to: string) => ['mealPlan', from, to] as const,

  coachPlans: (date: string) => ['coachPlans', date] as const,
  activities: (since: string) => ['activities', since] as const,
  athleteProfiles: () => ['athleteProfiles'] as const,
} as const;

/** Root segments, for invalidating every variant of a key (e.g. all completion periods). */
export type QueryRoot = ReturnType<(typeof queryKeys)[keyof typeof queryKeys]>[0];
