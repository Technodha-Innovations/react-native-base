// created by Lakshit Desai
import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import MonthPicker from '../../src/components/workspace/MonthPicker';
import { placeholderColor } from '../../src/components/common/CommonComponents';
import { openDropdown } from './helpers/dropdown';

test('the month field opens a year grid, limits months and returns YYYY-MM', () => {
  const onChange = jest.fn();
  const screen = render(
    <ThemeProvider>
      <MonthPicker
        label="Month"
        value="2026-12"
        min="2026-12"
        max="2027-11"
        onChange={onChange}
      />
    </ThemeProvider>,
  );
  openDropdown(screen, 'Month: December 2026');
  expect(screen.getByTestId('month-picker')).toBeTruthy();
  expect(screen.getByText('2026')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'December 2026' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'November 2026' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Previous year' })).toBeDisabled();
  fireEvent.press(screen.getByRole('button', { name: 'Next year' }));
  expect(screen.getByText('2027')).toBeTruthy();
  expect(screen.getByRole('radio', { name: 'December 2027' })).toBeDisabled();
  fireEvent.press(screen.getByRole('radio', { name: 'March 2027' }));
  expect(onChange).toHaveBeenCalledWith('2027-03');
  expect(screen.queryByTestId('month-picker')).toBeNull();
});

test('an empty month field shows a grey placeholder', () => {
  const screen = render(
    <ThemeProvider>
      <MonthPicker value="" onChange={() => {}} />
    </ThemeProvider>,
  );
  expect(
    StyleSheet.flatten(screen.getByText('Select month').props.style).color,
  ).toBe(placeholderColor);
});
