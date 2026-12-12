// created by Lakshit Desai
import {
  accountSettingsSections,
  workspacePages,
  workspaceTabs,
} from './workspaceRoutes';

export function openWorkspaceTab(navigation, name, params) {
  if (workspacePages[name] && !workspaceTabs.some(tab => tab.name === name)) {
    openWorkspacePage(navigation, name, params);
    return;
  }
  const state = navigation.getState?.();
  const target =
    params === undefined ? { screen: name } : { screen: name, params };
  if (state?.routeNames?.includes('Workspace')) {
    if (state.routes?.some(route => route.name === 'Workspace'))
      navigation.navigate('Workspace', target, { pop: true });
    else
      navigation.reset({
        index: 0,
        routes: [{ name: 'Workspace', params: target }],
      });
  } else if (params === undefined) navigation.navigate(name);
  else navigation.navigate(name, params);
}

export function openWorkspacePage(navigation, name, params) {
  if (Object.hasOwn(accountSettingsSections, name)) {
    const existing = navigation
      .getState?.()
      ?.routes?.slice()
      .reverse()
      .find(route => Object.hasOwn(accountSettingsSections, route.name));
    navigation.navigate(
      existing?.name || 'ProfileSecurityProfile',
      {
        section: accountSettingsSections[name],
      },
      { pop: true },
    );
    return;
  }
  navigation.navigate(name, params, { pop: true });
}

export function openReviewOutput(navigation, { runId, assetId }) {
  navigation.navigate('ReviewOutput', runId ? { runId } : { assetId }, {
    pop: true,
  });
}

export function getActiveWorkspaceTab(state) {
  if (!state?.routes?.length) return 'Dashboard';
  const current = state.routes[state.index ?? 0];
  if (workspaceTabs.some(tab => tab.name === current?.name))
    return current.name;
  if (workspacePages[current?.name]?.parentTab)
    return workspacePages[current.name].parentTab;
  const workspace = state.routes.find(route => route.name === 'Workspace');
  return workspace ? getActiveWorkspaceTab(workspace.state) : 'Dashboard';
}

export function goBackInWorkspace(navigation, fallback = 'Dashboard') {
  const state = navigation.getState?.();
  const previous = state?.routes?.[(state.index ?? 0) - 1];
  if (navigation.canGoBack?.() && previous?.name !== 'SignIn')
    navigation.goBack();
  else openWorkspaceTab(navigation, fallback);
}
