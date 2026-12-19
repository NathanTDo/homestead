import { fireEvent, render, screen } from '@testing-library/react-native';
import ProfileScreen from '../../app/(tabs)/profile';

const mockSetLocation = jest.fn();
const mockBack = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ back: mockBack }) }));
let mockLocation: string | null = '94103';
let mockProfile: { email: string; display_name: string | null } | null = {
  email: 'ann@example.com',
  display_name: 'Ann Lee',
};
jest.mock('../../src/features/auth', () => ({
  useAuth: () => ({ profile: mockProfile, session: null, signOut: jest.fn() }),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({
    farm: { name: 'Sunny Acres', location: mockLocation },
    setLocation: mockSetLocation,
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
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
});
