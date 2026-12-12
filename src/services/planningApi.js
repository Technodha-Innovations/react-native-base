// created by Lakshit Desai
import { api, session } from './runtime';
import { mediaSource } from './xtensoftApi';
import { imageDataUrl } from './imageData';
import { Image } from 'react-native';
import config from '../config/runtimeConfig';

// Authoritative contract: Postman folder 24 Mobile App - Calendar, Review and Integrations.
const requestOptions = key => ({
  retries: 0,
  ...(key ? { headers: { 'Idempotency-Key': key } } : {}),
});
const requiredKey = key => {
  if (typeof key !== 'string' || !key.trim())
    throw new Error(
      'A request key is required for this action. Reopen the form before trying again.',
    );
  return key;
};
function multipart(image, fields = {}, field = 'photo') {
  const form = new FormData();
  form.append(field, {
    uri: image.uri,
    name: image.fileName || 'garment.jpg',
    type: image.type || 'image/jpeg',
  });
  Object.entries(fields).forEach(([name, value]) => {
    if (value !== undefined && value !== null)
      form.append(
        name,
        typeof value === 'object' ? JSON.stringify(value) : String(value),
      );
  });
  return form;
}
const uploadOptions = key => ({
  ...requestOptions(key),
  timeout: 120000,
  headers: {
    ...requestOptions(key).headers,
    'Content-Type': 'multipart/form-data',
  },
});
const slotPath = id => `/calendar/slots/${encodeURIComponent(id)}`;
const reviewPath = id => `/slots/${encodeURIComponent(id)}`;
export const planningApi = {
  slots: (params, signal) => api.get('/calendar/slots', { params, signal }),
  plannedSlots: (params, signal) =>
    api.get('/calendar/slots/planned', { params, signal }),
  quota: (month, signal) =>
    api.get('/calendar/plan-month/quota', { params: { month }, signal }),
  cost: (format, signal) =>
    api.get('/calendar/cost-preview', {
      params: { format, reel_seconds: 16, slides: 3 },
      signal,
    }),
  slot: (id, signal) => api.get(slotPath(id), { signal }),
  // `prefer` picks the first size tried; the other size is the fallback.
  async slotPhoto(id, version, signal, prefer = 'original') {
    const kinds =
      prefer === 'thumbnail'
        ? ['thumbnail', 'original']
        : ['original', 'thumbnail'];
    const options = kind => ({
      signal,
      responseType: 'blob',
      headers: { Accept: 'image/*' },
      params: { kind, ...(version ? { v: version } : {}) },
    });
    let image;
    try {
      image = await api.get(`${slotPath(id)}/photo`, options(kinds[0]));
    } catch (error) {
      if (error.status !== 404) throw error;
      image = await api.get(`${slotPath(id)}/photo`, options(kinds[1]));
    }
    return imageDataUrl(image);
  },
  // Loads the first image that opens through the signed-in API client.
  // Generated media needs the bearer token, so it is read as a data URL.
  async apiImage(candidates = [], signal) {
    const base = new URL(config.network.apiBaseUrl);
    const basePath = base.pathname.replace(/\/$/, '');
    for (const candidate of candidates) {
      const source = mediaSource(candidate);
      if (!source?.uri) continue;
      if (source.uri.startsWith('data:image/')) return source.uri;
      try {
        const url = new URL(source.uri);
        if (url.origin !== base.origin) {
          if (await Image.prefetch(url.href)) return url.href;
          continue;
        }
        const path = url.pathname.startsWith(basePath + '/')
          ? url.pathname.slice(basePath.length)
          : url.pathname;
        const image = await api.get(path, {
          signal,
          responseType: 'blob',
          headers: { Accept: 'image/*' },
          params: Object.fromEntries(url.searchParams),
        });
        return await imageDataUrl(image);
      } catch (error) {
        if (error?.code === 'CANCELED') throw error;
      }
    }
    return null;
  },
  createSlot: (body, key) =>
    api.post('/calendar/slots', body, requestOptions(requiredKey(key))),
  createWithPhoto: (image, fields, key) =>
    api.upload(
      '/calendar/slots/with-photo',
      multipart(image, fields),
      uploadOptions(requiredKey(key)),
    ),
  analysePhoto: (image, signal) =>
    api.upload('/calendar/analyse-photo', multipart(image), {
      ...uploadOptions(),
      signal,
    }),
  updateSlot: (id, body) => api.patch(slotPath(id), body, requestOptions()),
  cancelSlot: (id, version) =>
    api.post(`${slotPath(id)}/cancel`, { version }, requestOptions()),
  deleteSlot: (id, version) =>
    api.delete(slotPath(id), { ...requestOptions(), data: { version } }),
  duplicateSlot: (id, body, key) =>
    api.post(
      `${slotPath(id)}/duplicate`,
      body,
      requestOptions(requiredKey(key)),
    ),
  disableAudio: (id, version) =>
    api.post(`${slotPath(id)}/audio/disable`, { version }, requestOptions()),
  uploadSlotPhoto: (id, image, fields) =>
    api.upload(
      `${slotPath(id)}/photo`,
      multipart(image, fields),
      uploadOptions(),
    ),
  generation: (id, signal) => api.get(`${slotPath(id)}/generation`, { signal }),
  retryGeneration: id =>
    api.post(`${slotPath(id)}/generation/retry`, undefined, requestOptions()),
  publishStatus: (id, signal) =>
    api.get(`${slotPath(id)}/publish-status`, { signal }),
  analytics: (id, signal) => api.get(`${slotPath(id)}/analytics`, { signal }),
  retryPublish: id =>
    api.post(
      `${slotPath(id)}/publish/retry`,
      { confirm: true },
      requestOptions(),
    ),
  uploadMonthPhoto: image =>
    api.upload(
      '/calendar/plan-month/upload',
      multipart(image),
      uploadOptions(),
    ),
  studioImages: (params, signal) =>
    api.get('/calendar/plan-month/studio-images', { params, signal }),
  async studioPhotoForUpload(uri) {
    await session.getToken();
    let source = mediaSource(uri);
    if (!source || !/^https?:\/\//i.test(source.uri))
      throw new Error('This studio image is not available to use.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
      let response = await fetch(source.uri, {
        headers: source.headers || {},
        credentials: 'omit',
        signal: controller.signal,
      });
      if (response.status === 401 && source.headers?.Authorization) {
        await session.refresh();
        source = mediaSource(uri);
        response = await fetch(source.uri, {
          headers: source.headers || {},
          credentials: 'omit',
          signal: controller.signal,
        });
      }
      if (!response.ok)
        throw new Error(
          'Unable to read this studio image. Refresh the image list and try again.',
        );
      const image = await response.blob();
      if (image.size > 25 * 1024 * 1024)
        throw new Error('Choose a studio image up to 25 MB.');
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () =>
          reject(new Error('Unable to read this studio image.'));
        reader.onload = () => {
          const encoded = String(reader.result || '').split(',')[1];
          const type = encoded?.startsWith('iVBORw0KGgo')
            ? 'image/png'
            : encoded?.startsWith('/9j/')
              ? 'image/jpeg'
              : null;
          if (!type) {
            reject(new Error('Choose a JPEG or PNG studio image.'));
            return;
          }
          resolve({
            uri: `data:${type};base64,${encoded}`,
            type,
            fileName:
              type === 'image/png' ? 'studio-photo.png' : 'studio-photo.jpg',
          });
        };
        reader.readAsDataURL(image);
      });
    } finally {
      clearTimeout(timer);
    }
  },
  previewMonth: body =>
    api.post('/calendar/plan-month/smart/preview', body, requestOptions()),
  applyMonth: (body, key) =>
    api.post(
      '/calendar/plan-month/smart',
      body,
      requestOptions(requiredKey(key)),
    ),
  pendingCount: signal => api.get('/review/pending-count', { signal }),
  reviewQueue: (params, signal) => api.get('/review/queue', { params, signal }),
  review: (id, signal) => api.get(`${reviewPath(id)}/review`, { signal }),
  approve: (id, revisionId, key) =>
    api.post(
      `${reviewPath(id)}/approve`,
      { revision_id: revisionId },
      requestOptions(requiredKey(key)),
    ),
  reject: (id, body, key) =>
    api.post(
      `${reviewPath(id)}/reject`,
      body,
      requestOptions(requiredKey(key)),
    ),
  approveMany: items =>
    api.post('/review/bulk-approve', { items }, requestOptions()),
  saveCopy: (id, revisionId, field, value) =>
    api.post(
      `${reviewPath(id)}/copy/manual`,
      { revision_id: revisionId, field, value },
      requestOptions(),
    ),
  aiCopy: (id, revisionId, field, instruction) =>
    api.post(
      `${reviewPath(id)}/copy/ai`,
      {
        revision_id: revisionId,
        field,
        ...(instruction ? { instruction } : {}),
      },
      requestOptions(),
    ),
  replaceImage: (id, revisionId, slideIndex, image) =>
    api.upload(
      `${reviewPath(id)}/replace-image`,
      multipart(
        image,
        { revision_id: revisionId, slide_index: slideIndex },
        'image',
      ),
      uploadOptions(),
    ),
  manualApproval: () =>
    api.put(
      '/tenant/settings/auto-approval',
      { enabled: false },
      requestOptions(),
    ),
  instagram: signal => api.get('/integrations/instagram', { signal }),
  connectInstagram: () =>
    api.post('/integrations/instagram/connect/start', undefined, {
      ...requestOptions(),
      withCredentials: true,
    }),
  instagramPages: signal =>
    api.get('/integrations/instagram/pages', { signal }),
  selectInstagramPage: id =>
    api.post(
      '/integrations/instagram/select-page',
      { page_id: id },
      requestOptions(),
    ),
  confirmInstagramReplacement: id =>
    api.post(
      '/integrations/instagram/confirm-replace',
      { page_id: id },
      requestOptions(),
    ),
  assistedSetup: body =>
    api.post('/integrations/instagram/assisted-setup', body, requestOptions()),
  retryInstagram: () =>
    api.post(
      '/integrations/instagram/retry-failed',
      undefined,
      requestOptions(),
    ),
  disconnectInstagram: () =>
    api.delete('/integrations/instagram', requestOptions()),
  billing: signal => api.get('/team/billing', { signal }),
  orders: (params, signal) => api.get('/billing/orders', { params, signal }),
};
