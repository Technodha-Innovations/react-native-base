// created by Lakshit Desai
const { createStorage } = require('../../src/core/storage/createStorage');
const { createQueue } = require('../../src/core/offline/createQueue');
const { sanitize, createLogger } = require('../../src/core/logging/logger');
function driver() {
  const data = new Map();
  return {
    data,
    getItem: async k => data.get(k) ?? null,
    setItem: async (k, v) => {
      data.set(k, v);
    },
    removeItem: async k => {
      data.delete(k);
    },
    getAllKeys: async () => [...data.keys()],
  };
}
test('namespace, expiration and scoped clearing preserve documents', async () => {
  let now = 100;
  const d = driver();
  const s = createStorage(d, { namespace: 'cache', now: () => now });
  const docs = createStorage(d, { namespace: 'documents' });
  await docs.save('a', 'kept');
  await s.save('a', 1, { ttlMs: 50 });
  expect(await s.read('a')).toBe(1);
  now = 151;
  expect(await s.read('a')).toBeNull();
  await s.clear();
  expect(await docs.read('a')).toBe('kept');
});
test('storage migrates old data and reports corruption', async () => {
  const d = driver();
  d.data.set('app:a', JSON.stringify({ version: 1, value: { old: true } }));
  const s = createStorage(d, {
    version: 2,
    migrations: { 2: v => ({ ...v, new: true }) },
  });
  expect(await s.read('a')).toEqual({ old: true, new: true });
  d.data.set('app:a', 'bad');
  await expect(s.read('a')).rejects.toMatchObject({ code: 'STORAGE_CORRUPT' });
  expect(await s.read('a')).toBeNull();
});
test('updates serialize without losing values', async () => {
  const s = createStorage(driver());
  await s.save('counter', 0);
  await Promise.all(
    Array.from({ length: 10 }, () => s.update('counter', v => v + 1)),
  );
  expect(await s.read('counter')).toBe(10);
});
test('queue requires safety policy and prevents duplicate operations', async () => {
  const q = createQueue({ storage: createStorage(driver()) });
  const send = jest.fn();
  q.register('preference', send);
  await expect(
    q.enqueue({ id: '1', type: 'preference' }),
  ).rejects.toMatchObject({ code: 'UNSAFE_OPERATION' });
  const op = {
    id: '1',
    type: 'preference',
    idempotencyKey: 'unique',
    safeToPersist: true,
    payload: { color: 'blue' },
  };
  await Promise.all([q.enqueue(op), q.enqueue(op)]);
  expect(await q.list()).toHaveLength(1);
  await Promise.all([q.flush(), q.flush()]);
  expect(send).toHaveBeenCalledTimes(1);
  expect(await q.list()).toEqual([]);
});
test('queue preserves failed work for explicit conflict handling', async () => {
  const q = createQueue({ storage: createStorage(driver()) });
  q.register('item', async () => {
    throw { code: 'CONFLICT' };
  });
  await q.enqueue({
    id: '1',
    type: 'item',
    idempotencyKey: 'k',
    safeToPersist: true,
    payload: {},
  });
  await expect(q.flush()).rejects.toMatchObject({ code: 'CONFLICT' });
  expect((await q.list())[0]).toMatchObject({
    attempts: 1,
    lastError: 'CONFLICT',
  });
});
test('logger redacts nested credentials and does not retain production diagnostics', () => {
  expect(
    sanitize({
      password: 'secret',
      nested: { accessToken: 'secret' },
      email: 'person@example.com',
    }),
  ).toEqual({
    password: '[REDACTED]',
    nested: { accessToken: '[REDACTED]' },
    email: '[REDACTED]',
  });
  const l = createLogger({ development: false, level: 'DEBUG' });
  l.error('event', { payload: { password: 'secret' } });
  expect(l.entries()).toEqual([]);
});
