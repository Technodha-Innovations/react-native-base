// created by Lakshit Desai
import { addDays, calendarDays, dateKey, slotStatus } from './planningModel';

export const calendarStatuses = [
  { value: 'all', label: 'All posts', color: '#4955C6' },
  { value: 'reserved', label: 'Reserved', color: '#4955C6' },
  { value: 'needs-photo', label: 'Add photo', color: '#8B96AD' },
  { value: 'creating', label: 'Creating', color: '#A36C00' },
  { value: 'review', label: 'Needs review', color: '#8850CE' },
  { value: 'scheduled', label: 'Scheduled', color: '#008C8C' },
  { value: 'published', label: 'Published', color: '#19854E' },
  { value: 'failed', label: 'Needs attention', color: '#C74858' },
];
// The same groups used by the web calendar, including photo-less reservations.
export function calendarPostStatus(slot) {
  const status = slot.status || slot.approval_status || 'reserved';
  let tone = {
    reserved: 'reserved',
    slot_reserved: 'reserved',
    generating: 'creating',
    publishing: 'creating',
    pending_approval: 'review',
    scheduled: 'scheduled',
    scheduled_auto_approved: 'scheduled',
    published: 'published',
    generation_failed: 'failed',
    publishing_failed: 'failed',
    publish_failed: 'failed',
    rejected_final: 'failed',
    failed: 'failed',
  }[status];
  if (status === 'slot_reserved' && !slot.has_photo) tone = 'needs-photo';
  return (
    calendarStatuses.find(item => item.value === tone) || {
      value: status,
      label: slotStatus(slot),
      color: '#8B96AD',
    }
  );
}
export function calendarViewDays(date, mode) {
  const days = calendarDays(date, mode);
  if (mode === 'Week') return days;
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  // Date arithmetic uses local calendar days, so DST cannot change the row count.
  const lastIndex = days.findIndex(day => dateKey(day) === dateKey(last));
  return days.slice(0, Math.ceil((lastIndex + 1) / 7) * 7);
}
export function moveCalendarDate(date, mode, direction) {
  if (mode === 'Week') return addDays(date, direction * 7);
  const last = new Date(date.getFullYear(), date.getMonth() + direction + 1, 0);
  return new Date(
    last.getFullYear(),
    last.getMonth(),
    Math.min(date.getDate(), last.getDate()),
  );
}
