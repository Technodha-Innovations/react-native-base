// created by Lakshit Desai
import adapters from '../../config/firebase.selected';
import { Platform } from 'react-native';
import { navigate, validateAppRoute } from '../../navigation/navigationService';
import { useNotificationStore } from '../../store/stores';
import { logger } from '../../services/runtime';
const seen = new Map();
let stop = null;
function accept(message) {
  const id = message.messageId;
  if (!id) return true;
  if (seen.has(id)) return false;
  seen.set(id, Date.now());
  if (seen.size > 100) seen.delete(seen.keys().next().value);
  return true;
}
function route(message) {
  const name = message?.data?.route;
  if (!name) return;
  try {
    validateAppRoute(name);
    navigate(name);
  } catch {
    logger.warn('notification.invalid_route');
  }
}
export function registerBackgroundNotifications() {
  const m = adapters.messaging;
  if (m)
    m.setBackgroundMessageHandler(m.getMessaging(), async message => {
      if (accept(message))
        logger.info('notification.background', { received: true });
    });
}
export async function startNotifications({
  registerDeviceToken,
  onForeground,
  onError = error => logger.warn('notification.failure', { code: error.code }),
} = {}) {
  if (stop) return stop;
  const m = adapters.messaging;
  if (!m) return () => {};
  const messaging = m.getMessaging();
  const unsubscribers = [];
  await m.setAutoInitEnabled(messaging, true);
  if (Platform.OS === 'ios') await m.registerDeviceForRemoteMessages(messaging);
  // Permission is requested by a feature after user intent, never during app bootstrap.
  const token = await m.getToken(messaging);
  await registerDeviceToken?.(token);
  unsubscribers.push(
    m.onTokenRefresh(messaging, next => {
      Promise.resolve(registerDeviceToken?.(next)).catch(onError);
    }),
  );
  unsubscribers.push(
    m.onMessage(messaging, message => {
      if (accept(message)) {
        useNotificationStore
          .getState()
          .setNotification({ lastMessageId: message.messageId });
        onForeground?.(message);
      }
    }),
  );
  unsubscribers.push(
    m.onNotificationOpenedApp(messaging, message => {
      if (accept(message)) route(message);
    }),
  );
  const initial = await m.getInitialNotification(messaging);
  if (initial && accept(initial)) route(initial);
  stop = () => {
    unsubscribers.forEach(fn => fn());
    stop = null;
  };
  return stop;
}
export async function removeNotificationToken(unregisterDeviceToken) {
  const m = adapters.messaging;
  if (!m) return;
  stop?.();
  try {
    const token = await m.getToken(m.getMessaging());
    await unregisterDeviceToken?.(token);
  } finally {
    await m.deleteToken(m.getMessaging());
    await m.setAutoInitEnabled(m.getMessaging(), false);
    seen.clear();
  }
}
export async function requestNotificationPermission() {
  const m = adapters.messaging;
  if (!m) throw new Error('Enable Firebase messaging first');
  return m.requestPermission(m.getMessaging());
}
