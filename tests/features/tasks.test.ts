import {
  UPCOMING_TASK_COUNT,
  UPCOMING_TASK_MAX,
  UPCOMING_TASK_STEP,
  describeTaskDate,
} from '../../src/features/tasks/logic';
import { formatShortDate } from '../../src/utils/dates';
import { TASK_CATEGORY, TASK_TYPE_ICONS } from '../../src/constants/taskTypes';
import type { TaskType } from '../../src/types';

describe('describeTaskDate', () => {
  it('says Today and Tomorrow', () => {
    expect(describeTaskDate('2026-03-10', '2026-03-10')).toBe('Today');
    expect(describeTaskDate('2026-03-11', '2026-03-10')).toBe('Tomorrow');
  });
  it('uses a short date for anything later', () => {
    expect(describeTaskDate('2026-03-12', '2026-03-10')).toBe('Mar 12');
    expect(describeTaskDate('2027-01-02', '2026-03-10')).toBe('Jan 2');
  });
  it('knows Tomorrow across a month end, a year end and a leap day', () => {
    expect(describeTaskDate('2026-04-01', '2026-03-31')).toBe('Tomorrow');
    expect(describeTaskDate('2027-01-01', '2026-12-31')).toBe('Tomorrow');
    expect(describeTaskDate('2024-02-29', '2024-02-28')).toBe('Tomorrow');
    expect(describeTaskDate('2024-03-01', '2024-02-28')).toBe('Mar 1');
  });
});

describe('formatShortDate', () => {
  it('drops the year and the leading zero', () => {
    expect(formatShortDate('2025-03-01')).toBe('Mar 1');
    expect(formatShortDate('2025-12-31')).toBe('Dec 31');
  });
});

describe('task list settings', () => {
  it('lists three upcoming tasks at first, three more at a time, and ten at most', () => {
    expect(UPCOMING_TASK_COUNT).toBe(3);
    expect(UPCOMING_TASK_STEP).toBe(3);
    expect(UPCOMING_TASK_MAX).toBe(10);
  });
  it('has an icon for every task type', () => {
    for (const type of Object.keys(TASK_CATEGORY) as TaskType[]) {
      expect(TASK_TYPE_ICONS[type]).toMatch(/-outline$/);
    }
  });
});
