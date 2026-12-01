import { fireEvent, render, screen } from '@testing-library/react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { StyleSheet } from 'react-native';
import SettingsScreen from '../../app/(tabs)/settings';
import { PlantOverview, TaskOverview } from '../../src/components/home';
import { WeatherWidget } from '../../src/components/weather';
import { FloatingTabBar } from '../../src/components/navigation';
import { Text } from '../../src/components/Themed';
import { CalendarGrid, CalendarHeader } from '../../src/components/calendar';
import { buildMonthGrid } from '../../src/features/calendar/logic';
import { darkPalette, lightPalette } from '../../src/constants/Colors';
import { AppThemeProvider, THEME_STORAGE_KEY } from '../../src/theme';
import type { Plant } from '../../src/types';

jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn() }) }));
jest.mock('../../src/features/auth', () => ({
  useAuth: () => ({
    profile: { email: 'a@b.c', display_name: 'Ann' },
    session: null,
    signOut: jest.fn(),
  }),
}));
jest.mock('../../src/features/farm', () => ({
  useFarm: () => ({ farm: { name: 'Test Farm', location: null }, setLocation: jest.fn() }),
}));
jest.mock('../../src/repositories/taskRepository', () => ({ getUpcomingTasks: jest.fn() }));
jest.mock('../../src/services/weather/openMeteo', () => ({
  geocodeLocation: jest.fn(() => new Promise(() => {})),
  fetchCurrentWeather: jest.fn(),
}));

const plant = { id: 'k', name: 'Kale', slug: 'kale', image_url: null } as Plant;
const style = (element: { props: { style?: unknown } }) =>
  StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;

async function renderIn(mode: 'dark' | 'light', ui: React.ReactElement) {
  await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
  await render(<AppThemeProvider>{ui}</AppThemeProvider>);
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('light mode', () => {
  it('Themed text uses the dark text of the light look, and light text in dark', async () => {
    await renderIn('light', <Text testID="t">hello</Text>);
    expect(style(await screen.findByTestId('t')).color).toBe(lightPalette.text);
  });

  it('Themed text is light in dark mode', async () => {
    await renderIn('dark', <Text testID="t">hello</Text>);
    expect(style(await screen.findByTestId('t')).color).toBe(darkPalette.text);
  });

  it('splits a home section into a green label over a cream body', async () => {
    const ui = <PlantOverview plants={[plant]} onPressPlant={() => {}} onViewAll={() => {}} />;
    await renderIn('light', ui);
    const title = await screen.findByRole('header', { name: 'Your Plants' });
    expect(style(title).color).toBe(lightPalette.sectionLabelText);
    // Like the calendar: a dark green frame with the title, around a rounded cream body.
    const frame = style(screen.getByTestId('Your Plants-label').parent!);
    expect(frame).toMatchObject({ backgroundColor: '#163D2B', padding: 8, borderRadius: 24 });
    expect(style(screen.getByTestId('Your Plants-body'))).toMatchObject({
      backgroundColor: '#F3F5E9',
      borderRadius: 20,
    });
    // The link on the label stays light, and the plant name in the body is dark.
    expect(style(screen.getByText('View all')).color).toBe(lightPalette.sectionLabelText);
    expect(style(screen.getByText('Kale')).color).toBe(lightPalette.sectionBodyText);
  });

  it('gives the Upcoming Tasks section the same label and body', async () => {
    const ui = (
      <TaskOverview tasks={[]} today="2026-03-10" onPressTask={() => {}} onSeeCalendar={() => {}} />
    );
    await renderIn('light', ui);
    await screen.findByRole('header', { name: 'Upcoming Tasks' });
    expect(style(screen.getByTestId('Upcoming Tasks-label').parent!).backgroundColor).toBe(
      '#163D2B',
    );
    expect(style(screen.getByTestId('Upcoming Tasks-body')).backgroundColor).toBe('#F3F5E9');
    expect(style(screen.getByText('No upcoming tasks')).color).toBe(lightPalette.sectionBodyText);
  });

  it('keeps one cream card in dark mode', async () => {
    const ui = <PlantOverview plants={[plant]} onPressPlant={() => {}} onViewAll={() => {}} />;
    await renderIn('dark', ui);
    await screen.findByRole('header', { name: 'Your Plants' });
    expect(style(screen.getByTestId('Your Plants-label').parent!).backgroundColor).toBe(
      darkPalette.card,
    );
    expect(style(screen.getByTestId('Your Plants-body')).backgroundColor).toBe(darkPalette.card);
  });

  it('gives panels the light panel color, so their normal text stays readable', async () => {
    await renderIn('light', <WeatherWidget location={null} />);
    const box = await screen.findByLabelText('Weather');
    expect(style(box).backgroundColor).toBe(lightPalette.panel);
  });

  it('draws the floating bars in the navigation green, with a cream circle for the selected tab', async () => {
    const routes = [{ key: 'index-key', name: 'index' }];
    const props = {
      state: { index: 0, routes },
      descriptors: { 'index-key': { options: { title: 'Home' } } },
      emitter: { emit: jest.fn(() => ({ defaultPrevented: false })) },
      navigateToTab: jest.fn(),
      insets: { top: 0, bottom: 0, left: 0, right: 0 },
    } as unknown as Parameters<typeof FloatingTabBar>[0];
    await renderIn('light', <FloatingTabBar {...props} />);
    expect(style(await screen.findByTestId('tab-bar')).backgroundColor).toBe(lightPalette.nav);
    expect(style(screen.getByRole('tab', { name: 'Home' })).backgroundColor).toBe(
      lightPalette.navSelected,
    );
  });
});

describe('dark mode setting', () => {
  it('is off by default, and turning it on switches to the dark look and saves the choice', async () => {
    await render(
      <AppThemeProvider>
        <SettingsScreen />
      </AppThemeProvider>,
    );
    const toggle = await screen.findByLabelText('Dark mode');
    expect(toggle.props.value).toBe(false);
    expect(style(screen.getByRole('header', { name: 'Settings' })).color).toBe(lightPalette.text);
    await fireEvent(toggle, 'valueChange', true);
    expect(screen.getByLabelText('Dark mode').props.value).toBe(true);
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    // The screen's own colors changed with it.
    expect(style(screen.getByRole('header', { name: 'Settings' })).color).toBe(darkPalette.text);
  });

  it('shows the switch on when dark mode was saved, and can turn it off again', async () => {
    await renderIn('dark', <SettingsScreen />);
    const toggle = await screen.findByLabelText('Dark mode');
    expect(toggle.props.value).toBe(true);
    await fireEvent(toggle, 'valueChange', false);
    expect(await AsyncStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(style(screen.getByRole('header', { name: 'Settings' })).color).toBe(lightPalette.text);
  });
});

describe('calendar colors', () => {
  it('puts the calendar in a dark green frame with a cream inside in the light look', async () => {
    const weeks = buildMonthGrid({ year: 2026, month: 3 });
    await renderIn(
      'light',
      <>
        <CalendarHeader label="March 2026" onPrevious={() => {}} onNext={() => {}} />
        <CalendarGrid
          weeks={weeks}
          tasksByDate={new Map()}
          today="2026-03-10"
          onSelectDate={() => {}}
        />
      </>,
    );
    expect(style(await screen.findByRole('header', { name: 'March 2026' })).color).toBe(
      lightPalette.calendarFrameText,
    );
    const day = screen.getByText('11');
    expect(style(day).color).toBe(lightPalette.calendarInsideText);
    expect(lightPalette.calendarInside).toBe('#F3F5E9');
  });
});
