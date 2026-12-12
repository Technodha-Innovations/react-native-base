// created by Lakshit Desai
const { AppError } = require('../errors/AppError');
function validateSession(s) {
  if (
    !s ||
    typeof s.accessToken !== 'string' ||
    !s.accessToken ||
    (!(typeof s.refreshToken === 'string' && s.refreshToken) &&
      !(s.refreshMode === 'cookie' && s.refreshToken === null)) ||
    !Number.isFinite(s.expiresAt) ||
    s.expiresAt <= 0
  )
    throw new AppError(
      'INVALID_SESSION',
      'Backend must return accessToken, expiresAt and a refresh token or a managed refresh cookie',
    );
  return {
    accessToken: s.accessToken,
    refreshToken: s.refreshToken,
    ...(s.refreshMode === 'cookie' ? { refreshMode: 'cookie' } : {}),
    expiresAt: s.expiresAt,
    user: s.user || null,
    roles: Array.isArray(s.roles)
      ? s.roles.filter(r => typeof r === 'string')
      : [],
  };
}
function createSession({
  storage,
  refresh,
  cleanup = async () => {},
  now = Date.now,
}) {
  let current = null,
    flight = null,
    generation = 0;
  let userRevision = 0;
  const listeners = new Set();
  let writes = Promise.resolve();
  const emit = () => listeners.forEach(fn => fn(snapshot()));
  const snapshot = () => ({
    authenticated: !!current,
    user: current?.user || null,
    roles: current?.roles || [],
  });
  const persist = fn => {
    const work = writes.then(fn);
    writes = work.catch(() => {});
    return work;
  };
  async function logout() {
    generation++;
    current = null;
    flight = null;
    emit();
    const results = await Promise.allSettled([
      persist(() => storage.clear()),
      Promise.resolve().then(cleanup),
    ]);
    const failed = results.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
  }
  async function login(value) {
    const valid = validateSession(value);
    const gen = ++generation;
    await persist(() => storage.save(valid));
    if (gen === generation) {
      current = valid;
      emit();
    }
    return snapshot();
  }
  async function restore() {
    const gen = generation;
    const value = await persist(() => storage.read());
    if (gen !== generation) return snapshot();
    if (value) {
      try {
        current = validateSession(value);
        if (current.expiresAt <= now()) await refreshOnce();
      } catch (error) {
        await logout();
        throw error;
      }
    }
    emit();
    return snapshot();
  }
  async function updateUser(user) {
    if (!current) throw new AppError('UNAUTHORIZED', 'No active session');
    const gen = generation;
    await persist(async () => {
      if (gen !== generation || !current) return;
      const next = {
        ...current,
        user,
        roles: user?.role ? [user.role] : current.roles,
      };
      await storage.save(next);
      if (gen === generation) {
        current = next;
        userRevision++;
        emit();
      }
    });
  }
  async function refreshOnce() {
    if (flight) return flight;
    if (!current) throw new AppError('UNAUTHORIZED', 'No active session');
    const gen = generation,
      token = current.refreshToken,
      revision = userRevision;
    const task = (async () => {
      try {
        let next = validateSession(await refresh(token));
        if (gen !== generation)
          throw new AppError(
            'SESSION_CHANGED',
            'Session changed during refresh',
          );
        await persist(async () => {
          if (gen === generation) {
            if (revision !== userRevision)
              next = { ...next, user: current.user, roles: current.roles };
            await storage.save(next);
          }
        });
        if (gen !== generation)
          throw new AppError(
            'SESSION_CHANGED',
            'Session changed during refresh',
          );
        if (revision !== userRevision)
          next = { ...next, user: current.user, roles: current.roles };
        current = next;
        emit();
        return next.accessToken;
      } catch (error) {
        if (gen === generation) await logout();
        throw error;
      } finally {
        if (flight === task) flight = null;
      }
    })();
    flight = task;
    return task;
  }
  return {
    login,
    updateUser,
    logout,
    restore,
    refresh: refreshOnce,
    snapshot,
    subscribe: fn => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    peekToken: () => current?.accessToken || null,
    getToken: async () => {
      if (!current) return null;
      return current.expiresAt <= now() + 30000
        ? refreshOnce()
        : current.accessToken;
    },
    hasRole: role => current?.roles.includes(role) || false,
  };
}
module.exports = { createSession, validateSession };
