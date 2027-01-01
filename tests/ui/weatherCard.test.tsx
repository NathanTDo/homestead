import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { OFFLINE_MESSAGE } from '../../src/components/common';
import { WeatherCard } from '../../src/components/weather';
import * as guidelines from '../../src/repositories/wateringGuidelineRepository';
import * as forecastService from '../../src/services/weather/forecast';
import { forecast, FORECAST_NOW } from '../weather/fixtures';

jest.mock('../../src/services/weather/forecast', () => ({
  ...jest.requireActual('../../src/services/weather/forecast'),
  fetchFarmForecast: jest.fn(),
}));
jest.mock('../../src/services/weather/openMeteo', () => ({ geocodeLocation: jest.fn() }));
jest.mock('../../src/repositories/wateringGuidelineRepository', () => ({
  listGuidelines: jest.fn(),
}));

const fetchForecast = forecastService.fetchFarmForecast as jest.Mock;
const farm = { latitude: 38.58, longitude: -121.49, location: 'Sacramento, CA' };
const onChange = jest.fn();
const water = { plantId: 'kale', plantName: 'Kale', scheduledDate: '2026-12-03' };
// 0.5 in of rain at 80% chance in the next hours of today.
const RAINY = { hourly: [[1, 0.5, 80]] as [number, number, number][] };

const renderCard = (tasks: (typeof water)[] | null = [], f = farm) =>
  render(<WeatherCard farm={f} wateringTasks={tasks} onChangeLocation={onChange} />);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.clearAllMocks();
  jest.spyOn(Date, 'now').mockReturnValue(FORECAST_NOW);
  fetchForecast.mockResolvedValue(forecast());
  (guidelines.listGuidelines as jest.Mock).mockResolvedValue([]);
});

