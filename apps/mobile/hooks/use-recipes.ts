import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { invalidate, optimistic } from '@/hooks/optimistic';
import { toRecipe } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';
import type { Recipe } from '@/lib/types';

const SIGNED_URL_SECONDS = 60 * 60 * 24;
const SIGNED_URL_REUSE_MS = (SIGNED_URL_SECONDS - 60 * 60) * 1000;
const signedUrlCache = new Map<string, { url: string; version: string; reuseUntil: number }>();

async function signedRecipeUrls(rows: { image_path: string | null; updated_at: string }[]) {
  const now = Date.now();
  const wanted = new Map(rows.flatMap((r) => (r.image_path ? [[r.image_path, r.updated_at] as const] : [])));
  const missing = [...wanted].filter(([path, version]) => {
    const hit = signedUrlCache.get(path);
    return !hit || hit.version !== version || hit.reuseUntil <= now;
  });
  if (missing.length) {
    const { data, error } = await supabase.storage.from('recipe-images').createSignedUrls(
      missing.map(([path]) => path),
      SIGNED_URL_SECONDS,
    );
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      if (row.path && row.signedUrl) {
        signedUrlCache.set(row.path, { url: row.signedUrl, version: wanted.get(row.path)!, reuseUntil: now + SIGNED_URL_REUSE_MS });
      }
    }
  }
  return (path: string | null) => (path ? (signedUrlCache.get(path)?.url ?? null) : null);
}

export function useRecipes() {
  const { data: profile } = useProfile();
  useLive('recipes', 'recipes');
  return useQuery({
    queryKey: queryKeys.recipes(),
    enabled: Boolean(profile),
    queryFn: async () => {
      const rows = await run(() => supabase.from('recipes').select('*').order('title'));
      const urlFor = await signedRecipeUrls(rows);
      return rows.map((r) => toRecipe(r, urlFor(r.image_path)));
    },
  });
}

export function useToggleRecipeFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) =>
      run(() => supabase.from('recipes').update({ favorite }).eq('id', id)),
    onMutate: ({ id, favorite }) =>
      optimistic<Recipe[]>(queryClient, queryKeys.recipes(), (list) => list.map((r) => (r.id === id ? { ...r, favorite } : r))),
    onError: (_e, _v, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'recipes'),
  });
}
