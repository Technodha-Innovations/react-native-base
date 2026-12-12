// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../common/LineIcon';
import { Alert, AppTextInput } from '../common/CommonComponents';
import {
  StudioText,
  StudioButton,
  requiredLabel,
  ws,
} from './WorkspaceComponents';
import WorkspaceDropdown from './WorkspaceDropdown';
import { openWorkspaceTab } from '../../navigation/workspaceNavigation';
import { workspaceColors as colors } from '../../designSystem/tokens/workspaceTokens';

export function PlanningTabs({ navigation, review = false }) {
  return (
    <View style={planningStyles.segments}>
      {[
        ['Calendar', 'Calendar'],
        ['ReviewApproval', 'Review'],
      ].map(([name, label], index) => (
        <Pressable
          key={name}
          accessibilityRole="tab"
          accessibilityState={{ selected: review === Boolean(index) }}
          onPress={() => openWorkspaceTab(navigation, name)}
          style={[
            planningStyles.segment,
            review === Boolean(index) && planningStyles.selected,
          ]}
        >
          <StudioText
            weight="600"
            style={{
              fontSize: 12,
              color: review === Boolean(index) ? 'white' : colors.primary,
            }}
          >
            {label}
          </StudioText>
        </Pressable>
      ))}
    </View>
  );
}
export function PlanningButton({
  secondary = false,
  destructive = false,
  icon = null,
  style,
  textStyle,
  ...props
}) {
  const outlined = secondary || destructive;
  return (
    <StudioButton
      icon={icon}
      variant={outlined ? 'outline' : 'primary'}
      style={[
        planningStyles.button,
        {
          backgroundColor: destructive
            ? colors.errorPale
            : secondary
              ? 'white'
              : '#4D50CC',
          borderColor: destructive ? '#F5B5AE' : colors.paleBorder,
          borderWidth: outlined ? 1 : 0,
        },
        style,
      ]}
      textStyle={[
        destructive && !props.disabled && { color: colors.error },
        textStyle,
      ]}
      {...props}
    />
  );
}
export function PlanningRadioGroup({ label, options, value, onChange }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {label ? (
        <StudioText
          weight="500"
          style={[planningStyles.label, { marginBottom: 8 }]}
        >
          {label}
        </StudioText>
      ) : null}
      <View style={planningStyles.radioRow}>
        {options.map(option => {
          const item =
            typeof option === 'string'
              ? { value: option, label: option }
              : option;
          const checked = value === item.value;
          // A used-up choice stays visible but greyed out and can't be picked.
          const off = Boolean(item.disabled) && !checked;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityLabel={item.label}
              accessibilityHint={off ? item.disabledHint : undefined}
              accessibilityState={{ checked, disabled: off }}
              disabled={off}
              onPress={() => onChange(item.value)}
              hitSlop={4}
              style={[
                planningStyles.radioOption,
                checked && planningStyles.radioOptionChecked,
                off && planningStyles.radioOptionOff,
              ]}
            >
              <View
                style={[
                  planningStyles.radio,
                  checked && { borderColor: colors.primary },
                  off && planningStyles.radioOff,
                ]}
              >
                {checked ? <View style={planningStyles.radioDot} /> : null}
              </View>
              <StudioText
                weight={checked ? '600' : '400'}
                style={{
                  fontSize: 12,
                  lineHeight: 16,
                  color: checked
                    ? colors.primary
                    : off
                      ? colors.faint
                      : colors.text,
                }}
              >
                {item.label}
              </StudioText>
              {off && item.note ? (
                <StudioText style={planningStyles.radioNote}>
                  {item.note}
                </StudioText>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
export function PlanningField({ label, hint, children, style }) {
  return (
    <View style={[{ gap: 10 }, style]}>
      <StudioText weight="500" style={planningStyles.label}>
        {requiredLabel(label)}
      </StudioText>
      {children}
      {hint ? (
        <StudioText style={planningStyles.muted}>{hint}</StudioText>
      ) : null}
    </View>
  );
}
// A field without its own hint gets one from its label, shown as a grey
// placeholder so an empty field never looks filled in.
export function inputPlaceholder(label) {
  const name = String(label || '')
    .replace(/\*|·\s*optional|\(optional\)/gi, '')
    .trim();
  // Keep acronyms such as SKU or INR intact.
  const lead = /^[A-Z][a-z]/.test(name)
    ? name.charAt(0).toLowerCase() + name.slice(1)
    : name;
  return name ? `Enter ${lead}` : '';
}
export function PlanningInput({ label, hint, placeholder, ...props }) {
  return (
    <PlanningField label={label} hint={hint}>
      <AppTextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        placeholder={placeholder ?? inputPlaceholder(label)}
        style={planningStyles.input}
        {...props}
      />
    </PlanningField>
  );
}
export function PlanningSelect({ label, hint, options, ...props }) {
  return (
    <PlanningField label={label} hint={hint}>
      <WorkspaceDropdown
        label={label}
        options={options}
        triggerStyle={planningStyles.input}
        {...props}
      />
    </PlanningField>
  );
}
export function PlanningCheck({ label, checked, onChange }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      hitSlop={6}
      style={[ws.row, { alignItems: 'flex-start', gap: 10 }]}
    >
      <View
        style={[
          planningStyles.checkbox,
          checked && { backgroundColor: colors.primary },
        ]}
      >
        {checked ? (
          <LineIcon name="check" size={12} color="white" strokeWidth={2.6} />
        ) : null}
      </View>
      {/* "simple" stops Android from measuring an extra blank line. */}
      <StudioText
        textBreakStrategy="simple"
        style={{ flex: 1, fontSize: 12, lineHeight: 18 }}
      >
        {requiredLabel(label)}
      </StudioText>
    </Pressable>
  );
}
export function PlanningNote({ title, icon, plain = false, children }) {
  if (icon)
    return (
      <View
        style={[
          planningStyles.note,
          planningStyles.iconNote,
          plain && planningStyles.plainNote,
        ]}
      >
        <LineIcon name={icon} size={18} color={colors.primary} />
        <View style={{ flex: 1, gap: 4 }}>
          {title ? (
            <StudioText
              weight="600"
              style={{
                color: plain ? colors.text : colors.primary,
                fontSize: 13,
              }}
            >
              {title}
            </StudioText>
          ) : null}
          <StudioText textBreakStrategy="simple" style={planningStyles.muted}>
            {children}
          </StudioText>
        </View>
      </View>
    );
  return (
    <View style={planningStyles.note}>
      {title ? (
        <StudioText
          weight="600"
          style={{ color: colors.primary, fontSize: 13 }}
        >
          {title}
        </StudioText>
      ) : null}
      <StudioText style={planningStyles.muted}>{children}</StudioText>
    </View>
  );
}
export function EmptyPlanning({ title, description }) {
  return (
    <View style={planningStyles.empty}>
      <StudioText weight="600" style={{ fontSize: 16 }}>
        {title}
      </StudioText>
      <StudioText style={[planningStyles.muted, { textAlign: 'center' }]}>
        {description}
      </StudioText>
    </View>
  );
}
export function Pagination({ page, total, pageSize, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <View style={{ gap: 12 }}>
      <StudioText style={planningStyles.muted}>
        Showing {total ? (page - 1) * pageSize + 1 : 0}–
        {Math.min(page * pageSize, total)} of {total}
      </StudioText>
      {pages > 1 ? (
        <View style={ws.row}>
          <PlanningButton
            secondary
            icon="chevron-left"
            title="Previous"
            disabled={page <= 1}
            onPress={() => onChange(page - 1)}
            style={{ flex: 1 }}
          />
          <StudioText>
            {page} / {pages}
          </StudioText>
          <PlanningButton
            secondary
            title="Next"
            icon="chevron-right"
            iconPosition="right"
            disabled={page >= pages}
            onPress={() => onChange(page + 1)}
            style={{ flex: 1 }}
          />
        </View>
      ) : null}
    </View>
  );
}
export function usePlanningAction({ onConflict } = {}) {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  async function run(action) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await action();
    } catch (error) {
      if (error.status === 409 && onConflict) {
        try {
          await onConflict();
        } catch {
          /* Preserve the original conflict message. */
        }
      }
      Alert.alert(
        'Unable to complete request',
        error.message || 'Please try again.',
      );
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, run };
}
export const planningStyles = StyleSheet.create({
  content: { paddingHorizontal: 16, gap: 16 },
  card: {
    borderWidth: 1,
    borderColor: '#DDE2F1',
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  hero: { marginRight: 0, minHeight: 126 },
  muted: { color: '#7583A3', fontSize: 11, lineHeight: 18 },
  label: { color: '#65759A', fontSize: 11, lineHeight: 15 },
  input: {
    backgroundColor: '#F7F8FC',
    borderColor: '#DEE3F3',
    borderWidth: 1,
    borderRadius: 12,
    minHeight: 44,
    fontSize: 12,
    paddingHorizontal: 12,
    color: colors.text,
  },
  button: { minHeight: 44, borderRadius: 12 },
  segments: {
    flexDirection: 'row',
    backgroundColor: '#EEF0FC',
    padding: 4,
    borderRadius: 13,
    gap: 12,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DFE3F2',
    backgroundColor: 'white',
  },
  selected: { backgroundColor: '#4D50CC', borderColor: '#4D50CC' },
  note: { backgroundColor: '#EEF0FC', borderRadius: 13, padding: 16, gap: 10 },
  iconNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  checks: { gap: 12 },
  plainNote: {
    backgroundColor: '#F7F8FB',
    borderWidth: 1,
    borderColor: '#E4E7EF',
  },
  empty: {
    backgroundColor: '#F7F8FC',
    borderRadius: 13,
    padding: 30,
    minHeight: 165,
    gap: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#9BA6C5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  radioRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  radioOption: {
    flexGrow: 1,
    flexBasis: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DEE3F3',
    backgroundColor: 'white',
  },
  radioOptionOff: { backgroundColor: '#EEF0F4', borderColor: '#E1E5EC' },
  radioOff: { borderColor: '#C9CFDA', backgroundColor: '#E1E5EC' },
  radioNote: { fontSize: 10, lineHeight: 14, color: colors.faint },
  radioOptionChecked: {
    borderColor: colors.primary,
    backgroundColor: '#F3F4FE',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#9BA6C5',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  radioDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.primary,
  },
  dropzone: {
    backgroundColor: '#F7F8FC',
    borderColor: '#C7D0F0',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 13,
    padding: 18,
    gap: 14,
  },
});
