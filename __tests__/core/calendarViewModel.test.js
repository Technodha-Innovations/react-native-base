// created by Lakshit Desai
import {
  calendarPostStatus,
  calendarViewDays,
  moveCalendarDate,
} from '../../src/features/planning/calendarViewModel';
import { dateKey } from '../../src/features/planning/planningModel';

test.each([
  ['2026-02-10', 35],
  ['2026-10-05', 35],
  ['2026-11-30', 42],
  ['2027-02-15', 28],
])(
  'month %s has complete Monday-first rows and no extra week',
  (date, count) => {
    const days = calendarViewDays(new Date(date + 'T12:00:00'), 'Month');
    expect(days).toHaveLength(count);
    expect(days[0].getDay()).toBe(1);
    expect(days.at(-1).getDay()).toBe(0);
    expect(days.map(dateKey)).toContain(date.slice(0, 7) + '-01');
  },
);
test('week navigation crosses years and month navigation clamps the selected day', () => {
  const date = new Date(2026, 0, 31);
  expect(dateKey(moveCalendarDate(date, 'Month', 1))).toBe('2026-02-28');
  expect(dateKey(moveCalendarDate(date, 'Month', -1))).toBe('2025-12-31');
  const week = calendarViewDays(new Date(2027, 0, 1), 'Week');
  expect(week).toHaveLength(7);
  expect(dateKey(week[0])).toBe('2026-12-28');
  expect(dateKey(moveCalendarDate(week[0], 'Week', -1))).toBe('2026-12-21');
});
test.each([
  [{ status: 'slot_reserved', has_photo: false }, 'needs-photo'],
  [{ status: 'slot_reserved', has_photo: true }, 'reserved'],
  [{ status: 'generating' }, 'creating'],
  [{ status: 'publishing' }, 'creating'],
  [{ status: 'pending_approval' }, 'review'],
  [{ status: 'scheduled_auto_approved' }, 'scheduled'],
  [{ status: 'published' }, 'published'],
  [{ status: 'generation_failed' }, 'failed'],
  [{ status: 'publishing_failed' }, 'failed'],
  [{ status: 'rejected_final' }, 'failed'],
  [{ status: 'cancelled' }, 'cancelled'],
])('web status group for %j is %s', (slot, group) => {
  expect(calendarPostStatus(slot).value).toBe(group);
});
