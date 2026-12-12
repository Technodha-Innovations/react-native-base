// created by Lakshit Desai
export const libraryTypes = ['All Types', 'Image', 'Video', 'Reel', 'Carousel'];
export const libraryStatuses = [
  'All Statuses',
  'Completed',
  'Processing',
  'Failed',
  'Approved',
  'Pending',
];
export const libraryTimes = [
  'All Time',
  'Last 7 Days',
  'Last 30 Days',
  'Last 90 Days',
  'Last 12 Months',
  'Custom Range',
];
export const rangeShortcuts = [
  'Today',
  'Yesterday',
  'Last 7 Days',
  'Last 30 Days',
  'This Month',
  'Last Month',
  'Custom Range',
];

export const libraryAssets = [
  ['library-girl-ethnic-wear', 'kids girl ethnic wear', '2026-10-15T12:12:00'],
  ['library-women-kurti', 'women Kurti', '2026-09-17T12:54:00'],
  [
    'library-girl-western-wear',
    'kids girl western wear',
    '2026-09-10T16:05:00',
  ],
  [
    'library-boy-kurta-white-salwar',
    'kids boy kurta with White salwar',
    '2026-09-10T15:18:00',
  ],
  ['library-girl-frock-01', 'kids girl frock', '2026-09-06T13:49:00'],
  ['library-girl-frock-02', 'kids girl frock', '2026-09-06T13:30:00'],
  [
    'library-girl-party-midi',
    'kids girl midis Party Midi',
    '2026-09-06T13:07:00',
  ],
  ['library-girl-midi', 'kids girl midis', '2026-09-06T12:57:00'],
].map(([id, title, createdAt]) => ({
  id,
  title,
  createdAt,
  type: 'Image',
  status: 'Completed',
}));

export function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}
export function dateFromKey(key) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key || '')) return null;
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(year, month - 1, day, 12);
  return dateKey(date) === key ? date : null;
}
export function dateRangeFor(label, now = new Date()) {
  const end = dateKey(now);
  const year = now.getFullYear(),
    month = now.getMonth(),
    day = now.getDate();
  if (label === 'All Time') return null;
  if (label === 'Today') return { start: end, end };
  if (label === 'Yesterday') {
    const yesterday = dateKey(new Date(year, month, day - 1, 12));
    return { start: yesterday, end: yesterday };
  }
  if (label === 'This Month')
    return { start: dateKey(new Date(year, month, 1, 12)), end };
  if (label === 'Last Month')
    return {
      start: dateKey(new Date(year, month - 1, 1, 12)),
      end: dateKey(new Date(year, month, 0, 12)),
    };
  if (label === 'Last 12 Months') {
    const previousYearDay = Math.min(
      day,
      new Date(year - 1, month + 1, 0).getDate(),
    );
    return {
      start: dateKey(new Date(year - 1, month, previousYearDay, 12)),
      end,
    };
  }
  const days = { 'Last 7 Days': 7, 'Last 30 Days': 30, 'Last 90 Days': 90 }[
    label
  ];
  return days
    ? { start: dateKey(new Date(year, month, day - days + 1, 12)), end }
    : null;
}

export function filterLibraryAssets(
  assets,
  {
    query = '',
    type = 'All Types',
    status = 'All Statuses',
    range = null,
  } = {},
) {
  const search = query.trim().toLowerCase();
  return assets.filter(
    asset =>
      asset.title.toLowerCase().includes(search) &&
      (type === 'All Types' || asset.type === type) &&
      (status === 'All Statuses' || asset.status === status) &&
      (!range || inRange(libraryDateParts(asset.createdAt)?.date, range)),
  );
}

const IST_OFFSET_MINUTES = 330;

// The backend sends UTC times such as "2026-11-28T07:04:00Z". Times with a
// zone are converted to India time; times without one are already local.
export function libraryDateParts(value) {
  const text = String(value || '').trim();
  const match = text.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/i,
  );
  if (!match) return null;
  const [, year, month, day, hour = '00', minute = '00', second = '00', zone] =
    match;
  if (!zone)
    return { year, month, day, hour, minute, date: `${year}-${month}-${day}` };
  const offset =
    zone.toUpperCase() === 'Z'
      ? 0
      : (zone[0] === '-' ? -1 : 1) *
        (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(-2)));
  const utc =
    Date.UTC(+year, +month - 1, +day, +hour, +minute, +second) - offset * 60000;
  const ist = new Date(utc + IST_OFFSET_MINUTES * 60000);
  if (!Number.isFinite(ist.getTime())) return null;
  const pad = number => String(number).padStart(2, '0');
  const parts = {
    year: String(ist.getUTCFullYear()),
    month: pad(ist.getUTCMonth() + 1),
    day: pad(ist.getUTCDate()),
    hour: pad(ist.getUTCHours()),
    minute: pad(ist.getUTCMinutes()),
  };
  return { ...parts, date: `${parts.year}-${parts.month}-${parts.day}` };
}

// e.g. "28–11–2026, 12:34 PM" in India time.
function inRange(date, range) {
  return Boolean(date) && date >= range.start && date <= range.end;
}

export function formatLibraryDate(value) {
  const parts = libraryDateParts(value);
  if (!parts) return '—';
  const hour = Number(parts.hour);
  const twelve = hour % 12 || 12;
  return `${parts.day}–${parts.month}–${parts.year}, ${twelve}:${parts.minute} ${hour < 12 ? 'AM' : 'PM'}`;
}
