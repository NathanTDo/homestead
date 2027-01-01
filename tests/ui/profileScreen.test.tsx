import { Alert } from 'react-native';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import ProfileScreen from '../../app/(tabs)/profile';

const mockSetLocation = jest.fn();
const mockBack = jest.fn();
const mockSignOut = jest.fn();
const mockDeleteAccount = jest.fn();
const mockOpenBrowser = jest.fn();
jest.mock('expo-web-browser', () => ({
  openBrowserAsync: (...a: unknown[]) => mockOpenBrowser(...a),
}));
jest.mock('../../src/repositories/authRepository', () => ({
  deleteAccount: () => mockDeleteAccount(),
}));
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
let mockLocation: string | null = '94103';
let mockProfile: { email: string; display_name: string | null } | null = {
  email: 'ann@example.com',
  display_name: 'Ann Lee',
};
jest.mock('../../src/features/auth', () => ({
  useAuth: () => ({ profile: mockProfile, session: null, signOut: mockSignOut }),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({
    farm: { name: 'Sunny Acres', location: mockLocation },
    setLocation: mockSetLocation,
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockSignOut.mockResolvedValue(undefined);
  mockDeleteAccount.mockResolvedValue(undefined);
  mockLocation = '94103';
  mockSetLocation.mockResolvedValue(undefined);
  mockProfile = { email: 'ann@example.com', display_name: 'Ann Lee' };
});

const save = () => screen.getByRole('button', { name: 'Save location' });
describe('ProfileScreen', () => {
  it('shows the title, the user’s name with an initial, and the farm', async () => {
    await render(<ProfileScreen />);
    expect(screen.getByRole('header', { name: 'Profile' })).toBeTruthy();
    expect(screen.getByText('Ann Lee')).toBeTruthy();
    expect(screen.getByText('A', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText('Sunny Acres')).toBeTruthy();
  });
  it('uses the email when there is no display name', async () => {
    mockProfile = { email: 'ann@example.com', display_name: null };
    await render(<ProfileScreen />);
    expect(screen.getByText('ann@example.com')).toBeTruthy();
    expect(screen.getByText('A', { includeHiddenElements: true })).toBeTruthy();
  });
  it('keeps a place for the upcoming streak', async () => {
    await render(<ProfileScreen />);
    expect(screen.getByRole('header', { name: 'Streak' })).toBeTruthy();
    expect(screen.getByText('Coming soon. Your streak will show here.')).toBeTruthy();
  });
  it('shows the saved location and disables Save until it changes', async () => {
    await render(<ProfileScreen />);
    expect(screen.getByLabelText('Farm location').props.value).toBe('94103');
    expect(save().props.accessibilityState.disabled).toBe(true);
  });
  it('saves a changed location', async () => {
    await render(<ProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), ' Portland, OR ');
    await fireEvent.press(save());
    expect(mockSetLocation).toHaveBeenCalledWith(' Portland, OR ');
    expect(await screen.findByText('Location saved.')).toBeTruthy();
  });
  it('can clear the location', async () => {
    await render(<ProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), '');
    await fireEvent.press(save());
    expect(mockSetLocation).toHaveBeenCalledWith('');
  });
  it('shows an error and keeps the text when saving fails', async () => {
    mockSetLocation.mockRejectedValue(new Error('farm_not_found'));
    await render(<ProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), '97201');
    await fireEvent.press(save());
    expect(await screen.findByText('Only the farm owner can change the location.')).toBeTruthy();
    expect(screen.getByLabelText('Farm location').props.value).toBe('97201');
  });
  it('rejects a location that is too long without calling the server', async () => {
    await render(<ProfileScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), 'x'.repeat(101));
    await fireEvent.press(save());
    expect(await screen.findByText(/100 characters or fewer/)).toBeTruthy();
    expect(mockSetLocation).not.toHaveBeenCalled();
  });
  it('has a sign out button', async () => {
    await render(<ProfileScreen />);
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });
  it('goes back from the back button', async () => {
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockBack).toHaveBeenCalled();
  });

  it('opens the privacy policy in the browser', async () => {
    await render(<ProfileScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Privacy policy' }));
    expect(mockOpenBrowser).toHaveBeenCalledWith('https://TODO-privacy-policy-url');
  });

  describe('delete account', () => {
    const confirm = async () => {
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
      await render(<ProfileScreen />);
      await fireEvent.press(screen.getByRole('button', { name: 'Delete account' }));
      return alert;
    };
    const buttons = (alert: jest.SpyInstance) =>
      alert.mock.calls[0][2] as { text: string; onPress?: () => void }[];

    it('asks for confirmation and deletes nothing before it', async () => {
      const alert = await confirm();
      expect(alert).toHaveBeenCalled();
      expect(mockDeleteAccount).not.toHaveBeenCalled();
    });
    it('does nothing when cancelled', async () => {
      const alert = await confirm();
      buttons(alert)
        .find((b) => b.text === 'Cancel')
        ?.onPress?.();
      expect(mockDeleteAccount).not.toHaveBeenCalled();
      expect(mockSignOut).not.toHaveBeenCalled();
    });
    it('deletes the account, then signs out', async () => {
      const alert = await confirm();
      buttons(alert)
        .find((b) => b.text === 'Delete')
        ?.onPress?.();
      await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
      expect(mockDeleteAccount).toHaveBeenCalled();
    });
    it('stays signed in and tells the user when deletion fails', async () => {
      mockDeleteAccount.mockRejectedValue(new Error('network'));
      const alert = await confirm();
      buttons(alert)
        .find((b) => b.text === 'Delete')
        ?.onPress?.();
      await waitFor(() => expect(alert).toHaveBeenCalledTimes(2));
      expect(alert.mock.calls[1][0]).toBe('Could not delete account');
      expect(mockSignOut).not.toHaveBeenCalled();
    });
  });
});
