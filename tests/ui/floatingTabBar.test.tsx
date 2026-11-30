import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { FloatingTabBar, useTabBarSpace } from '../../src/components/navigation';
import { lightPalette as palette } from '../../src/constants/Colors';

type Props = Parameters<typeof FloatingTabBar>[0];

// The navigator also holds a settings screen, which has no button in the bar.
const NAMES = ['index', 'calendar', 'plants', 'profile', 'settings'];
const TITLES: Record<string, string> = {
  index: 'Home',
  calendar: 'Calendar',
  plants: 'Plants',
  profile: 'Profile',
  settings: 'Settings',
};

function makeProps(
  overrides: { index?: number; badge?: string; prevented?: boolean; bottom?: number } = {},
) {
  const { index = 0, badge, prevented = false, bottom = 0 } = overrides;
  const routes = NAMES.map((name) => ({ key: `${name}-key`, name }));
  const descriptors = Object.fromEntries(
    routes.map((route) => [
      route.key,
      {
        options: {
          title: TITLES[route.name],
          tabBarIcon: ({ color, focused }: { color: string; focused: boolean }) => (
            <Text testID={`icon-${route.name}`} style={{ color }}>
              {focused ? 'on' : 'off'}
            </Text>
          ),
          tabBarBadge: route.name === 'plants' ? badge : undefined,
        },
      },
    ]),
  );
  const emitter = { emit: jest.fn(() => ({ defaultPrevented: prevented })) };
  const navigateToTab = jest.fn();
  const props = {
    state: { index, routes },
    descriptors,
    emitter,
    navigateToTab,
    insets: { top: 0, bottom, left: 0, right: 0 },
  } as unknown as Props;
  return { props, emitter, navigateToTab };
}

