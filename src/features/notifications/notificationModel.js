// created by Lakshit Desai
import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { Alert } from '../../components/common/CommonComponents';
import { preferences } from '../../core/storage/nativeStorage';
import { useAuthStore } from '../../store/stores';
import { xtensoftApi } from '../../services/xtensoftApi';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../../services/useXtensoftQuery';
import { responseItems } from '../../services/xtensoftModels';
import { openWorkspacePage } from '../../navigation/workspaceNavigation';

// The API has no delete, so cleared notifications are remembered on this
// device per user: one cut-off time for "Clear all" plus single cleared ids.
const emptyCleared = { before: 0, ids: [] };
export const useClearedNotifications = create(() => ({ byUser: {} }));
const clearedKey = userId => `notifications-cleared:${userId || 'guest'}`;
function clearedFor(userId) {
  return useClearedNotifications.getState().byUser[userId || 'guest'] || null;
}
function saveCleared(userId, value) {
  useClearedNotifications.setState(state => ({
    byUser: { ...state.byUser, [userId || 'guest']: value },
  }));
  Promise.resolve(preferences.save(clearedKey(userId), value)).catch(() => {});
}
async function loadCleared(userId) {
  if (clearedFor(userId)) return;
  let stored = null;
  try {
    stored = await preferences.read(clearedKey(userId));
  } catch {
    /* A damaged entry just means nothing is hidden. */
  }
  if (clearedFor(userId)) return;
  useClearedNotifications.setState(state => ({
    byUser: {
      ...state.byUser,
      [userId || 'guest']: {
        before: Number(stored?.before) || 0,
        ids: Array.isArray(stored?.ids) ? stored.ids.map(String) : [],
      },
    },
  }));
}
const createdTime = item => {
  const time = new Date(item.created_at || 0).getTime();
  return Number.isFinite(time) ? time : 0;
};
export function isCleared(item, cleared = emptyCleared) {
  return (
    cleared.ids.includes(String(item.id)) ||
    (cleared.before > 0 && createdTime(item) <= cleared.before)
  );
}

// Shared by the header popup and the Notifications page so both show the
// same list and stay in step after marking items read or clearing them.
export function useNotifications() {
  const userId = useAuthStore(state => state.user?.id);
  const cleared = useClearedNotifications(
    state => state.byUser[userId || 'guest'] || emptyCleared,
  );
  useEffect(() => {
    loadCleared(userId);
  }, [userId]);
  const query = useXtensoftQuery(['notifications'], async signal =>
    responseItems(
      await xtensoftApi.notifications({ page: 1, page_size: 50 }, signal),
    ),
  );
  const data = useMemo(
    () => query.data?.filter(item => !isCleared(item, cleared)),
    [query.data, cleared],
  );
  return { ...query, data };
}
function currentUser() {
  return useAuthStore.getState().user?.id;
}
// Clearing also marks the notification read so the bell count drops.
export async function clearNotification(item) {
  const userId = currentUser();
  const cleared = clearedFor(userId) || emptyCleared;
  saveCleared(userId, {
    ...cleared,
    ids: [...new Set([...cleared.ids, String(item.id)])],
  });
  try {
    if (notificationUnread(item)) await xtensoftApi.markRead(item.id);
    await refreshWorkspaceData();
  } catch {
    /* It is already hidden here; the read state syncs next time. */
  }
}
export async function clearAllNotifications(items = []) {
  const userId = currentUser();
  const newest = Math.max(Date.now(), ...items.map(createdTime));
  saveCleared(userId, { before: newest, ids: [] });
  try {
    if (items.some(notificationUnread)) await xtensoftApi.readAll();
    await refreshWorkspaceData();
  } catch {
    /* Hidden already; the read state syncs next time. */
  }
}
export const notificationUnread = item => !(item.is_read || item.read_at);
export function notificationTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  const minutes = Math.round((Date.now() - date.getTime()) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`;
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'Asia/Kolkata',
  });
}
export async function openNotification(item, navigation, { before } = {}) {
  try {
    if (notificationUnread(item)) await xtensoftApi.markRead(item.id);
    await refreshWorkspaceData();
    before?.();
    if (
      /sign.?in|session|security/i.test(
        `${item.category || ''} ${item.title || ''}`,
      )
    )
      openWorkspacePage(navigation, 'ProfileSecuritySessions');
    else if (item.message || item.body)
      Alert.alert(item.title || 'Notification', item.message || item.body);
  } catch (failure) {
    Alert.alert('Unable to open notification', failure.message);
  }
}
export async function markAllNotificationsRead() {
  try {
    await xtensoftApi.readAll();
    await refreshWorkspaceData();
  } catch (failure) {
    Alert.alert('Unable to mark notifications read', failure.message);
  }
}
