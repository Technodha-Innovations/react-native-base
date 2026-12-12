// created by Lakshit Desai
import {
  getActiveWorkspaceTab,
  goBackInWorkspace,
  openWorkspacePage,
  openWorkspaceTab,
} from '../../src/navigation/workspaceNavigation';

function navigation(state, canGoBack = false) {
  return {
    getState: () => state,
    navigate: jest.fn(),
    reset: jest.fn(),
    goBack: jest.fn(),
    canGoBack: () => canGoBack,
  };
}

test('bottom tabs opened from a detail page return to the existing workspace', () => {
  const nav = navigation({
    routeNames: ['Workspace', 'Notification'],
    routes: [{ name: 'Workspace' }, { name: 'Notification' }],
    index: 1,
  });
  openWorkspaceTab(nav, 'Calendar');
  expect(nav.navigate).toHaveBeenCalledWith(
    'Workspace',
    { screen: 'Calendar' },
    { pop: true },
  );
  expect(nav.reset).not.toHaveBeenCalled();
});

test('a detail page without workspace history resets into its main tab', () => {
  const nav = navigation({
    routeNames: ['Workspace', 'ProfileSecurityProfile'],
    routes: [{ name: 'ProfileSecurityProfile' }],
    index: 0,
  });
  goBackInWorkspace(nav, 'Account');
  expect(nav.reset).toHaveBeenCalledWith({
    index: 0,
    routes: [{ name: 'Workspace', params: { screen: 'Account' } }],
  });
  expect(nav.goBack).not.toHaveBeenCalled();
});

test('visible Back follows real history but never returns to Sign In', () => {
  const nav = navigation(
    {
      routeNames: ['Workspace', 'Notification'],
      routes: [{ name: 'Workspace' }, { name: 'Notification' }],
      index: 1,
    },
    true,
  );
  goBackInWorkspace(nav);
  expect(nav.goBack).toHaveBeenCalledTimes(1);
  const guestHistory = navigation(
    {
      routeNames: ['SignIn', 'Workspace', 'Notification'],
      routes: [{ name: 'SignIn' }, { name: 'Notification' }],
      index: 1,
    },
    true,
  );
  goBackInWorkspace(guestHistory);
  expect(guestHistory.goBack).not.toHaveBeenCalled();
  expect(guestHistory.reset).toHaveBeenCalled();
});

test('notifications retain their source tab while account details select Account', () => {
  const workspace = {
    name: 'Workspace',
    state: {
      routes: [{ name: 'Dashboard' }, { name: 'Calendar' }],
      index: 1,
    },
  };
  expect(
    getActiveWorkspaceTab({
      routes: [workspace, { name: 'Notification' }],
      index: 1,
    }),
  ).toBe('Calendar');
  expect(
    getActiveWorkspaceTab({
      routes: [workspace, { name: 'ProfileSecurityPassword' }],
      index: 1,
    }),
  ).toBe('Account');
  expect(getActiveWorkspaceTab()).toBe('Dashboard');
});

test('main tab switches stay inside their navigator and detail links reuse existing pages', () => {
  const nav = navigation({
    routeNames: ['Dashboard', 'Calendar'],
    routes: [{ name: 'Dashboard' }],
    index: 0,
  });
  openWorkspaceTab(nav, 'Calendar');
  expect(nav.navigate).toHaveBeenCalledWith('Calendar');
  openWorkspaceTab(nav, 'Wallet');
  expect(nav.navigate).toHaveBeenLastCalledWith('Wallet', undefined, {
    pop: true,
  });
  openWorkspacePage(nav, 'Notification');
  expect(nav.navigate).toHaveBeenLastCalledWith('Notification', undefined, {
    pop: true,
  });
});

test('account entry points open sections within one settings route', () => {
  const nav = navigation({ routes: [{ name: 'Workspace' }] });
  openWorkspacePage(nav, 'ProfileSecurityPassword');
  expect(nav.navigate).toHaveBeenCalledWith(
    'ProfileSecurityProfile',
    { section: 'Password' },
    { pop: true },
  );
  const existing = navigation({
    routes: [
      { name: 'Workspace' },
      { name: 'ProfileSecurityPassword' },
      { name: 'Notification' },
    ],
  });
  openWorkspacePage(existing, 'ProfileSecuritySessions');
  expect(existing.navigate).toHaveBeenCalledWith(
    'ProfileSecurityPassword',
    { section: 'Sessions' },
    { pop: true },
  );
});
