// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppTextInput } from '../../components/common/CommonComponents';

import {
  SectionHeading,
  StudioButton,
  StudioCard,
  StudioText,
} from '../../components/workspace/WorkspaceComponents';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';
import { useWorkspaceProfile } from './workspaceProfile';

export default function AccountInformationPanel() {
  const { profile, save, loading, live } = useWorkspaceProfile();
  const [fields, setFields] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const emailRef = useRef(null);
  const submitting = useRef(false);
  const edited = useRef(false);
  useEffect(() => {
    if (!edited.current) setFields(profile);
  }, [profile]);

  async function saveProfile() {
    if (submitting.current || loading) return;
    const next = { name: fields.name.trim(), email: fields.email.trim() };
    if (!next.name) return setError('Enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.email))
      return setError('Enter a valid email address.');
    submitting.current = true;
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const updated = await save(next);
      edited.current = false;
      setFields(updated || next);
      setSaved(true);
    } catch (failure) {
      setError(
        failure?.message || 'Unable to save your profile. Please try again.',
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }
  return (
    <StudioCard>
      <SectionHeading
        title="Profile details"
        description={
          live
            ? 'Manage your name. Your email address is managed by your provider.'
            : 'Preview profile details are saved on this device.'
        }
      />
      {[
        ['name', 'Full name'],
        ['email', 'Email address'],
      ].map(([key, label]) => (
        <View key={key} style={{ gap: 7 }}>
          <StudioText weight="600" style={styles.label}>
            {label}
          </StudioText>
          <AppTextInput
            ref={key === 'email' ? emailRef : undefined}
            accessibilityLabel={label}
            placeholder={
              key === 'email' ? 'you@example.com' : 'Enter your full name'
            }
            value={fields[key]}
            onChangeText={value => {
              edited.current = true;
              setFields(current => ({ ...current, [key]: value }));
              setError('');
              setSaved(false);
            }}
            editable={!loading && !saving && !(live && key === 'email')}
            autoCapitalize={key === 'email' ? 'none' : 'words'}
            autoCorrect={false}
            autoComplete={key === 'email' ? 'email' : 'name'}
            keyboardType={key === 'email' ? 'email-address' : 'default'}
            returnKeyType={key === 'email' ? 'done' : 'next'}
            submitBehavior={key === 'email' ? 'blurAndSubmit' : 'submit'}
            onSubmitEditing={
              key === 'email' ? saveProfile : () => emailRef.current?.focus()
            }
            containerStyle={{ marginVertical: 0 }}
            style={styles.input}
          />
        </View>
      ))}
      {error ? (
        <StudioText accessibilityRole="alert" style={{ color: c.danger }}>
          {error}
        </StudioText>
      ) : null}
      {saved ? (
        <StudioText accessibilityRole="alert" style={{ color: c.success }}>
          {live ? 'Profile updated.' : 'Profile saved on this device.'}
        </StudioText>
      ) : null}
      <StudioButton
        title="Save profile"
        icon="check"
        onPress={saveProfile}
        loading={saving}
        disabled={loading}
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
    fontFamily: f.inter,
    fontSize: 12,
    color: c.text,
  },
});
