// created by Lakshit Desai
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  DesignAsset,
  HeroCard,
  StudioCard,
  StudioText,
  WorkspaceScreen,
} from './WorkspaceComponents';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';
import { useWorkspaceProfile } from '../../features/account/workspaceProfile';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { xtensoftApi } from '../../services/xtensoftApi';
import { responseItems } from '../../services/xtensoftModels';
import ProfileAvatarEditor from '../../features/account/ProfileAvatarEditor';

export default function AccountSettingsLayout({
  navigation,
  tab,
  onTabChange,
  children,
}) {
  const { profile } = useWorkspaceProfile();
  const sessions = useXtensoftQuery(['sessions'], async signal =>
    responseItems(await xtensoftApi.sessions(signal)),
  );
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="Account"
      pageTitle="Account Settings"
    >
      <HeroCard
        title="Account Settings"
        description="Manage your account details, security settings, and active sessions."
        style={{ minHeight: 111, paddingBottom: 15 }}
      />
      <View style={styles.tabs}>
        {[
          [
            'Profile',
            'Account Info',
            'Account information',
            'settings-profile',
          ],
          [
            'Password',
            'Password',
            'Password',
            tab === 'Password'
              ? 'settings-password-active'
              : 'settings-password',
          ],
          [
            'Sessions',
            'Security',
            'Security',
            tab === 'Sessions'
              ? 'settings-sessions-active'
              : 'settings-sessions',
          ],
        ].map(([section, label, accessibleLabel, icon]) => (
          <Pressable
            key={section}
            accessibilityRole="tab"
            accessibilityLabel={accessibleLabel}
            accessibilityState={{ selected: tab === section }}
            onPress={() => onTabChange(section)}
            style={[styles.tab, tab === section && { backgroundColor: c.pale }]}
          >
            <DesignAsset id={icon} />
            <StudioText
              style={[styles.tabLabel, tab === section && { color: c.primary }]}
            >
              {label}
            </StudioText>
            {section === 'Sessions' ? (
              <StudioText style={styles.sessionCount}>
                {sessions.live ? (sessions.data?.length ?? '—') : 3}
              </StudioText>
            ) : null}
          </Pressable>
        ))}
      </View>
      <StudioCard style={{ alignItems: 'center', gap: 12 }}>
        <ProfileAvatarEditor profile={profile} editable={tab === 'Profile'} />
        <View style={{ gap: 4, alignItems: 'center' }}>
          <StudioText style={styles.name}>{profile.name}</StudioText>
          <StudioText style={styles.email}>{profile.email}</StudioText>
        </View>
      </StudioCard>
      {children}
    </WorkspaceScreen>
  );
}
const styles = StyleSheet.create({
  tabs: {
    flexDirection: 'row',
    gap: 3,
    padding: 3,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: 'white',
    borderRadius: 11,
  },
  tab: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    flexDirection: 'row',
    gap: 5,
    minHeight: 48,
    paddingHorizontal: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 16,
    includeFontPadding: false,
    flexShrink: 1,
    textAlign: 'center',
    color: c.muted,
  },
  sessionCount: { fontSize: 9, lineHeight: 11, color: c.primary },
  name: { fontFamily: f.bold, fontSize: 20, lineHeight: 25 },
  email: { fontSize: 11, lineHeight: 16.5, color: c.muted },
});
