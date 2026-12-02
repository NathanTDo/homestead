import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { TaskPopup, TaskPopupModal } from '../../src/components/tasks';
import * as taskRepository from '../../src/repositories/taskRepository';
import type { CalendarTask } from '../../src/types';

jest.mock('../../src/repositories/taskRepository', () => ({
  completeTask: jest.fn(),
  uncompleteTask: jest.fn(),
}));
const completeTask = taskRepository.completeTask as jest.Mock;
const uncompleteTask = taskRepository.uncompleteTask as jest.Mock;

const task = (overrides: Partial<CalendarTask> = {}): CalendarTask => ({
  id: 't1',
  farm_crop_id: 'c1',
  plant_id: 'kale',
  plant_name: 'Kale',
  task_type: 'watering',
  title: 'Watering',
  description: 'Water the plants',
  scheduled_date: '2026-03-10',
  completed_at: null,
  ...overrides,
});
const checkbox = () => screen.getByRole('checkbox', { name: 'Mark completed' });
const titleStyle = () =>
  StyleSheet.flatten(screen.getByRole('header', { name: 'Watering' }).props.style);

beforeEach(() => jest.clearAllMocks());

describe('TaskPopup', () => {
  it('shows nothing without a task', async () => {
    await render(<TaskPopup task={null} onClose={() => {}} />);
    expect(screen.queryByRole('header')).toBeNull();
  });

  it('shows the title once, with the plant, date and instructions', async () => {
    await render(<TaskPopup task={task()} onClose={() => {}} />);
    expect(screen.getByRole('header', { name: 'Watering' })).toBeTruthy();
    // The type label matches the title, so it is not repeated.
    expect(screen.getAllByText('Watering')).toHaveLength(1);
    expect(screen.getByText('Kale')).toBeTruthy();
    expect(screen.getByText('Mar 10, 2026')).toBeTruthy();
    expect(screen.getByText('Water the plants')).toBeTruthy();
    expect(checkbox().props.accessibilityState).toMatchObject({ checked: false });
  });

  it('shows the type when it differs from the title', async () => {
    await render(
      <TaskPopup
        task={task({ task_type: 'maturity', title: 'Expected maturity' })}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText('Maturity')).toBeTruthy();
    expect(screen.getByRole('header', { name: 'Expected maturity' })).toBeTruthy();
  });

  it('has a Mark completed button at the bottom right', async () => {
    await render(<TaskPopup task={task()} onClose={() => {}} />);
    expect(screen.getByText('Mark completed')).toBeTruthy();
    const footer = StyleSheet.flatten(checkbox().parent!.props.style);
    expect(footer).toMatchObject({ flexDirection: 'row', justifyContent: 'flex-end' });
  });

  it('crosses the task off when Mark completed is tapped, and reports the saved task', async () => {
    completeTask.mockResolvedValue({ completed_at: '2026-03-10T09:00:00Z' });
    const onChanged = jest.fn();
    await render(<TaskPopup task={task()} onClose={() => {}} onChanged={onChanged} />);
    await fireEvent.press(checkbox());
    expect(completeTask).toHaveBeenCalledWith('t1');
    expect(checkbox().props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByText('Completed')).toBeTruthy();
    expect(titleStyle().textDecorationLine).toBe('line-through');
    expect(onChanged).toHaveBeenCalledWith(
      expect.objectContaining({ id: 't1', completed_at: '2026-03-10T09:00:00Z' }),
    );
  });

  it('undoes a completed task when Completed is tapped', async () => {
    uncompleteTask.mockResolvedValue({ completed_at: null });
    await render(
      <TaskPopup task={task({ completed_at: '2026-03-10T09:00:00Z' })} onClose={() => {}} />,
    );
    expect(titleStyle().textDecorationLine).toBe('line-through');
    await fireEvent.press(checkbox());
    expect(uncompleteTask).toHaveBeenCalledWith('t1');
    expect(checkbox().props.accessibilityState).toMatchObject({ checked: false });
    expect(screen.getByText('Mark completed')).toBeTruthy();
    expect(titleStyle().textDecorationLine).toBeUndefined();
  });

  it('puts the button back with a message if saving fails', async () => {
    completeTask.mockRejectedValue(new Error('Network request failed'));
    const onChanged = jest.fn();
    await render(<TaskPopup task={task()} onClose={() => {}} onChanged={onChanged} />);
    await fireEvent.press(checkbox());
    expect(checkbox().props.accessibilityState).toMatchObject({ checked: false, busy: false });
    expect(titleStyle().textDecorationLine).toBeUndefined();
    expect(screen.getByRole('alert').props.children).toMatch(/Could not reach the server/);
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('has no Mark completed for a date to watch for, but does for planting', async () => {
    await render(
      <TaskPopup
        task={task({ task_type: 'maturity', title: 'Expected maturity' })}
        onClose={() => {}}
      />,
    );
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByText(/not something you tick off/)).toBeTruthy();
    await render(
      <TaskPopup task={task({ task_type: 'planting', title: 'Planting' })} onClose={() => {}} />,
    );
    expect(screen.getByRole('checkbox', { name: 'Mark completed' })).toBeTruthy();
  });

  it('closes from the close button and from the backdrop', async () => {
    const onClose = jest.fn();
    await render(<TaskPopup task={task()} onClose={onClose} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Close' }));
    // The backdrop is hidden from screen readers while the popup is open, so find it directly.
    await fireEvent.press(screen.getByLabelText('Close task', { includeHiddenElements: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe('TaskPopupModal', () => {
  it('is open only while there is a task', async () => {
    const { rerender } = await render(<TaskPopupModal task={null} onClose={() => {}} />);
    expect(screen.queryByRole('header')).toBeNull();
    await rerender(<TaskPopupModal task={task()} onClose={() => {}} />);
    expect(screen.getByRole('header', { name: 'Watering' })).toBeTruthy();
  });
});
