// created by Lakshit Desai
const { createSession } = require('../../src/core/auth/createSession');
const value = (token = 'first', expiresAt = Date.now() + 3600000) => ({
  accessToken: token,
  refreshToken: 'refresh',
  expiresAt,
  user: { id: '1' },
  roles: ['admin'],
});
function fixture(refresh = jest.fn().mockResolvedValue(value('next'))) {
  let saved = null;
  const storage = {
    save: jest.fn(async v => {
      saved = v;
    }),
    read: jest.fn(async () => saved),
    clear: jest.fn(async () => {
      saved = null;
    }),
  };
  const cleanup = jest.fn();
  return {
    storage,
    cleanup,
    refresh,
    session: createSession({ storage, refresh, cleanup }),
  };
}

test('profile changes survive an overlapping token refresh and are persisted', async () => {
  let finishRefresh;
  const { session, storage } = fixture(
    () =>
      new Promise(resolve => {
        finishRefresh = resolve;
      }),
  );
  await session.login(value());
  const pending = session.refresh();
  const user = { id: '1', first_name: 'Updated', role: 'member' };
  await session.updateUser(user);
  finishRefresh(value('refreshed'));
  await pending;
  expect(session.snapshot().user).toEqual(user);
  expect(session.snapshot().roles).toEqual(['member']);
  expect(storage.save).toHaveBeenLastCalledWith(
    expect.objectContaining({
      accessToken: 'refreshed',
      user,
      roles: ['member'],
    }),
  );
});
test('login persists in credential adapter, restores and logs out', async () => {
  const { session, storage, cleanup } = fixture();
  await session.login(value());
  expect(storage.save).toHaveBeenCalled();
  expect(session.hasRole('admin')).toBe(true);
  await session.restore();
  expect(session.snapshot().authenticated).toBe(true);
  await session.logout();
  expect(storage.clear).toHaveBeenCalled();
  expect(cleanup).toHaveBeenCalled();
  expect(session.peekToken()).toBeNull();
});
test('concurrent token refresh is single flight', async () => {
  const { session, refresh } = fixture();
  await session.login(value('expired', 1));
  const values = await Promise.all(
    Array.from({ length: 10 }, () => session.getToken()),
  );
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(values.every(v => v === 'next')).toBe(true);
});
test('refresh failure invalidates and clears credentials', async () => {
  const { session, storage } = fixture(
    jest.fn().mockRejectedValue(new Error('Rejected')),
  );
  await session.login(value('expired', 1));
  await expect(session.getToken()).rejects.toThrow('Rejected');
  expect(session.snapshot().authenticated).toBe(false);
  expect(storage.clear).toHaveBeenCalled();
});
test('logout during refresh never resurrects session', async () => {
  let resolve;
  const promise = new Promise(r => {
    resolve = r;
  });
  const { session } = fixture(() => promise);
  await session.login(value());
  const refreshed = session.refresh();
  await session.logout();
  resolve(value('late'));
  await expect(refreshed).rejects.toMatchObject({ code: 'SESSION_CHANGED' });
  expect(session.peekToken()).toBeNull();
});
test('malformed session rejected without persistence', async () => {
  const { session, storage } = fixture();
  await expect(session.login({ accessToken: 'a' })).rejects.toMatchObject({
    code: 'INVALID_SESSION',
  });
  expect(storage.save).not.toHaveBeenCalled();
});
