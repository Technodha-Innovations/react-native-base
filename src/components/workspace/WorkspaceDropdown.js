// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppTextInput, placeholderColor } from '../common/CommonComponents';
import { dropdownOptions } from '../../utils/dropdownOptions';
import { DesignAsset, StudioText } from './WorkspaceComponents';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

export default function WorkspaceDropdown({
  label,
  value,
  options,
  onChange,
  searchable = false,
  icon,
  triggerLabel,
  placeholder,
  allowCustom = false,
  triggerStyle,
  disabled = false,
  maxLength,
}) {
  const trigger = useRef(null);
  const [anchor, setAnchor] = useState(null);
  const [query, setQuery] = useState('');
  const [keyboardTop, setKeyboardTop] = useState(Infinity);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!anchor) return;
    const show = Keyboard.addListener('keyboardDidShow', event =>
      setKeyboardTop(event.endCoordinates.screenY),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardTop(Infinity),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, [anchor]);
  function close() {
    Keyboard.dismiss();
    setAnchor(null);
    setKeyboardTop(Infinity);
  }
  function open() {
    Keyboard.dismiss();
    setQuery('');
    trigger.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );
  }
  const choices = dropdownOptions(options);
  const shown =
    value === undefined || value === null || value === ''
      ? ''
      : choices.find(option => option.value === value)?.label || String(value);
  const filtered = choices.filter(option =>
    option.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const custom =
    allowCustom &&
    query.trim() &&
    !choices.some(
      option =>
        option.label.toLowerCase() === query.trim().toLowerCase() ||
        option.value.toLowerCase() === query.trim().toLowerCase(),
    );
  function choose(next) {
    close();
    onChange(next);
  }
  const panelWidth = Math.min(300, window.width - 32);
  const topEdge = insets.top + 8;
  const bottomEdge = Math.min(
    window.height - insets.bottom - 12,
    keyboardTop - 12,
  );
  const wantedHeight =
    (searchable ? 66 : 0) +
    Math.max(1, Math.min(choices.length, 6)) *
      Math.max(44, 20 * window.fontScale + 20) +
    16;
  const below = anchor ? anchor.y + anchor.height + 8 : topEdge;
  const above = anchor ? anchor.y - wantedHeight - 8 : topEdge;
  const top =
    below + Math.min(wantedHeight, 220) <= bottomEdge
      ? below
      : Math.max(topEdge, Math.min(above, bottomEdge - wantedHeight));
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Pressable
        ref={trigger}
        collapsable={false}
        accessibilityRole="button"
        accessibilityLabel={triggerLabel || `${label} filter: ${value}`}
        accessibilityHint={value || placeholder}
        accessibilityState={{ expanded: Boolean(anchor), disabled }}
        disabled={disabled}
        onPress={open}
        style={[
          styles.trigger,
          triggerStyle,
          anchor && styles.active,
          disabled && { opacity: 0.5 },
        ]}
      >
        {icon ? <DesignAsset id={icon} /> : null}
        <StudioText
          weight={shown ? '600' : '400'}
          numberOfLines={2}
          style={[styles.label, !shown && { color: placeholderColor }]}
        >
          {shown ||
            placeholder ||
            `Select ${String(label || 'an option').toLowerCase()}`}
        </StudioText>
        <View style={anchor && { transform: [{ rotate: '180deg' }] }}>
          <DesignAsset id="library-chevron-down" />
        </View>
      </Pressable>
      {anchor ? (
        <Modal
          transparent
          visible
          animationType="fade"
          statusBarTranslucent
          onRequestClose={close}
        >
          <View style={{ flex: 1 }}>
            <Pressable
              style={StyleSheet.absoluteFill}
              accessibilityRole="button"
              accessibilityLabel={`Close ${label.toLowerCase()} filter`}
              onPress={close}
            />
            <View
              accessibilityViewIsModal
              style={[
                styles.menu,
                {
                  left: Math.max(
                    16,
                    Math.min(anchor.x, window.width - panelWidth - 16),
                  ),
                  top,
                  width: panelWidth,
                  maxHeight: Math.max(80, bottomEdge - top),
                },
              ]}
            >
              {searchable ? (
                <View style={styles.search}>
                  <DesignAsset id="library-search" />
                  <AppTextInput
                    accessibilityLabel={
                      triggerLabel
                        ? `Search ${label}`
                        : `Search ${label.toLowerCase()} options`
                    }
                    placeholder={
                      allowCustom
                        ? 'Search or type your own value'
                        : label === 'Status'
                          ? 'Search statuses...'
                          : 'Search...'
                    }
                    value={query}
                    maxLength={maxLength}
                    onChangeText={setQuery}
                    returnKeyType="done"
                    submitBehavior="submit"
                    onSubmitEditing={() => {
                      if (allowCustom && query.trim()) choose(query.trim());
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    placeholderTextColor={placeholderColor}
                    selectionColor={c.primary}
                    containerStyle={{ flex: 1, marginVertical: 0 }}
                    style={styles.searchInput}
                  />
                </View>
              ) : null}
              <ScrollView
                keyboardShouldPersistTaps="handled"
                bounces={false}
                contentContainerStyle={{ padding: 7 }}
              >
                {custom ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Use ${query.trim()}`}
                    onPress={() => choose(query.trim())}
                    style={styles.option}
                  >
                    <StudioText weight="600" style={{ color: c.primary }}>
                      Use “{query.trim()}”
                    </StudioText>
                  </Pressable>
                ) : null}
                {filtered.map(option => (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityLabel={option.label}
                    accessibilityState={{ checked: value === option.value }}
                    onPress={() => {
                      choose(option.value);
                    }}
                    style={[
                      styles.option,
                      value === option.value && { backgroundColor: c.pale },
                    ]}
                  >
                    <StudioText
                      weight="600"
                      style={[
                        styles.optionText,
                        value === option.value && { color: c.primary },
                      ]}
                    >
                      {option.label}
                    </StudioText>
                  </Pressable>
                ))}
                {!filtered.length && !custom ? (
                  <StudioText style={styles.empty}>
                    No matching options.
                  </StudioText>
                ) : null}
                {allowCustom && value ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Clear ${label}`}
                    onPress={() => choose('')}
                    style={styles.option}
                  >
                    <StudioText style={{ color: c.danger }}>
                      Clear selection
                    </StudioText>
                  </Pressable>
                ) : null}
              </ScrollView>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
const styles = StyleSheet.create({
  trigger: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 9,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
  },
  active: {
    borderColor: c.primary,
    boxShadow: '0px 0px 0px 4px rgba(73,85,198,0.16)',
  },
  label: { flex: 1, fontSize: 11, lineHeight: 16 },
  menu: {
    position: 'absolute',
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    boxShadow: '0px 12px 36px rgba(17,22,56,0.14)',
    overflow: 'hidden',
  },
  search: {
    margin: 8,
    paddingHorizontal: 10,
    backgroundColor: c.background,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.paleBorder,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    fontFamily: f.inter,
    borderWidth: 0,
    minHeight: 44,
    backgroundColor: 'transparent',
    paddingHorizontal: 0,
    fontSize: 13,
    // Fixed colour: on a phone in dark mode the theme text is white, which
    // made typed text invisible on this light search box.
    color: c.text,
  },
  option: {
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    justifyContent: 'center',
  },
  optionText: { fontSize: 13, lineHeight: 20 },
  empty: { color: c.muted, padding: 16, fontSize: 13 },
});
