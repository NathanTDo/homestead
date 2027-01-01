import type { WeeklyStreak } from '../../src/types';
import * as taskRepository from '../../src/repositories/taskRepository';
import * as streakRepository from '../../src/repositories/streakRepository';
import { anonymous, as, createTestFarm, insertTask, useTestData } from './helpers/testData';

// The streak is worked out from completed tasks. Every check here fixes the clock by passing
// `p_now` to the internal function, so nothing depends on today's date.
// Calendar used below: Monday 2025-03-03 to Sunday 2025-03-09, then 03-10 to 03-16.
describe('weekly streak', () => {
  const data = useTestData();
  const { admin } = data;
  let keyCounter = 0;

  /** A user who signed up on `joined` (default: long before the weeks tested) with a farm. */
  async function setup(options: { joined?: string; timezone?: string } = {}) {
    const user = as(await data.createUser('streak'));
    const { crops } = await createTestFarm(user, ['kale']);
    await admin
      .from('profiles')
      .update({
        created_at: options.joined ?? '2025-01-01T00:00:00Z',
        timezone: options.timezone ?? 'UTC',
      })
      .eq('id', user.id);
    return { user, cropId: crops[0].id };
  }

  /** Completes a new task of the given type at an exact instant, as the user. */
  async function complete(
    ctx: { user: { id: string }; cropId: string },
    at: string,
    type = 'watering',
  ) {
    const task = await insertTask(admin, ctx.cropId, {
      type,
      date: '2025-03-01',
      key: `${ctx.cropId}:${type}:${++keyCounter}`,
    });
    const { error } = await admin
      .from('growing_tasks')
      .update({ completed_at: at, completed_by: ctx.user.id })
      .eq('id', task.id);
    if (error) throw error;
    return task.id;
  }

  async function streakAt(userId: string, now: string): Promise<WeeklyStreak> {
    const { data: result, error } = await admin.rpc('weekly_streak_for', {
      p_user: userId,
      p_now: now,
    });
    if (error) throw error;
    return result as WeeklyStreak;
  }

  // Four active days in the week starting on `monday` (Mon to Thu, at noon UTC).
  async function successfulWeek(ctx: Parameters<typeof complete>[0], monday: string, days = 4) {
    for (let i = 0; i < days; i++) {
      const day = String(Number(monday.slice(8)) + i).padStart(2, '0');
      await complete(ctx, `${monday.slice(0, 8)}${day}T12:00:00Z`);
    }
  }

  it('counts one completed task as one active day', async () => {
    const ctx = await setup();
    await complete(ctx, '2025-03-04T12:00:00Z');
    const s = await streakAt(ctx.user.id, '2025-03-05T12:00:00Z');
    expect(s.active_dates).toEqual(['2025-03-04']);
    expect(s).toMatchObject({ target: 4, week_start: '2025-03-03', today: '2025-03-05' });
  });

  it('counts several tasks on one day as one active day', async () => {
    const ctx = await setup();
    await complete(ctx, '2025-03-04T08:00:00Z', 'watering');
    await complete(ctx, '2025-03-04T09:00:00Z', 'pruning');
    await complete(ctx, '2025-03-04T20:00:00Z', 'planting');
    expect((await streakAt(ctx.user.id, '2025-03-05T12:00:00Z')).active_dates).toHaveLength(1);
  });

  it('ignores task types the user does not do themselves', async () => {
    const ctx = await setup();
    await complete(ctx, '2025-03-04T08:00:00Z', 'germination');
    expect((await streakAt(ctx.user.id, '2025-03-05T12:00:00Z')).active_dates).toEqual([]);
  });

  it('succeeds with four distinct days and fails with three', async () => {
    const four = await setup();
    await successfulWeek(four, '2025-03-03', 4);
    expect((await streakAt(four.user.id, '2025-03-09T20:00:00Z')).current_streak).toBe(1);
    const three = await setup();
    await successfulWeek(three, '2025-03-03', 3);
    expect((await streakAt(three.user.id, '2025-03-09T20:00:00Z')).current_streak).toBe(0);
  });

  it('does not reset the streak while the current week is still short', async () => {
    const ctx = await setup();
    await successfulWeek(ctx, '2025-03-03');
    await complete(ctx, '2025-03-11T12:00:00Z'); // 1 of 4 in the next week
    const s = await streakAt(ctx.user.id, '2025-03-13T12:00:00Z'); // Thursday
    expect(s.current_streak).toBe(1);
    expect(s.active_dates).toEqual(['2025-03-11']);
  });

  it('counts a successful week once, however often it is read, and adds consecutive weeks', async () => {
    const ctx = await setup();
    await successfulWeek(ctx, '2025-03-03', 4);
    await successfulWeek(ctx, '2025-03-10', 5);
    const now = '2025-03-16T20:00:00Z';
    expect((await streakAt(ctx.user.id, now)).current_streak).toBe(2);
    expect((await streakAt(ctx.user.id, now)).current_streak).toBe(2);
  });

  it('breaks a short week only once it has ended, and keeps the history', async () => {
    const ctx = await setup();
    await successfulWeek(ctx, '2025-03-03');
    await successfulWeek(ctx, '2025-03-10', 3);
    // Sunday evening: the week has not ended, so the earlier streak stands.
    expect((await streakAt(ctx.user.id, '2025-03-16T22:00:00Z')).current_streak).toBe(1);
    // Monday morning: it has ended short.
    const after = await streakAt(ctx.user.id, '2025-03-17T00:30:00Z');
    expect(after).toMatchObject({ current_streak: 0, longest_streak: 1 });
    const { count } = await admin
      .from('growing_tasks')
      .select('id', { count: 'exact', head: true })
      .eq('completed_by', ctx.user.id)
      .not('completed_at', 'is', null);
    expect(count).toBe(7);
    // A new run starts afterwards.
    await successfulWeek(ctx, '2025-03-17');
    expect(await streakAt(ctx.user.id, '2025-03-23T20:00:00Z')).toMatchObject({
      current_streak: 1,
      longest_streak: 1,
    });
  });

  it('evaluates skipped weeks without the app being opened', async () => {
    const ctx = await setup();
    await successfulWeek(ctx, '2025-03-03');
    expect((await streakAt(ctx.user.id, '2025-03-14T12:00:00Z')).current_streak).toBe(1);
    // Three weekly boundaries later, with no activity in between.
    expect(await streakAt(ctx.user.id, '2025-03-31T12:00:00Z')).toMatchObject({
      current_streak: 0,
      longest_streak: 1,
      active_dates: [],
    });
  });

  it('updates the activity when a completion is reverted', async () => {
    const ctx = await setup();
    await successfulWeek(ctx, '2025-03-03');
    const sameDay = await complete(ctx, '2025-03-03T18:00:00Z', 'pruning');
    const { data: rows } = await admin
      .from('growing_tasks')
      .select('id, completed_local_date')
      .eq('completed_by', ctx.user.id);
    const now = '2025-03-09T20:00:00Z';
    expect((await streakAt(ctx.user.id, now)).current_streak).toBe(1);

    as(ctx.user);
    // Reverting one of two tasks on the same day keeps that day active.
    await taskRepository.uncompleteTask(sameDay);
    expect((await streakAt(ctx.user.id, now)).active_dates).toHaveLength(4);
    // Reverting the only task of a day removes the day and the successful week.
    const onlyTask = rows!.find((r) => r.completed_local_date === '2025-03-04')!;
    await taskRepository.uncompleteTask(onlyTask.id);
    expect(await streakAt(ctx.user.id, now)).toMatchObject({ current_streak: 0 });
  });

  it('keeps the first completion when the same request is sent twice', async () => {
    const ctx = await setup();
    const task = await insertTask(admin, ctx.cropId, {
      type: 'watering',
      date: '2025-03-01',
      key: `${ctx.cropId}:watering:dup`,
    });
    as(ctx.user);
    const first = await taskRepository.completeTask(task.id);
    await new Promise((resolve) => setTimeout(resolve, 20));
    const second = await taskRepository.completeTask(task.id);
    expect(second.completed_at).toBe(first.completed_at);
    const { data: s } = await ctx.user.client.rpc('get_weekly_streak');
    expect((s as WeeklyStreak).active_dates).toHaveLength(1);
  });

  it('uses the user zone for the day, across the daylight saving change', async () => {
    const ctx = await setup({ timezone: 'America/New_York' });
    // US clocks moved forward at 2 am on Sunday 2025-03-09.
    const sunday = await complete(ctx, '2025-03-10T03:30:00Z'); // 23:30 Sunday local
    const monday = await complete(ctx, '2025-03-10T04:30:00Z'); // 00:30 Monday local
    const { data: rows } = await admin
      .from('growing_tasks')
      .select('id, completed_local_date')
      .in('id', [sunday, monday]);
    const dates = Object.fromEntries(rows!.map((r) => [r.id, r.completed_local_date]));
    expect(dates).toEqual({ [sunday]: '2025-03-09', [monday]: '2025-03-10' });
    const s = await streakAt(ctx.user.id, '2025-03-10T05:00:00Z');
    expect(s).toMatchObject({ today: '2025-03-10', week_start: '2025-03-10' });
    expect(s.active_dates).toEqual(['2025-03-10']);
  });

  it('applies a time zone change to later completions only', async () => {
    const ctx = await setup({ timezone: 'America/New_York' });
    const before = await complete(ctx, '2025-03-04T03:30:00Z'); // Mar 3, 22:30 local
    await admin.from('profiles').update({ timezone: 'Asia/Tokyo' }).eq('id', ctx.user.id);
    const after = await complete(ctx, '2025-03-04T03:30:00Z'); // Mar 4, 12:30 local
    const { data: rows } = await admin
      .from('growing_tasks')
      .select('id, completed_local_date, completed_at')
      .in('id', [before, after]);
    const byId = Object.fromEntries(rows!.map((r) => [r.id, r]));
    expect(byId[before].completed_local_date).toBe('2025-03-03');
    expect(byId[after].completed_local_date).toBe('2025-03-04');
    expect(new Date(byId[before].completed_at).toISOString()).toBe('2025-03-04T03:30:00.000Z');
  });

  it('rejects an unknown time zone', async () => {
    const ctx = await setup();
    await expect(streakRepository.setTimezone('Mars/Olympus')).rejects.toBeTruthy();
    await streakRepository.setTimezone('Europe/Paris');
    const { data: p } = await admin.from('profiles').select('timezone').eq('id', ctx.user.id);
    expect(p![0].timezone).toBe('Europe/Paris');
  });

  describe('the week the user joined', () => {
    it('only needs the days left in the week', async () => {
      // Friday 2025-03-07: Friday, Saturday and Sunday are left, so 3 days.
      const ctx = await setup({ joined: '2025-03-07T10:00:00Z' });
      expect((await streakAt(ctx.user.id, '2025-03-07T12:00:00Z')).target).toBe(3);
      for (const day of ['07', '08', '09']) await complete(ctx, `2025-03-${day}T12:00:00Z`);
      expect(await streakAt(ctx.user.id, '2025-03-09T20:00:00Z')).toMatchObject({
        current_streak: 1,
      });
    });

    it('is not held against a user who joined on a Sunday and did nothing else', async () => {
      const ctx = await setup({ joined: '2025-03-09T10:00:00Z' });
      await complete(ctx, '2025-03-09T12:00:00Z');
      expect(await streakAt(ctx.user.id, '2025-03-09T20:00:00Z')).toMatchObject({
        target: 1,
        current_streak: 1,
      });
    });

    it('does not count the weeks before signup', async () => {
      const ctx = await setup({ joined: '2025-03-12T10:00:00Z' });
      const s = await streakAt(ctx.user.id, '2025-03-12T12:00:00Z');
      expect(s.current_streak).toBe(0);
      expect(s.longest_streak).toBe(0);
    });
  });

  describe('access', () => {
    it('shows each user only their own streak', async () => {
      const mine = await setup();
      const theirs = await setup();
      await successfulWeek(mine, '2025-03-03');
      const { data: seenByOther } = await theirs.user.client.rpc('get_weekly_streak');
      expect((seenByOther as WeeklyStreak).current_streak).toBe(0);
    });

    it('does not let an app user read anyone by id', async () => {
      const mine = await setup();
      const theirs = await setup();
      const { error } = await mine.user.client.rpc('weekly_streak_for', {
        p_user: theirs.user.id,
        p_now: '2025-03-09T20:00:00Z',
      });
      expect(error).not.toBeNull();
    });

    it('refuses signed-out callers', async () => {
      const { error } = await anonymous.client().rpc('get_weekly_streak');
      expect(error).not.toBeNull();
    });

    it('rejects completer and day values sent by the client', async () => {
      const mine = await setup();
      const other = await setup();
      const task = await insertTask(admin, mine.cropId, {
        type: 'watering',
        date: '2025-03-01',
        key: `${mine.cropId}:watering:forge`,
      });
      const { error } = await mine.user.client
        .from('growing_tasks')
        .update({
          completed_at: new Date().toISOString(),
          completed_by: other.user.id,
          completed_local_date: '1999-01-01',
        })
        .eq('id', task.id);
      // The task update restriction (20261130) rejects forged fields instead of ignoring them.
      expect(error?.message).toBe('Only completed_at can be changed on a task');
      const { data: row } = await admin
        .from('growing_tasks')
        .select('completed_at, completed_by, completed_local_date')
        .eq('id', task.id)
        .single();
      expect(row).toEqual({ completed_at: null, completed_by: null, completed_local_date: null });
    });

    it('clamps a completion time in the future', async () => {
      const mine = await setup();
      const task = await insertTask(admin, mine.cropId, {
        type: 'watering',
        date: '2025-03-01',
        key: `${mine.cropId}:watering:future`,
      });
      const { data: row } = await mine.user.client
        .from('growing_tasks')
        .update({ completed_at: '2999-01-01T00:00:00Z' })
        .eq('id', task.id)
        .select()
        .single();
      expect(new Date(row!.completed_at).getTime()).toBeLessThanOrEqual(Date.now() + 1000);
    });
  });
});
