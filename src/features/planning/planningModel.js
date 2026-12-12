// created by Lakshit Desai
import { mediaUri, videoUri } from '../../utils/mediaValues';
export const dateKey = date =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const monthKey = date => dateKey(date).slice(0, 7);
export const addDays = (date, count) => {
  const next = new Date(date);
  next.setDate(next.getDate() + count);
  return next;
};
export function calendarDays(date, mode) {
  const first = new Date(
    date.getFullYear(),
    date.getMonth(),
    mode === 'Month' ? 1 : date.getDate(),
  );
  first.setDate(first.getDate() - ((first.getDay() + 6) % 7));
  return Array.from({ length: mode === 'Month' ? 42 : 7 }, (_, index) =>
    addDays(first, index),
  );
}
export function listData(value) {
  const data = value?.data ?? value;
  if (Array.isArray(data)) return data;
  return (
    [
      data?.items,
      data?.slots,
      data?.results,
      data?.queue,
      data?.orders,
      data?.transactions,
      data?.photos,
      data?.runs,
      data?.pages,
      data?.rows,
    ].find(Array.isArray) || []
  );
}
export const slotDate = slot => {
  const value = slot.scheduled_at || slot.publish_at;
  return value && Number.isFinite(new Date(value).getTime())
    ? indiaParts(new Date(value)).day
    : String(slot.scheduled_date || '').slice(0, 10);
};
export const slotId = slot => slot.slot_id || slot.id;
export const slotTitle = slot =>
  slot.garment_name ||
  slot.product_name ||
  slot.title ||
  slot.sku ||
  'Untitled post';
export const slotStatus = slot =>
  String(slot.status || slot.approval_status || 'reserved')
    .replaceAll('_', ' ')
    .replace(/^slot /, '');
export function indiaParts(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map(part => [part.type, part.value]),
  );
  return {
    day: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}
