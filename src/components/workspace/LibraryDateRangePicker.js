// created by Lakshit Desai
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LineIcon from '../common/LineIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StudioText } from './WorkspaceComponents';
import {
  dateKey,
  dateFromKey,
  dateRangeFor,
  rangeShortcuts,
} from '../../features/library/libraryModel';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

const monthLabel = date =>
  date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
const readable = key =>
  dateFromKey(key)?.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

function CalendarMonth({
  month,
  minKey,
  maxKey,
  draft,
  onSelect,
  showTitle = true,
}) {
  // Weeks run Monday–Sunday, matching the Calendar, so a chosen week is one
  // highlighted row.
  const offset = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Math.ceil((offset + days) / 7) * 7;
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 12 }}>
      {showTitle ? (
        <StudioText weight="700" style={styles.month}>
          {monthLabel(month)}
        </StudioText>
      ) : null}
      <View style={styles.grid}>
        {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(day => (
          <View key={day} style={styles.daySlot}>
            <StudioText style={styles.weekday}>{day}</StudioText>
          </View>
        ))}
        {Array.from({ length: cells }, (_, index) => {
          const day = index - offset + 1;
          if (day < 1 || day > days)
            return <View key={index} style={styles.daySlot} />;
          const date = new Date(month.getFullYear(), month.getMonth(), day, 12);
          const key = dateKey(date),
            disabled = Boolean(
              (maxKey && key > maxKey) || (minKey && key < minKey),
            );
          const endpoint = key === draft.start || key === draft.end;
          const selected =
            endpoint ||
            (draft.start && draft.end && key > draft.start && key < draft.end);
          return (
            <Pressable
              key={index}
              accessibilityRole="button"
              accessibilityLabel={`Select ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`}
              accessibilityState={{ disabled, selected: Boolean(selected) }}
              disabled={disabled}
              onPress={() => onSelect(key)}
              style={[
                styles.daySlot,
                selected && { backgroundColor: c.pale },
                endpoint && { backgroundColor: c.primary, borderRadius: 10 },
              ]}
            >
              <StudioText
                weight="600"
                style={[
                  styles.day,
                  disabled && { color: '#CED3DF' },
                  endpoint && { color: 'white' },
                ]}
              >
                {day}
              </StudioText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function LibraryDateRangePicker({
  value,
  onApply,
  onClose,
  now = new Date(),
  allowFuture = false,
  minimumDate,
  maximumDate,
  selectionModes = ['range', 'week', 'month'],
  initialSelection = 'range',
}) {
  const { width, fontScale } = useWindowDimensions();
  const wide = width >= 800 && fontScale < 1.4;
  const today = dateKey(now);
  const minKey = minimumDate;
  const maxKey = maximumDate || (!allowFuture ? today : null);
  const [selectionMode, setSelectionMode] = useState(
    selectionModes.includes(initialSelection)
      ? initialSelection
      : selectionModes[0],
  );
  const initial = dateFromKey(value?.start) || now;
  const [month, setMonth] = useState(
    new Date(initial.getFullYear(), initial.getMonth(), 1, 12),
  );
  const [draft, setDraft] = useState(value || { start: null, end: null });
  const [shortcut, setShortcut] = useState('Custom Range');
  function choose(key) {
    setShortcut('Custom Range');
    if (selectionMode !== 'range') {
      const date = dateFromKey(key);
      let start = new Date(date),
        end = new Date(date);
      if (selectionMode === 'week') {
        start.setDate(date.getDate() - ((date.getDay() + 6) % 7));
        end = new Date(start);
        end.setDate(start.getDate() + 6);
      }
      // A custom week: the tapped day and the six days after it.
      if (selectionMode === 'days7') {
        end = new Date(start);
        end.setDate(start.getDate() + 6);
      }
      if (selectionMode === 'month') {
        start = new Date(date.getFullYear(), date.getMonth(), 1, 12);
        end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
      }
      setDraft({
        start: minKey && dateKey(start) < minKey ? minKey : dateKey(start),
        end: maxKey && dateKey(end) > maxKey ? maxKey : dateKey(end),
      });
      return;
    }
    setDraft(current =>
      !current.start || current.end
        ? { start: key, end: null }
        : key < current.start
          ? { start: key, end: current.start }
          : { start: current.start, end: key },
    );
  }
  function quick(label) {
    setSelectionMode('range');
    setShortcut(label);
    if (label === 'Custom Range') {
      setDraft({ start: null, end: null });
      return;
    }
    const range = dateRangeFor(label, now);
    setDraft(range);
    const first = dateFromKey(range.start);
    setMonth(new Date(first.getFullYear(), first.getMonth(), 1, 12));
  }
  const valid = Boolean(
    draft.start &&
    draft.end &&
    draft.start <= draft.end &&
    (!maxKey || draft.end <= maxKey) &&
    (!minKey || draft.start >= minKey),
  );
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityRole="button"
          accessibilityLabel="Close date range"
          onPress={onClose}
        />
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.heading}>
            <StudioText
              accessibilityRole="header"
              weight="700"
              style={{ fontSize: 18, lineHeight: 26 }}
            >
              {selectionModes.length === 1
                ? {
                    day: 'Choose date',
                    week: 'Choose week',
                    days7: 'Choose week start',
                    month: 'Choose month',
                  }[selectionModes[0]] || 'Choose date range'
                : 'Choose date range'}
            </StudioText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close date picker"
              onPress={onClose}
              style={styles.close}
            >
              <LineIcon name="close" size={20} color={c.text} />
            </Pressable>
          </View>
          {selectionModes.length > 1 ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 6,
                paddingHorizontal: 16,
                paddingBottom: 8,
              }}
            >
              {selectionModes.map(mode => (
                <Pressable
                  key={mode}
                  accessibilityRole="radio"
                  accessibilityLabel={
                    {
                      range: 'Custom range',
                      week: 'Custom week',
                      month: 'Custom month',
                    }[mode]
                  }
                  accessibilityState={{ checked: selectionMode === mode }}
                  onPress={() => {
                    setSelectionMode(mode);
                    setDraft({ start: null, end: null });
                  }}
                  style={[
                    styles.shortcut,
                    selectionMode === mode && { backgroundColor: c.primary },
                  ]}
                >
                  <StudioText
                    style={[
                      styles.shortcutText,
                      selectionMode === mode && { color: 'white' },
                    ]}
                  >
                    {
                      {
                        range: 'Custom range',
                        week: 'Custom week',
                        month: 'Custom month',
                      }[mode]
                    }
                  </StudioText>
                </Pressable>
              ))}
            </View>
          ) : null}
          <ScrollView
            bounces={false}
            contentContainerStyle={{ flexDirection: wide ? 'row' : 'column' }}
          >
            {selectionModes.includes('range') ? (
              <View
                style={[
                  styles.shortcuts,
                  wide
                    ? { width: 170 }
                    : { flexDirection: 'row', flexWrap: 'wrap' },
                ]}
              >
                {rangeShortcuts.map(label => (
                  <Pressable
                    key={label}
                    accessibilityRole="radio"
                    accessibilityLabel={label}
                    accessibilityState={{ checked: shortcut === label }}
                    onPress={() => quick(label)}
                    style={[
                      styles.shortcut,
                      shortcut === label && { backgroundColor: c.primary },
                    ]}
                  >
                    <StudioText
                      weight="600"
                      style={[
                        styles.shortcutText,
                        shortcut === label && { color: 'white' },
                      ]}
                    >
                      {label}
                    </StudioText>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={{ flex: 1, padding: 16, gap: 8 }}>
              <View style={styles.arrows}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                  disabled={Boolean(
                    minKey && dateKey(month).slice(0, 7) <= minKey.slice(0, 7),
                  )}
                  onPress={() =>
                    setMonth(
                      new Date(
                        month.getFullYear(),
                        month.getMonth() - 1,
                        1,
                        12,
                      ),
                    )
                  }
                  style={styles.arrow}
                >
                  <LineIcon name="chevron-left" size={20} color={c.muted} />
                </Pressable>
                {!wide ? (
                  <StudioText
                    weight="700"
                    accessibilityRole="header"
                    accessibilityLiveRegion="polite"
                    style={[styles.month, styles.monthBetween]}
                  >
                    {monthLabel(month)}
                  </StudioText>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  disabled={Boolean(
                    maxKey && dateKey(month).slice(0, 7) >= maxKey.slice(0, 7),
                  )}
                  accessibilityState={{
                    disabled:
                      month.getFullYear() > now.getFullYear() ||
                      (month.getFullYear() === now.getFullYear() &&
                        month.getMonth() >= now.getMonth()),
                  }}
                  onPress={() =>
                    setMonth(
                      new Date(
                        month.getFullYear(),
                        month.getMonth() + 1,
                        1,
                        12,
                      ),
                    )
                  }
                  style={styles.arrow}
                >
                  <LineIcon name="chevron-right" size={20} color={c.muted} />
                </Pressable>
              </View>
              <View style={{ flexDirection: 'row', gap: 20 }}>
                <CalendarMonth
                  month={month}
                  minKey={minKey}
                  maxKey={maxKey}
                  draft={draft}
                  onSelect={choose}
                  showTitle={wide}
                />
                {wide ? (
                  <CalendarMonth
                    month={
                      new Date(month.getFullYear(), month.getMonth() + 1, 1, 12)
                    }
                    minKey={minKey}
                    maxKey={maxKey}
                    draft={draft}
                    onSelect={choose}
                  />
                ) : null}
              </View>
            </View>
          </ScrollView>
          <View style={styles.footer}>
            <StudioText accessibilityLiveRegion="polite" style={styles.summary}>
              {!draft.start
                ? 'Pick a start date'
                : !draft.end
                  ? 'Pick an end date'
                  : `${readable(draft.start)} – ${readable(draft.end)}`}
            </StudioText>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Cancel date range"
                onPress={onClose}
                style={styles.button}
              >
                <StudioText weight="600">Cancel</StudioText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Apply date range"
                disabled={!valid}
                accessibilityState={{ disabled: !valid }}
                onPress={() => {
                  if (valid) {
                    if (selectionMode === 'range') onApply(draft);
                    else onApply(draft, selectionMode);
                  }
                }}
                style={[
                  styles.button,
                  {
                    backgroundColor: c.primary,
                    borderColor: c.primary,
                    opacity: valid ? 1 : 0.5,
                  },
                ]}
              >
                <StudioText weight="600" style={{ color: 'white' }}>
                  Apply
                </StudioText>
              </Pressable>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,22,56,0.24)',
  },
  card: {
    width: '100%',
    maxWidth: 990,
    maxHeight: '94%',
    borderRadius: 20,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
    boxShadow: '0px 16px 48px rgba(17,22,56,0.16)',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 20,
    paddingRight: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderColor: c.border,
  },
  close: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortcuts: { backgroundColor: c.background, padding: 10, gap: 4 },
  shortcut: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    justifyContent: 'center',
  },
  shortcutText: { fontSize: 12, lineHeight: 18 },
  month: { textAlign: 'center', fontSize: 15, lineHeight: 22 },
  arrows: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  monthBetween: { flex: 1 },
  arrow: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  daySlot: {
    width: '14.285714%',
    minHeight: 40,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekday: { fontSize: 10, lineHeight: 16, color: c.faint },
  day: { fontSize: 12, lineHeight: 20 },
  footer: {
    borderTopWidth: 1,
    borderColor: c.border,
    backgroundColor: c.background,
    padding: 16,
    gap: 12,
    alignItems: 'flex-end',
  },
  summary: {
    alignSelf: 'flex-start',
    fontSize: 12,
    lineHeight: 20,
    color: c.muted,
  },
  button: {
    minHeight: 44,
    minWidth: 82,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
  },
});
