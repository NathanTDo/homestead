import {
  parseRecoveryUrl,
  validateEmail,
  validateNewPassword,
} from '../../src/features/auth/recovery';

describe('parseRecoveryUrl', () => {
  it('reads the tokens from a recovery link', () => {
    expect(
      parseRecoveryUrl('homestead://reset-password#access_token=a&refresh_token=r&type=recovery'),
    ).toEqual({ accessToken: 'a', refreshToken: 'r' });
  });
  it.each([
    null,
    'homestead://reset-password',
    'homestead://reset-password#error=access_denied&error_code=otp_expired',
    'homestead://reset-password#access_token=a&refresh_token=r&type=signup',
    'homestead://reset-password#access_token=a&type=recovery',
  ])('rejects %p', (url) => {
    expect(parseRecoveryUrl(url)).toBeNull();
  });
});

describe('validation', () => {
  it('checks the email', () => {
    expect(validateEmail('a@b.co')).toBeNull();
    expect(validateEmail('nope')).not.toBeNull();
  });
  it('checks length and match', () => {
    expect(validateNewPassword('short', 'short')).toMatch(/at least/);
    expect(validateNewPassword('longenough1', 'different1')).toMatch(/do not match/);
    expect(validateNewPassword('longenough1', 'longenough1')).toBeNull();
  });
});
