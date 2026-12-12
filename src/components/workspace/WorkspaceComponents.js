// created by Lakshit Desai
import React, { useContext, useState } from 'react';
import {
  Image,
  Keyboard,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgCss } from 'react-native-svg/css';
import {
  Alert,
  AppButton,
  AppSurface,
  AppText,
  SafeAreaScreen,
} from '../common/CommonComponents';
import { workspaceAssets } from '../../designSystem/workspaceAssets';
import { localSvgXml } from '../../designSystem/localSvgXml';
import config from '../../config/runtimeConfig';
import {
  getActiveWorkspaceTab,
  goBackInWorkspace,
  openWorkspacePage,
  openWorkspaceTab,
} from '../../navigation/workspaceNavigation';
import { workspaceTabs } from '../../navigation/workspaceRoutes';
import { WorkspaceFrameContext } from './WorkspaceFrameContext';
import { xtensoftApi } from '../../services/xtensoftApi';
import { useReviewPendingCount } from '../../features/review/useReviewPendingCount';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../../services/useXtensoftQuery';
import { responseData } from '../../services/xtensoftModels';
import BackendImage from './BackendImage';
import LineIcon, { lineIconNames } from '../common/LineIcon';
import UserAvatar from './UserAvatar';
import {
  markAllNotificationsRead,
  notificationTime,
  notificationUnread,
  openNotification,
  useNotifications,
} from '../../features/notifications/notificationModel';
import { useWorkspaceProfile } from '../../features/account/workspaceProfile';
import { useWorkspaceAvatar } from '../../features/account/workspaceAvatar';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

export function DesignAsset({ id, style, resizeMode = 'cover', label }) {
  const asset = workspaceAssets[id];
  if (!asset) throw new Error(`Unknown Figma asset: ${id}`);
  return asset.svg ? (
    <View
      accessible={false}
      style={[{ width: asset.width, height: asset.height }, style]}
    >
      <SvgCss xml={localSvgXml[id]} />
    </View>
  ) : (
    <Image
      source={asset.source}
      resizeMode={resizeMode}
      accessibilityLabel={label}
      style={[{ width: asset.width, height: asset.height }, style]}
    />
  );
}

export function StudioText({ style, children, weight = '400', ...props }) {
  return (
    <AppText {...props} style={[ws.text, { fontWeight: weight }, style]}>
      {children}
    </AppText>
  );
}

// A label ending in " *" gets a red asterisk, e.g. "Product type *".
export function requiredLabel(label) {
  if (typeof label !== 'string' || !/\s\*$/.test(label)) return label;
  return (
    <>
      {label.replace(/\s*\*$/, '')} <Text style={{ color: c.error }}>*</Text>
    </>
  );
}

export function unavailableFeature() {
  Alert.alert(
    'Not available yet',
    'This feature is not available in your workspace yet.',
  );
}

