// created by Lakshit Desai
import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import ContentLibraryScreen from '../../src/screens/ContentLibraryScreen';
import LibraryDateRangePicker from '../../src/components/workspace/LibraryDateRangePicker';
import { openDropdown } from './helpers/dropdown';

const wrap = () =>
  render(
    <ThemeProvider>
      <ContentLibraryScreen navigation={{ navigate: jest.fn() }} />
    </ThemeProvider>,
  );
test('type and searchable status menus filter actual assets and can be reset', () => {
  const screen = wrap();
  expect(screen.getByText('8 generated assets')).toBeTruthy();
  openDropdown(screen, 'Type filter: All Types');
  for (const name of ['All Types', 'Image', 'Video', 'Reel', 'Carousel'])
    expect(screen.getByRole('radio', { name })).toBeTruthy();
  fireEvent.press(screen.getByRole('radio', { name: 'Video' }));
  expect(screen.getByText('No assets match your filters.')).toBeTruthy();
  fireEvent.press(
    screen.getByRole('button', { name: 'Clear library filters' }),
  );
  openDropdown(screen, 'Status filter: All Statuses');
  fireEvent.changeText(screen.getByLabelText('Search status options'), 'pend');
  expect(screen.queryByRole('radio', { name: 'Completed' })).toBeNull();
  fireEvent.press(screen.getByRole('radio', { name: 'Pending' }));
  expect(screen.getByText('0 generated assets')).toBeTruthy();
  fireEvent.press(
    screen.getByRole('button', { name: 'Reset library filters' }),
  );
  expect(screen.getByText('8 generated assets')).toBeTruthy();
});
test('cancelling a custom range leaves existing filters unchanged', () => {
  const screen = wrap();
  fireEvent.changeText(screen.getByLabelText('Search library'), 'women');
  openDropdown(screen, 'Date filter: All Time');
  fireEvent.press(screen.getByRole('radio', { name: 'Custom Range' }));
  expect(
    screen.getByRole('button', { name: 'Apply date range' }),
  ).toBeDisabled();
  fireEvent.press(screen.getByRole('button', { name: 'Cancel date range' }));
  expect(
    screen.getByRole('button', { name: 'Date filter: All Time' }),
  ).toBeTruthy();
  expect(screen.getByLabelText('Search library').props.value).toBe('women');
  expect(screen.getByText('women Kurti')).toBeTruthy();
});
test('custom dates support reverse selection, disable future dates and commit only on Apply', () => {
  const apply = jest.fn(),
    close = jest.fn();
  const screen = render(
    <ThemeProvider>
      <LibraryDateRangePicker
        now={new Date(2026, 9, 23, 12)}
        onApply={apply}
        onClose={close}
      />
    </ThemeProvider>,
  );
  expect(
    screen.getByRole('button', { name: 'Select 24 October 2026' }),
  ).toBeDisabled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Select 20 October 2026' }),
  );
  expect(
    screen.getByRole('button', { name: 'Apply date range' }),
  ).toBeDisabled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Select 15 October 2026' }),
  );
  expect(apply).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Apply date range' }));
  expect(apply).toHaveBeenCalledWith({
    start: '2026-10-15',
    end: '2026-10-20',
  });
});

test('custom week and custom month select complete periods from the shared picker', () => {
  const apply = jest.fn();
  const screen = render(
    <ThemeProvider>
      <LibraryDateRangePicker
        now={new Date(2026, 11, 3, 12)}
        allowFuture
        onApply={apply}
        onClose={jest.fn()}
      />
    </ThemeProvider>,
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Custom week' }));
  fireEvent.press(
    screen.getByRole('button', { name: 'Select 3 December 2026' }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Apply date range' }));
  expect(apply).toHaveBeenLastCalledWith(
    { start: '2026-11-30', end: '2026-12-06' },
    'week',
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Custom month' }));
  fireEvent.press(
    screen.getByRole('button', { name: 'Select 3 December 2026' }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Apply date range' }));
  expect(apply).toHaveBeenLastCalledWith(
    { start: '2026-12-01', end: '2026-12-31' },
    'month',
  );
});
