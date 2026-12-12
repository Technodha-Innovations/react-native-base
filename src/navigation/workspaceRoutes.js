// created by Lakshit Desai
export const workspaceTabs = [
  {
    name: 'Dashboard',
    label: 'Dashboard',
    icon: 'nav-dashboard',
    selectedIcon: 'nav-dashboard-active',
  },
  {
    name: 'Calendar',
    label: 'Calendar',
    icon: 'nav-calendar',
    selectedIcon: 'nav-calendar-active',
  },
  {
    name: 'ProductStudio',
    label: 'Studio',
    icon: 'nav-studio',
    selectedIcon: 'nav-studio-active',
  },
  {
    name: 'ReviewApproval',
    label: 'Review',
    icon: 'nav-review',
    selectedIcon: 'nav-review-active',
  },
  {
    name: 'Account',
    label: 'Account',
    icon: 'nav-account',
    selectedIcon: 'nav-account-active',
  },
];

export const accountSettingsSections = {
  ProfileSecurityProfile: 'Profile',
  ProfileSecurityPassword: 'Password',
  ProfileSecuritySessions: 'Sessions',
};

export const workspacePages = {
  CompanyProfile: { title: 'Company Profile', parentTab: 'Account' },
  JobFailure: { title: 'Failure details', parentTab: 'ProductStudio' },
  ReviewOutput: { title: 'Review Output', parentTab: 'Account' },
  ContentLibrary: { title: 'Content Library', parentTab: 'Account' },
  Wallet: { title: 'Wallet', parentTab: 'Account' },
  PlanPost: { title: 'Plan a post', parentTab: 'Calendar' },
  CalendarPost: { title: 'Calendar post', parentTab: 'Calendar' },
  PlanMonth: { title: 'Plan this month', parentTab: 'Calendar' },
  SlotReview: { title: 'Review post', parentTab: 'ReviewApproval' },
  Instagram: { title: 'Instagram', parentTab: 'Account' },
  ProfileSecurityProfile: { title: 'Profile', parentTab: 'Account' },
  ProfileSecurityPassword: { title: 'Password', parentTab: 'Account' },
  ProfileSecuritySessions: { title: 'Sessions', parentTab: 'Account' },
  BrandKitConfiguration: { title: 'Brand Kit', parentTab: 'Account' },
  Notification: { title: 'Notifications', parentTab: null },
};

export function workspaceLinkingConfig(available) {
  const tabs = available.filter(screen => screen.workspaceTab);
  const entries = available
    .filter(screen => !screen.workspaceTab)
    .map(screen => [screen.name, screen.path || screen.name.toLowerCase()]);
  if (tabs.length)
    entries.unshift([
      'Workspace',
      {
        path: '',
        initialRouteName: tabs.some(tab => tab.name === 'Dashboard')
          ? 'Dashboard'
          : tabs[0].name,
        screens: Object.fromEntries(
          tabs.map(tab => [tab.name, tab.path || tab.name.toLowerCase()]),
        ),
      },
    ]);
  return { screens: Object.fromEntries(entries) };
}

// Detail links need a workspace beneath them so both Back and bottom tabs work.
export function withWorkspaceHistory(state) {
  if (!state?.routes?.length) return state;
  const current = state.routes[state.index ?? state.routes.length - 1];
  const page = workspacePages[current.name];
  if (!page || state.routes.some(route => route.name === 'Workspace'))
    return state;
  const routes = [
    {
      name: 'Workspace',
      state: { routes: [{ name: page.parentTab || 'Dashboard' }] },
    },
    ...state.routes,
  ];
  return { ...state, routes, index: routes.length - 1 };
}
