// created by Lakshit Desai
import React from 'react';
import { StyleSheet } from 'react-native';
import { Alert } from '../../src/components/common/CommonComponents';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import DashboardScreen from '../../src/screens/DashboardScreen';
import ContentLibraryScreen from '../../src/screens/ContentLibraryScreen';
import BrandKitConfigurationScreen from '../../src/screens/BrandKitConfigurationScreen';
import ProfileSecurityPasswordScreen from '../../src/screens/ProfileSecurityPasswordScreen';
import { preferences } from '../../src/core/storage/nativeStorage';
import { WorkspaceNavigation } from '../../src/components/workspace/WorkspaceComponents';
import { workspaceTabs } from '../../src/navigation/workspaceRoutes';

jest.mock('../../src/core/auth/AuthProvider', () => ({
  useAuth: () => ({ enabled: false }),
}));
const navigation = { navigate: jest.fn(), reset: jest.fn() };
const wrap = Component =>
  render(
    <ThemeProvider>
      <Component navigation={navigation} />
    </ThemeProvider>,
  );
beforeEach(() => jest.clearAllMocks());

test.each([
  [1, 64],
  [2, 104],
])(
  'bottom navigation stays equally sized across selections at font scale %s',
  (fontScale, height) => {
    const dimensions = jest
      .spyOn(require('react-native'), 'useWindowDimensions')
      .mockReturnValue({ width: 320, height: 640, scale: 1, fontScale });
    try {
      const screen = render(
        <ThemeProvider>
          <WorkspaceNavigation navigation={navigation} active="Dashboard" />
        </ThemeProvider>,
      );
      for (const tab of workspaceTabs) {
        screen.rerender(
          <ThemeProvider>
            <WorkspaceNavigation navigation={navigation} active={tab.name} />
          </ThemeProvider>,
        );
        expect(
          StyleSheet.flatten(
            screen.getByTestId('workspace-navigation-bar').props.style,
          ).height,
        ).toBe(height);
        const tabs = screen.getAllByRole('tab');
        expect(
          new Set(tabs.map(item => StyleSheet.flatten(item.props.style).height))
            .size,
        ).toBe(1);
        expect(
          screen.getByRole('tab', { name: tab.label }).props.accessibilityState
            .selected,
        ).toBe(true);
      }
    } finally {
      dimensions.mockRestore();
    }
  },
);

test('dashboard matches its data labels and supports period selection and library navigation', () => {
  const screen = wrap(DashboardScreen);
  expect(screen.getByText('Welcome back, Sarah')).toBeTruthy();
  expect(
    screen.getByRole('radio', { name: 'Month' }).props.accessibilityState
      .checked,
  ).toBe(true);
  fireEvent.press(screen.getByRole('radio', { name: 'Week' }));
  expect(
    screen.getByRole('radio', { name: 'Week' }).props.accessibilityState
      .checked,
  ).toBe(true);
  fireEvent.press(screen.getByRole('button', { name: 'View content →' }));
  expect(navigation.navigate).toHaveBeenCalledWith('ContentLibrary');
  fireEvent.press(screen.getByRole('button', { name: 'View asset' }));
  expect(navigation.navigate).toHaveBeenCalledWith(
    'ReviewOutput',
    { assetId: 'dashboard-silk-slip-dress' },
    { pop: true },
  );
});

test('library search filters the original assets and can switch list layout', () => {
  const screen = wrap(ContentLibraryScreen);
  fireEvent.changeText(screen.getByLabelText('Search library'), 'women');
  expect(screen.getByText('women Kurti')).toBeTruthy();
  expect(screen.queryByText('kids girl ethnic wear')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'List view' }));
  expect(
    screen.getByRole('button', { name: 'List view' }).props.accessibilityState
      .selected,
  ).toBe(true);
});

test('brand controls update the preview values and save settings locally', async () => {
  const screen = wrap(BrandKitConfigurationScreen);
  await act(async () => {});
  fireEvent.press(screen.getByRole('radio', { name: 'Top left' }));
  fireEvent(
    screen.getByRole('adjustable', { name: 'Logo size' }),
    'accessibilityAction',
    { nativeEvent: { actionName: 'increment' } },
  );
  expect(
    screen.getByRole('adjustable', { name: 'Logo size' }).props
      .accessibilityValue.now,
  ).toBe(16.5);
  fireEvent.press(screen.getByRole('button', { name: 'Save logo' }));
  await waitFor(() =>
    expect(preferences.update).toHaveBeenCalledWith(
      'xtensoft.brandKit',
      expect.any(Function),
    ),
  );
  expect(screen.getByText('Configured')).toBeTruthy();
});

test('password validation does not claim a remote password change', () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const screen = wrap(ProfileSecurityPasswordScreen);
  fireEvent.changeText(screen.getByLabelText('Current password'), 'old');
  fireEvent.changeText(screen.getByLabelText('New password'), 'new');
  fireEvent.changeText(
    screen.getByLabelText('Confirm new password'),
    'different',
  );
  fireEvent.press(screen.getByRole('button', { name: 'Update password' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The new passwords do not match.',
  );
  expect(alert).not.toHaveBeenCalled();
  alert.mockRestore();
});

test('each password field has its own eye button to show and hide it', () => {
  const screen = wrap(ProfileSecurityPasswordScreen);
  const fields = ['Current password', 'New password', 'Confirm new password'];
  fields.forEach(label =>
    expect(screen.getByLabelText(label).props.secureTextEntry).toBe(true),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Show new password' }));
  expect(screen.getByLabelText('New password').props.secureTextEntry).toBe(
    false,
  );
  expect(screen.getByLabelText('Current password').props.secureTextEntry).toBe(
    true,
  );
  expect(
    screen.getByRole('button', { name: 'Hide new password' }),
  ).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Hide new password' }));
  expect(screen.getByLabelText('New password').props.secureTextEntry).toBe(
    true,
  );
  expect(
    screen.getByRole('button', { name: 'Show current password' }),
  ).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Show confirm new password' }),
  ).toBeTruthy();
});
