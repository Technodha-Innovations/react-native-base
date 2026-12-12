// created by Lakshit Desai
import config from '../config/runtimeConfig';
import { createLogger } from '../core/logging/logger';
import { createApiClient } from '../core/api/createApiClient';
import { createSession } from '../core/auth/createSession';
import {
  credentials,
  clearSessionData,
  offlineStorage,
} from '../core/storage/nativeStorage';
import { createQueue } from '../core/offline/createQueue';
import { useNetworkStore, useAuthStore } from '../store/stores';
import { queryClient } from '../core/api/queryClient';
import {
  authAdapter as projectAuthAdapter,
  unregisterDeviceToken,
} from './projectAdapters';
import { firebaseRestAdapter } from '../core/auth/firebaseRestAdapter';
import { AppError } from '../core/errors/AppError';
import { createXtensoftAuth } from './xtensoftAuth';
export const logger = createLogger({
  development: __DEV__ && config.security.diagnostics,
  level: config.network.logLevel,
});
export const offlineQueue = createQueue({
  storage: offlineStorage,
  maxOperations: config.offline.maxOperations,
});
export const publicApi = createApiClient({
  baseURL: config.network.apiBaseUrl,
  timeout: config.network.timeoutMs,
  logger,
  online: () => useNetworkStore.getState().reachable !== false,
});
const selectedAuth =
  projectAuthAdapter ||
  (config.features.auth &&
  config.flags.xtensoftApi &&
  config.auth.adapter === 'jwt'
    ? createXtensoftAuth(publicApi)
    : null) ||
  (config.features.auth && config.auth.adapter === 'firebase'
    ? firebaseRestAdapter(config.firebasePublic?.apiKey)
    : null);
export async function login(input) {
  if (selectedAuth) return session.login(await selectedAuth.login(input));
  if (config.auth.adapter !== 'jwt')
    throw new AppError(
      'AUTH_ADAPTER_REQUIRED',
      'Implement the native OIDC PKCE adapter in services/projectAdapters.js',
    );
  return session.login(
    await publicApi.post('/auth/login', input, { public: true, retries: 0 }),
  );
}
export const session = createSession({
  storage: credentials,
  refresh: refreshToken => {
    if (selectedAuth) return selectedAuth.refresh(refreshToken);
    if (config.auth.adapter !== 'jwt')
      throw new AppError(
        'AUTH_ADAPTER_REQUIRED',
        'OIDC refresh adapter required',
      );
    return publicApi.post(
      config.auth.refreshPath,
      { refreshToken },
      { public: true, retries: 0 },
    );
  },
  cleanup: async () => {
    const results = await Promise.allSettled([
      Promise.resolve().then(() => selectedAuth?.logout?.()),
      queryClient.cancelQueries().finally(() => queryClient.clear()),
      offlineQueue.clear(),
      clearSessionData(),
      ...(config.features.notifications
        ? [
            import('../core/notifications/firebase').then(m =>
              m.removeNotificationToken(unregisterDeviceToken),
            ),
          ]
        : []),
    ]);
    const failed = results.find(result => result.status === 'rejected');
    if (failed)
      throw new AppError(
        'LOGOUT_CLEANUP',
        'Session ended; one or more cleanup adapters failed',
        { cause: failed.reason },
      );
  },
});
session.subscribe(value => useAuthStore.getState().setSession(value));
export const api = createApiClient({
  baseURL: config.network.apiBaseUrl,
  timeout: config.network.timeoutMs,
  session,
  logger,
  online: () => useNetworkStore.getState().reachable !== false,
});
export async function logout() {
  try {
    if (config.flags.xtensoftApi && session.peekToken())
      await api.post('/auth/logout', undefined, {
        retries: 0,
        withCredentials: true,
      });
  } finally {
    await session.logout();
  }
}
