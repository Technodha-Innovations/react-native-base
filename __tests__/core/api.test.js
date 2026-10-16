// created by Lakshit Desai
const { createApiClient } = require('../../src/core/api/createApiClient');
const { z } = require('zod');
const httpError = status => ({ response: { status, headers: {} } });
function fixture(options = {}) {
  const transport = {
    request: jest.fn().mockResolvedValue({ status: 200, data: { ok: true } }),
  };
  const api = createApiClient({
    baseURL: 'https://api.example.com',
    transport,
    delay: async () => {},
    random: () => 0,
    ...options,
  });
  return { api, transport };
}
test.each([400, 401, 403, 404, 408, 409, 422, 429, 500, 502, 503, 504])(
  'normalizes HTTP %s',
  async status => {
    const { api, transport } = fixture();
    transport.request.mockRejectedValue(httpError(status));
    await expect(api.get('/resource', { retries: 0 })).rejects.toMatchObject({
      status,
    });
  },
);
test('safe GET retries transient error, unsafe POST does not', async () => {
  const { api, transport } = fixture();
  transport.request
    .mockRejectedValueOnce(httpError(503))
    .mockResolvedValueOnce({ status: 200, data: 'ok' });
  await expect(api.get('/data')).resolves.toBe('ok');
  expect(transport.request).toHaveBeenCalledTimes(2);
  transport.request.mockReset().mockRejectedValue(httpError(503));
  await expect(api.post('/payments', { amount: 10 })).rejects.toMatchObject({
    status: 503,
  });
  expect(transport.request).toHaveBeenCalledTimes(1);
});
test('single refresh and exactly one authenticated replay after 401', async () => {
  const session = {
    getToken: jest.fn().mockResolvedValue('old'),
    peekToken: () => 'old',
    refresh: jest.fn().mockResolvedValue('new'),
  };
  const { api, transport } = fixture({ session });
  transport.request.mockRejectedValue(httpError(401));
  await expect(api.get('/data')).rejects.toMatchObject({ status: 401 });
  expect(session.refresh).toHaveBeenCalledTimes(1);
  expect(transport.request).toHaveBeenCalledTimes(2);
});
test('unsafe request is not replayed even on 401', async () => {
  const session = {
    getToken: async () => 'old',
    peekToken: () => 'old',
    refresh: jest.fn(),
  };
  const { api, transport } = fixture({ session });
  transport.request.mockRejectedValue(httpError(401));
  await expect(api.post('/orders', {})).rejects.toMatchObject({ status: 401 });
  expect(session.refresh).not.toHaveBeenCalled();
});
test('offline and missing backend fail before transport', async () => {
  const a = fixture({ online: () => false });
  await expect(a.api.get('/data')).rejects.toMatchObject({ code: 'OFFLINE' });
  expect(a.transport.request).not.toHaveBeenCalled();
  const b = fixture({ baseURL: null });
  await expect(b.api.get('/data')).rejects.toMatchObject({
    code: 'NOT_CONFIGURED',
  });
});
test.each(['https://evil.example/data', '//evil.example', '/\\evil.example'])(
  'rejects cross-origin URL %s',
  async url => {
    await expect(fixture().api.get(url)).rejects.toMatchObject({
      code: 'INVALID_URL',
    });
  },
);
test('supports AbortController and never retries cancellation', async () => {
  const { api, transport } = fixture();
  const controller = new AbortController();
  controller.abort();
  await expect(
    api.get('/data', { signal: controller.signal }),
  ).rejects.toMatchObject({ code: 'CANCELED' });
  expect(transport.request).not.toHaveBeenCalled();
});
test('malformed response fails contract; empty response is null', async () => {
  const { api, transport } = fixture();
  await expect(
    api.get('/data', { schema: z.object({ id: z.number() }) }),
  ).rejects.toMatchObject({ code: 'INVALID_RESPONSE' });
  transport.request.mockResolvedValue({ status: 204, data: '' });
  await expect(api.delete('/data')).resolves.toBeNull();
});
test('explicit GET deduplication shares a request', async () => {
  const { api, transport } = fixture();
  const [a, b] = await Promise.all([
    api.get('/data', { dedupeKey: 'resource' }),
    api.get('/data', { dedupeKey: 'resource' }),
  ]);
  expect(a).toEqual(b);
  expect(transport.request).toHaveBeenCalledTimes(1);
});
