// created by Lakshit Desai
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import LineIcon from '../common/LineIcon';
import { StudioCard, StudioText, ws } from './WorkspaceComponents';
import { PlanningButton } from './PlanningComponents';
import { FestivalBadges } from './CalendarFestivals';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';
import {
  dateKey,
  monthKey,
  slotTitle,
  slotId,
  indiaParts,
} from '../../features/planning/planningModel';
import {
  calendarPostStatus,
  calendarStatuses,
} from '../../features/planning/calendarViewModel';

export function CalendarFilters({
  status,
  onStatus,
  showFestivals,
  onFestivals,
}) {
  return (
    <View style={styles.filters}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="Festivals"
        accessibilityState={{ checked: showFestivals }}
        onPress={() => onFestivals(!showFestivals)}
        style={[styles.chip, showFestivals && styles.festivalSelected]}
      >
        <View style={[styles.dot, { backgroundColor: '#A36C00' }]} />
        <StudioText weight="600" style={styles.filterLabel}>
          Festivals
        </StudioText>
        <LineIcon
          name={showFestivals ? 'check' : 'plus'}
          size={14}
          color="#A36C00"
          strokeWidth={2.2}
        />
      </Pressable>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 7, alignItems: 'center' }}
      >
        <StudioText weight="600" style={styles.filterHeading}>
          Post status
        </StudioText>
        {calendarStatuses.map(item => (
          <Pressable
            key={item.value}
            accessibilityRole="radio"
            accessibilityLabel={item.label}
            accessibilityState={{ checked: status === item.value }}
            onPress={() => onStatus(item.value)}
            style={[styles.chip, status === item.value && styles.chipSelected]}
          >
            {item.value !== 'all' ? (
              <View style={[styles.dot, { backgroundColor: item.color }]} />
            ) : null}
            <StudioText weight="500" style={styles.filterLabel}>
              {item.label}
            </StudioText>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

export function CalendarBoard({
  date,
  days,
  mode,
  slotsByDay,
  festivalsByDay,
  onSelect,
}) {
  const today = indiaParts(new Date()).day;
  return (
    <StudioCard style={styles.board}>
      <View testID={`calendar-${mode.toLowerCase()}-grid`} style={styles.grid}>
        {/* Headings follow the first shown day, so a custom week that
            starts on Wednesday reads We Th Fr Sa Su Mo Tu. */}
        {Array.from({ length: 7 }, (_, index) => {
          const day = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'][
            ((days[0]?.getDay() ?? 1) + index) % 7
          ];
          return (
            <StudioText key={day} style={styles.weekday}>
              {day}
            </StudioText>
          );
        })}
        {days.map(day => {
          const key = dateKey(day);
          const posts = slotsByDay[key] || [];
          const festivals = festivalsByDay[key] || [];
          const selected = key === dateKey(date);
          const tones = [
            ...new Set(posts.map(item => calendarPostStatus(item).color)),
          ];
          const dots = [
            ...tones,
            ...(festivals.length ? ['#A36C00'] : []),
          ].slice(0, 4);
          return (
            <View key={key} style={styles.cell}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${key}, ${posts.length} posts, ${festivals.length} festivals`}
                accessibilityState={{ selected }}
                onPress={() => onSelect(day)}
                style={[
                  styles.day,
                  key === today && styles.currentDay,
                  selected && styles.selectedDay,
                ]}
              >
                <StudioText
                  weight={selected || key === today ? '600' : '500'}
                  style={{
                    fontSize: 13,
                    color: selected
                      ? 'white'
                      : monthKey(day) === monthKey(date) || mode === 'Week'
                        ? c.text
                        : c.faint,
                  }}
                >
                  {day.getDate()}
                </StudioText>
                <View style={styles.dots}>
                  {dots.map((color, index) => (
                    <View
                      key={`${color}:${index}`}
                      style={[
                        styles.dot,
                        {
                          width: 4,
                          height: 4,
                          backgroundColor: selected ? 'white' : color,
                        },
                      ]}
                    />
                  ))}
                </View>
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={styles.key}>
        <View style={styles.keyItem}>
          <View style={[styles.dot, { backgroundColor: c.primary }]} />
          <StudioText style={styles.muted}>Post status dots</StudioText>
        </View>
        <View style={styles.keyItem}>
          <View style={[styles.dot, { backgroundColor: '#A36C00' }]} />
          <StudioText style={styles.muted}>Festivals</StudioText>
        </View>
      </View>
    </StudioCard>
  );
}

export function CalendarDayAgenda({
  date,
  posts,
  festivals,
  limit,
  onMore,
  onFestival,
  onPost,
  onNew,
  canPlan,
  filtered,
}) {
  const sorted = [...posts].sort((a, b) => {
    const left = Date.parse(a.scheduled_at || a.publish_at);
    const right = Date.parse(b.scheduled_at || b.publish_at);
    return Number.isFinite(left) && Number.isFinite(right)
      ? left - right
      : String(a.post_time || '').localeCompare(String(b.post_time || ''));
  });
  return (
    <StudioCard style={styles.agenda} testID="calendar-day-agenda">
      <View style={[ws.between, { gap: 12 }]}>
        <View style={{ flex: 1, gap: 4 }}>
          <StudioText weight="600" style={{ fontSize: 16, lineHeight: 23 }}>
            {date.toLocaleDateString('en-GB', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </StudioText>
          <StudioText style={styles.muted}>
            {posts.length} {posts.length === 1 ? 'post' : 'posts'} ·{' '}
            {festivals.length}{' '}
            {festivals.length === 1 ? 'festival' : 'festivals'}
          </StudioText>
        </View>
        <PlanningButton
          title="New post"
          icon="plus"
          onPress={onNew}
          disabled={!canPlan}
          style={{ minHeight: 38, paddingHorizontal: 12 }}
        />
      </View>
      <FestivalBadges festivals={festivals} onOpen={onFestival} />
      {sorted.length ? (
        sorted.slice(0, limit).map((post, index) => {
          const status = calendarPostStatus(post);
          const id = slotId(post);
          const timestamp = new Date(post.scheduled_at || post.publish_at);
          const time = Number.isFinite(timestamp.getTime())
            ? indiaParts(timestamp).time
            : post.post_time || '—';
          return (
            <Pressable
              key={`${id || 'post'}:${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Open ${slotTitle(post)}`}
              disabled={!id}
              onPress={() => onPost(id)}
              style={styles.event}
            >
              <StudioText weight="500" style={styles.eventTime}>
                {time}
              </StudioText>
              <View
                style={[styles.eventLine, { backgroundColor: status.color }]}
              />
              <View style={{ flex: 1, gap: 7 }}>
                <StudioText
                  weight="600"
                  style={{ fontSize: 14, lineHeight: 20 }}
                >
                  {slotTitle(post)}
                </StudioText>
                <View style={styles.eventMetadata}>
                  <View
                    style={[styles.dot, { backgroundColor: status.color }]}
                  />
                  <StudioText style={{ color: status.color, fontSize: 11 }}>
                    {status.label}
                  </StudioText>
                  {post.post_format || post.post_type ? (
                    <StudioText style={styles.muted}>
                      · {post.post_format || post.post_type}
                    </StudioText>
                  ) : null}
                </View>
                {post.sku ? (
                  <StudioText style={styles.muted}>{post.sku}</StudioText>
                ) : null}
              </View>
              <LineIcon name="chevron-right" size={18} color={c.faint} />
            </Pressable>
          );
        })
      ) : (
        <View style={styles.empty}>
          <StudioText weight="500" style={{ textAlign: 'center' }}>
            {filtered
              ? 'No matching posts on this day'
              : 'No posts planned for this day'}
          </StudioText>
          <StudioText style={[styles.muted, { textAlign: 'center' }]}>
            {filtered
              ? 'Choose another date or clear the post filters.'
              : 'Select another date or add a post to start planning.'}
          </StudioText>
        </View>
      )}
      {posts.length > limit ? (
        <PlanningButton
          secondary
          title="Show more posts"
          icon="chevron-down"
          onPress={onMore}
        />
      ) : null}
    </StudioCard>
  );
}

const styles = StyleSheet.create({
  board: {
    padding: 16,
    borderRadius: 22,
    gap: 18,
    borderWidth: 1,
    borderColor: c.border,
  },
  muted: { color: c.muted, fontSize: 11, lineHeight: 17 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 11,
    paddingBottom: 13,
    color: c.muted,
  },
  cell: {
    width: '14.2857%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  day: {
    width: '94%',
    maxWidth: 46,
    minHeight: 42,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  currentDay: { borderColor: c.paleBorder, backgroundColor: c.pale },
  selectedDay: { backgroundColor: c.primary, borderColor: c.primary },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 2, height: 5 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  key: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    borderTopWidth: 1,
    borderColor: c.border,
    paddingTop: 13,
  },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  filters: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'white',
    padding: 13,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
  },
  filterHeading: { color: c.muted, fontSize: 11 },
  filterLabel: { fontSize: 11, lineHeight: 17 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    minHeight: 36,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
    backgroundColor: c.background,
    paddingHorizontal: 10,
  },
  chipSelected: { borderColor: c.primary, backgroundColor: c.pale },
  festivalSelected: { borderColor: '#A36C00', backgroundColor: '#FFFAED' },
  agenda: {
    borderRadius: 22,
    padding: 17,
    gap: 18,
    borderWidth: 1,
    borderColor: c.border,
  },
  event: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 11,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderColor: c.border,
  },
  eventTime: { width: 40, fontSize: 12, lineHeight: 20 },
  eventLine: { width: 3, borderRadius: 2, alignSelf: 'stretch', minHeight: 45 },
  eventMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
  },
  empty: {
    backgroundColor: c.background,
    padding: 22,
    gap: 8,
    borderRadius: 14,
  },
});
