// created by Lakshit Desai
import { AppError } from '../core/errors/AppError';
import { dropdownOptions } from '../utils/dropdownOptions';
import { mediaUri, videoUri } from '../utils/mediaValues';

export function responseData(value) {
  return value?.data && !Array.isArray(value.data) ? value.data : value;
}
export function responseItems(value) {
  if (Array.isArray(value)) return value;
  for (const key of [
    'items',
    'results',
    'content',
    'rows',
    'transactions',
    'notifications',
    'runs',
    'data',
  ]) {
    if (Array.isArray(value?.[key])) return value[key];
  }
  if (value?.data) return responseItems(value.data);
  throw new AppError(
    'INVALID_RESPONSE',
    'The service returned an unexpected list response.',
  );
}
export function responseTotal(value, items) {
  const data = responseData(value);
  const total = Number(
    data?.total ??
      data?.total_items ??
      data?.pagination?.total_items ??
      data?.pagination?.total ??
      items.length,
  );
  return Number.isFinite(total) && total >= items.length ? total : items.length;
}
export function optionValues(value, keyed = false) {
  if (!value) return [];
  let values = Array.isArray(value) ? value : null;
  for (const key of [
    'subtypes',
    'options',
    'values',
    'items',
    'results',
    'data',
  ])
    if (!values && Array.isArray(value[key])) values = value[key];
  return (values || []).flatMap(item => {
    if (item === null || item === undefined) return [];
    const option =
      typeof item === 'object'
        ? {
            label: item.label ?? item.name ?? item.value ?? item.key ?? item.id,
            value: keyed
              ? (item.value ?? item.key ?? item.id ?? item.label ?? item.name)
              : (item.label ?? item.name ?? item.value ?? item.key ?? item.id),
          }
        : item;
    const normalized = dropdownOptions([option]);
    return typeof item === 'object'
      ? normalized
      : normalized.map(value => value.value);
  });
}
export function libraryItem(item) {
  const rawStatus = String(
    item.status || item.approval_status || '',
  ).toLowerCase();
  const statuses = {
    ready: 'Completed',
    completed: 'Completed',
    success: 'Completed',
    regenerating: 'Processing',
    running: 'Processing',
    processing: 'Processing',
    queued: 'Processing',
    failed: 'Failed',
    error: 'Failed',
    approved: 'Approved',
    pending: 'Pending',
    generating: 'Processing',
    generation_failed: 'Failed',
    regeneration_failed: 'Failed',
    cancelled: 'Cancelled',
  };
  const type = String(item.type || item.post_type || 'image').toLowerCase();
  const video = videoUri(item);
  const isVideo =
    Boolean(video) ||
    item.video === true ||
    /(?:^|_)(?:video|reel)(?:_|$)/.test(type);
  return {
    id:
      item.run_id != null || item.id != null
        ? String(item.run_id ?? item.id)
        : null,
    title:
      item.product_name ||
      item.title ||
      item.name ||
      item.post_data?.product_name ||
      item.post_data?.garment?.garment_type ||
      item.garment_type ||
      item.run_id ||
      (isVideo
        ? /failed|error/.test(rawStatus)
          ? 'Failed video'
          : 'Product video'
        : 'Untitled asset'),
    createdAt: item.created_at || item.generated_at || '',
    type: isVideo ? 'Video' : type.charAt(0).toUpperCase() + type.slice(1),
    video,
    isVideo,
    jobId: item.job_id || item.last_job_id || null,
    lastError:
      item.last_error?.message ||
      item.last_error?.msg ||
      (typeof item.last_error === 'string' ? item.last_error : '') ||
      item.error_message ||
      '',
    status:
      item.approval_status === 'pending' &&
      !/failed|error|cancelled/.test(rawStatus)
        ? 'Completed'
        : statuses[rawStatus] || item.status || 'Pending',
    preview: mediaUri(
      item.thumbnail_url ||
        item.preview_url ||
        item.image_url ||
        item.images?.[0] ||
        item.thumbnail ||
        null,
    ),
  };
}
export function personProfile(user) {
  return {
    name: [user?.first_name, user?.last_name].filter(Boolean).join(' '),
    email: user?.email || '',
  };
}
export function studioRequest(
  form,
  images,
  idempotencyKey,
  { approvedPlan } = {},
) {
  const segment =
    form.segment ||
    { Female: 'women', Male: 'men', Girl: 'kids_girls', Boy: 'kids_boys' }[
      form.gender
    ] ||
    form.gender;
  const video = form.postType === 'video';
  // A video reads the model from its reference image, so it needs no segment.
  if (!segment && !video)
    throw new AppError('VALIDATION', 'Choose a segment for the photoshoot.');
  const request = {
    ...(idempotencyKey ? { idempotency_key: idempotencyKey } : {}),
    images: images.map(image => {
      if (!image.base64)
        throw new AppError(
          'VALIDATION',
          'Re-select reference images to upload them.',
        );
      return {
        filename: image.fileName || 'reference.jpg',
        data_url: `data:${image.type};base64,${image.base64}`,
      };
    }),
    photoshoot: {
      post_type: 'image',
      segment,
      quality_tier: form.quality === 'Premium' ? 'premium' : 'basic',
      aspect_ratio: form.aspectRatio.match(/\d+:\d+/)?.[0] || '2:3',
      premium_image_size: form.aspectRatio.includes('1:1')
        ? '1024x1024'
        : form.aspectRatio.includes('3:2')
          ? '1024x768'
          : '1024x1536',
      garment: {
        primary:
          {
            'Full body outfit': 'full_body',
            'Upper wear': 'upper',
            'Bottom wear': 'bottom',
          }[form.garmentType] || form.garmentType,
        garment_type: form.category,
        subtype: form.subtype || null,
        length: form.length || null,
        fitting: form.fitting || null,
        shoes: form.shoes || null,
        accessories: form.accessories,
        garment_box_details: form.requirements || null,
      },
      secondary_garment: form.secondary
        ? {
            enabled: true,
            primary: form.secondaryType === 'Bottom wear' ? 'bottom' : 'upper',
            garment_type: form.secondaryCategory,
            subtype: form.secondarySubtype || null,
            length: form.secondaryLength || null,
            fitting: form.secondaryFitting || null,
          }
        : { enabled: false },
      model: {
        ethnicity: form.look || null,
        hair: form.hair || null,
        pose: form.pose || null,
        total_models: Number(form.models),
        age: form.age ? Number(form.age) : null,
        relation_key: form.relation || null,
      },
      background: form.background || null,
      logo: { enabled: form.logo },
      watermark: { enabled: form.watermark },
      design_number: {
        enabled: form.designNumber,
        ...(form.designNumber
          ? {
              text: String(form.designNumberText || '').trim(),
              position: form.designNumberPosition,
            }
          : {}),
      },
      inset: { enabled: form.detailInset },
    },
  };
  if (form.postType === 'video') {
    request.photoshoot = {
      post_type: 'video',
      ...(segment ? { segment } : {}),
      quality_tier: 'basic',
      garment: {},
      model: { total_models: 1 },
      video: {
        duration_seconds: Number(form.videoDuration ?? 15),
        generate_audio: form.videoAudio !== false,
      },
      logo: { enabled: form.logo },
      theme_custom: form.theme.trim(),
    };
    if (approvedPlan) request.approved_video_plan = approvedPlan;
  }
  return request;
}