describe('FloatingTabBar', () => {
  it('puts Home, Calendar and Plants in one bar and Profile in its own round bar', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    const labels = (id: string) =>
      within(screen.getByTestId(id))
        .getAllByRole('tab')
        .map((tab) => tab.props.accessibilityLabel);
    expect(labels('tab-bar')).toEqual(['Home', 'Calendar', 'Plants']);
    expect(labels('tab-bar-separate')).toEqual(['Profile']);
  });

  it('has no button for Settings', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    expect(screen.queryByRole('tab', { name: 'Settings' })).toBeNull();
    expect(screen.getAllByRole('tab')).toHaveLength(4);
  });

  it('draws both bars in the navigation color with round ends', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    for (const id of ['tab-bar', 'tab-bar-separate']) {
      const style = StyleSheet.flatten(screen.getByTestId(id).props.style);
      expect(style.backgroundColor).toBe(palette.nav);
      expect(style.borderRadius).toBe(style.height / 2);
    }
  });

  it('makes the profile bar a circle with the same height as the main bar', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    const main = StyleSheet.flatten(screen.getByTestId('tab-bar').props.style);
    const round = StyleSheet.flatten(screen.getByTestId('tab-bar-separate').props.style);
    expect(round.width).toBe(round.height);
    expect(round.height).toBe(main.height);
  });

  it('keeps the main bar as wide as its buttons, with both bars in the middle of the screen', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    const container = StyleSheet.flatten(screen.getByTestId('tab-bar').parent!.props.style);
    expect(container.justifyContent).toBe('center');
    expect(container.gap).toBe(12);
    const bar = StyleSheet.flatten(screen.getByTestId('tab-bar').props.style);
    // No flex growth and no fixed width: the bar fits its three 56 px buttons.
    expect(bar.flex).toBeUndefined();
    expect(bar.width).toBeUndefined();
    expect(bar.paddingHorizontal).toBe(10);
    expect(bar.gap).toBe(10);
  });

  it('marks the current tab as selected and gives it the cream circle and dark icon', async () => {
    await render(<FloatingTabBar {...makeProps({ index: 1 }).props} />);
    const calendar = screen.getByRole('tab', { name: 'Calendar' });
    expect(calendar.props.accessibilityState).toEqual({ selected: true });
    expect(StyleSheet.flatten(calendar.props.style).backgroundColor).toBe(palette.navSelected);
    expect(screen.getByTestId('icon-calendar').props.style.color).toBe(palette.navSelectedIcon);
    const home = screen.getByRole('tab', { name: 'Home' });
    expect(home.props.accessibilityState).toEqual({ selected: false });
    expect(StyleSheet.flatten(home.props.style).backgroundColor).toBeUndefined();
    expect(screen.getByTestId('icon-index').props.style.color).toBe(palette.navIcon);
  });

  it('can select the profile button too', async () => {
    await render(<FloatingTabBar {...makeProps({ index: 3 }).props} />);
    expect(screen.getByRole('tab', { name: 'Profile' }).props.accessibilityState).toEqual({
      selected: true,
    });
    expect(screen.getByRole('tab', { name: 'Home' }).props.accessibilityState).toEqual({
      selected: false,
    });
  });

  it('shows no tab as selected while the settings screen is open', async () => {
    await render(<FloatingTabBar {...makeProps({ index: 4 }).props} />);
    for (const tab of screen.getAllByRole('tab')) {
      expect(tab.props.accessibilityState).toEqual({ selected: false });
    }
  });

  it('goes to a tab when it is pressed', async () => {
    const { props, emitter, navigateToTab } = makeProps();
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Plants' }));
    expect(emitter.emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'plants-key',
      canPreventDefault: true,
    });
    expect(navigateToTab).toHaveBeenCalledWith('plants-key');
  });

  it('opens the profile when its button is pressed', async () => {
    const { props, navigateToTab } = makeProps();
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Profile' }));
    expect(navigateToTab).toHaveBeenCalledWith('profile-key');
  });

  it('goes back to Home from the settings screen', async () => {
    const { props, navigateToTab } = makeProps({ index: 4 });
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    expect(navigateToTab).toHaveBeenCalledWith('index-key');
  });

  it('does not navigate when the current tab is pressed', async () => {
    const { props, emitter, navigateToTab } = makeProps({ index: 0 });
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Home' }));
    expect(emitter.emit).toHaveBeenCalled();
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('does not navigate when a listener prevents the press', async () => {
    const { props, navigateToTab } = makeProps({ prevented: true });
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Calendar' }));
    expect(navigateToTab).not.toHaveBeenCalled();
  });

  it('emits a long press event', async () => {
    const { props, emitter } = makeProps();
    await render(<FloatingTabBar {...props} />);
    await fireEvent(screen.getByRole('tab', { name: 'Calendar' }), 'longPress');
    expect(emitter.emit).toHaveBeenCalledWith({ type: 'tabLongPress', target: 'calendar-key' });
  });

  it('shows the Plants count badge', async () => {
    await render(<FloatingTabBar {...makeProps({ badge: '2/5' }).props} />);
    expect(screen.getByText('2/5')).toBeTruthy();
    expect(screen.getAllByText('2/5')).toHaveLength(1);
  });

  it('leaves room under the bars for the home indicator', async () => {
    await render(<FloatingTabBar {...makeProps({ bottom: 34 }).props} />);
    const style = (id: string) => StyleSheet.flatten(screen.getByTestId(id).parent!.props.style);
    expect(style('tab-bar').paddingBottom).toBe(34);
  });

  it('floats over the screen with nothing behind the bars', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    const container = screen.getByTestId('tab-bar').parent!;
    const style = StyleSheet.flatten(container.props.style);
    expect(style).toMatchObject({ position: 'absolute', left: 0, right: 0, bottom: 0 });
    expect(style.backgroundColor).toBe('transparent');
    // Touches in the gaps around the bar pass through to the screen.
    expect(container.props.pointerEvents).toBe('box-none');
  });
});

describe('useTabBarSpace', () => {
  function Space() {
    return <Text testID="space">{useTabBarSpace()}</Text>;
  }
  it('leaves room for the bar, its gaps and some breathing space', async () => {
    // With no home indicator: 72 (bar) + 8 (top gap) + 24 (minimum bottom gap) + 16 (breathing).
    await render(<Space />);
    expect(screen.getByTestId('space').props.children).toBe(120);
  });
});
