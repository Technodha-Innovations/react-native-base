// created by Lakshit Desai
import modules from '../../config/firebase.selected';
const allowedEvents = new Set(['screen_view', 'app_open']);
export async function setAnalyticsConsent(enabled) {
  if (modules.analytics)
    await modules.analytics.setAnalyticsCollectionEnabled(
      modules.analytics.getAnalytics(),
      enabled,
    );
}
export async function logEvent(name, properties = {}) {
  if (!modules.analytics) return;
  if (!allowedEvents.has(name))
    throw new Error('Register an event and review its privacy contract first');
  const params =
    typeof properties.screen_name === 'string'
      ? { screen_name: properties.screen_name.slice(0, 80) }
      : {};
  await modules.analytics.logEvent(
    modules.analytics.getAnalytics(),
    name,
    params,
  );
}
