// created by Lakshit Desai
import { api, session } from './runtime';
import { AppError } from '../core/errors/AppError';
import config from '../config/runtimeConfig';
import { xtensoftEndpoints } from './xtensoftEndpoints';
import { mediaUri } from '../utils/mediaValues';

export const isXtensoftApiEnabled = () =>
  Boolean(
    config.flags.xtensoftApi &&
    config.features.auth &&
    config.auth.adapter === 'jwt' &&
    config.network.apiBaseUrl,
  );

export function createXtensoftApi(client) {
  let aggregateOptions = true;
  const get = (path, params, signal) => client.get(path, { params, signal });
  return {
    me: signal => get('/auth/me', undefined, signal),
    companyProfile: signal =>
      get('/settings/company-profile', undefined, signal),
    saveCompanyProfile: body =>
      client.put('/settings/company-profile', body, { retries: 0 }),
    festivals: (params, signal) => get('/festivals', params, signal),
    taxonomySummary: signal => get('/taxonomy', undefined, signal),
    updateProfile: body => client.patch('/auth/profile', body),
    sessions: signal => get('/auth/sessions', undefined, signal),
    revokeSession: id =>
      client.delete(`/auth/sessions/${encodeURIComponent(id)}`),
    changePassword: body => client.post('/auth/change-password', body),
    overview: (params, signal) => get('/dashboard/overview', params, signal),
    creditUsage: (params, signal) =>
      get('/dashboard/credit-usage', params, signal),
    queueSummary: signal => get('/dashboard/queue-summary', undefined, signal),
    content: (params, signal) => get('/dashboard/content', params, signal),
    wallet: signal => get('/billing/wallet', undefined, signal),
    subscription: signal => get('/billing/subscription', undefined, signal),
    notifyWalletOwner: () =>
      client.post('/billing/notify-owner', {}, { retries: 0 }),
    transactions: (params, signal) =>
      get('/billing/wallet/transactions', params, signal),
    plans: signal => get('/billing/plans', undefined, signal),
    creditCosts: signal => get('/billing/credit-costs', undefined, signal),
    notifications: (params, signal) => get('/notifications', params, signal),
    unread: signal => get('/notifications/unread-count', undefined, signal),
    markRead: id =>
      client.post(`/notifications/${encodeURIComponent(id)}/read`),
    readAll: () => client.post('/notifications/read-all'),
    brandKit: signal => get('/settings/brand-kit', undefined, signal),
    async brandKitImage(kind, signal, version) {
      const paths = {
        logo: '/settings/brand-kit/logo',
        preview: '/settings/brand-kit/preview-image',
        watermark: '/settings/watermark/image',
      };
      if (!paths[kind])
        throw new AppError('INVALID_IMAGE', 'Unknown brand image.');
      const image = await client.get(paths[kind], {
        signal,
        params: { v: version || Date.now() },
        responseType: 'blob',
        headers: { Accept: 'image/*' },
      });
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const encoded = String(reader.result || '').split(',')[1];
          // Some file responses use application/octet-stream. Determine the
          // image MIME from its bytes rather than passing that type to Image.
          const type = encoded?.startsWith('iVBORw0KGgo')
            ? 'png'
            : encoded?.startsWith('/9j/')
              ? 'jpeg'
              : encoded?.startsWith('R0lGOD')
                ? 'gif'
                : /^UklGR.{6}XRUJQ/.test(encoded || '')
                  ? 'webp'
                  : null;
          if (!type)
            return reject(
              new AppError(
                'INVALID_IMAGE',
                'The server did not return a supported brand image.',
              ),
            );
          resolve(`data:image/${type};base64,${encoded}`);
        };
        reader.onerror = () =>
          reject(
            new AppError('IMAGE_READ_FAILED', 'Unable to read brand image.'),
          );
        reader.onabort = () =>
          reject(new AppError('CANCELED', 'Brand image loading canceled.'));
        reader.readAsDataURL(image);
      });
    },
    watermark: signal => get('/settings/watermark', undefined, signal),
    designNumber: signal => get('/settings/design-number', undefined, signal),
    outroAnimations: signal =>
      get('/studio/logo-outro-animations', undefined, signal),
    themes: (garmentType, signal) =>
      get(
        '/themes',
        garmentType ? { garment_type: garmentType } : undefined,
        signal,
      ),
    relations: signal => get('/relations', undefined, signal),
    planVideo: body =>
      client.post('/studio/plan-video', body, { retries: 0, timeout: 120000 }),
    saveBrandKit: body => client.put('/settings/brand-kit', body),
    saveWatermark: body => client.put('/settings/watermark', body),
    saveDesignNumber: body => client.put('/settings/design-number', body),
    savePreviewImage: body =>
      client.put('/settings/brand-kit/preview-image', body),
    renderBrandPreview: body =>
      client.post('/settings/brand-kit/preview', body, {
        responseType: 'blob',
      }),
    taxonomy: (field, params, signal) =>
      get(`/taxonomy/${encodeURIComponent(field)}`, params, signal),
    async studioOptions(segment, signal) {
      if (aggregateOptions) {
        try {
          return await get(
            '/studio/options',
            segment ? { segment } : undefined,
            signal,
          );
        } catch (error) {
          if (error.status !== 404) throw error;
          aggregateOptions = false;
        }
      }
      const fields = {
        ethnicity: 'ethnicity',
        hair: 'hair',
        poses: 'pose',
        backgrounds: 'background',
        fittings: 'fitting',
        shoes: 'shoes',
        accessories: 'accessories',
        sleeve_lengths: 'sleeve_length',
        bottom_lengths: 'bottom_length',
      };
      const entries = Object.entries(fields);
      const [summary, ...results] = await Promise.all([
        get('/taxonomy', undefined, signal),
        ...entries.map(([, field]) =>
          get(
            `/taxonomy/${field}`,
            { ...(segment ? { segment } : {}), flat: true },
            signal,
          ),
        ),
      ]);
      return {
        segment: summary.segments || [],
        ...Object.fromEntries(
          entries.map(([key], index) => [key, results[index]]),
        ),
      };
    },
    generate: body =>
      client.post('/product-studio/jobs', body, {
        retries: 0,
        timeout: 120000,
      }),
    job: (id, signal) =>
      get(`/jobs/${encodeURIComponent(id)}`, undefined, signal),
    run: (id, signal) =>
      get(`/runs/${encodeURIComponent(id)}`, { v: Date.now() }, signal),
    regenerate: (id, body) =>
      client.post(`/runs/${encodeURIComponent(id)}/approval`, body, {
        retries: 0,
        timeout: 120000,
      }),
    upscale: (id, tier, video = false) =>
      client.post(
        `/studio/runs/${encodeURIComponent(id)}/${video ? 'upscale-video' : 'upscale'}`,
        { tier, force: false },
        { retries: 0, timeout: 120000 },
      ),
    request(name, { path = {}, query, body, signal } = {}) {
      const endpoint = xtensoftEndpoints[name];
      if (!endpoint)
        throw new AppError('UNKNOWN_ENDPOINT', 'Unknown Xtensoft endpoint.');
      const url = endpoint.path.replace(/\{([^}]+)\}/g, (_, key) => {
        if (path[key] === undefined || path[key] === '')
          throw new AppError(
            'MISSING_PARAMETER',
            `Missing endpoint parameter: ${key}`,
          );
        return encodeURIComponent(String(path[key]));
      });
      const options = {
        params: query,
        signal,
        public: endpoint.public,
        withCredentials: /^\/auth\/(login|refresh|logout)$/.test(url),
        retries: 0,
      };
      return ['get', 'delete'].includes(endpoint.method)
        ? client[endpoint.method](url, options)
        : client[endpoint.method](url, body, options);
    },
  };
}

export const xtensoftApi = createXtensoftApi(api);

export function mediaSource(value) {
  const raw = mediaUri(value);
  if (!raw || typeof raw !== 'string') return null;
  const path = raw.trim();
  if (/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(path))
    return { uri: path };
  if (
    !path ||
    /^(?!https?:)[a-z][a-z\d+.-]*:/i.test(path) ||
    path.includes('\\')
  )
    return null;
  try {
    const base = new URL(config.network.apiBaseUrl);
    // RN's URL(base, relative) concatenates root paths instead of resolving them.
    // Construct an absolute URI first so /api/runs/... never becomes /api/api/runs/....
    const absolute = /^https?:\/\//i.test(path)
      ? path
      : path.startsWith('//')
        ? `${base.protocol}${path}`
        : path.startsWith('/')
          ? `${base.origin}${path}`
          : path.startsWith('api/')
            ? `${base.origin}/${path}`
            : `${base.href.replace(/\/?$/, '/')}${path}`;
    const url = new URL(absolute);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return null;
    const token = session.peekToken();
    return {
      uri: url.href,
      ...(token && url.origin === base.origin
        ? { headers: { Authorization: `Bearer ${token}` } }
        : {}),
    };
  } catch {
    return null;
  }
}
