import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import ProfileScreen from '../../app/(tabs)/profile';
import { DailyTasks, GardenPreview } from '../../src/components/home';
import { WeatherCard } from '../../src/components/weather';
import { FloatingTabBar } from '../../src/components/navigation';
import { Text } from '../../src/components/Themed';
import { CalendarGrid, CalendarHeader } from '../../src/components/calendar';
import { buildMonthGrid } from '../../src/features/calendar/logic';
import { lightPalette } from '../../src/constants/Colors';
import { AppThemeProvider } from '../../src/theme';
import type { Plant } from '../../src/types';

jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn(), back: jest.fn() }) }));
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
}));

const plant = { id: 'k', name: 'Kale', slug: 'kale', image_url: null } as Plant;
const style = (element: { props: { style?: unknown } }) =>
  StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;

async function renderIn(ui: React.ReactElement) {
  await render(<AppThemeProvider>{ui}</AppThemeProvider>);
}

describe('light mode', () => {
  it('Themed text uses the dark text of the light look', async () => {
    await renderIn(<Text testID="t">hello</Text>);
    expect(style(await screen.findByTestId('t')).color).toBe(lightPalette.text);
  });

  it('makes the garden card green, with each plant on a cream tile', async () => {
    const ui = (
      <GardenPreview
        plants={[plant]}
        today="2026-03-10"
        onPressPlant={() => {}}
        onViewAll={() => {}}
      />
    );
    await renderIn(ui);
    const title = await screen.findByRole('header', { name: 'Your Garden' });
    expect(style(title).color).toBe(lightPalette.sectionBodyText);
    expect(style(title.parent!).backgroundColor).toBeUndefined();
    expect(style(title.parent!.parent!).backgroundColor).toBe('#163D2B');
    // The plant's tile is cream, with dark text on it.
    expect(style(screen.getByRole('button', { name: 'Kale' })).backgroundColor).toBe('#F3F5E9');
    expect(style(screen.getByText('Kale')).color).toBe(lightPalette.sectionItemText);
  });

  it('gives the daily tasks card the same green, with light text when empty', async () => {
    const ui = (
      <DailyTasks tasks={[]} today="2026-03-10" onPressTask={() => {}} onCompleteTask={() => {}} />
    );
    await renderIn(ui);
    const title = await screen.findByRole('header', { name: "You're all caught up!" });
    expect(style(title.parent!.parent!.parent!).backgroundColor).toBe('#163D2B');
    expect(style(title).color).toBe(lightPalette.sectionBodyText);
  });

  it('draws the weather box on the light panel', async () => {
    const farm = { latitude: null, longitude: null, location: null };
    await renderIn(<WeatherCard farm={farm} wateringTasks={null} onChangeLocation={() => {}} />);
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
    await renderIn(<FloatingTabBar {...props} />);
    expect(style(await screen.findByTestId('tab-bar')).backgroundColor).toBe(lightPalette.nav);
    expect(style(screen.getByRole('tab', { name: 'Home' })).backgroundColor).toBe(
      lightPalette.navSelected,
    );
  });
});

describe('settings', () => {
  it('has no dark mode switch', async () => {
    await renderIn(<ProfileScreen />);
    expect(await screen.findByRole('header', { name: 'Profile' })).toBeTruthy();
    expect(screen.queryByLabelText('Dark mode')).toBeNull();
    expect(screen.queryByText('Dark mode')).toBeNull();
  });
});

describe('calendar colors', () => {
  it('puts the calendar in a dark green frame with a cream inside in the light look', async () => {
    const weeks = buildMonthGrid({ year: 2026, month: 3 });
    await renderIn(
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
    const day = screen.getAllByText('11')[0];
    expect(style(day).color).toBe(lightPalette.calendarInsideText);
    expect(lightPalette.calendarInside).toBe('#F3F5E9');
  });
});
