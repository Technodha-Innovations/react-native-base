// created by Lakshit Desai
import {
  dateFromKey,
  dateRangeFor,
  filterLibraryAssets,
  formatLibraryDate,
  libraryAssets,
} from '../../src/features/library/libraryModel';

test('library combines search, type, status and inclusive dates', () => {
  const assets = [
    {
      title: 'Silk Dress',
      type: 'Image',
      status: 'Completed',
      createdAt: '2026-10-15T12:00:00',
    },
    {
      title: 'Silk Reel',
      type: 'Reel',
      status: 'Pending',
      createdAt: '2026-10-20T23:59:00',
    },
    {
      title: 'Silk Dress',
      type: 'Image',
      status: 'Failed',
      createdAt: '2026-10-21T00:00:00',
    },
  ];
  expect(
    filterLibraryAssets(assets, {
      query: ' SILK ',
      type: 'Image',
      status: 'Completed',
      range: { start: '2026-10-15', end: '2026-10-20' },
    }),
  ).toEqual([assets[0]]);
  expect(
    filterLibraryAssets(assets, {
      range: { start: '2026-10-15', end: '2026-10-20' },
    }),
  ).toEqual(assets.slice(0, 2));
  expect(filterLibraryAssets(libraryAssets, { type: 'Video' })).toEqual([]);
  expect(filterLibraryAssets(libraryAssets, { status: 'Pending' })).toEqual([]);
});
test('date presets handle month boundaries, leap years and today inclusively', () => {
  expect(dateRangeFor('Last 7 Days', new Date(2026, 0, 3, 12))).toEqual({
    start: '2025-12-28',
    end: '2026-01-03',
  });
  expect(dateRangeFor('Last Month', new Date(2024, 2, 1, 12))).toEqual({
    start: '2024-02-01',
    end: '2024-02-29',
  });
  expect(dateRangeFor('Last 12 Months', new Date(2024, 1, 29, 12))).toEqual({
    start: '2023-02-28',
    end: '2024-02-29',
  });
  expect(dateFromKey('2026-02-30')).toBeNull();
  expect(dateRangeFor('All Time')).toBeNull();
});

test('library times show in India time and in 12-hour format', () => {
  expect(formatLibraryDate('2026-11-28T07:04:00Z')).toBe(
    '28–11–2026, 12:34 PM',
  );
  expect(formatLibraryDate('2026-11-28T20:00:00.123Z')).toBe(
    '29–11–2026, 1:30 AM',
  );
  expect(formatLibraryDate('2026-11-28T09:15:00+05:30')).toBe(
    '28–11–2026, 9:15 AM',
  );
  expect(formatLibraryDate('2026-09-06T13:07:00')).toBe('06–09–2026, 1:07 PM');
  expect(formatLibraryDate('2026-09-06')).toBe('06–09–2026, 12:00 AM');
  expect(formatLibraryDate('soon')).toBe('—');
  // A late-evening UTC time already belongs to the next India day.
  expect(
    filterLibraryAssets([{ title: 'A', createdAt: '2026-10-20T20:00:00Z' }], {
      range: { start: '2026-10-21', end: '2026-10-21' },
    }),
  ).toHaveLength(1);
});
