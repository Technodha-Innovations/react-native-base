// created by Lakshit Desai
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../common/LineIcon';
import BackendImage from './BackendImage';
import { StudioText } from './WorkspaceComponents';
import { PlanningButton } from './PlanningComponents';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { planningApi } from '../../services/planningApi';
import {
  formatSchedule,
  slotId,
  slotStatus,
  slotTitle,
} from '../../features/planning/planningModel';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

const statusTones = {
  pending: ['#FFF6E5', '#A15C07'],
  'pending approval': ['#FFF6E5', '#A15C07'],
  overdue: ['#FEF3F2', '#B42318'],
  approved: ['#ECFDF3', '#067647'],
  published: ['#ECFDF3', '#067647'],
  rejected: ['#FEF3F2', '#B42318'],
};

export default function ReviewPostCard({
  item,
  selectable,
  selected,
  onSelect,
  onOpen,
}) {
  const id = slotId(item);
  // The review list shows the original garment photo uploaded for the post.
  const preview = useXtensoftQuery(
    ['review-original-thumbnail', id, item.version],
    signal => planningApi.slotPhoto(id, item.version, signal, 'thumbnail'),
    { enabled: Boolean(id), staleTime: 300000 },
  );
  const thumbnail = preview.data || null;
  const title = slotTitle(item);
  const status = slotStatus(item);
  const [background, color] = statusTones[status.toLowerCase()] || [
    '#EEF0FC',
    c.primary,
  ];
  return (
    <View style={styles.card} testID={`review-post-${id}`}>
      <View style={styles.top}>
        {selectable ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={`Select ${title}`}
            accessibilityState={{ checked: selected }}
            onPress={() => onSelect(!selected)}
            hitSlop={10}
            style={styles.checkTarget}
          >
            <View style={[styles.checkbox, selected && styles.checked]}>
              {selected ? (
                <LineIcon
                  name="check"
                  size={13}
                  color="white"
                  strokeWidth={2.8}
                />
              ) : null}
            </View>
          </Pressable>
        ) : null}
        <View style={styles.thumbnail}>
          {thumbnail ? (
            <BackendImage
              source={thumbnail}
              label={`${title} original photo`}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              compact
            />
          ) : (
            <StudioText style={styles.placeholder}>
              {preview.isFetching ? 'Loading…' : 'No preview'}
            </StudioText>
          )}
        </View>
        <View style={styles.body}>
          <StudioText weight="600" numberOfLines={2} style={styles.title}>
            {title}
          </StudioText>
          <StudioText style={styles.date} numberOfLines={1}>
            {formatSchedule(item.scheduled_at || item.scheduled_date)}
          </StudioText>
          <View style={[styles.badge, { backgroundColor: background }]}>
            <StudioText weight="600" style={[styles.badgeText, { color }]}>
              {status.charAt(0).toUpperCase() + status.slice(1)}
            </StudioText>
          </View>
        </View>
      </View>
      <PlanningButton
        secondary
        title="Review post"
        icon="eye"
        onPress={onOpen}
        style={styles.action}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#DDE2F1',
    borderRadius: 14,
    padding: 12,
    gap: 12,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  checkTarget: {
    width: 28,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#9BA6C5',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  checked: { backgroundColor: c.primary, borderColor: c.primary },
  tick: { color: 'white', fontSize: 12, lineHeight: 14 },
  thumbnail: {
    width: 64,
    height: 80,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#EEF0FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: { color: c.muted, fontSize: 9, textAlign: 'center' },
  body: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontSize: 14, lineHeight: 19, color: c.text },
  date: { fontSize: 11, lineHeight: 16, color: c.muted },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 2,
  },
  badgeText: { fontSize: 10, lineHeight: 14 },
  action: { minHeight: 40 },
});
