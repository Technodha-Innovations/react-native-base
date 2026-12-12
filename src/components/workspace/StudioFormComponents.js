// created by Lakshit Desai
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../common/LineIcon';
import WorkspaceDropdown from './WorkspaceDropdown';
import { StudioText, requiredLabel, ws } from './WorkspaceComponents';
import { useErrorAnchor } from '../common/KeyboardScreenContext';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

// Wraps a custom form block (such as the image upload) so a red error there
// is also scrolled to after a failed submit.
export function ErrorAnchor({ error, children, style }) {
  const anchor = useErrorAnchor(Boolean(error));
  return (
    <View ref={anchor} style={style}>
      {children}
    </View>
  );
}

export function StudioField({ label, hint, error, children, style }) {
  const anchor = useErrorAnchor(Boolean(error));
  const required = hint === 'Required';
  return (
    <View ref={anchor} style={[{ gap: 7 }, style]}>
      <View style={ws.between}>
        <StudioText
          weight="600"
          style={[formStyles.label, error && { color: c.error }]}
        >
          {requiredLabel(required ? `${label} *` : label)}
        </StudioText>
        {hint ? (
          <StudioText
            style={[formStyles.hint, required && formStyles.required]}
          >
            {hint}
          </StudioText>
        ) : null}
      </View>
      {children}
      {error ? (
        <StudioText accessibilityRole="alert" style={formStyles.error}>
          {error}
        </StudioText>
      ) : null}
    </View>
  );
}

export function StudioSelect({
  label,
  hint,
  error,
  placeholder,
  value,
  onChange,
  options,
  allowCustom = true,
  style,
  disabled = false,
}) {
  return (
    <StudioField label={label} hint={hint} error={error} style={style}>
      <WorkspaceDropdown
        label={label}
        triggerLabel={label}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        options={options}
        allowCustom={allowCustom}
        searchable
        disabled={disabled}
        triggerStyle={[formStyles.select, error && formStyles.invalid]}
      />
    </StudioField>
  );
}
export function StudioCheckbox({
  label,
  description,
  value,
  onChange,
  disabled = false,
}) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[formStyles.checkboxRow, disabled && formStyles.rowOff]}
    >
      <View
        style={[
          formStyles.checkbox,
          value && { borderColor: c.primary, backgroundColor: c.primary },
          disabled && formStyles.checkboxOff,
        ]}
      >
        {value ? (
          <LineIcon name="check" size={11} color="white" strokeWidth={2.8} />
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <StudioText
          weight="500"
          style={[formStyles.checkboxLabel, disabled && formStyles.textOff]}
        >
          {label}
        </StudioText>
        <StudioText
          style={[
            formStyles.checkboxDescription,
            disabled && formStyles.textOff,
          ]}
        >
          {description}
        </StudioText>
      </View>
    </Pressable>
  );
}

export function StepHeading({ number, title, description }) {
  return (
    <View style={formStyles.stepHeading}>
      <View style={formStyles.stepNumber}>
        <StudioText weight="600" style={formStyles.stepNumberText}>
          {number}
        </StudioText>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <StudioText weight="600" style={formStyles.stepTitle}>
          {title}
        </StudioText>
        <StudioText style={formStyles.stepDescription}>
          {description}
        </StudioText>
      </View>
    </View>
  );
}

export const formStyles = StyleSheet.create({
  label: { fontSize: 11, lineHeight: 13 },
  hint: { color: c.muted, fontSize: 9, lineHeight: 12 },
  required: { color: c.error, fontWeight: '600' },
  select: {
    minHeight: 46,
    backgroundColor: c.background,
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  selectText: { flex: 1, fontSize: 12, lineHeight: 18 },
  input: {
    backgroundColor: c.background,
    borderColor: c.paleBorder,
    borderRadius: 9,
    minHeight: 46,
    paddingHorizontal: 11,
    paddingVertical: 11,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: f.inter,
    color: c.text,
  },
  error: { color: c.error, fontSize: 11, lineHeight: 16 },
  invalid: { borderColor: c.error, borderWidth: 1.5 },
  checkboxRow: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 9,
    backgroundColor: c.background,
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 14,
    height: 14,
    backgroundColor: 'white',
    borderColor: c.faint,
    borderWidth: 1,
    borderRadius: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A switched-off checkbox is greyed out so it clearly can't be used.
  rowOff: { backgroundColor: '#EEF0F4' },
  checkboxOff: { backgroundColor: '#E1E5EC', borderColor: '#C9CFDA' },
  textOff: { color: c.faint },
  checkboxLabel: { fontSize: 12, lineHeight: 15 },
  checkboxDescription: { color: c.muted, fontSize: 10, lineHeight: 15 },
  stepHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  stepNumber: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.pale,
  },
  stepNumberText: { fontSize: 13, lineHeight: 16, color: c.primary },
  stepTitle: { fontSize: 17, lineHeight: 21 },
  stepDescription: { color: c.muted, fontSize: 11, lineHeight: 16.5 },
  modalHeader: {
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  modalContent: { padding: 20, gap: 8, flexGrow: 1 },
  search: {
    borderColor: c.paleBorder,
    backgroundColor: c.background,
    fontFamily: f.inter,
    fontSize: 14,
    color: c.text,
  },
  option: {
    minHeight: 48,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 9,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
});
