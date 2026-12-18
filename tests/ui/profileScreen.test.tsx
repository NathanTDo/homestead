import { render, screen } from '@testing-library/react-native';
import ProfileScreen from '../../app/(tabs)/(main)/profile';

let mockProfile: { email: string; display_name: string | null } | null = {
  email: 'ann@example.com',
  display_name: 'Ann Lee',
};
jest.mock('../../src/features/auth', () => ({
  useAuth: () => ({ profile: mockProfile, session: null }),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { name: 'Sunny Acres' } }),
}));

beforeEach(() => {
  mockProfile = { email: 'ann@example.com', display_name: 'Ann Lee' };
});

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
  it('has no settings controls: those live on the settings screen', async () => {
    await render(<ProfileScreen />);
    expect(screen.queryByText('Sign out')).toBeNull();
    expect(screen.queryByLabelText('Farm location')).toBeNull();
  });
});
