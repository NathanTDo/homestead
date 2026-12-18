import { fireEvent, render, screen } from '@testing-library/react-native';
import SettingsScreen from '../../app/(tabs)/(main)/settings';

const mockSetLocation = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: mockNavigate }) }));
let mockLocation: string | null = '94103';
jest.mock('../../src/features/auth', () => ({
  useAuth: () => ({
    profile: { email: 'a@b.c', display_name: 'Ann' },
    session: null,
    signOut: jest.fn(),
  }),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({
    farm: { name: 'Test Farm', location: mockLocation },
    setLocation: mockSetLocation,
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockLocation = '94103';
  mockSetLocation.mockResolvedValue(undefined);
});

const save = () => screen.getByRole('button', { name: 'Save location' });

describe('SettingsScreen', () => {
  it('shows the saved location and disables Save until it changes', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByRole('header', { name: 'Settings' })).toBeTruthy();
    expect(screen.getByLabelText('Farm location').props.value).toBe('94103');
    expect(save().props.accessibilityState.disabled).toBe(true);
  });
  it('saves a changed location', async () => {
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), ' Portland, OR ');
    await fireEvent.press(save());
    expect(mockSetLocation).toHaveBeenCalledWith(' Portland, OR ');
    expect(await screen.findByText('Location saved.')).toBeTruthy();
  });
  it('can clear the location', async () => {
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), '');
    await fireEvent.press(save());
    expect(mockSetLocation).toHaveBeenCalledWith('');
  });
  it('shows an error and keeps the text when saving fails', async () => {
    mockSetLocation.mockRejectedValue(new Error('farm_not_found'));
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), '97201');
    await fireEvent.press(save());
    expect(await screen.findByText('Only the farm owner can change the location.')).toBeTruthy();
    expect(screen.getByLabelText('Farm location').props.value).toBe('97201');
  });
  it('rejects a location that is too long without calling the server', async () => {
    await render(<SettingsScreen />);
    await fireEvent.changeText(screen.getByLabelText('Farm location'), 'x'.repeat(101));
    await fireEvent.press(save());
    expect(await screen.findByText(/100 characters or fewer/)).toBeTruthy();
    expect(mockSetLocation).not.toHaveBeenCalled();
  });
  it('shows the account details and signs out', async () => {
    await render(<SettingsScreen />);
    expect(screen.getByText('Ann')).toBeTruthy();
    expect(screen.getByText('a@b.c')).toBeTruthy();
    expect(screen.getByText('Test Farm')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy();
  });
  it('goes back to the home screen from the back button', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });
});
