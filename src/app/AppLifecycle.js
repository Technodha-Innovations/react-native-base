// created by Lakshit Desai
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { dehydrate } from '@tanstack/react-query';
import { focusManager, queryClient } from '../core/api/queryClient';
import { cache } from '../core/storage/nativeStorage';
import { session, logger } from '../services/runtime';
import { events } from '../core/events/eventBus';
import config from '../config/runtimeConfig';
import { installGlobalErrorHandler } from '../core/errors/globalHandler';
export function useAppLifecycle() {
  useEffect(() => {
    const restoreErrorHandler = installGlobalErrorHandler();
    let backgroundAt = null;
    let disposed = false;
    const sub = AppState.addEventListener('change', state => {
      focusManager.setFocused(state === 'active');
      events.emit(`app.${state}`);
      if (
        state === 'active' &&
        backgroundAt &&
        config.features.auth &&
        Date.now() - backgroundAt > config.auth.sessionTimeoutMinutes * 60000
      )
        session
          .logout()
          .catch(e => logger.error('session.timeout', { code: e.code }));
      if (state === 'background') {
        backgroundAt = Date.now();
        if (config.features.offline) {
          const data = dehydrate(queryClient, {
            shouldDehydrateQuery: q =>
              q.meta?.persist === true &&
              q.meta?.public === true &&
              q.state.status === 'success',
          });
          cache
            .save('public-queries', data, { ttlMs: config.offline.cacheTtlMs })
            .catch(e => {
              if (!disposed) logger.warn('cache.persist', { code: e.code });
            });
        }
      }
    });
    return () => {
      disposed = true;
      sub.remove();
      restoreErrorHandler();
    };
  }, []);
}
