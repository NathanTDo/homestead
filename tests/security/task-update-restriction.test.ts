import { as, createTestFarm, insertTask, useTestData } from '../integration/helpers/testData';

// A signed-in user may mark their own tasks done or undone, and change nothing else.
describe('task update restriction', () => {
  const data = useTestData();

  async function setup() {
    const user = await data.createUser('a');
    const farm = await createTestFarm(user, ['kale']);
    const task = await insertTask(data.admin, farm.crops[0].id, {
      type: 'watering',
      date: '2025-03-01',
      key: `${farm.crops[0].id}:w`,
      title: 'Water',
    });
    return { user, farm, task };
  }

  it.each([
    ['title', { title: 'Hacked' }],
    ['description', { description: 'Hacked' }],
    ['scheduled_date', { scheduled_date: '2030-01-01' }],
    ['task_type', { task_type: 'pruning' }],
    ['generation_key', { generation_key: 'x' }],
    ['completed_by', { completed_by: '00000000-0000-0000-0000-000000000000' }],
  ])('rejects a change to %s', async (_name, change) => {
    const { user, task } = await setup();
    as(user);
    const { error } = await user.client.from('growing_tasks').update(change).eq('id', task.id);
    expect(error).not.toBeNull();
    const { data: row } = await data.admin
      .from('growing_tasks')
      .select('*')
      .eq('id', task.id)
      .single();
    expect(row).toMatchObject({
      title: 'Water',
      scheduled_date: '2025-03-01',
      task_type: 'watering',
    });
  });

  it('rejects moving a task to another crop', async () => {
    const { user, task } = await setup();
    const other = await createTestFarm(await data.createUser('b'), ['peas']);
    as(user);
    const { error } = await user.client
      .from('growing_tasks')
      .update({ farm_crop_id: other.crops[0].id })
      .eq('id', task.id);
    expect(error).not.toBeNull();
  });

  it('still allows completing and undoing, and the service role can edit anything', async () => {
    const { user, task } = await setup();
    as(user);
    const done = await user.client
      .from('growing_tasks')
      .update({ completed_at: new Date().toISOString() })
      .eq('id', task.id)
      .select()
      .single();
    expect(done.error).toBeNull();
    expect(done.data?.completed_by).toBe(user.id);
    const undone = await user.client
      .from('growing_tasks')
      .update({ completed_at: null })
      .eq('id', task.id)
      .select()
      .single();
    expect(undone.error).toBeNull();
    expect(undone.data?.completed_at).toBeNull();
    const { error } = await data.admin
      .from('growing_tasks')
      .update({ title: 'Edited' })
      .eq('id', task.id);
    expect(error).toBeNull();
  });
});
