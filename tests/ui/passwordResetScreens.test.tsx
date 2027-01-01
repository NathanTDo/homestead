import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ForgotPasswordScreen from '../../app/(auth)/forgot-password';
import ResetPasswordScreen from '../../app/reset-password';

const mockReplace = jest.fn();
let mockUrl: string | null = null;
const mockRequest = jest.fn();
const mockReset = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ replace: mockReplace }) }));
jest.mock('expo-linking', () => ({
  createURL: (path: string) => `homestead://${path}`,
  useURL: () => mockUrl,
}));
jest.mock('../../src/repositories/authRepository', () => ({
  requestPasswordReset: (...a: unknown[]) => mockRequest(...a),
  resetPassword: (...a: unknown[]) => mockReset(...a),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockUrl = null;
  mockRequest.mockResolvedValue(undefined);
  mockReset.mockResolvedValue(undefined);
});

describe('ForgotPasswordScreen', () => {
  it('rejects a bad email without calling the server', async () => {
    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'nope');
    await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText('Enter a valid email address.')).toBeTruthy();
    expect(mockRequest).not.toHaveBeenCalled();
  });
  it('requests the link with the app deep link and confirms', async () => {
    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), ' a@b.co ');
    await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    expect(mockRequest).toHaveBeenCalledWith('a@b.co', 'homestead://reset-password');
    expect(await screen.findByText(/a reset link is on its way/)).toBeTruthy();
  });
  it('shows an error when sending fails', async () => {
    mockRequest.mockRejectedValue(new Error('Network request failed'));
    await render(<ForgotPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('Email'), 'a@b.co');
    await fireEvent.press(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText(/Could not reach the server/)).toBeTruthy();
  });
});

describe('ResetPasswordScreen', () => {
  it('says the link is invalid when there are no tokens', async () => {
    await render(<ResetPasswordScreen />);
    expect(screen.getByText('This reset link is invalid or has expired.')).toBeTruthy();
    expect(screen.queryByLabelText('New password')).toBeNull();
  });
  it('sets the new password using the link tokens', async () => {
    mockUrl = 'homestead://reset-password#access_token=a&refresh_token=r&type=recovery';
    await render(<ResetPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('New password'), 'longenough1');
    await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'longenough1');
    await fireEvent.press(screen.getByRole('button', { name: 'Save password' }));
    expect(mockReset).toHaveBeenCalledWith('a', 'r', 'longenough1');
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/'));
  });
  it('rejects mismatched passwords', async () => {
    mockUrl = 'homestead://reset-password#access_token=a&refresh_token=r&type=recovery';
    await render(<ResetPasswordScreen />);
    await fireEvent.changeText(screen.getByLabelText('New password'), 'longenough1');
    await fireEvent.changeText(screen.getByLabelText('Confirm password'), 'different12');
    await fireEvent.press(screen.getByRole('button', { name: 'Save password' }));
    expect(await screen.findByText('The passwords do not match.')).toBeTruthy();
    expect(mockReset).not.toHaveBeenCalled();
  });
});
