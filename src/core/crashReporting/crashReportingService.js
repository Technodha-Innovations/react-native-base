// created by Lakshit Desai
import modules from '../../config/firebase.selected';
export function recordError(error) {
  if (modules.crashlytics)
    modules.crashlytics.recordError(
      modules.crashlytics.getCrashlytics(),
      new Error(error.code || error.name || 'ApplicationError'),
    );
}
export function setCrashCollectionEnabled(enabled) {
  if (modules.crashlytics)
    return modules.crashlytics.setCrashlyticsCollectionEnabled(
      modules.crashlytics.getCrashlytics(),
      enabled,
    );
}
