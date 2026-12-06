import { render, screen } from '@testing-library/react-native';
import { WeeklyStreak } from '../../src/components/home/WeeklyStreak';
import type { WeeklyStreak as Data } from '../../src/types';

const streak = (extra: Partial<Data> = {}): Data => ({
  target: 4,
  today: '2025-03-05',
  week_start: '2025-03-03',
  active_dates: ['2025-03-03', '2025-03-04', '2025-03-05'],
  current_streak: 2,
  longest_streak: 5,
  ...extra,
});

describe('WeeklyStreak', () => {
  it('shows the streak, the progress and the message', async () => {
    await render(<WeeklyStreak streak={streak()} />);
    expect(screen.getByText('2 week streak')).toBeTruthy();
    expect(screen.getByText('3/4 days')).toBeTruthy();
    expect(screen.getByText('One more active day to extend your streak!')).toBeTruthy();
  });

  it('describes each day without relying on color, and marks today', async () => {
    await render(<WeeklyStreak streak={streak()} />);
    expect(screen.getByLabelText('Monday, active')).toBeTruthy();
    expect(screen.getByLabelText('Wednesday, today, active')).toBeTruthy();
    expect(screen.getByLabelText('Thursday, upcoming')).toBeTruthy();
    expect(screen.getByLabelText('Monday, active')).toBeTruthy();
  });

  it('uses the singular for one week and shows an empty week', async () => {
    await render(<WeeklyStreak streak={streak({ current_streak: 1, active_dates: [] })} />);
    expect(screen.getByText('1 week streak')).toBeTruthy();
    expect(screen.getByText('0/4 days')).toBeTruthy();
    expect(screen.getByLabelText('Tuesday, no activity')).toBeTruthy();
  });

  it('does not show the longest streak yet', async () => {
    await render(<WeeklyStreak streak={streak()} />);
    expect(screen.queryByText(/longest|best/i)).toBeNull();
  });
});
