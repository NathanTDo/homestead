import { describeWeatherCode } from '../../src/features/weather/conditions';

describe('describeWeatherCode', () => {
  it.each([
    [0, 'Clear'],
    [2, 'Partly cloudy'],
    [3, 'Overcast'],
    [45, 'Fog'],
    [53, 'Drizzle'],
    [63, 'Rain'],
    [81, 'Rain'],
    [73, 'Snow'],
    [86, 'Snow'],
    [95, 'Thunderstorm'],
    [999, 'Thunderstorm'],
  ])('maps code %i to %s', (code, label) => {
    expect(describeWeatherCode(code).label).toBe(label);
  });
});
describe('describeWeatherCode icons', () => {
  it('uses day and night icons for clear and partly cloudy skies', () => {
    expect(describeWeatherCode(0).icon).toBe('sunny-outline');
    expect(describeWeatherCode(0, { isDay: false }).icon).toBe('moon-outline');
    expect(describeWeatherCode(2, { isDay: false }).icon).toBe('cloudy-night-outline');
  });
  it('shows cloud for fog, rain cloud for rain and lightning cloud for thunder', () => {
    expect(describeWeatherCode(45).icon).toBe('cloud-outline');
    expect(describeWeatherCode(63).icon).toBe('rainy-outline');
    expect(describeWeatherCode(95).icon).toBe('thunderstorm-outline');
  });
  it('keeps the sun when there is no wind data', () => {
    expect(describeWeatherCode(0, { windMph: undefined }).icon).toBe('sunny-outline');
    expect(describeWeatherCode(0, { windMph: null as unknown as number }).icon).toBe(
      'sunny-outline',
    );
  });
  it('shows wind only in dry weather', () => {
    expect(describeWeatherCode(0, { windMph: 25 })).toEqual({
      label: 'Windy',
      icon: 'flag-outline',
    });
    expect(describeWeatherCode(63, { windMph: 25 }).icon).toBe('rainy-outline');
  });
});