export function scheduledTimestamp(date) {
  if (!Number.isFinite(date?.getTime()))
    throw new Error('Choose a valid date and time.');
  const { day, time } = indiaParts(date);
  return `${day}T${time}:00+05:30`;
}
export function monthRange(month) {
  const [year, number] = month.split('-').map(Number);
  return {
    from: `${month}-01T00:00:00+05:30`,
    to: `${monthKey(new Date(year, number, 1))}-01T00:00:00+05:30`,
  };
}
export function actionKey(reference, payload, prefix) {
  const fingerprint = JSON.stringify(payload);
  if (reference.current?.fingerprint !== fingerprint)
    reference.current = {
      fingerprint,
      key: `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`,
    };
  return reference.current.key;
}
// Generated slides can arrive under several revision/media field names. Read
// only returned image fields, in slide order, without guessing URLs.
const slideListKeys = [
  'images',
  'slides',
  'slide_images',
  'slide_urls',
  'image_urls',
  'media_urls',
  'generated_images',
  'output_images',
  'carousel_images',
  'carousel',
  'assets',
  'artifacts',
  'outputs',
  'files',
];
const slideContainers = [
  'revision',
  'current_revision',
  'latest_revision',
  'media',
  'output',
  'result',
  'generation',
  'generated',
  'preview',
];
const singleImageKeys = [
  'generated_image_url',
  'preview_image_url',
  'image_url',
  'preview_url',
];
const isVideoValue = (value, uri) =>
  /\.(?:mp4|mov|webm|m3u8)(?:[?#]|$)/i.test(uri) ||
  /video/i.test(
    (value && typeof value === 'object'
      ? value.content_type || value.mime_type || value.type || value.kind
      : '') || '',
  );
function slideOrder(value, index) {
  const order =
    value && typeof value === 'object'
      ? (value.slide_index ??
        value.index ??
        value.position ??
        value.order ??
        (value.slide_number != null ? Number(value.slide_number) - 1 : null))
      : null;
  return Number.isFinite(Number(order)) ? Number(order) : index;
}
const imageFile = /\.(?:jpe?g|png|webp)(?:[?#]|$)/i;
const excludedPath =
  /(?:^|[._])(?:photo|original|source|garment|logo|watermark|avatar|brand|profile|user)(?:[._]|$)|photo_url|source_url|original_url/i;
export function reviewImages(response) {
  const found = [];
  const seenNodes = new Set();
  const seenUris = new Set();
  function add(value, index) {
    const uri = mediaUri(value);
    if (!uri || seenUris.has(uri) || isVideoValue(value, uri)) return;
    seenUris.add(uri);
    found.push({
      ...(value && typeof value === 'object' ? value : {}),
      url: uri,
      slide_index: slideOrder(value, index),
    });
  }
  function visit(node, depth) {
    if (!node || typeof node !== 'object' || seenNodes.has(node) || depth > 3)
      return;
    seenNodes.add(node);
    for (const key of slideListKeys) {
      const list = node[key];
      if (Array.isArray(list))
        list.forEach((value, index) => add(value, index));
      else if (list && typeof list === 'object') visit(list, depth + 1);
    }
    for (const key of slideContainers) visit(node[key], depth + 1);
  }
  // Last resort: any returned image link outside the source-photo fields.
  function deepScan(node, path, depth) {
    if (!node || depth > 6) return;
    if (typeof node === 'string') {
      const value = node.trim();
      if (
        /^(?:https?:\/\/|\/)/i.test(value) &&
        (imageFile.test(value) ||
          /\/(?:artifacts|slides?|media)\//i.test(value)) &&
        !excludedPath.test(path)
      )
        add(value, found.length);
      return;
    }
    if (typeof node !== 'object' || seenScan.has(node)) return;
    seenScan.add(node);
    if (Array.isArray(node))
      node.forEach((value, index) =>
        deepScan(value, `${path}.${index}`, depth + 1),
      );
    else
      for (const [key, value] of Object.entries(node))
        deepScan(value, `${path}.${key}`, depth + 1);
  }
  const seenScan = new Set();
  const data = response?.data ?? response ?? {};
  visit(data, 0);
  if (!found.length) deepScan(data, '', 0);
  if (!found.length)
    for (const node of [
      data,
      data.revision,
      data.current_revision,
      data.latest_revision,
    ])
      for (const key of singleImageKeys) if (node) add(node[key], 0);
  return found.sort((a, b) => a.slide_index - b.slide_index);
}
// The generation run behind a review revision, when the response names one.
export function reviewRunId(response) {
  const data = response?.data ?? response ?? {};
  for (const node of [
    data.revision,
    data.current_revision,
    data.latest_revision,
    data.generation,
    data,
    data.slot,
  ])
    for (const key of ['run_id', 'generation_run_id', 'content_run_id']) {
      const value = node?.[key];
      if (typeof value === 'string' || typeof value === 'number')
        return String(value);
    }
  return null;
}
export function reviewSnapshot(response) {
  const data = response?.data ?? response ?? {};
  const slot = data.slot || data;
  const revision =
    data.revision || data.current_revision || data.latest_revision || {};
  const copy = data.copy || revision.copy || {};
  const media = data.media || revision.media || {};
  const images = reviewImages(data);
  return {
    ...slot,
    ...data,
    slot_id: slot.slot_id || slot.id || data.slot_id,
    revision_id:
      data.revision_id ||
      revision.revision_id ||
      revision.id ||
      slot.current_revision_id,
    version: data.version ?? slot.version,
    caption:
      copy.caption ?? data.caption ?? revision.caption ?? slot.caption ?? '',
    hashtags:
      copy.hashtags ??
      data.hashtags ??
      revision.hashtags ??
      slot.hashtags ??
      '',
    cta: copy.cta ?? data.cta ?? revision.cta ?? slot.cta ?? '',
    images,
    run_id: reviewRunId(data),
    video_url:
      videoUri(data) || videoUri(revision) || videoUri(media) || videoUri(slot),
  };
}
export const mediaUrl = mediaUri;
export function copyValues(detail) {
  return {
    caption: detail.caption || '',
    hashtags: Array.isArray(detail.hashtags)
      ? detail.hashtags.join(' ')
      : detail.hashtags || '',
    cta: detail.cta || '',
  };
}
export function quotaRemaining(quota, kind) {
  const data = quota?.data ?? quota ?? {};
  const value =
    data.remaining?.[kind] ??
    data[`${kind}_remaining`] ??
    data[kind]?.remaining;
  return ['number', 'string'].includes(typeof value) &&
    String(value).trim() !== '' &&
    Number.isFinite(Number(value))
    ? Number(value)
    : null;
}
export function formatSchedule(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime())
    ? `${date.toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })} IST`
    : 'Date pending';
}
export const monthOptions = () =>
  Array.from({ length: 12 }, (_, index) => {
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() + index);
    return {
      value: monthKey(date),
      label: date.toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      }),
    };
  });
