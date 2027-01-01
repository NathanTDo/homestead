import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { supabase } from '@/services/supabase/client';

export async function getSession(): Promise<Session | null> {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}

/** Returns an unsubscribe function. The callback must not call Supabase itself. */
export function onAuthStateChange(
  callback: (event: AuthChangeEvent, session: Session | null) => void,
): () => void {
  const { data } = supabase.auth.onAuthStateChange(callback);
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
}

/** The display name is stored in auth metadata; a database trigger copies it to the profile. */
export async function signUp(email: string, password: string, displayName: string): Promise<void> {
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/** Emails a reset link. `redirectTo` must be in the project's allowed redirect URLs. */
export async function requestPasswordReset(email: string, redirectTo: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error) throw error;
}

/** Signs in with the tokens from the reset link, then sets the new password. */
export async function resetPassword(
  accessToken: string,
  refreshToken: string,
  newPassword: string,
): Promise<void> {
  const { error: sessionError } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (sessionError) throw sessionError;
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

/** Permanently deletes the signed-in user's account and data. The caller signs out afterwards. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account');
  if (error) throw error;
}

export type OAuthProvider = 'apple' | 'google';

/** Returns the provider's sign-in page URL. `redirectTo` must be in the project's allowed redirect URLs. */
export async function getOAuthUrl(provider: OAuthProvider, redirectTo: string): Promise<string> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;
  return data.url;
}

/** Signs in with the tokens from the OAuth callback (the client uses the implicit flow). */
export async function completeOAuthSignIn(
  accessToken: string,
  refreshToken: string,
): Promise<void> {
  const { error } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  if (error) throw error;
}
