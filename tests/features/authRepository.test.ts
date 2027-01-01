import * as authRepository from '../../src/repositories/authRepository';

const mockInvoke = jest.fn();
const mockReset = jest.fn();
const mockOAuth = jest.fn();
const mockSetSession = jest.fn();
const mockUpdateUser = jest.fn();
jest.mock('../../src/services/supabase/client', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => mockInvoke(...a) },
    auth: {
      resetPasswordForEmail: (...a: unknown[]) => mockReset(...a),
      signInWithOAuth: (...a: unknown[]) => mockOAuth(...a),
      setSession: (...a: unknown[]) => mockSetSession(...a),
      updateUser: (...a: unknown[]) => mockUpdateUser(...a),
    },
  },
}));

beforeEach(() => {
  jest.resetAllMocks();
  mockInvoke.mockResolvedValue({ data: {}, error: null });
  mockReset.mockResolvedValue({ error: null });
  mockSetSession.mockResolvedValue({ error: null });
  mockUpdateUser.mockResolvedValue({ error: null });
});

describe('deleteAccount', () => {
  it('calls the delete-account function without sending a user id', async () => {
    await authRepository.deleteAccount();
    expect(mockInvoke).toHaveBeenCalledWith('delete-account');
  });
  it('throws when the function fails', async () => {
    mockInvoke.mockResolvedValue({ data: null, error: new Error('boom') });
    await expect(authRepository.deleteAccount()).rejects.toThrow('boom');
  });
});

describe('requestPasswordReset', () => {
  it('sends the email and redirect URL', async () => {
    await authRepository.requestPasswordReset('a@b.co', 'homestead://reset-password');
    expect(mockReset).toHaveBeenCalledWith('a@b.co', { redirectTo: 'homestead://reset-password' });
  });
  it('throws on error', async () => {
    mockReset.mockResolvedValue({ error: new Error('rate limit') });
    await expect(authRepository.requestPasswordReset('a@b.co', 'x')).rejects.toThrow('rate limit');
  });
});

describe('resetPassword', () => {
  it('sets the session then the password', async () => {
    await authRepository.resetPassword('at', 'rt', 'newpass123');
    expect(mockSetSession).toHaveBeenCalledWith({ access_token: 'at', refresh_token: 'rt' });
    expect(mockUpdateUser).toHaveBeenCalledWith({ password: 'newpass123' });
  });
  it('does not set the password when the link tokens are rejected', async () => {
    mockSetSession.mockResolvedValue({ error: new Error('expired') });
    await expect(authRepository.resetPassword('at', 'rt', 'newpass123')).rejects.toThrow('expired');
    expect(mockUpdateUser).not.toHaveBeenCalled();
  });
});

describe('OAuth', () => {
  it('asks Supabase for the provider URL without opening a browser', async () => {
    mockOAuth.mockResolvedValue({ data: { url: 'https://p/auth' }, error: null });
    await expect(authRepository.getOAuthUrl('apple', 'homestead://auth-callback')).resolves.toBe(
      'https://p/auth',
    );
    expect(mockOAuth).toHaveBeenCalledWith({
      provider: 'apple',
      options: { redirectTo: 'homestead://auth-callback', skipBrowserRedirect: true },
    });
  });
  it('throws when Supabase rejects the provider', async () => {
    mockOAuth.mockResolvedValue({ data: null, error: new Error('disabled') });
    await expect(authRepository.getOAuthUrl('google', 'x')).rejects.toThrow('disabled');
  });
  it('sets the session from the callback tokens', async () => {
    await authRepository.completeOAuthSignIn('at', 'rt');
    expect(mockSetSession).toHaveBeenCalledWith({ access_token: 'at', refresh_token: 'rt' });
    mockSetSession.mockResolvedValue({ error: new Error('bad') });
    await expect(authRepository.completeOAuthSignIn('at', 'rt')).rejects.toThrow('bad');
  });
});