function NotificationPopup({ navigation, unread, onClose }) {
  const query = useNotifications();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const items = query.data || [];
  const viewAll = () => {
    onClose();
    openWorkspacePage(navigation, 'Notification');
  };
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close notifications"
        onPress={onClose}
        style={popupStyles.backdrop}
      />
      <View
        accessibilityViewIsModal
        testID="notification-popup"
        style={[
          popupStyles.panel,
          { top: insets.top + 60, maxHeight: Math.min(520, height * 0.7) },
        ]}
      >
        <View style={popupStyles.heading}>
          <View style={{ flex: 1 }}>
            <StudioText
              weight="600"
              accessibilityRole="header"
              style={popupStyles.title}
            >
              Notifications
            </StudioText>
            <StudioText style={popupStyles.subtitle}>
              {Number(unread) > 0
                ? `${unread} unread`
                : 'You are all caught up'}
            </StudioText>
          </View>
          {query.live && items.some(notificationUnread) ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Mark all notifications read"
              onPress={markAllNotificationsRead}
              hitSlop={8}
            >
              <StudioText weight="600" style={popupStyles.link}>
                Mark all read
              </StudioText>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close notification popup"
            onPress={onClose}
            hitSlop={8}
            style={popupStyles.close}
          >
            <LineIcon name="close" size={18} color={c.muted} />
          </Pressable>
        </View>
        {!query.live ? (
          <StudioText style={popupStyles.empty}>
            Open the notifications page to see recent sign-in activity.
          </StudioText>
        ) : query.isPending ? (
          <StudioText style={popupStyles.empty}>
            Loading notifications…
          </StudioText>
        ) : query.isError ? (
          <View style={{ padding: 16, gap: 8 }}>
            <StudioText style={{ color: c.error, fontSize: 12 }}>
              {query.error?.message || 'Unable to load notifications.'}
            </StudioText>
            <Pressable
              accessibilityRole="button"
              onPress={() => query.refetch()}
            >
              <StudioText weight="600" style={popupStyles.link}>
                Try again
              </StudioText>
            </Pressable>
          </View>
        ) : items.length ? (
          <ScrollView style={{ flexGrow: 0 }}>
            {items.slice(0, 10).map(item => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Open notification: ${item.title || 'Workspace update'}`}
                onPress={() =>
                  openNotification(item, navigation, { before: onClose })
                }
                style={({ pressed }) => [
                  popupStyles.item,
                  notificationUnread(item) && popupStyles.unread,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <View
                  style={[
                    popupStyles.dot,
                    !notificationUnread(item) && {
                      backgroundColor: 'transparent',
                    },
                  ]}
                />
                <View style={{ flex: 1, gap: 3 }}>
                  <StudioText
                    weight={notificationUnread(item) ? '600' : '400'}
                    numberOfLines={1}
                    style={popupStyles.itemTitle}
                  >
                    {item.title || 'Workspace update'}
                  </StudioText>
                  {item.message || item.body ? (
                    <StudioText numberOfLines={2} style={popupStyles.itemText}>
                      {item.message || item.body}
                    </StudioText>
                  ) : null}
                  <StudioText style={popupStyles.itemTime}>
                    {notificationTime(item.created_at)}
                  </StudioText>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <StudioText style={popupStyles.empty}>
            No notifications yet.
          </StudioText>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View all notifications"
          onPress={viewAll}
          style={popupStyles.footer}
        >
          <StudioText weight="600" style={popupStyles.link}>
            View all notifications
          </StudioText>
          <LineIcon name="arrow-right" size={16} color={c.primary} />
        </Pressable>
      </View>
    </Modal>
  );
}
const popupStyles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(17,22,56,0.25)',
  },
  panel: {
    position: 'absolute',
    right: 12,
    left: 12,
    backgroundColor: c.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
    boxShadow: '0px 16px 40px rgba(17,22,56,0.22)',
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  title: { fontSize: 16, lineHeight: 21, color: c.text },
  subtitle: { fontSize: 11, lineHeight: 15, color: c.muted },
  link: { fontSize: 12, lineHeight: 16, color: c.primary },
  close: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: { padding: 20, fontSize: 12, lineHeight: 18, color: c.muted },
  item: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  unread: { backgroundColor: '#F7F8FE' },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
    backgroundColor: c.primary,
  },
  itemTitle: { fontSize: 13, lineHeight: 18, color: c.text },
  itemText: { fontSize: 12, lineHeight: 17, color: c.muted },
  itemTime: { fontSize: 10, lineHeight: 14, color: c.faint },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
  },
});

export function WorkspaceHeader({ navigation }) {
  const { profile } = useWorkspaceProfile();
  const { selection } = useWorkspaceAvatar();
  const wallet = useXtensoftQuery(['wallet'], async signal =>
    responseData(await xtensoftApi.wallet(signal)),
  );
  const notifications = useXtensoftQuery(['unread'], signal =>
    xtensoftApi.unread(signal),
  );
  const balance = wallet.live
    ? (wallet.data?.balance ?? wallet.data?.data?.balance ?? '—')
    : 500;
  const unread = notifications.live
    ? (notifications.data?.unread_count ?? notifications.data?.count ?? '—')
    : 4;
  const openTab = name => {
    Keyboard.dismiss();
    openWorkspaceTab(navigation, name);
  };
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  return (
    <View testID="workspace-header" style={ws.header}>
      {notificationsOpen ? (
        <NotificationPopup
          navigation={navigation}
          unread={unread}
          onClose={() => setNotificationsOpen(false)}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Dashboard"
        onPress={() => openTab('Dashboard')}
        style={ws.brand}
      >
        <DesignAsset
          id="sneezeit-logo"
          style={ws.logo}
          resizeMode="contain"
          label={`${config.app.displayName} logo`}
        />
        <View style={{ gap: 2 }}>
          <StudioText style={ws.wordmark}>{config.app.displayName}</StudioText>
          <StudioText weight="700" style={ws.studioName}>
            AI STUDIO
          </StudioText>
        </View>
      </Pressable>
      <View style={ws.headerActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Credit balance, ${balance} credits`}
          onPress={() => openTab('Wallet')}
          style={ws.balance}
          hitSlop={8}
        >
          <DesignAsset id="header-credits" />
          <StudioText weight="600" style={ws.balanceText}>
            {balance}
          </StudioText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Notifications, ${unread} unread`}
          onPress={() => {
            Keyboard.dismiss();
            setNotificationsOpen(true);
          }}
          style={ws.notifications}
          hitSlop={8}
        >
          <DesignAsset id="header-notifications" />
          <View style={ws.count}>
            <StudioText weight="700" style={ws.countText}>
              {unread}
            </StudioText>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Account"
          onPress={() => openTab('Account')}
          hitSlop={8}
        >
          <UserAvatar
            selection={selection}
            name={profile.name}
            email={profile.email}
            size={30}
            label="Header profile picture"
            testID="workspace-header-avatar"
          />
        </Pressable>
      </View>
    </View>
  );
}

export function WorkspaceNavigation({ navigation, active }) {
  const pending = useReviewPendingCount().count;
  const insets = useSafeAreaInsets();
  const { fontScale } = useWindowDimensions();
  const labelLines = fontScale > 1.3 ? 2 : 1;
  const itemHeight = Math.max(52, 24 + 4 + 14 * fontScale * labelLines + 8);
  const activeTab = active ?? getActiveWorkspaceTab(navigation.getState?.());
  return (
    <View
      testID="workspace-bottom-navigation"
      style={[ws.navArea, { paddingBottom: Math.max(16, insets.bottom) }]}
    >
      <View
        testID="workspace-navigation-bar"
        style={[ws.nav, { height: itemHeight + 12 }]}
      >
        {workspaceTabs.map(tab => {
          const selected = activeTab === tab.name;
          const icon =
            selected && tab.selectedIcon ? tab.selectedIcon : tab.icon;
          const asset = workspaceAssets[icon];
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="tab"
              accessibilityLabel={tab.label}
              accessibilityState={{ selected }}
              onPress={() => {
                Keyboard.dismiss();
                openWorkspaceTab(navigation, tab.name);
              }}
              style={[
                ws.tab,
                { height: itemHeight },
                selected && ws.selectedTab,
              ]}
            >
              <View testID={`navigation-icon-${tab.name}`} style={ws.tabIcon}>
                <DesignAsset
                  id={icon}
                  style={{
                    transform: [
                      { scale: 20 / Math.max(asset.width, asset.height) },
                    ],
                  }}
                />
                {tab.name === 'ReviewApproval' && pending > 0 ? (
                  <View
                    style={{
                      position: 'absolute',
                      top: -6,
                      right: -10,
                      minWidth: 16,
                      height: 16,
                      paddingHorizontal: 3,
                      borderRadius: 8,
                      backgroundColor: '#C74858',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <StudioText
                      style={{ color: 'white', fontSize: 9, lineHeight: 12 }}
                    >
                      {pending > 99 ? '99+' : pending}
                    </StudioText>
                  </View>
                ) : null}
              </View>
              <StudioText
                numberOfLines={labelLines}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                weight="500"
                style={[ws.tabText, selected && { color: '#FFFFFF' }]}
              >
                {tab.label}
              </StudioText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function WorkspaceScreen({
  navigation,
  active,
  children,
  style,
  contentStyle,
  showNavigation = true,
  backTo,
  pageTitle,
  onRefresh,
  refreshable = true,
  ...props
}) {
  const sharedFrame = useContext(WorkspaceFrameContext);
  const [refreshing, setRefreshing] = useState(false);
  // Pull down on any workspace page to reload its latest data.
  async function refresh() {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await Promise.all([
        refreshWorkspaceData(),
        onRefresh ? Promise.resolve(onRefresh()) : null,
      ]);
    } catch {
      /* Each section shows its own load error and retry. */
    } finally {
      setRefreshing(false);
    }
  }
  return (
    <SafeAreaScreen
      edges={sharedFrame ? [] : ['top', 'left', 'right']}
      style={[ws.screen, style]}
      header={
        <View>
          {!sharedFrame ? <WorkspaceHeader navigation={navigation} /> : null}
          {backTo ? (
            <View style={navigationStyles.backBar}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Go back"
                onPress={() => {
                  Keyboard.dismiss();
                  goBackInWorkspace(navigation, backTo);
                }}
                style={navigationStyles.backButton}
              >
                <LineIcon name="chevron-left" size={20} color={c.primary} />
                <StudioText weight="600" style={navigationStyles.backText}>
                  Back
                </StudioText>
              </Pressable>
              <StudioText weight="600" style={navigationStyles.pageTitle}>
                {pageTitle}
              </StudioText>
            </View>
          ) : null}
        </View>
      }
      footer={
        showNavigation && !sharedFrame ? (
          <WorkspaceNavigation navigation={navigation} active={active} />
        ) : undefined
      }
      contentContainerStyle={[ws.content, contentStyle]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        refreshable ? (
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            colors={[c.primary]}
            tintColor={c.primary}
            progressViewOffset={8}
          />
        ) : undefined
      }
      {...props}
    >
      <StatusBar barStyle="dark-content" />
      {children}
    </SafeAreaScreen>
  );
}

const navigationStyles = StyleSheet.create({
  backBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 4,
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
    zIndex: 1,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 44,
    minWidth: 68,
  },
  backArrow: { color: c.primary, fontSize: 28, lineHeight: 32 },
  backText: { color: c.primary, fontSize: 12, lineHeight: 18 },
  pageTitle: { flex: 1, color: c.muted, fontSize: 12, lineHeight: 18 },
});

export function HeroCard({
  eyebrow,
  title,
  description,
  children,
  style,
  ambient = false,
}) {
  return (
    <View
      style={[
        ws.hero,
        !description && { minHeight: 97, paddingBottom: 19 },
        style,
      ]}
    >
      {ambient ? (
        <>
          <View pointerEvents="none" style={ws.cyanGlow} />
          <View pointerEvents="none" style={ws.violetGlow} />
        </>
      ) : null}
      {eyebrow ? (
        <StudioText weight="600" style={ws.eyebrow}>
          {eyebrow.toUpperCase()}
        </StudioText>
      ) : null}
      <StudioText accessibilityRole="header" style={ws.heroTitle}>
        {title}
      </StudioText>
      {description ? (
        <StudioText style={ws.heroDescription}>{description}</StudioText>
      ) : null}
      {children}
    </View>
  );
}

export function StudioCard({ children, style, ...props }) {
  return (
    <AppSurface {...props} style={[ws.card, style]}>
      {children}
    </AppSurface>
  );
}

export function SectionHeading({ title, description }) {
  return (
    <View style={{ gap: 4 }}>
      <StudioText weight="600" style={ws.sectionTitle}>
        {title}
      </StudioText>
      {description ? (
        <StudioText style={ws.sectionDescription}>{description}</StudioText>
      ) : null}
    </View>
  );
}

export function ChoiceGroup({ options, value, onChange, icons, style, label }) {
  return (
    <View style={[ws.choices, style]} accessibilityLabel={label}>
      {options.map((option, index) => (
        <Pressable
          key={option}
          accessibilityRole="radio"
          accessibilityLabel={option}
          accessibilityState={{ checked: value === option }}
          onPress={() => onChange(option)}
          style={[ws.choice, value === option && ws.choiceSelected]}
        >
          {icons?.[index] ? <DesignAsset id={icons[index]} /> : null}
          <StudioText
            weight={value === option ? '600' : '400'}
            style={[ws.choiceText, value === option && { color: c.primary }]}
          >
            {option}
          </StudioText>
        </Pressable>
      ))}
    </View>
  );
}

const flatColor = style => StyleSheet.flatten(style)?.color;

export function StudioButton({
  title,
  onPress,
  style,
  textStyle,
  variant = 'primary',
  disabled = false,
  loading = false,
  icon = 'checkmark',
  iconColor,
  ...props
}) {
  const textColor =
    disabled && !loading
      ? '#64617F'
      : ['primary', 'secondary'].includes(variant)
        ? '#FFFFFF'
        : c.primary;
  return (
    <AppButton
      title={title}
      onPress={onPress}
      variant={variant}
      disabled={disabled}
      loading={loading}
      style={[
        ['primary', 'secondary'].includes(variant)
          ? ws.button
          : { minHeight: 48, borderRadius: 10 },
        style,
        disabled &&
          !loading && {
            opacity: 1,
            backgroundColor: '#E9E7FA',
            borderColor: c.paleBorder,
          },
      ]}
      textStyle={[ws.buttonText, { color: textColor }, textStyle]}
      icon={
        !icon ? undefined : typeof icon !== 'string' ? (
          icon
        ) : lineIconNames.includes(icon) ? (
          <LineIcon
            name={icon}
            size={17}
            color={iconColor || flatColor(textStyle) || textColor}
          />
        ) : (
          <DesignAsset id={icon} />
        )
      }
      {...props}
    />
  );
}

export function ImageViewer({ id, title, onClose }) {
  return (
    <Modal visible={!!id} onRequestClose={onClose} animationType="slide">
      <SafeAreaScreen
        style={{ backgroundColor: c.navy }}
        contentContainerStyle={{
          flexGrow: 1,
          padding: 20,
          justifyContent: 'center',
          gap: 20,
        }}
      >
        <StudioText weight="600" style={{ color: 'white', fontSize: 18 }}>
          {title}
        </StudioText>
        {typeof id === 'object' && id?.uri ? (
          <BackendImage
            source={id}
            label={title || 'Preview'}
            resizeMode="contain"
            style={{ width: '100%', height: 420 }}
          />
        ) : id ? (
          <DesignAsset
            id={id}
            resizeMode="contain"
            style={{ width: '100%', height: 420 }}
          />
        ) : null}
        <StudioButton title="Close preview" onPress={onClose} icon={null} />
      </SafeAreaScreen>
    </Modal>
  );
}

export function useImageViewer() {
  const [selected, setSelected] = useState(null);
  return {
    open: (id, title) => setSelected({ id, title }),
    viewer: (
      <ImageViewer
        id={selected?.id}
        title={selected?.title}
        onClose={() => setSelected(null)}
      />
    ),
  };
}

export const ws = StyleSheet.create({
  text: {
    fontFamily: f.inter,
    fontSize: 12,
    lineHeight: 18,
    color: c.text,
    includeFontPadding: false,
  },
  screen: { backgroundColor: c.surface },
  content: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 32,
    gap: 16,
    backgroundColor: c.background,
  },
  header: {
    height: 65,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: c.surface,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  brand: { flexDirection: 'row', gap: 9, alignItems: 'center' },
  logo: { width: 32, height: 32, borderRadius: 8, backgroundColor: '#FFFFFF' },
  wordmark: { fontFamily: f.bold, fontSize: 15, lineHeight: 19 },
  studioName: { color: c.primary, fontSize: 8, lineHeight: 10 },
  headerActions: {
    width: 145,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  balance: {
    backgroundColor: c.pale,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  balanceText: { fontSize: 12, lineHeight: 15, color: '#3540A2' },
  notifications: { width: 28, height: 32, justifyContent: 'center' },
  count: {
    position: 'absolute',
    top: 0,
    left: 10,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: c.danger,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: { fontSize: 9, lineHeight: 11, color: '#FFFFFF' },
  navArea: {
    width: '100%',
    flexShrink: 0,
    paddingTop: 8,
    paddingHorizontal: 16,
    backgroundColor: c.background,
  },
  nav: {
    boxShadow: '0px 24px 48px -8px rgba(17,22,56,0.35)',
    padding: 6,
    borderRadius: 20,
    flexDirection: 'row',
    backgroundColor: 'rgba(17,22,56,0.95)',
    maxWidth: 448,
    alignSelf: 'center',
    width: '100%',
  },
  tab: {
    flex: 1,
    flexBasis: 0,
    minWidth: 0,
    gap: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 4,
  },
  tabIcon: {
    width: 24,
    height: 24,
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedTab: {
    borderRadius: 16,
    experimental_backgroundImage: 'linear-gradient(90deg, #4E3BDB, #A06BFA)',
  },
  tabText: {
    width: '100%',
    fontSize: 10.5,
    lineHeight: 14,
    includeFontPadding: false,
    textAlign: 'center',
    color: '#B7C0D8',
  },
  hero: {
    marginRight: -8,
    minHeight: 126,
    padding: 20,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: c.navy,
    experimental_backgroundImage:
      'linear-gradient(158.364deg, #111638 0%, #28236A 50%, #6758F5 100%)',
    boxShadow: '0px 12px 20px -5px rgba(0,0,0,0.15)',
  },
  eyebrow: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.55,
    color: 'rgba(197,192,255,0.8)',
    marginBottom: 12,
  },
  heroTitle: {
    fontFamily: f.bold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.65,
    color: '#FFFFFF',
  },
  heroDescription: {
    marginTop: 4,
    color: 'rgba(197,192,255,0.9)',
    fontSize: 14,
    lineHeight: 20,
  },
  cyanGlow: {
    position: 'absolute',
    right: -48,
    top: -48,
    width: 192,
    height: 192,
    borderRadius: 96,
    backgroundColor: 'rgba(88,217,221,0.2)',
    filter: 'blur(32px)',
  },
  violetGlow: {
    position: 'absolute',
    left: '33.33%',
    bottom: -40,
    width: 176,
    height: 176,
    borderRadius: 88,
    backgroundColor: 'rgba(78,59,219,0.4)',
    filter: 'blur(20px)',
  },
  card: {
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    backgroundColor: c.surface,
    gap: 12,
    boxShadow: '0px 3px 12px rgba(31,43,69,0.02)',
  },
  sectionTitle: { fontSize: 17, lineHeight: 21 },
  sectionDescription: { color: c.muted, fontSize: 11, lineHeight: 16.5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  choices: { flexDirection: 'row', gap: 6 },
  choice: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 5,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 5,
    backgroundColor: c.background,
  },
  choiceSelected: { borderColor: c.primary, backgroundColor: c.pale },
  choiceText: {
    fontSize: 11,
    lineHeight: 14,
    color: c.muted,
    textAlign: 'center',
    flexShrink: 1,
  },
  badge: {
    backgroundColor: c.pale,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 10, lineHeight: 12, color: c.primary },
  button: { backgroundColor: c.primary, borderRadius: 10, minHeight: 48 },
  buttonText: {
    fontFamily: f.inter,
    fontWeight: '600',
    color: '#FFFFFF',
    fontSize: 13,
    lineHeight: 16,
  },
  buttonIcon: { position: 'absolute', left: 24, top: 16 },
  link: { fontSize: 11, lineHeight: 15, color: c.violet },
});