describe('WeatherCard', () => {
  it('shows a loading indicator while the forecast loads', async () => {
    // Its own point: a request that never ends would otherwise be shared with later tests.
    fetchForecast.mockReturnValue(new Promise(() => {}));
    await renderCard([], { latitude: 1, longitude: 1, location: 'Nowhere' });
    expect(screen.getByLabelText('Loading weather')).toBeTruthy();
  });

  it('shows the saved place and the weather', async () => {
    await renderCard();
    expect(await screen.findByText('Sacramento, CA')).toBeTruthy();
    expect(screen.getByText('61°')).toBeTruthy();
    expect(screen.getByText('H: 64° L: 40°')).toBeTruthy();
    expect(screen.getByText('No rain expected today or tomorrow.')).toBeTruthy();
    expect(screen.queryByText(/Offline/)).toBeNull();
  });

  it('lines the city up on the left with the rows below it', async () => {
    await renderCard();
    await screen.findByText('61°');
    const row = StyleSheet.flatten(
      screen.getByRole('button', { name: /Change farm location/ }).props.style,
    );
    expect(row.justifyContent).toBe('flex-start');
    expect(row.alignSelf).toBe('flex-start');
  });

  it('shows the rain chance and amount', async () => {
    const f = forecast();
    f.days[f.todayIndex] = { ...f.days[f.todayIndex], rainChancePct: 60, rainInches: 0.3 };
    fetchForecast.mockResolvedValue(f);
    await renderCard();
    expect(await screen.findByText('Rain today: 60% chance, 0.3 in.')).toBeTruthy();
  });

  it('notes a stale forecast when the network fails and a saved one is used', async () => {
    const saved = { fetchedAt: Date.now() - 2 * 3600 * 1000, forecast: forecast() };
    await AsyncStorage.setItem('homestead.weather.v1.38.58,-121.49', JSON.stringify(saved));
    fetchForecast.mockRejectedValue(new Error('Network request failed'));
    await renderCard();
    expect(await screen.findByText('Offline. Showing the forecast saved 2 h ago.')).toBeTruthy();
    expect(screen.getByText('61°')).toBeTruthy();
  });

  it('shows the farm day, not the cached one, for a forecast saved before midnight', async () => {
    // Saved 22:00 on 12-03 (today = 12-03, high 64). It is now 07:00 on 12-04 in the farm, offline.
    const saved = {
      fetchedAt: Date.parse('2026-12-04T06:00:00Z'),
      forecast: forecast({ currentTime: '2026-12-03T22:00' }),
    };
    await AsyncStorage.setItem('homestead.weather.v1.38.58,-121.49', JSON.stringify(saved));
    fetchForecast.mockRejectedValue(new Error('Network request failed'));
    (Date.now as jest.Mock).mockReturnValue(Date.parse('2026-12-04T15:00:00Z'));
    await renderCard();
    expect(await screen.findByText('H: 66° L: 40°')).toBeTruthy();
    expect(screen.queryByText('H: 64° L: 40°')).toBeNull();
  });
  it('says the saved weather is too old when it no longer covers today', async () => {
    const saved = { fetchedAt: Date.parse('2026-12-12T14:00:00Z'), forecast: forecast() };
    await AsyncStorage.setItem('homestead.weather.v1.38.58,-121.49', JSON.stringify(saved));
    fetchForecast.mockRejectedValue(new Error('Network request failed'));
    (Date.now as jest.Mock).mockReturnValue(Date.parse('2026-12-12T15:00:00Z'));
    await renderCard();
    expect(await screen.findByText('The saved weather is too old to show.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
    expect(screen.queryByText(/H: /)).toBeNull();
  });
  it('ignores a corrupt saved forecast and asks the network', async () => {
    const bad = { fetchedAt: FORECAST_NOW - 60_000, forecast: { days: [] } };
    await AsyncStorage.setItem('homestead.weather.v1.38.58,-121.49', JSON.stringify(bad));
    await renderCard();
    expect(await screen.findByText('61°')).toBeTruthy();
    expect(fetchForecast).toHaveBeenCalledTimes(1);
  });
  it('keeps its links at least 44 pt tall', async () => {
    const minHeight = (name: string | RegExp) =>
      StyleSheet.flatten(screen.getByRole('button', { name }).props.style).minHeight;
    await renderCard();
    await screen.findByText('61°');
    expect(minHeight(/Change farm location/)).toBeGreaterThanOrEqual(44);
  });

  it('keeps the retry link at least 44 pt tall', async () => {
    fetchForecast.mockRejectedValueOnce(new Error('Weather service returned 500'));
    await renderCard();
    await screen.findByText('Weather is unavailable right now.');
    const retry = screen.getByRole('button', { name: 'Try again' });
    expect(StyleSheet.flatten(retry.props.style).minHeight).toBeGreaterThanOrEqual(44);
  });

  it('shows the 7-day outlook from the farm day', async () => {
    await renderCard();
    await screen.findByText('61°');
    expect(screen.getByLabelText('2026-12-03 Overcast')).toBeTruthy();
    expect(screen.getByLabelText('2026-12-09 Overcast')).toBeTruthy();
    // The two past days are fetched for recent rain, not shown.
    expect(screen.queryByLabelText('2026-12-02 Overcast')).toBeNull();
  });
  it('keeps the set-location link at least 44 pt tall', async () => {
    await renderCard([], { latitude: null, longitude: null, location: null } as never);
    const link = screen.getByRole('button', { name: /Set your farm location/ });
    expect(StyleSheet.flatten(link.props.style).minHeight).toBeGreaterThanOrEqual(44);
  });
  it('shows a small unavailable note with a retry on failure', async () => {
    fetchForecast.mockRejectedValueOnce(new Error('Weather service returned 500'));
    await renderCard();
    expect(await screen.findByText('Weather is unavailable right now.')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('61°')).toBeTruthy();
  });

  it('says offline when there is no saved forecast either', async () => {
    fetchForecast.mockRejectedValue(new Error('Network request failed'));
    await renderCard();
    expect(await screen.findByText(OFFLINE_MESSAGE)).toBeTruthy();
  });

  it('prompts to set a location and opens the location screen', async () => {
    await renderCard([], { latitude: null, longitude: null, location: null } as never);
    await fireEvent.press(screen.getByRole('button', { name: /Set your farm location/ }));
    expect(onChange).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /Change farm location/ })).toBeNull();
    expect(fetchForecast).not.toHaveBeenCalled();
  });

  it('opens the location screen from Change', async () => {
    await renderCard();
    await fireEvent.press(await screen.findByRole('button', { name: /Change farm location/ }));
    expect(onChange).toHaveBeenCalled();
  });

  describe('watering advice', () => {
    it('suggests postponing, with its reason, worded as advice', async () => {
      fetchForecast.mockResolvedValue(forecast(RAINY));
      await renderCard([water]);
      expect(await screen.findByText('Consider postponing watering for Kale.')).toBeTruthy();
      expect(
        screen.getByText(/of rain is forecast in the next 24 hours \(80% chance\)/),
      ).toBeTruthy();
      expect(screen.getByText('Based on the forecast, not on your soil.')).toBeTruthy();
    });

    it('suggests extra attention in a hot dry spell', async () => {
      fetchForecast.mockResolvedValue(forecast({ highs: [80, 85, 95, 96, 90] }));
      await renderCard([water]);
      expect(await screen.findByText(/Consider checking on Kale more often/)).toBeTruthy();
    });

    it('keeps the schedule when nothing calls for a change', async () => {
      await renderCard([water]);
      expect(await screen.findByText('Keep your regular watering schedule.')).toBeTruthy();
      expect(screen.queryByText(/not on your soil/)).toBeNull();
    });

    it('keeps the schedule with a reason when no watering is due', async () => {
      fetchForecast.mockResolvedValue(forecast(RAINY));
      await renderCard([]);
      expect(await screen.findByText('Keep your regular watering schedule.')).toBeTruthy();
      expect(screen.getByText('No watering is scheduled for today or tomorrow.')).toBeTruthy();
    });

    it('shows no advice while the tasks are unknown', async () => {
      await renderCard(null);
      await screen.findByText('61°');
      expect(screen.queryByLabelText('Watering advice')).toBeNull();
    });
  });
});
