import { cropOverview } from '../../src/features/crops/progress';
const t = (id: string, task_type: any, scheduled_date: string, done = false) => ({
  id,
  task_type,
  scheduled_date,
  completed_at: done ? 'x' : null,
});
describe('cropOverview', () => {
  const tasks = [
    t('1', 'planting', '2026-04-01', true),
    t('2', 'germination', '2026-04-08', true),
    t('3', 'maturity', '2026-04-15'),
    t('4', 'harvest_start', '2026-04-22'),
    t('5', 'watering', '2026-04-10', true),
    t('6', 'watering', '2026-04-16'),
    t('7', 'pest_inspection', '2026-04-17'),
    t('8', 'watering', '2026-04-05', true),
  ];
  it('works out growth, stages, care, harvest and upcoming tasks', () => {
    const o = cropOverview(tasks, '2026-04-12');
    expect(o.percentGrown).toBe(52); // 11 of 21 days
    expect(o.stages.map((s) => [s.label, s.reached])).toEqual([
      ['Seeded', true],
      ['Growing', true],
      ['Maturing', false],
      ['Ready', false],
    ]);
    expect(o.care).toEqual({ done: 2, total: 4, percent: 50 });
    expect(o.daysUntilHarvest).toBe(10);
    expect(o.upcoming.map((x) => x.id)).toEqual(['6', '7']);
  });
  it('caps at 100% and 0 days after the harvest opens, and copes with no tasks', () => {
    const o = cropOverview(tasks, '2026-05-01');
    expect([o.percentGrown, o.daysUntilHarvest]).toEqual([100, 0]);
    const empty = cropOverview([], '2026-04-12');
    expect([empty.percentGrown, empty.daysUntilHarvest, empty.care.percent]).toEqual([0, null, 0]);
  });
});
