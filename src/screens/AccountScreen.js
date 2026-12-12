// created by Lakshit Desai
import { Alert } from '../components/common/CommonComponents';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  DesignAsset,
  HeroCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../designSystem/tokens/workspaceTokens';
import { useAuth } from '../core/auth/AuthProvider';
import { useWorkspaceProfile } from '../features/account/workspaceProfile';
import { openWorkspacePage } from '../navigation/workspaceNavigation';
import { xtensoftApi, isXtensoftApiEnabled } from '../services/xtensoftApi';
import { useXtensoftQuery } from '../services/useXtensoftQuery';
import config from '../config/runtimeConfig';
import UserAvatar from '../components/workspace/UserAvatar';
import { useWorkspaceAvatar } from '../features/account/workspaceAvatar';

export default function AccountScreen({ navigation }) {
  const auth = useAuth();
  const { profile } = useWorkspaceProfile();
  const { selection } = useWorkspaceAvatar();
  const wallet = useXtensoftQuery(['wallet'], signal =>
    xtensoftApi.wallet(signal),
  );
  const badges = isXtensoftApiEnabled()
    ? [
        [
          'account-studio-version',
          `Studio v${config.app.version}`,
          config.app.displayName,
        ],
        [
          'account-credit-pass',
          `${wallet.data?.balance ?? '—'} Credits`,
          'Credit balance',
        ],
        ['account-gpu-priority', auth?.user?.role || 'Member', 'Account role'],
      ]
    : [
        ['account-studio-version', 'Studio v4.8', 'Stable Edge'],
        ['account-credit-pass', '500 Credits', 'Active Pass'],
        ['account-gpu-priority', 'Fast Lane', 'GPU Priority'],
      ];
  async function signOut() {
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
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      contentStyle={styles.content}
    >
      <HeroCard
        eyebrow="Workspace profile"
        title="Account"
        style={{ marginLeft: 4, marginRight: -4 }}
      />
      <View style={styles.identity}>
        <View style={[ws.row, { gap: 14 }]}>
          <UserAvatar
            selection={selection}
            name={profile.name}
            email={profile.email}
            size={56}
            label="Account profile picture"
          />
          <View style={{ flex: 1, gap: 2 }}>
            <StudioText style={styles.name}>{profile.name}</StudioText>
            <StudioText style={styles.email}>{profile.email}</StudioText>
          </View>
        </View>
        <View style={styles.badges}>
          {badges.map(([icon, title, subtitle], index) => (
            <View key={title} style={styles.badge}>
              <DesignAsset id={icon} />
              <StudioText weight="600" style={styles.badgeTitle}>
                {title}
              </StudioText>
              <StudioText
                style={[
                  styles.badgeSubtitle,
                  index === 1 && { color: c.violet },
                ]}
              >
                {subtitle}
              </StudioText>
            </View>
          ))}
        </View>
      </View>
      <View style={{ gap: 8, marginTop: 4 }}>
        <View style={ws.between}>
          <StudioText style={styles.label}>ACCOUNT</StudioText>
          <View style={styles.pill}>
            <StudioText style={styles.pillText}>
              Profile &amp; Security
            </StudioText>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Profile & Security"
          onPress={() =>
            openWorkspacePage(navigation, 'ProfileSecurityProfile')
          }
          style={styles.menu}
        >
          <View style={styles.menuIcon}>
            <DesignAsset id="account-profile-security" />
          </View>
          <View style={{ flex: 1 }}>
            <StudioText weight="600" style={styles.menuTitle}>
              Profile &amp; Security
            </StudioText>
            <StudioText style={styles.menuDescription}>
              Personal information, password &amp; login sessions
            </StudioText>
          </View>
          <DesignAsset id="chevron-right" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Instagram"
          onPress={() => openWorkspacePage(navigation, 'Instagram')}
          style={styles.menu}
        >
          <View style={styles.menuIcon}>
            <DesignAsset id="account-instagram" />
          </View>
          <View style={{ flex: 1 }}>
            <StudioText weight="600" style={styles.menuTitle}>
              Instagram
            </StudioText>
            <StudioText style={styles.menuDescription}>
              Manage your publishing connection
            </StudioText>
          </View>
          <DesignAsset id="chevron-right" />
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        <View style={ws.between}>
          <StudioText style={styles.label}>SETTINGS</StudioText>
          <View style={styles.pill}>
            <StudioText style={styles.pillText}>Brand Identity</StudioText>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Brand Kit"
          onPress={() => openWorkspacePage(navigation, 'BrandKitConfiguration')}
          style={styles.menu}
        >
          <View style={styles.menuIcon}>
            <DesignAsset id="account-brand-kit" />
          </View>
          <View style={{ flex: 1 }}>
            <View style={ws.row}>
              <StudioText weight="600" style={styles.menuTitle}>
                Brand Kit
              </StudioText>
              <View style={styles.config}>
                <StudioText weight="600" style={styles.pillText}>
                  CONFIG
                </StudioText>
              </View>
            </View>
            <StudioText numberOfLines={1} style={styles.menuDescription}>
              Configure logos, watermarks &amp; design number
            </StudioText>
          </View>
          <DesignAsset id="chevron-right" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Company Profile"
          onPress={() => openWorkspacePage(navigation, 'CompanyProfile')}
          style={styles.menu}
        >
          <View style={styles.menuIcon}>
            <DesignAsset id="account-profile-security" />
          </View>
          <View style={{ flex: 1 }}>
            <StudioText weight="600" style={styles.menuTitle}>
              Company Profile
            </StudioText>
            <StudioText style={styles.menuDescription}>
              Business details and content language
            </StudioText>
          </View>
          <DesignAsset id="chevron-right" />
        </Pressable>
      </View>
      <View style={{ gap: 8 }}>
        <StudioText style={styles.label}>WORKSPACE</StudioText>
        {[
          [
            'ContentLibrary',
            'Content Library',
            'Browse your generated photos and videos',
            'nav-library',
          ],
          [
            'Wallet',
            'Wallet',
            'Company credits, plan and purchase history',
            'nav-wallet',
          ],
        ].map(([name, title, description, icon]) => (
          <Pressable
            key={name}
            accessibilityRole="button"
            accessibilityLabel={title}
            onPress={() => openWorkspacePage(navigation, name)}
            style={styles.menu}
          >
            <View style={styles.menuIcon}>
              <DesignAsset id={icon} />
            </View>
            <View style={{ flex: 1 }}>
              <StudioText weight="600" style={styles.menuTitle}>
                {title}
              </StudioText>
              <StudioText style={styles.menuDescription}>
                {description}
              </StudioText>
            </View>
            <DesignAsset id="chevron-right" />
          </Pressable>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={signOut}
        style={styles.signOut}
      >
        <DesignAsset id="account-sign-out" />
        <StudioText weight="600" style={styles.signOutText}>
          Sign out
        </StudioText>
      </Pressable>
      <View style={styles.note}>
        <DesignAsset id="account-session-security" />
        <StudioText style={styles.noteText}>
          Clean session cleanup cleans cached photoshoot models &amp; API
          session tokens across this device.
        </StudioText>
      </View>
      <View style={styles.footer}>
        <StudioText style={styles.footerText}>
          {config.app.displayName} v{config.app.version}
        </StudioText>
        <StudioText style={styles.footerText}>
          {auth?.enabled
            ? 'Workspace access with secure session storage'
            : 'Local workspace preview'}
        </StudioText>
      </View>
    </WorkspaceScreen>
  );
}

const styles = StyleSheet.create({
  content: {
    backgroundColor: c.accountBackground,
    paddingHorizontal: 16,
    gap: 12,
  },
  identity: {
    padding: 20,
    borderRadius: 16,
    backgroundColor: 'white',
    gap: 14,
    marginBottom: 16,
    boxShadow: '0px 1px 1px rgba(0,0,0,0.05)',
  },
  name: { fontFamily: f.bold, fontSize: 19, lineHeight: 24 },
  email: { color: c.muted, fontSize: 11, lineHeight: 14 },
  badges: { flexDirection: 'row', gap: 8 },
  badge: {
    flex: 1,
    borderRadius: 12,
    backgroundColor: c.pale,
    height: 78,
    paddingTop: 10,
    gap: 8,
    alignItems: 'center',
  },
  badgeTitle: { fontSize: 11, lineHeight: 14, color: '#121938' },
  badgeSubtitle: { fontSize: 10, lineHeight: 16, color: '#474555' },
  label: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.5,
    color: '#474555',
    paddingLeft: 4,
  },
  pill: {
    borderRadius: 99,
    backgroundColor: '#E7E4FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  pillText: { color: c.violet, fontSize: 10, lineHeight: 14 },
  menu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'white',
    boxShadow: '0px 1px 1px rgba(0,0,0,0.05)',
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E4DEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: { color: '#121938', fontSize: 16, lineHeight: 22 },
  menuDescription: { color: '#474555', fontSize: 12, lineHeight: 18 },
  config: {
    backgroundColor: '#E7E4FF',
    borderRadius: 3,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  signOut: {
    marginTop: 12,
    height: 48,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFD9D6',
    borderRadius: 12,
  },
  signOutText: { fontSize: 14, lineHeight: 20, color: '#AC000A' },
  note: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#F3F0FF',
  },
  noteText: { flex: 1, fontSize: 11, lineHeight: 17, color: '#474555' },
  footer: { paddingVertical: 12, gap: 8 },
  footerText: {
    textAlign: 'center',
    fontSize: 10,
    lineHeight: 14,
    color: '#7B788E',
  },
});
