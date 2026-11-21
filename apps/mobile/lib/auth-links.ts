import * as Linking from 'expo-linking';
import { supabase } from './supabase';

/** Redirect URI for email confirm / password reset. Add it to Supabase Auth → URL configuration. */
export const authRedirectUri = () => Linking.createURL('auth/callback');

function params(url: string): Record<string, string> {
  const hash = url.indexOf('#');
  const query = url.indexOf('?');
  const raw = hash >= 0 ? url.slice(hash + 1) : query >= 0 ? url.slice(query + 1).split('#')[0]! : '';
  const out: Record<string, string> = {};
  for (const part of raw.split('&')) {
    if (!part) continue;
    const [k, v = ''] = part.split('=');
    out[decodeURIComponent(k!)] = decodeURIComponent(v);
  }
  return out;
}

export const isRecoveryUrl = (url: string) => params(url).type === 'recovery';

/** Finish a Supabase email link (PKCE code, token hash or implicit tokens). */
export async function completeAuthFromUrl(url: string): Promise<{ isRecovery: boolean }> {
  const p = params(url);
  const error = p.error_description ?? p.error_code ?? p.error;
  if (error) throw new Error(error);
  const isRecovery = p.type === 'recovery';

  if (p.access_token && p.refresh_token) {
    const { error: e } = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    if (e) throw e;
  } else if (p.code) {
    const { error: e } = await supabase.auth.exchangeCodeForSession(p.code);
    if (e) throw e;
  } else if (p.token_hash) {
    const { error: e } = await supabase.auth.verifyOtp({
      token_hash: p.token_hash,
      type: isRecovery ? 'recovery' : 'email',
    });
    if (e) throw e;
  } else {
    throw new Error('That link is missing its sign-in details');
  }
  return { isRecovery };
}
