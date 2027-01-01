import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Button } from '@/components/common';
import * as authRepository from '@/repositories/authRepository';
import { describeAuthError } from './errors';
import { parseOAuthCallbackUrl } from './oauth';

interface Props {
  onError: (message: string | null) => void;
}

/** "Continue with Apple" is required by App Review Guideline 4.8 because Google sign-in is offered. */
export function OAuthButtons({ onError }: Props) {
  const [busy, setBusy] = useState<authRepository.OAuthProvider | null>(null);

  async function handlePress(provider: authRepository.OAuthProvider) {
    onError(null);
    setBusy(provider);
    try {
      const redirectTo = Linking.createURL('auth-callback');
      const url = await authRepository.getOAuthUrl(provider, redirectTo);
      const result = await WebBrowser.openAuthSessionAsync(url, redirectTo);
      if (result.type !== 'success') return; // Cancelled or dismissed: not an error.
      const { accessToken, refreshToken } = parseOAuthCallbackUrl(result.url);
      // The auth listener updates the session and the root layout redirects (to onboarding if new).
      await authRepository.completeOAuthSignIn(accessToken, refreshToken);
    } catch (e) {
      onError(describeAuthError(e, 'sign in'));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <Button
        title="Continue with Apple"
        onPress={() => handlePress('apple')}
        loading={busy === 'apple'}
        disabled={busy !== null}
      />
      <Button
        title="Continue with Google"
        onPress={() => handlePress('google')}
        loading={busy === 'google'}
        disabled={busy !== null}
      />
    </>
  );
}
