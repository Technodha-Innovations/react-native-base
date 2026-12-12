// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LineIcon from '../../components/common/LineIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { launchImageLibrary } from 'react-native-image-picker';
import { Alert } from '../../components/common/CommonComponents';
import {
  StudioButton,
  StudioText,
} from '../../components/workspace/WorkspaceComponents';
import UserAvatar from '../../components/workspace/UserAvatar';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';
import { useAuthStore } from '../../store/stores';
import { avatarPresets, uploadedAvatar } from './avatarModel';
import { useWorkspaceAvatar } from './workspaceAvatar';

export default function ProfileAvatarEditor({ profile, editable = true }) {
  const avatar = useWorkspaceAvatar();
  const role = useAuthStore(state => state.user?.role);
  const [anchor, setAnchor] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [picking, setPicking] = useState(false);
  const trigger = useRef(null);
  const pendingUpload = useRef(false);
  const busy = useRef(false);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const disabled =
    picking || avatar.loading || avatar.saving || !avatar.available;
  const roleLabel = (role || 'Member')
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  const columns = window.width >= 380 && window.fontScale < 1.5 ? 3 : 2;
  const wide = window.width >= 800 && window.fontScale < 1.5;
  const menuHeight = Math.min(
    window.height - insets.top - insets.bottom - 32,
    (avatar.error ? 280 : 190) * Math.max(1, window.fontScale),
  );
  function close() {
    setAnchor(null);
    setChoosing(false);
  }
  async function persist(selection) {
    if (busy.current) return;
    busy.current = true;
    try {
      await avatar.save(selection);
      close();
    } catch {
      // Keep the picker open and show the storage error beside its controls.
    } finally {
      busy.current = false;
    }
  }
  async function uploadPhoto() {
    if (!pendingUpload.current || busy.current) return;
    pendingUpload.current = false;
    busy.current = true;
    setPicking(true);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        includeBase64: true,
        maxWidth: 512,
        maxHeight: 512,
        quality: 0.85,
      });
      if (result.didCancel) return;
      if (result.errorCode)
        throw new Error(
          'The photo library could not be opened. Please try again.',
        );
      if (!result.assets?.[0]) return;
      await avatar.save(uploadedAvatar(result.assets[0]));
    } catch (failure) {
      Alert.alert(
        'Unable to update avatar',
        failure.message || 'Please choose another photo.',
      );
    } finally {
      busy.current = false;
      setPicking(false);
    }
  }
  function requestUpload() {
    pendingUpload.current = true;
    close();
    // iOS must finish dismissing the menu before presenting the photo library.
    if (Platform.OS !== 'ios') requestAnimationFrame(uploadPhoto);
  }
  function open() {
    if (!editable || disabled) return;
    Keyboard.dismiss();
    trigger.current?.measureInWindow((x, y, width, height) =>
      setAnchor({ x, y, width, height }),
    );
  }
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <Pressable
        ref={trigger}
        collapsable={false}
        accessibilityRole="button"
        accessibilityLabel="Update profile picture"
        accessibilityState={{
          disabled: disabled || !editable,
          expanded: Boolean(anchor || choosing),
        }}
        onPress={open}
        disabled={disabled || !editable}
        style={{ borderRadius: 48 }}
      >
        <UserAvatar
          selection={avatar.selection}
          name={profile.name}
          email={profile.email}
          size={96}
          label="Account profile picture"
        />
        {editable ? (
          <View pointerEvents="none" style={styles.camera}>
            {disabled ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Svg width="20" height="20" viewBox="0 0 24 24">
                <Path
                  d="M8 5L9.5 3H14.5L16 5H20A2 2 0 0 1 22 7V19A2 2 0 0 1 20 21H4A2 2 0 0 1 2 19V7A2 2 0 0 1 4 5Z"
                  fill="none"
                  stroke="white"
                  strokeWidth="2"
                />
                <Circle
                  cx="12"
                  cy="12"
                  r="4"
                  stroke="white"
                  strokeWidth="2"
                  fill="none"
                />
              </Svg>
            )}
          </View>
        ) : null}
      </Pressable>
      <StudioText
        accessibilityElementsHidden={!editable}
        importantForAccessibility={editable ? 'auto' : 'no-hide-descendants'}
        style={[styles.note, !editable && { opacity: 0 }]}
      >
        Tap to update your picture
      </StudioText>
      <Modal
        transparent
        visible={Boolean(anchor || choosing)}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={close}
        onDismiss={uploadPhoto}
        testID="profile-avatar-modal"
      >
        <View
          style={[
            styles.overlay,
            choosing && {
              backgroundColor: 'rgba(17,24,39,0.60)',
              paddingTop: insets.top + 16,
              paddingBottom: insets.bottom + 16,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close avatar options"
            onPress={close}
            style={StyleSheet.absoluteFill}
          />
          {choosing ? (
            <View
              accessibilityViewIsModal
              style={[
                styles.dialog,
                { maxHeight: window.height - insets.top - insets.bottom - 32 },
              ]}
            >
              <View style={styles.heading}>
                <StudioText
                  accessibilityRole="header"
                  weight="600"
                  style={styles.title}
                >
                  Choose your avatar
                </StudioText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close avatar picker"
                  onPress={close}
                  style={styles.close}
                >
                  <LineIcon name="close" size={20} color="#192234" />
                </Pressable>
              </View>
              <ScrollView
                contentContainerStyle={{ padding: 20, gap: 20 }}
                keyboardShouldPersistTaps="handled"
              >
                <StudioText style={styles.subtitle}>
                  Pick a preset avatar or upload your own photo. Your selection
                  is saved on this device for this account.
                </StudioText>
                {avatar.error ? (
                  <StudioText
                    accessibilityRole="alert"
                    style={{ color: c.danger }}
                  >
                    {avatar.error}
                  </StudioText>
                ) : null}
                <View
                  style={[
                    styles.pickerBody,
                    wide && { flexDirection: 'row', alignItems: 'stretch' },
                  ]}
                >
                  <View style={[styles.preview, wide && { flex: 1 }]}>
                    <UserAvatar
                      selection={avatar.selection}
                      name={profile.name}
                      email={profile.email}
                      size={wide ? 150 : 80}
                      label="Current avatar"
                    />
                    <StudioText
                      weight="600"
                      style={{ fontSize: 18, textAlign: 'center' }}
                    >
                      {profile.name}
                    </StudioText>
                    <StudioText style={styles.subtitle}>{roleLabel}</StudioText>
                  </View>
                  <View style={[styles.grid, wide && { flex: 2 }]}>
                    {avatarPresets.map(preset => (
                      <Pressable
                        key={preset.id}
                        accessibilityRole="radio"
                        accessibilityLabel={preset.label}
                        accessibilityState={{
                          checked:
                            avatar.selection?.type === 'preset' &&
                            avatar.selection.id === preset.id,
                          disabled,
                        }}
                        disabled={disabled}
                        onPress={() =>
                          persist({ type: 'preset', id: preset.id })
                        }
                        style={[
                          styles.choice,
                          { width: `${100 / columns - 2}%` },
                          avatar.selection?.type === 'preset' &&
                            avatar.selection.id === preset.id &&
                            styles.selected,
                        ]}
                      >
                        <UserAvatar
                          selection={{ type: 'preset', id: preset.id }}
                          size={60}
                          label={preset.label}
                        />
                        <StudioText weight="600">{preset.label}</StudioText>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <StudioButton
                  title="Upload photo"
                  icon="upload"
                  onPress={requestUpload}
                  disabled={disabled}
                />
                <StudioText style={styles.note}>
                  JPG, PNG or WEBP · Maximum 5 MB
                </StudioText>
              </ScrollView>
            </View>
          ) : anchor ? (
            <View
              accessibilityViewIsModal
              style={[
                styles.menu,
                {
                  left: Math.max(
                    16,
                    Math.min(
                      anchor.x + anchor.width / 2 - 110,
                      window.width - 236,
                    ),
                  ),
                  top: Math.max(
                    insets.top + 8,
                    Math.min(
                      anchor.y + anchor.height + 12,
                      window.height - insets.bottom - menuHeight,
                    ),
                  ),
                  width: Math.min(220, window.width - 32),
                  maxHeight: menuHeight,
                },
              ]}
            >
              <ScrollView bounces={false}>
                {[
                  ['Upload photo', requestUpload],
                  [
                    'Choose avatar',
                    () => {
                      setChoosing(true);
                      setAnchor(null);
                    },
                  ],
                  ['Use initials', () => persist({ type: 'initials' })],
                ].map(([label, action]) => (
                  <Pressable
                    key={label}
                    accessibilityRole="button"
                    accessibilityLabel={label}
                    onPress={action}
                    disabled={disabled}
                    style={styles.menuItem}
                  >
                    <StudioText weight="600">{label}</StudioText>
                  </Pressable>
                ))}
                {avatar.error ? (
                  <StudioText
                    accessibilityRole="alert"
                    style={{ color: c.danger, padding: 12 }}
                  >
                    {avatar.error}
                  </StudioText>
                ) : null}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  camera: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    backgroundColor: c.primary,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: { fontSize: 11, lineHeight: 16, color: c.muted, textAlign: 'center' },
  overlay: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: {
    position: 'absolute',
    padding: 8,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 16,
    boxShadow: '0px 12px 30px rgba(25,34,52,0.14)',
  },
  menuItem: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 15,
    justifyContent: 'center',
  },
  dialog: {
    width: '100%',
    maxWidth: 900,
    backgroundColor: 'white',
    borderRadius: 22,
    overflow: 'hidden',
    flexShrink: 1,
  },
  heading: {
    padding: 20,
    paddingBottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: { fontSize: 24, lineHeight: 31, flex: 1 },
  subtitle: { fontSize: 13, lineHeight: 20, color: c.muted },
  close: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerBody: { gap: 20 },
  preview: {
    borderRadius: 20,
    padding: 20,
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.background,
    borderWidth: 1,
    borderColor: c.border,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  choice: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 18,
  },
  selected: { borderColor: c.primary, backgroundColor: c.pale },
});
