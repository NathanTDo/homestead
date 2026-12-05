import { calculateProgress, groupProgressByPlant } from '../../src/features/tasks/logic';

const done = '2099-01-01T00:00:00Z';
const t = (
  task_type: string,
  scheduled_date: string,
  completed_at: string | null = null,
  plant_id = 'kale',
) => ({ task_type, scheduled_date, completed_at, plant_id }) as never;

// Stage 1: planting (Jan 1) to germination (Jan 10). Stage 2: to maturity (Jan 20).
const plan = (a: string | null = null, b: string | null = null) => [
  t('planting', '2099-01-01'),
  t('watering', '2099-01-03', a),
  t('watering', '2099-01-05', b),
  t('fertilizing', '2099-01-10'),
  t('germination', '2099-01-10'),
  t('watering', '2099-01-12'),
  t('pruning', '2099-01-15', done),
  t('maturity', '2099-01-20'),
];

describe('calculateProgress', () => {
  it('has no figures for a plant without milestones or tasks', () => {
    expect(calculateProgress([], '2099-01-02')).toMatchObject({
      total: 0,
      percent: 0,
      milestone: null,
      finished: false,
    });
  });

  it('counts the care tasks between the last milestone passed and the next one', () => {
    // Today is Jan 2: stage is after planting, up to and including germination day.
    expect(calculateProgress(plan(done), '2099-01-02')).toMatchObject({
      completed: 1,
      total: 3,
      percent: 33,
      milestone: 'germination',
    });
  });

  it('is 100 when every task of the stage is done, and drops when one is unchecked', () => {
    expect(calculateProgress(plan(done, done), '2099-01-02').percent).toBe(67);
    const all = plan(done, done).map((x: never) =>
      (x as { task_type: string }).task_type === 'fertilizing'
        ? { ...(x as object), completed_at: done }
        : x,
    );
    expect(calculateProgress(all as never, '2099-01-02').percent).toBe(100);
    expect(calculateProgress(plan(done, null), '2099-01-02').percent).toBe(33);
  });

  it('keeps the milestone day in the stage it ends', () => {
    expect(calculateProgress(plan(), '2099-01-10')).toMatchObject({
      total: 3,
      milestone: 'germination',
    });
  });

  it('resets to 0% the day after a milestone, for the stage up to the next one', () => {
    const fresh = plan(done, done).map((x: never) =>
      (x as { task_type: string }).task_type === 'pruning'
        ? { ...(x as object), completed_at: null }
        : x,
    );
    // Jan 10: the first stage is still on, with its tasks done.
    expect(calculateProgress(fresh as never, '2099-01-10').milestone).toBe('germination');
    // Jan 11: germination is behind. The bar starts again for the stage up to maturity.
    expect(calculateProgress(fresh as never, '2099-01-11')).toMatchObject({
      completed: 0,
      total: 2,
      percent: 0,
      milestone: 'maturity',
    });
  });

  it('counts only the stage, not tasks before it or after the next milestone', () => {
    const tasks = [...plan(), t('watering', '2099-01-25'), t('watering', '2098-12-01')];
    expect(calculateProgress(tasks, '2099-01-11').total).toBe(2);
  });

  it('is finished when all milestones have passed', () => {
    expect(calculateProgress(plan(), '2099-02-01')).toMatchObject({
      finished: true,
      percent: 100,
      milestone: null,
    });
  });

  it('shows an empty stage as 0 of 0 without dividing', () => {
    const tasks = [t('planting', '2099-01-01'), t('germination', '2099-01-10')];
    expect(calculateProgress(tasks, '2099-01-02')).toMatchObject({
      total: 0,
      percent: 0,
      milestone: 'germination',
    });
  });

  it('changes when a task is added or deleted', () => {
    const tasks = plan(done);
    expect(calculateProgress([...tasks, t('watering', '2099-01-04')], '2099-01-02').total).toBe(4);
    expect(
      calculateProgress(
        tasks.filter(
          (x: never) => (x as { scheduled_date: string }).scheduled_date !== '2099-01-05',
        ),
        '2099-01-02',
      ),
    ).toMatchObject({ total: 2, percent: 50 });
  });
});

describe('groupProgressByPlant', () => {
  it('works out each plant separately', () => {
    const peas = plan().map((x: never) => ({ ...(x as object), plant_id: 'peas' }));
    const result = groupProgressByPlant([...plan(done), ...(peas as never[])], '2099-01-02');
    expect(result.get('kale')?.completed).toBe(1);
    expect(result.get('peas')?.completed).toBe(0);
  });

  it('leaves out plants without tasks', () => {
    expect(groupProgressByPlant([], '2099-01-02').size).toBe(0);
  });
});
