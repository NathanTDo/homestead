import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { ProgressBar } from '../../src/components/common';

const fillWidth = () => StyleSheet.flatten(screen.getByTestId('progress-fill').props.style).width;

describe('ProgressBar', () => {
  it('starts empty by default and announces its value', async () => {
    await render(<ProgressBar label="Kale milestone progress" />);
    expect(fillWidth()).toBe('0%');
    const bar = screen.getByRole('progressbar', { name: 'Kale milestone progress' });
    expect(bar.props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 0,
      text: '0 percent',
    });
  });
  it('fills to the given percentage', async () => {
    await render(<ProgressBar progress={40} label="x" />);
    expect(fillWidth()).toBe('40%');
  });
  it('clamps values outside 0 to 100 and ignores NaN', async () => {
    const { rerender } = await render(<ProgressBar progress={200} label="x" />);
    expect(fillWidth()).toBe('100%');
    await rerender(<ProgressBar progress={-1} label="x" />);
    expect(fillWidth()).toBe('0%');
    await rerender(<ProgressBar progress={NaN} label="x" />);
    expect(fillWidth()).toBe('0%');
  });
});
