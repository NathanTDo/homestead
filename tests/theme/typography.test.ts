import { fontFamilyForWeight } from '../../src/theme';
import { isHarvestSoon } from '../../src/features/tasks/logic';

describe('fontFamilyForWeight', () => {
  it('maps weights to the three Inter families', () => {
    expect(fontFamilyForWeight(undefined)).toBe('Inter_400Regular');
    expect(fontFamilyForWeight('500')).toBe('Inter_600SemiBold');
    expect(fontFamilyForWeight('600')).toBe('Inter_600SemiBold');
    expect(fontFamilyForWeight('bold')).toBe('Inter_700Bold');
  });
});

describe('isHarvestSoon', () => {
  const p = (milestone: 'harvest_start' | 'harvest_end' | 'maturity', milestoneDate: string) =>
    ({ completed: 0, total: 0, percent: 0, milestone, milestoneDate, finished: false }) as const;
  it('is true within 7 days of the harvest window, or inside it', () => {
    expect(isHarvestSoon(p('harvest_start', '2025-03-12'), '2025-03-05')).toBe(true);
    expect(isHarvestSoon(p('harvest_start', '2025-03-13'), '2025-03-05')).toBe(false);
    expect(isHarvestSoon(p('harvest_end', '2025-04-01'), '2025-03-05')).toBe(true);
    expect(isHarvestSoon(p('maturity', '2025-03-06'), '2025-03-05')).toBe(false);
    expect(isHarvestSoon(undefined, '2025-03-05')).toBe(false);
  });
});
