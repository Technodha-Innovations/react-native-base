// created by Lakshit Desai
const axios = require('axios').default;
const { AppError, normalizeError } = require('../errors/AppError');
const safeMethods = new Set(['get', 'head', 'options']);
const sleep = (ms, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new AppError('CANCELED', 'Request canceled'));
      return;
    }
    const finish = () => {
      signal?.removeEventListener('abort', cancel);
      resolve();
    };
    const timer = setTimeout(finish, ms);
    const cancel = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
      reject(new AppError('CANCELED', 'Request canceled'));
    };
    signal?.addEventListener('abort', cancel, { once: true });
  });
function createApiClient({
  baseURL,
  timeout = 15000,
  session,
  online = () => true,
  logger,
  transport,
  delay = sleep,
  random = Math.random,
}) {
  const http =
    transport ||
    axios.create({ baseURL, timeout, headers: { Accept: 'application/json' } });
  let nextId = 0;
  const inflight = new Map();
  async function execute(method, url, body, options = {}) {
    if (!baseURL)
      throw new AppError(
        'NOT_CONFIGURED',
        'Set the active API base URL in config/app.config.json',
      );
    // Absolute URLs could exfiltrate the bearer token. All calls must stay under the configured origin.
    if (
      typeof url !== 'string' ||
      !url.startsWith('/') ||
      url.startsWith('//') ||
      url.includes('\\') ||
      /[\r\n]/.test(url)
    )
      throw new AppError(
        'INVALID_URL',
        'Use a relative API path beginning with /',
      );
    if (!online()) throw new AppError('OFFLINE', 'No internet connection');
    const correlationId = `rn-${Date.now().toString(36)}-${++nextId}`;
    let refreshed = false,
      attempt = 0;
    while (true) {
      if (options.signal?.aborted)
        throw new AppError('CANCELED', 'Request canceled');
      const token = options.public ? null : await session?.getToken();
      const start = Date.now();
      try {
        const response = await http.request({
          method,
          url,
          data: body,
          params: options.params,
          timeout: options.timeout || timeout,
          signal: options.signal,
          responseType: options.responseType || 'json',
          withCredentials: options.withCredentials,
          onUploadProgress: options.onUploadProgress,
          onDownloadProgress: options.onDownloadProgress,
          headers: {
            ...options.headers,
            'X-Request-ID': correlationId,
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          maxRedirects: 0,
        });
        logger?.debug('api.response', {
          method,
          status: response.status,
          durationMs: Date.now() - start,
          correlationId,
        });
        if (options.schema) {
          const parsed = options.schema.safeParse(response.data);
          if (!parsed.success)
            throw new AppError(
              'INVALID_RESPONSE',
              'Response does not match the API contract',
            );
          return parsed.data;
        }
        return response.status === 204 ? null : response.data;
      } catch (raw) {
        const error = normalizeError(raw);
        logger?.warn('api.failure', {
          method,
          code: error.code,
          status: error.status,
          durationMs: Date.now() - start,
          correlationId,
        });
        if (
          error.status === 401 &&
          !options.public &&
          !refreshed &&
          session?.peekToken()
        ) {
          // An unsafe request is not replayed after auth refresh without explicit consent.
          if (!safeMethods.has(method) && !options.retryAfterRefresh)
            throw error;
          refreshed = true;
          if (session.peekToken() === token) await session.refresh();
          continue;
        }
        const retry =
          safeMethods.has(method) &&
          error.retryable &&
          error.code !== 'CANCELED' &&
          attempt < (options.retries ?? 2);
        if (!retry) throw error;
        const retryAfter = Number(raw.response?.headers?.['retry-after']);
        const backoff =
          Number.isFinite(retryAfter) && retryAfter > 0
            ? Math.min(retryAfter * 1000, 30000)
            : Math.min(500 * 2 ** attempt + random() * 200, 10000);
        attempt++;
        await delay(backoff, options.signal);
      }
    }
  }
  function request(method, url, body, options = {}) {
    // Sharing AbortSignals across callers is unsafe; deduplication is explicit and limited to GET without a signal.
    const key =
      method === 'get' && options.dedupeKey && !options.signal
        ? options.dedupeKey
        : null;
    if (key && inflight.has(key)) return inflight.get(key);
    const promise = execute(method, url, body, options);
    if (key) {
      inflight.set(key, promise);
      promise
        .finally(() => {
          if (inflight.get(key) === promise) inflight.delete(key);
        })
        .catch(() => {});
    }
    return promise;
  }
  return {
    get: (u, o) => request('get', u, undefined, o),
    post: (u, b, o) => request('post', u, b, o),
    put: (u, b, o) => request('put', u, b, o),
    patch: (u, b, o) => request('patch', u, b, o),
    delete: (u, o) => request('delete', u, o?.data, o),
    upload: (u, form, o) => request('post', u, form, o),
    download: (u, o) =>
      request('get', u, undefined, { ...o, responseType: 'blob' }),
  };
}
module.exports = { createApiClient };
