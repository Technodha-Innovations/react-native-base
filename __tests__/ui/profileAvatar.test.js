// created by Lakshit Desai
import React from 'react';
import { Modal, Platform } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import ProfileSecurityProfileScreen from '../../src/screens/ProfileSecurityProfileScreen';
import AccountScreen from '../../src/screens/AccountScreen';
import WorkspaceAlertHost from '../../src/components/workspace/WorkspaceAlertHost';
import { workspaceAvatarStore } from '../../src/features/account/workspaceAvatar';
import { preferences } from '../../src/core/storage/nativeStorage';
import { openDropdown } from './helpers/dropdown';

const navigation = { navigate: jest.fn(), setParams: jest.fn() };
const content = Component => (
  <ThemeProvider>
    <Component navigation={navigation} />
    <WorkspaceAlertHost />
  </ThemeProvider>
);
beforeEach(() => {
  jest.clearAllMocks();
  preferences.read.mockResolvedValue(null);
  preferences.save.mockResolvedValue(undefined);
  launchImageLibrary.mockReset();
  workspaceAvatarStore.setState({ entries: {} });
});

async function openMenu(screen) {
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Update profile picture' }).props
        .accessibilityState.disabled,
    ).toBe(false),
  );
  openDropdown(screen, 'Update profile picture');
}

async function upload(screen) {
  fireEvent.press(screen.getByRole('button', { name: 'Upload photo' }));
  if (Platform.OS === 'ios')
    await act(async () => fireEvent(screen.UNSAFE_getByType(Modal), 'dismiss'));
}

test('preset selection updates the header and Account while preserving profile form drafts', async () => {
  const screen = render(content(ProfileSecurityProfileScreen));
  await openMenu(screen);
  expect(screen.getByRole('button', { name: 'Upload photo' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Use initials' })).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Choose avatar' }));
  expect(screen.getAllByRole('radio')).toHaveLength(6);
  fireEvent.press(screen.getByRole('button', { name: 'Close avatar picker' }));
  fireEvent.changeText(
    screen.getByLabelText('Full name'),
    'Unsaved draft name',
  );
  await openMenu(screen);
  fireEvent.press(screen.getByRole('button', { name: 'Choose avatar' }));
  fireEvent.press(screen.getByRole('radio', { name: 'Atlas' }));
  await waitFor(() =>
    expect(
      screen.getByTestId('workspace-header-avatar').props.accessibilityLabel,
    ).toBe('Header profile picture: Atlas'),
  );
  expect(screen.getByLabelText('Full name').props.value).toBe(
    'Unsaved draft name',
  );
  expect(preferences.save).toHaveBeenCalledWith('xtensoft.avatar.preview', {
    type: 'preset',
    id: 'atlas',
  });
  screen.rerender(content(AccountScreen));
  expect(screen.getByLabelText('Account profile picture: Atlas')).toBeTruthy();
  expect(
    screen.getByTestId('workspace-header-avatar').props.accessibilityLabel,
  ).toBe('Header profile picture: Atlas');
});

test('uploaded photo persists base64 and Use initials clears it throughout the profile UI', async () => {
  launchImageLibrary.mockResolvedValue({
    assets: [
      {
        uri: 'file:///temporary-photo.jpg',
        type: 'image/jpeg',
        fileSize: 1024,
        base64: 'cGhvdG8=',
      },
    ],
  });
  const screen = render(content(ProfileSecurityProfileScreen));
  await openMenu(screen);
  await upload(screen);
  await waitFor(() =>
    expect(
      screen.getByTestId('workspace-header-avatar').props.accessibilityLabel,
    ).toBe('Header profile picture: uploaded photo'),
  );
  expect(launchImageLibrary).toHaveBeenCalledWith(
    expect.objectContaining({
      selectionLimit: 1,
      includeBase64: true,
      maxWidth: 512,
      maxHeight: 512,
    }),
  );
  expect(preferences.save).toHaveBeenLastCalledWith('xtensoft.avatar.preview', {
    type: 'photo',
    uri: 'data:image/jpeg;base64,cGhvdG8=',
  });
  await openMenu(screen);
  fireEvent.press(screen.getByRole('button', { name: 'Use initials' }));
  await waitFor(() =>
    expect(
      screen.getByTestId('workspace-header-avatar').props.accessibilityLabel,
    ).toBe('Header profile picture: T0'),
  );
  expect(preferences.save).toHaveBeenLastCalledWith('xtensoft.avatar.preview', {
    type: 'initials',
  });
});

test.each([
  ['cancelled', { didCancel: true }, false],
  [
    'unsupported',
    { assets: [{ type: 'image/gif', fileSize: 1024, base64: 'cGhvdG8=' }] },
    true,
  ],
])('%s uploads preserve the current avatar', async (_label, result, error) => {
  preferences.read.mockResolvedValue({ type: 'preset', id: 'sage' });
  launchImageLibrary.mockResolvedValue(result);
  const screen = render(content(ProfileSecurityProfileScreen));
  await openMenu(screen);
  await upload(screen);
  await waitFor(() =>
    expect(
      screen.getByRole('button', { name: 'Update profile picture' }).props
        .accessibilityState.disabled,
    ).toBe(false),
  );
  expect(
    screen.getByTestId('workspace-header-avatar').props.accessibilityLabel,
  ).toBe('Header profile picture: Sage');
  expect(preferences.save).not.toHaveBeenCalled();
  if (error)
    expect(await screen.findByText('Unable to update avatar')).toBeTruthy();
});
