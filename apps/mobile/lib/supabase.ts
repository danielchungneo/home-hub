import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createHubClient } from '@hub/shared';
import { AppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

// The placeholder keeps the client non-null so hooks stay simple; the root gate shows a
// setup screen instead of making requests when env is missing.
export const supabase = createHubClient(url || 'https://not-configured.supabase.co', key || 'missing', {
  auth: {
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});

// Refresh tokens only while the app is in the foreground.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

type Response = { data: unknown; error: { message: string } | null };
/** The `data` of the success branch: `Row` for `.single()`, `Row | null` for `.maybeSingle()`. */
type Data<R extends Response> = Extract<R, { error: null }>['data'];

/** Run a query and throw its error, so TanStack Query sees failures. */
export async function run<R extends Response>(query: () => PromiseLike<R>): Promise<Data<R>> {
  const { data, error } = await query();
  if (error) throw new Error(error.message);
  return data as Data<R>;
}
