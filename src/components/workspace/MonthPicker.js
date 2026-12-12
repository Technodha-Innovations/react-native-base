// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StudioText } from './WorkspaceComponents';
import LineIcon from '../common/LineIcon';
import { placeholderColor } from '../common/CommonComponents';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];
const FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const key = (year, index) => `${year}-${String(index + 1).padStart(2, '0')}`;
export const monthTitle = value => {
  const [year, month] = String(value || '').split('-');
  return FULL[Number(month) - 1] ? `${FULL[Number(month) - 1]} ${year}` : '';
};

// Month field with a year header and a 3 × 4 month grid, opened just below
// the field. `min` and `max` are YYYY-MM keys.
export default function MonthPicker({
  label = 'Month',
  value,
  onChange,
  min,
  max,
  placeholder = 'Select month',
  disabled = false,
}) {
  const trigger = useRef(null);
  const [anchor, setAnchor] = useState(null);
  const [year, setYear] = useState(
    Number(String(value || min || '').slice(0, 4)) || new Date().getFullYear(),
  );
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  function open() {
    Keyboard.dismiss();
    setYear(
      Number(String(value || min || '').slice(0, 4)) ||
        new Date().getFullYear(),
    );
    trigger.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );
  }
  const close = () => setAnchor(null);
  const minYear = min ? Number(min.slice(0, 4)) : -Infinity;
  const maxYear = max ? Number(max.slice(0, 4)) : Infinity;
  const panelHeight = 300;
  const top = anchor
    ? anchor.y + anchor.height + 6 + panelHeight >
      window.height - insets.bottom - 12
      ? Math.max(insets.top + 8, anchor.y - panelHeight - 6)
      : anchor.y + anchor.height + 6
    : 0;
  const width = anchor ? Math.min(anchor.width, window.width - 32) : 0;
  return (
    <View>
      <Pressable
        ref={trigger}
        collapsable={false}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${monthTitle(value) || placeholder}`}
        accessibilityState={{ expanded: Boolean(anchor), disabled }}
        disabled={disabled}
        onPress={open}
        style={[
          styles.field,
          anchor && styles.fieldActive,
          disabled && { opacity: 0.5 },
        ]}
      >
        <StudioText
          weight={value ? '600' : '400'}
          style={[styles.value, !value && { color: placeholderColor }]}
        >
          {monthTitle(value) || placeholder}
        </StudioText>
        <LineIcon name="calendar" size={20} color={c.muted} />
      </Pressable>
      {anchor ? (
        <Modal
          transparent
          visible
          animationType="fade"
          statusBarTranslucent
          onRequestClose={close}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close month picker"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          <View
            accessibilityViewIsModal
            testID="month-picker"
            style={[styles.panel, { top, left: Math.max(16, anchor.x), width }]}
          >
            <View style={styles.header}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous year"
                disabled={year <= minYear}
                accessibilityState={{ disabled: year <= minYear }}
                onPress={() => setYear(current => current - 1)}
                style={[styles.arrow, year <= minYear && styles.disabled]}
              >
                <LineIcon name="chevron-left" size={18} color={c.text} />
              </Pressable>
              <StudioText
                weight="700"
                accessibilityRole="header"
                style={styles.year}
              >
                {year}
              </StudioText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next year"
                disabled={year >= maxYear}
                accessibilityState={{ disabled: year >= maxYear }}
                onPress={() => setYear(current => current + 1)}
                style={[styles.arrow, year >= maxYear && styles.disabled]}
              >
                <LineIcon name="chevron-right" size={18} color={c.text} />
              </Pressable>
            </View>
            <View style={styles.grid}>
              {MONTHS.map((name, index) => {
                const month = key(year, index);
                const unavailable =
                  (min && month < min) || (max && month > max);
                const selected = month === value;
                return (
                  <Pressable
                    key={name}
                    accessibilityRole="radio"
                    accessibilityLabel={`${FULL[index]} ${year}`}
                    accessibilityState={{
                      checked: selected,
                      disabled: Boolean(unavailable),
                    }}
                    disabled={Boolean(unavailable)}
                    onPress={() => {
                      onChange(month);
                      close();
                    }}
                    style={[
                      styles.month,
                      selected && styles.monthSelected,
                      unavailable && styles.disabled,
                    ]}
                  >
                    <StudioText
                      weight="600"
                      style={[styles.monthText, selected && { color: 'white' }]}
                    >
                      {name}
                    </StudioText>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DEE3F3',
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldActive: { borderColor: c.primary },
  value: { flex: 1, fontSize: 14, lineHeight: 20, color: c.text },
  panel: {
    position: 'absolute',
    padding: 14,
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    boxShadow: '0px 12px 32px rgba(17,22,56,0.18)',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  year: { flex: 1, textAlign: 'center', fontSize: 16, lineHeight: 22 },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  month: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: 42,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#E5E8F0',
    backgroundColor: '#F5F6FA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthSelected: { backgroundColor: '#5A60D6', borderColor: '#5A60D6' },
  monthText: { fontSize: 13, lineHeight: 17, color: c.text },
  disabled: { opacity: 0.35 },
});
