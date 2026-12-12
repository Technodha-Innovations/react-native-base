// created by Lakshit Desai
import { AppError } from '../core/errors/AppError';

export function normalizeXtensoftSession(response, now = Date.now()) {
  const data = response?.data?.access_token ? response.data : response;
  if (
    !data?.access_token ||
    !Number.isFinite(Number(data.expires_in)) ||
    Number(data.expires_in) <= 0
  )
    throw new AppError(
      'INVALID_RESPONSE',
      'The sign-in response is missing a valid token or expiry.',
    );
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token || null,
    ...(!data.refresh_token ? { refreshMode: 'cookie' } : {}),
    expiresAt: now + Number(data.expires_in) * 1000,
    user: data.user || null,
    roles: data.user?.role ? [data.user.role] : [],
  };
}

export function createXtensoftAuth(publicApi) {
  return {
    async login(input) {
      return normalizeXtensoftSession(
        await publicApi.post('/auth/login', input, {
          public: true,
          retries: 0,
          withCredentials: true,
        }),
      );
    },
    async refresh(refreshToken) {
      return normalizeXtensoftSession(
        await publicApi.post(
          '/auth/refresh',
          refreshToken ? { refresh_token: refreshToken } : undefined,
          { public: true, retries: 0, withCredentials: true },
        ),
      );
    },
  };
}
