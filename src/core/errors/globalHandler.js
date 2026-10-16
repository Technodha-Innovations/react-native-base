// created by Lakshit Desai
import { logger } from '../../services/runtime';
import { recordError } from '../crashReporting/crashReportingService';
export function installGlobalErrorHandler(errorUtils = global.ErrorUtils) {
  if (!errorUtils?.getGlobalHandler || !errorUtils?.setGlobalHandler)
    return () => {};
  const previous = errorUtils.getGlobalHandler();
  const handler = (error, isFatal) => {
    logger.fatal('javascript.unhandled', {
      name: error?.name || 'Error',
      isFatal: !!isFatal,
    });
    try {
      recordError(error);
    } finally {
      previous?.(error, isFatal);
    }
  };
  errorUtils.setGlobalHandler(handler);
  return () => {
    if (errorUtils.getGlobalHandler() === handler)
      errorUtils.setGlobalHandler(previous);
  };
}
