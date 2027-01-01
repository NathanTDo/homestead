import { parseOAuthCallbackUrl } from '../../src/features/auth/oauth';

describe('parseOAuthCallbackUrl', () => {
  it('reads the tokens from the fragment', () => {
    expect(
      parseOAuthCallbackUrl('homestead://auth-callback#access_token=a&refresh_token=r'),
    ).toEqual({
      accessToken: 'a',
      refreshToken: 'r',
    });
  });
  it('throws the provider error when there are no tokens', () => {
    expect(() =>
      parseOAuthCallbackUrl('homestead://auth-callback?error=access_denied&error_description=Nope'),
    ).toThrow('Nope');
    expect(() => parseOAuthCallbackUrl('homestead://auth-callback')).toThrow();
  });
});
