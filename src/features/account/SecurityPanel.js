// created by Lakshit Desai
import { Alert } from '../../components/common/CommonComponents';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  DesignAsset,
  SectionHeading,
  StudioCard,
  StudioText,
  unavailableFeature,
  ws,
} from '../../components/workspace/WorkspaceComponents';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';
import { useAuth } from '../../core/auth/AuthProvider';
import { xtensoftApi } from '../../services/xtensoftApi';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../../services/useXtensoftQuery';
import { responseItems } from '../../services/xtensoftModels';
import WorkspaceRequestState from '../../components/workspace/WorkspaceRequestState';

const sessions = [
  ['This device', '19:08', '17:07'],
  ['Signed-in device', '18:25', '10:53'],
  ['Signed-in device', '10:51', '10:49'],
];
export default function SecurityPanel({ navigation }) {
  const auth = useAuth();
  const query = useXtensoftQuery(['sessions'], async signal =>
    responseItems(await xtensoftApi.sessions(signal)),
  );
  const sessionRows = query.live
    ? (query.data || []).map(item => ({
        ...item,
        name: item.current ? 'This device' : 'Signed-in device',
      }))
    : sessions.map(([name, used, created], index) => ({
        id: created,
        name,
        used,
        created,
        current: index === 0,
        status: 'Active',
      }));
  async function signOutHere() {
    try {
      if (auth?.enabled) {
        await auth.logout();
        return;
      }
      navigation.reset({ index: 0, routes: [{ name: 'SignIn' }] });
    } catch {
      Alert.alert('Unable to sign out', 'Please try again.');
    }
  }
  function revoke(item) {
    if (!query.live) {
      unavailableFeature();
      return;
    }
    Alert.alert(
      'Sign out this device?',
      'This device will need to sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out device',
          style: 'destructive',
          onPress: async () => {
            try {
              await xtensoftApi.revokeSession(item.id);
              await refreshWorkspaceData();
            } catch (failure) {
              Alert.alert('Unable to sign out device', failure.message);
            }
          },
        },
      ],
    );
  }
  return (
    <StudioCard>
      <SectionHeading
        title="Login sessions"
        description="Review active devices and revoke any session you do not recognize."
      />
      <WorkspaceRequestState query={query}>
        {!sessionRows.length ? (
          <StudioText>No active sessions.</StudioText>
        ) : null}
        {sessionRows.map(item => (
          <View key={item.id} style={styles.session}>
            <View>
              <StudioText weight="600" style={{ fontSize: 14, lineHeight: 20 }}>
                {item.name}
              </StudioText>
              <StudioText style={styles.date}>
                {query.live
                  ? `Last used ${new Date(item.last_used_at).toLocaleString()} · Created ${new Date(item.created_at).toLocaleString()}`
                  : `Last used 19-10-2026, ${item.used} · Created 19-10-2026, ${item.created}`}
              </StudioText>
            </View>
            <View style={ws.between}>
              <View style={styles.active}>
                <View style={styles.dot} />
                <StudioText
                  weight="600"
                  style={{ color: '#008650', fontSize: 14, lineHeight: 20 }}
                >
                  {item.status}
                </StudioText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  !item.current
                    ? `Sign out device created at ${item.created_at || item.created}`
                    : 'Sign out here'
                }
                onPress={item.current ? signOutHere : () => revoke(item)}
                style={styles.revoke}
              >
                <DesignAsset id="session-sign-out" />
                <StudioText
                  weight="600"
                  style={{ color: '#C50013', fontSize: 14, lineHeight: 20 }}
                >
                  {item.current ? 'Sign out here' : 'Sign out'}
                </StudioText>
              </Pressable>
            </View>
          </View>
        ))}
      </WorkspaceRequestState>
    </StudioCard>
  );
}
const styles = StyleSheet.create({
  session: { padding: 10, gap: 12, backgroundColor: c.pale, borderRadius: 12 },
  date: { color: '#474555', fontSize: 12, lineHeight: 16 },
  active: {
    flexDirection: 'row',
    gap: 6,
    borderRadius: 99,
    backgroundColor: 'white',
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00BC70' },
  revoke: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'white',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
});
