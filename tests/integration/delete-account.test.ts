import * as authRepository from '../../src/repositories/authRepository';
import {
  as,
  createAnonymousClient,
  createTestFarm,
  getPlant,
  insertTask,
  useTestData,
} from './helpers/testData';
import { getEnv } from './helpers/env';

// Needs `supabase functions serve` as well as the local database.
describe('delete-account', () => {
  const data = useTestData();
  const { admin } = data;

  async function seedUser(label: string) {
    const user = await data.createUser(label);
    const { farmId, crops } = await createTestFarm(user, ['kale']);
    const task = await insertTask(admin, crops[0].id, {
      type: 'watering',
      date: '2030-01-01',
      key: `${crops[0].id}:watering:2030-01-01`,
    });
    await admin.from('crop_notes').insert({ farm_crop_id: crops[0].id, body: 'note' });
    return { user, farmId, cropId: crops[0].id, taskId: task.id };
  }
  const count = async (table: string, column: string, value: string) =>
    (await admin.from(table).select('*', { count: 'exact', head: true }).eq(column, value)).count;

  it('removes the caller’s data and login, and leaves another user untouched', async () => {
    await getPlant(admin, 'kale');
    const a = await seedUser('del');
    const b = await seedUser('keep');

    as(a.user);
    await authRepository.deleteAccount();

    expect(await count('farms', 'id', a.farmId)).toBe(0);
    expect(await count('farm_members', 'user_id', a.user.id)).toBe(0);
    expect(await count('farm_crops', 'id', a.cropId)).toBe(0);
    expect(await count('growing_tasks', 'id', a.taskId)).toBe(0);
    expect(await count('crop_notes', 'farm_crop_id', a.cropId)).toBe(0);
    expect(await count('profiles', 'id', a.user.id)).toBe(0);
    const login = await createAnonymousClient().auth.signInWithPassword({
      email: a.user.email,
      password: a.user.password,
    });
    expect(login.error).not.toBeNull();

    expect(await count('farms', 'id', b.farmId)).toBe(1);
    expect(await count('farm_members', 'user_id', b.user.id)).toBe(1);
    expect(await count('farm_crops', 'id', b.cropId)).toBe(1);
    expect(await count('growing_tasks', 'id', b.taskId)).toBe(1);
    expect(await count('crop_notes', 'farm_crop_id', b.cropId)).toBe(1);
    expect(await count('profiles', 'id', b.user.id)).toBe(1);
  });

  it('ignores a user id in the request body and rejects missing or bad tokens', async () => {
    const victim = await seedUser('victim');
    const caller = await data.createUser('caller');
    const url = `${getEnv().url}/functions/v1/delete-account`;
    const anon = getEnv().anonKey;

    const noAuth = await fetch(url, { method: 'POST' });
    expect(noAuth.status).toBe(401);
    const bad = await fetch(url, {
      method: 'POST',
      headers: { Authorization: 'Bearer nope', apikey: anon },
    });
    expect(bad.status).toBe(401);

    const { data: session } = await caller.client.auth.getSession();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.session!.access_token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ user_id: victim.user.id }),
    });
    expect(res.status).toBe(200);
    expect(await count('profiles', 'id', victim.user.id)).toBe(1);
    expect(await count('profiles', 'id', caller.id)).toBe(0);
  });
});
