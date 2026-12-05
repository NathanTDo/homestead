import { render, screen } from '@testing-library/react-native';
import { MilestoneProgress } from '../../src/components/home/MilestoneProgress';

const bar = () => screen.getByRole('progressbar', { name: 'Kale milestone progress' });

describe('MilestoneProgress', () => {
  it('shows the percentage, the count and an accessible description', async () => {
    await render(
      <MilestoneProgress
        label="Kale milestone progress"
        progress={{ completed: 3, total: 5, percent: 60, milestone: 'maturity', finished: false }}
      />,
    );
    expect(screen.getByText('Next: Maturity')).toBeTruthy();
    expect(screen.getByText('60%')).toBeTruthy();
    expect(screen.getByText('3/5 tasks completed')).toBeTruthy();
    expect(bar().props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 60,
      text: '3 of 5 tasks completed, 60 percent',
    });
  });

  it('shows an empty state for no tasks', async () => {
    await render(
      <MilestoneProgress
        label="Kale milestone progress"
        progress={{ completed: 0, total: 0, percent: 0, milestone: 'maturity', finished: false }}
      />,
    );
    expect(screen.getByText('No tasks yet')).toBeTruthy();
    expect(screen.queryByText('0%')).toBeNull();
  });

  it('shows no figures while the progress is unknown', async () => {
    await render(<MilestoneProgress label="Kale milestone progress" progress={null} />);
    expect(screen.queryByText(/%/)).toBeNull();
    expect(screen.queryByText(/tasks completed/)).toBeNull();
    expect(bar().props.accessibilityValue.text).toBe('Loading');
  });

  it('turns green at 100%', async () => {
    await render(
      <MilestoneProgress
        label="Kale milestone progress"
        progress={{ completed: 2, total: 2, percent: 100, milestone: 'maturity', finished: false }}
        color="#000"
      />,
    );
    expect(screen.getByText('100%')).toBeTruthy();
    const fill = screen.getByTestId('progress-fill');
    expect(JSON.stringify(fill.props.style)).toContain('#22C55E');
  });

  it('says so when every milestone has passed', async () => {
    await render(
      <MilestoneProgress
        label="Kale milestone progress"
        progress={{ completed: 0, total: 0, percent: 100, milestone: null, finished: true }}
      />,
    );
    expect(screen.getAllByText('All milestones reached').length).toBeGreaterThan(0);
  });
});
