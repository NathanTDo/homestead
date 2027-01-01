import { render } from '@testing-library/react-native';
import TabLayout from '../../app/(tabs)/_layout';
const mockScreens: { name: string; options?: Record<string, unknown> }[] = [];
jest.mock('../../src/features/farm', () => ({
  FarmProvider: ({ children }: { children: unknown }) => children,
}));
jest.mock('expo-router', () => {
  function Stack({ children }: { children: unknown }) {
    return children;
  }
  Stack.Screen = function Screen(props: { name: string; options?: Record<string, unknown> }) {
    mockScreens.push(props);
    return null;
  };
  return { Stack };
});
it('hides the back label of the season picker so it cannot show the plant route name', async () => {
  await render(<TabLayout />);
  const picker = mockScreens.find((s) => s.name === 'plant/[slug]/select-template');
  expect(picker?.options).toMatchObject({
    headerShown: true,
    headerBackButtonDisplayMode: 'minimal',
  });
});
