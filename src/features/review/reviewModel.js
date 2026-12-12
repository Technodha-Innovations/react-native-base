// created by Lakshit Desai
import { AppError } from '../../core/errors/AppError';
import { libraryItem, responseData } from '../../services/xtensoftModels';
import { libraryAssets } from '../library/libraryModel';

export function reviewRun(response) {
  const data = responseData(response);
  if (!data || typeof data !== 'object' || !(data.run_id || data.id))
    throw new AppError(
      'INVALID_RESPONSE',
      'The service returned an invalid review output.',
    );
  const item = libraryItem(data);
  return {
    id: data.run_id || data.id,
    title: item.title,
    type: item.type,
    status: item.status,
    source:
      data.product_line === 'catalog' ? 'Product Studio' : 'Marketing Post',
    catalog: data.product_line === 'catalog',
    revision: Number(data.revision) > 0 ? Number(data.revision) : 1,
    createdAt: data.created_at || '',
    aspectRatio: typeof data.aspect_ratio === 'string' ? data.aspect_ratio : '',
    images: Array.isArray(data.images) ? data.images.filter(Boolean) : [],
    video: item.video,
    isVideo: item.isVideo,
    postData: data.post_data || {},
    lastError:
      data.last_error?.message ||
      data.last_error?.msg ||
      (typeof data.last_error === 'string' ? data.last_error : ''),
    upscaledTiers: Array.isArray(data.upscaled_tiers)
      ? data.upscaled_tiers
      : [],
    processing: item.status === 'Processing',
  };
}

export function previewReview(assetId) {
  const item = libraryAssets.find(asset => asset.id === assetId);
  if (!item && assetId !== 'dashboard-silk-slip-dress') return null;
  return {
    id: assetId,
    title: item?.title || 'Silk Slip Dress - Autumn Drop',
    type: 'Image',
    status: 'Completed',
    source: 'Product Studio',
    catalog: true,
    revision: 1,
    createdAt: item?.createdAt || '2026-10-18T12:00:00',
    aspectRatio: '2:3',
    images: [],
    video: null,
    isVideo: false,
    postData: {},
    lastError: '',
    upscaledTiers: [],
    processing: false,
    localAsset: assetId,
  };
}

export function imageAspectRatio(value) {
  const match = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(value || '');
  if (!match || Number(match[1]) <= 0 || Number(match[2]) <= 0) return 2 / 3;
  return Math.max(0.35, Math.min(3, Number(match[1]) / Number(match[2])));
}

export function regenerationCostKey(run) {
  return run.isVideo || run.video
    ? 'video_regeneration'
    : run.postData.quality_tier === 'premium'
      ? 'image_regeneration_premium'
      : 'image_regeneration';
}
export function creditCost(costs, key) {
  const value = costs?.find(item => item.key === key)?.credits;
  return value !== undefined &&
    value !== null &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0
    ? Number(value)
    : null;
}
export function regenerationRequest(changes, scope, slides, imageCount) {
  const text = changes.trim();
  if (!text)
    throw new AppError('VALIDATION', 'Please enter the required changes.');
  if (text.length > 3000)
    throw new AppError(
      'VALIDATION',
      'Keep your changes to 3000 characters or fewer.',
    );
  const selected =
    scope === 'specific'
      ? [...new Set(slides)]
          .filter(
            number =>
              Number.isInteger(number) && number >= 1 && number <= imageCount,
          )
          .sort((a, b) => a - b)
      : [];
  if (scope === 'specific' && !selected.length)
    throw new AppError('VALIDATION', 'Select at least one image.');
  return { changes: text, slide_numbers: selected };
}
export function addMediaParameter(uri, key, value) {
  const [pathAndQuery, hash] = uri.split('#', 2);
  const queryIndex = pathAndQuery.indexOf('?');
  const path =
    queryIndex < 0 ? pathAndQuery : pathAndQuery.slice(0, queryIndex);
  const query =
    queryIndex < 0
      ? []
      : pathAndQuery
          .slice(queryIndex + 1)
          .split('&')
          .filter(Boolean);
  const parts = query.filter(
    part => part.split('=')[0] !== encodeURIComponent(key),
  );
  parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  return `${path}?${parts.join('&')}${hash ? `#${hash}` : ''}`;
}

export const imageDownloadTiers = [
  {
    key: 'original',
    label: 'Original',
    detail: 'Download the generated image as-is',
    costKey: null,
  },
  {
    key: 'standard',
    label: 'Poster — Standard',
    detail: 'AI upscaling for poster printing',
    costKey: 'image_upscale_standard',
  },
  {
    key: 'large',
    label: 'Vinyl / Sunboard',
    detail: 'AI upscaling for large prints',
    costKey: 'image_upscale_large',
  },
  {
    key: 'billboard',
    label: 'Billboard / Exhibition',
    detail: 'AI upscaling for exhibition prints',
    costKey: 'image_upscale_billboard',
  },
];
export const videoDownloadTiers = [
  {
    key: 'original',
    label: 'Video Original',
    detail: 'Download the generated video as-is',
    costKey: null,
  },
  ...['1080p', '2k', '4k'].flatMap(size =>
    [30, 60].map(fps => ({
      key: `${size}_${fps}fps`,
      label: `${size.toUpperCase()} · ${fps}fps`,
      detail: 'MP4 video',
      costKey: `video_upscale_${size}_${fps}fps`,
    })),
  ),
];
