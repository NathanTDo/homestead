export interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
}

/** Reads the tokens from `homestead://auth-callback#access_token=...`. Throws if the provider reported an error. */
export function parseOAuthCallbackUrl(url: string): OAuthTokens {
  const params = new URLSearchParams(url.split('#')[1] ?? url.split('?')[1] ?? '');
  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (!accessToken || !refreshToken) {
    throw new Error(
      params.get('error_description') ?? params.get('error') ?? 'Missing OAuth tokens',
    );
  }
  return { accessToken, refreshToken };
}
