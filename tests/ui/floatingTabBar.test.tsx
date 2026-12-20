import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { StyleSheet, Text } from 'react-native';
import { FloatingTabBar, useTabBarSpace } from '../../src/components/navigation';
import { lightPalette as palette } from '../../src/constants/Colors';

type Props = Parameters<typeof FloatingTabBar>[0];

const NAMES = ['index', 'calendar', 'plants', 'catalog'];
const TITLES: Record<string, string> = {
  index: 'Home',
  calendar: 'Calendar',
  plants: 'My Garden',
  catalog: 'Catalog',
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
  it('puts Home, Calendar, Plants and Catalog in one bar', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    const labels = within(screen.getByTestId('tab-bar'))
      .getAllByRole('tab')
      .map((tab) => tab.props.accessibilityLabel);
    expect(labels).toEqual(['Home', 'Calendar', 'My Garden', 'Catalog']);
    expect(screen.queryByTestId('tab-bar-separate')).toBeNull();
  });
  it('shows the tab name below each icon', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    for (const name of ['Home', 'Calendar', 'My Garden', 'Catalog']) {
      expect(within(screen.getByRole('tab', { name })).getByText(name)).toBeTruthy();
    }
  });
  it('has a button for each of the four tabs', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    expect(screen.getAllByRole('tab')).toHaveLength(4);
  });
  it('draws one bar in the navigation color across the full width of the screen', async () => {
    await render(<FloatingTabBar {...makeProps().props} />);
    const style = StyleSheet.flatten(screen.getByTestId('tab-bar').props.style);
    expect(style).toMatchObject({
      backgroundColor: palette.nav,
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
    });
    expect(style.borderRadius).toBeUndefined();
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

  it('goes to a tab when it is pressed', async () => {
    const { props, emitter, navigateToTab } = makeProps();
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'My Garden' }));
    expect(emitter.emit).toHaveBeenCalledWith({
      type: 'tabPress',
      target: 'plants-key',
      canPreventDefault: true,
    });
    expect(navigateToTab).toHaveBeenCalledWith('plants-key');
  });

  it('opens the catalog when its button is pressed', async () => {
    const { props, navigateToTab } = makeProps();
    await render(<FloatingTabBar {...props} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Catalog' }));
    expect(navigateToTab).toHaveBeenCalledWith('catalog-key');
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

  it('leaves room under the bar for the home indicator', async () => {
    await render(<FloatingTabBar {...makeProps({ bottom: 34 }).props} />);
    const style = StyleSheet.flatten(screen.getByTestId('tab-bar').props.style);
    expect(style.paddingBottom).toBe(34);
  });
});

describe('useTabBarSpace', () => {
  function Space() {
    return <Text testID="space">{useTabBarSpace()}</Text>;
  }
  it('leaves room for the bar, its gaps and some breathing space', async () => {
    // With no home indicator: 48 (buttons) + 6 (top padding) + 4 (minimum bottom gap) + 16 (breathing).
    await render(<Space />);
    expect(screen.getByTestId('space').props.children).toBe(74);
  });
});
