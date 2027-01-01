import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import * as WebBrowser from 'expo-web-browser';
import { OAuthButtons } from '../../src/features/auth/OAuthButtons';
import * as authRepository from '../../src/repositories/authRepository';

jest.mock('../../src/repositories/authRepository');
jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('expo-linking', () => ({ createURL: (p: string) => `homestead://${p}` }));
const repo = jest.mocked(authRepository);
const browser = jest.mocked(WebBrowser);

beforeEach(() => {
  jest.resetAllMocks();
  repo.getOAuthUrl.mockResolvedValue('https://p/auth');
});

it('shows both buttons and signs in with the callback tokens', async () => {
  browser.openAuthSessionAsync.mockResolvedValue({
    type: 'success',
    url: 'homestead://auth-callback#access_token=a&refresh_token=r',
  });
  const onError = jest.fn();
  await render(<OAuthButtons onError={onError} />);
  expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Continue with Apple' }));
  await waitFor(() => expect(repo.completeOAuthSignIn).toHaveBeenCalledWith('a', 'r'));
  expect(repo.getOAuthUrl).toHaveBeenCalledWith('apple', expect.stringContaining('auth-callback'));
  expect(onError).not.toHaveBeenCalledWith(expect.stringMatching(/./));
});

it('shows no error when the user cancels the browser', async () => {
  browser.openAuthSessionAsync.mockResolvedValue({ type: 'cancel' as never });
  const onError = jest.fn();
  await render(<OAuthButtons onError={onError} />);
  await fireEvent.press(screen.getByRole('button', { name: 'Continue with Google' }));
  await waitFor(() => expect(browser.openAuthSessionAsync).toHaveBeenCalled());
  expect(repo.completeOAuthSignIn).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledWith(null);
});
