// created by Lakshit Desai
import config from '../config/runtimeConfig';
import { session, logger } from '../services/runtime';
import { preferences, cache } from '../core/storage/nativeStorage';
import {
  useThemeStore,
  usePreferencesStore,
  useAuthStore,
} from '../store/stores';
import { queryClient } from '../core/api/queryClient';
import { hydrate } from '@tanstack/react-query';
import tokens from '../designSystem/tokens/themeTokens';
let flight;
export function bootstrap() {
  if (flight) return flight;
  flight = (async () => {
    const [mode, language] = await Promise.all([
      preferences.read('theme'),
      preferences.read('language'),
    ]);
    useThemeStore.getState().setMode(mode || tokens.mode);
    usePreferencesStore
      .getState()
      .setLanguage(language || config.localization.defaultLanguage);
    if (config.features.auth) await session.restore();
    else
      useAuthStore
        .getState()
        .setSession({ authenticated: false, user: null, roles: [] });
    // Only queries explicitly marked public/persistable can be restored.
    if (config.features.offline) {
      const saved = await cache.read('public-queries');
      if (saved) hydrate(queryClient, saved);
    }
    logger.info('bootstrap.ready', { environment: config.environment });
  })().catch(error => {
    flight = null;
    throw error;
  });
  return flight;
}
