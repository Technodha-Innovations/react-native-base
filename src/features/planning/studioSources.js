// created by Lakshit Desai
import { responseData } from '../../services/xtensoftModels';
import { mediaUri } from '../../utils/mediaValues';
import { listData } from './planningModel';

// The Studio picker returns completed Content Library runs. The web picker
// displays `thumbnail` and schedules the original run via `studio_run_id`.
export function studioSources(response, requestedPage, requestedSize) {
  const data = responseData(response) || {};
  const pagination = data.pagination || {};
  const page = Number(pagination.page || data.page || requestedPage);
  const pageSize = Number(
    pagination.page_size || data.page_size || requestedSize,
  );
  const items = listData(data).map((item, index) => {
    const runId = item.run_id ?? item.studio_run_id;
    return {
      key:
        String(
          item.image_id ?? runId ?? item.id ?? `missing:${page}:${index}`,
        ) +
        ':' +
        index,
      runId: runId == null || String(runId) === '' ? null : String(runId),
      title: item.product_name || item.title || item.name || 'Studio photo',
      uri:
        mediaUri(item.thumbnail) ||
        mediaUri(item.thumbnail_url) ||
        mediaUri(item.image_url) ||
        mediaUri(item.original_url) ||
        mediaUri(item.image) ||
        mediaUri(item.images?.[0]) ||
        mediaUri(item.url),
    };
  });
  const rawTotal = pagination.total_items ?? data.total_items ?? data.total;
  const total =
    rawTotal == null || rawTotal === '' || !Number.isFinite(Number(rawTotal))
      ? null
      : Number(rawTotal);
  const hasMore =
    typeof data.has_more === 'boolean'
      ? data.has_more
      : typeof pagination.has_next === 'boolean'
        ? pagination.has_next
        : total !== null
          ? page * pageSize < total
          : items.length === pageSize;
  const knownTotal =
    total ?? (!hasMore ? (page - 1) * pageSize + items.length : null);
  return { items, page, pageSize, total: knownTotal, hasMore };
}

export function studioSelection(item, key) {
  if (!item.runId)
    throw new Error(
      'This photo is missing its Studio reference. Refresh the list and try again.',
    );
  return {
    key,
    uri: item.uri,
    title: item.title,
    format: 'carousel',
    selection: { source: 'studio', studio_run_id: item.runId },
  };
}
