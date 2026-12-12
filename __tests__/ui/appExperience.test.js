// created by Lakshit Desai
import React from 'react';
import { BackHandler, Platform } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import UsageAreaChart from '../../src/components/charts/UsageAreaChart';
import SplashScreen from '../../src/components/common/SplashScreen';
import WorkspaceAlertHost from '../../src/components/workspace/WorkspaceAlertHost';
import { WorkspaceScreen } from '../../src/components/workspace/WorkspaceComponents';
import { useExitConfirmation } from '../../src/app/useExitConfirmation';
import { navigationRef } from '../../src/navigation/navigationService';
import * as queries from '../../src/services/useXtensoftQuery';

function ExitProbe() {
  useExitConfirmation();
  return null;
}

test('the monthly usage chart keeps every day of the period and reads a tapped day', () => {
  const series = Array.from({ length: 30 }, (_, index) => ({
    label: `2026-11-${String(index + 1).padStart(2, '0')}`,
    value: index === 29 ? 40 : index % 5 === 0 ? 20 : 0,
  }));
  const screen = render(
    <ThemeProvider>
      <UsageAreaChart series={series} />
    </ThemeProvider>,
  );
  fireEvent(screen.getByLabelText(/Credit usage chart/), 'layout', {
    nativeEvent: { layout: { width: 320, height: 180 } },
  });
  expect(screen.getByText('160 credits')).toBeTruthy();
  expect(screen.getByText('Total · 30 days')).toBeTruthy();
  expect(screen.getAllByRole('button')).toHaveLength(30);
  fireEvent.press(
    screen.getByRole('button', { name: '30 Nov 2026: 40 credits' }),
  );
  expect(screen.getByText('40 credits')).toBeTruthy();
  expect(screen.getByText('30 Nov 2026')).toBeTruthy();
});

test('the splash screen names the app while it starts', () => {
  const screen = render(
    <ThemeProvider>
      <SplashScreen />
    </ThemeProvider>,
  );
  expect(screen.getByTestId('app-splash')).toBeTruthy();
  expect(screen.getByText('AI STUDIO')).toBeTruthy();
  expect(screen.getByText('Preparing your workspace')).toBeTruthy();
});

test('pulling down a workspace page reloads its data', async () => {
  const refresh = jest
    .spyOn(queries, 'refreshWorkspaceData')
    .mockResolvedValue(undefined);
  const onRefresh = jest.fn();
  const screen = render(
    <ThemeProvider>
      <WorkspaceScreen
        navigation={{ navigate: jest.fn(), getState: () => undefined }}
        showNavigation={false}
        onRefresh={onRefresh}
        testID="refresh-page"
      />
    </ThemeProvider>,
  );
  const scroll = screen.getByTestId('refresh-page');
  await act(async () => {
    await scroll.props.refreshControl.props.onRefresh();
  });
  expect(refresh).toHaveBeenCalled();
  expect(onRefresh).toHaveBeenCalled();
  refresh.mockRestore();
});

test('Android back at the first screen asks before exiting', () => {
  const os = Platform.OS;
  Platform.OS = 'android';
  let handler;
  const add = jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((_, callback) => {
      handler = callback;
      return { remove: jest.fn() };
    });
  const exit = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {});
  jest.spyOn(navigationRef, 'isReady').mockReturnValue(true);
  const canGoBack = jest
    .spyOn(navigationRef, 'canGoBack')
    .mockReturnValue(true);
  const screen = render(
    <ThemeProvider>
      <ExitProbe />
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );
  expect(handler()).toBe(false);
  canGoBack.mockReturnValue(false);
  act(() => {
    expect(handler()).toBe(true);
  });
  expect(screen.getByText('Are you sure you want to exit?')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(exit).not.toHaveBeenCalled();
  act(() => {
    handler();
  });
  fireEvent.press(screen.getByRole('button', { name: 'Yes' }));
  expect(exit).toHaveBeenCalled();
  add.mockRestore();
  exit.mockRestore();
  jest.restoreAllMocks();
  Platform.OS = os;
});
