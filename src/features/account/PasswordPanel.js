// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../../components/common/LineIcon';
import { Alert, AppTextInput } from '../../components/common/CommonComponents';
import { isXtensoftApiEnabled, xtensoftApi } from '../../services/xtensoftApi';
import { normalizeXtensoftSession } from '../../services/xtensoftAuth';
import { session } from '../../services/runtime';
import { refreshWorkspaceData } from '../../services/useXtensoftQuery';

import {
  SectionHeading,
  StudioButton,
  StudioCard,
  StudioText,
  unavailableFeature,
} from '../../components/workspace/WorkspaceComponents';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

const placeholders = {
  current: 'Enter your current password',
  next: 'At least 8 characters',
  confirm: 'Re-enter the new password',
};
export default function PasswordPanel() {
  const [fields, setFields] = useState({});
  // Each field has its own eye button to show or hide what was typed.
  const [shown, setShown] = useState({});
  const refs = useRef({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  async function updatePassword() {
    if (submitting.current) return;
    if (!fields.current || !fields.next || !fields.confirm)
      return setError('Complete all three password fields.');
    if (fields.next !== fields.confirm)
      return setError('The new passwords do not match.');
    if (isXtensoftApiEnabled() && fields.next.length < 8)
      return setError('Use at least 8 characters for your new password.');
    setError('');
    if (!isXtensoftApiEnabled()) {
      unavailableFeature();
      return;
    }
    submitting.current = true;
    setSaving(true);
    try {
      const response = await xtensoftApi.changePassword({
        current_password: fields.current,
        new_password: fields.next,
        confirm_password: fields.confirm,
      });
      await session.login(normalizeXtensoftSession(response));
      setFields({});
      setShown({});
      await refreshWorkspaceData();
      Alert.alert(
        'Password updated',
        'Your password has been changed. Review your active devices in Security.',
      );
    } catch (failure) {
      setError(failure.message || 'Unable to update your password.');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <StudioCard>
      <SectionHeading
        title="Change password"
        description="Choose a strong password for your account."
      />
      {[
        ['current', 'Current password', 'current-password'],
        ['next', 'New password', 'new-password'],
        ['confirm', 'Confirm new password', 'new-password'],
      ].map(([key, label, autoComplete]) => (
        <View key={key} style={{ gap: 7 }}>
          <StudioText weight="600" style={styles.label}>
            {label}
          </StudioText>
          <View>
            <AppTextInput
              editable={!saving}
              ref={node => {
                refs.current[key] = node;
              }}
              accessibilityLabel={label}
              placeholder={placeholders[key]}
              value={fields[key] || ''}
              onChangeText={value => {
                setFields(current => ({ ...current, [key]: value }));
                setError('');
              }}
              autoComplete={autoComplete}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry={!shown[key]}
              containerStyle={{ marginVertical: 0 }}
              style={styles.input}
              returnKeyType={key === 'confirm' ? 'done' : 'next'}
              submitBehavior={key === 'confirm' ? 'blurAndSubmit' : 'submit'}
              onSubmitEditing={
                key === 'confirm'
                  ? updatePassword
                  : () =>
                      refs.current[
                        key === 'current' ? 'next' : 'confirm'
                      ]?.focus()
              }
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${shown[key] ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
              onPress={() =>
                setShown(current => ({ ...current, [key]: !current[key] }))
              }
              hitSlop={6}
              style={styles.eye}
            >
              <LineIcon
                name={shown[key] ? 'eye-off' : 'eye'}
                size={18}
                color={c.muted}
              />
            </Pressable>
          </View>
        </View>
      ))}
      {error ? (
        <StudioText accessibilityRole="alert" style={{ color: c.danger }}>
          {error}
        </StudioText>
      ) : null}
      <StudioButton
        title="Update password"
        icon="check"
        onPress={updatePassword}
        loading={saving}
      />
    </StudioCard>
  );
}
const styles = StyleSheet.create({
  label: { fontSize: 11, lineHeight: 13 },
  input: {
    height: 46,
    minHeight: 46,
    borderColor: c.paleBorder,
    backgroundColor: c.pale,
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingRight: 48,
    fontFamily: f.inter,
    fontSize: 12,
    color: c.text,
  },
  eye: {
    position: 'absolute',
    right: 2,
    top: 0,
    width: 44,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
