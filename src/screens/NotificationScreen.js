// created by Lakshit Desai
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  DesignAsset,
  HeroCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import { openWorkspacePage } from '../navigation/workspaceNavigation';
import {
  clearAllNotifications,
  clearNotification,
  markAllNotificationsRead,
  notificationUnread,
  openNotification,
  useNotifications,
} from '../features/notifications/notificationModel';
import LineIcon from '../components/common/LineIcon';
import { Alert } from '../components/common/CommonComponents';

function formatNotificationDate(value) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '';
  return date.toLocaleString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';

export default function NotificationScreen({ navigation }) {
  const query = useNotifications();
  const read = item => openNotification(item, navigation);
  const unreadCount = (query.data || []).filter(notificationUnread).length;
  function clearAll() {
    Alert.alert(
      'Clear all notifications?',
      'They will be removed from this list on this device and marked as read.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear all',
          style: 'destructive',
          onPress: () => clearAllNotifications(query.data || []),
        },
      ],
    );
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      backTo="Dashboard"
      pageTitle="Notifications"
      contentStyle={styles.content}
    >
      <HeroCard
        title="Notifications"
        description="Latest workspace activity and alerts."
        style={styles.hero}
      />
      {query.live ? (
        <WorkspaceRequestState query={query}>
          {query.data?.length ? (
            <View style={styles.group}>
              <View style={styles.actions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Mark all notifications read"
                  accessibilityState={{ disabled: !unreadCount }}
                  disabled={!unreadCount}
                  onPress={markAllNotificationsRead}
                  hitSlop={6}
                  style={styles.action}
                >
                  <LineIcon
                    name="check"
                    size={16}
                    color={unreadCount ? c.primary : c.faint}
                  />
                  <StudioText
                    weight="600"
                    style={[
                      styles.actionText,
                      !unreadCount && { color: c.faint },
                    ]}
                  >
                    Mark all as read
                  </StudioText>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Clear all notifications"
                  onPress={clearAll}
                  hitSlop={6}
                  style={styles.action}
                >
                  <LineIcon name="trash" size={16} color={c.error} />
                  <StudioText
                    weight="600"
                    style={[styles.actionText, { color: c.error }]}
                  >
                    Clear all
                  </StudioText>
                </Pressable>
              </View>
              <StudioText style={styles.summary}>
                {unreadCount
                  ? `${unreadCount} unread · ${query.data.length} total`
                  : `All caught up · ${query.data.length} total`}
              </StudioText>
              {query.data.map(item => {
                const unread = notificationUnread(item);
                return (
                  <View
                    key={item.id}
                    testID={`notification-${item.id}`}
                    style={[styles.row, unread && styles.unreadRow]}
                  >
                    {unread ? <View style={styles.unreadBar} /> : null}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Open ${unread ? 'unread' : 'read'} notification: ${item.title || 'Workspace update'}`}
                      onPress={() => read(item)}
                      style={styles.notification}
                    >
                      <View style={[styles.icon, unread && styles.unreadIcon]}>
                        <DesignAsset
                          id={
                            unread
                              ? 'notification-sign-in-primary'
                              : 'notification-sign-in-muted'
                          }
                        />
                      </View>
                      <View style={{ flex: 1, gap: 4 }}>
                        <View style={[ws.row, { gap: 8 }]}>
                          <StudioText
                            weight={unread ? '700' : '400'}
                            style={[
                              styles.title,
                              !unread && { color: '#5B6275' },
                            ]}
                          >
                            {item.title || 'Workspace update'}
                          </StudioText>
                          {unread ? (
                            <View style={styles.newBadge}>
                              <StudioText
                                weight="700"
                                style={styles.newBadgeText}
                              >
                                NEW
                              </StudioText>
                            </View>
                          ) : null}
                        </View>
                        <StudioText
                          style={[
                            styles.description,
                            !unread && { color: c.muted },
                          ]}
                        >
                          {item.message || item.body || ''}
                        </StudioText>
                        <StudioText style={styles.time}>
                          {item.created_at
                            ? formatNotificationDate(item.created_at)
                            : ''}
                          {unread ? '' : ' · Read'}
                        </StudioText>
                      </View>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Clear notification: ${item.title || 'Workspace update'}`}
                      onPress={() => clearNotification(item)}
                      hitSlop={6}
                      style={styles.clear}
                    >
                      <LineIcon name="close" size={16} color={c.faint} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.empty}>
              <LineIcon name="check" size={28} color={c.faint} />
              <StudioText weight="600" style={{ fontSize: 15 }}>
                You’re all caught up
              </StudioText>
              <StudioText style={{ color: c.muted, textAlign: 'center' }}>
                New sign-ins and workspace updates will appear here.
              </StudioText>
            </View>
          )}
        </WorkspaceRequestState>
      ) : (
        [
          ['TODAY', ['10 min ago', '2 hours ago']],
          [
            'YESTERDAY',
            [
              'Yesterday · 5:30 PM',
              'Yesterday · 11:00 AM',
              'Yesterday · 5:30 PM',
            ],
          ],
        ].map(([day, times], group) => (
          <View key={day} style={styles.group}>
            <StudioText
              weight="700"
              style={[styles.day, group === 1 && { color: c.muted }]}
            >
              {day}
            </StudioText>
            {times.map((time, index) => (
              <Pressable
                key={time + index}
                accessibilityRole="button"
                accessibilityLabel={`Review sign-in: ${time}`}
                accessibilityHint="Review account login sessions"
                onPress={() =>
                  openWorkspacePage(navigation, 'ProfileSecuritySessions')
                }
                style={[
                  styles.notification,
                  index < times.length - 1 && styles.divider,
                ]}
              >
                <View style={styles.icon}>
                  <DesignAsset
                    id={
                      group
                        ? 'notification-sign-in-muted'
                        : 'notification-sign-in-primary'
                    }
                  />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={ws.between}>
                    <StudioText weight="600" style={styles.title}>
                      New sign-in detected
                    </StudioText>
                    <StudioText weight="600" style={styles.time}>
                      {time}
                    </StudioText>
                  </View>
                  <StudioText style={styles.description}>
                    Someone just signed in to your account. If this was you, no
                    action is needed.
                  </StudioText>
                </View>
              </Pressable>
            ))}
          </View>
        ))
      )}
    </WorkspaceScreen>
  );
}
const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 0,
    paddingTop: 9,
    backgroundColor: 'white',
    gap: 0,
  },
  hero: {
    minHeight: 103,
    marginHorizontal: 12,
    marginRight: 20,
    marginBottom: 5,
  },
  group: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 4 },
  day: {
    color: c.primary,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1,
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
  },
  actionText: { color: c.primary, fontSize: 13 },
  summary: { color: c.muted, fontSize: 11, marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(197,197,212,0.35)',
    paddingLeft: 12,
    marginBottom: 2,
    borderRadius: 12,
    overflow: 'hidden',
  },
  unreadRow: { backgroundColor: '#F3F4FE', borderBottomColor: 'transparent' },
  unreadBar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: c.primary,
  },
  unreadIcon: { backgroundColor: 'white', borderRadius: 20 },
  newBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
    backgroundColor: c.primary,
  },
  newBadgeText: { color: 'white', fontSize: 9, lineHeight: 13 },
  clear: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  empty: { alignItems: 'center', gap: 8, padding: 40 },
  notification: {
    flex: 1,
    paddingVertical: 14,
    flexDirection: 'row',
    gap: 12,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: 'rgba(197,197,212,0.2)' },
  icon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  title: { fontSize: 15, lineHeight: 19, flexShrink: 1 },
  time: { fontSize: 10, lineHeight: 14, color: '#7B788E', letterSpacing: 0.2 },
  description: { fontSize: 14, lineHeight: 23.3, color: '#474555' },
});
