// created by Lakshit Desai
import SignInScreen from '../screens/SignInScreen';
import DashboardScreen from '../screens/DashboardScreen';
import ContentLibraryScreen from '../screens/ContentLibraryScreen';
import AccountScreen from '../screens/AccountScreen';
import BrandKitConfigurationScreen from '../screens/BrandKitConfigurationScreen';
import ProfileSecurityPasswordScreen from '../screens/ProfileSecurityPasswordScreen';
import ProfileSecurityProfileScreen from '../screens/ProfileSecurityProfileScreen';
import ProfileSecuritySessionsScreen from '../screens/ProfileSecuritySessionsScreen';
import NotificationScreen from '../screens/NotificationScreen';
import WalletScreen from '../screens/WalletScreen';
import ProductStudioScreen from '../screens/ProductStudioScreen';
import config from '../config/runtimeConfig';
import ReviewOutputScreen from '../screens/ReviewOutputScreen';
import CalendarScreen from '../screens/CalendarScreen';
import CalendarPostScreen from '../screens/CalendarPostScreen';
import PlanPostScreen from '../screens/PlanPostScreen';
import PlanMonthScreen from '../screens/PlanMonthScreen';
import ReviewApprovalScreen from '../screens/ReviewApprovalScreen';
import SlotReviewScreen from '../screens/SlotReviewScreen';
import InstagramScreen from '../screens/InstagramScreen';
import CompanyProfileScreen from '../screens/CompanyProfileScreen';
import JobFailureScreen from '../screens/JobFailureScreen';

const workspaceAccess = config.features.auth ? 'authenticated' : 'public';

export const screens = [
  {
    name: 'Calendar',
    component: CalendarScreen,
    workspaceTab: true,
    path: 'calendar',
    access: workspaceAccess,
    options: { title: 'Calendar' },
  },
  {
    name: 'CalendarPost',
    component: CalendarPostScreen,
    path: 'calendar/post',
    params: ['slotId'],
    access: workspaceAccess,
    options: { title: 'Calendar post' },
  },
  {
    name: 'CompanyProfile',
    component: CompanyProfileScreen,
    path: 'account/company-profile',
    params: ['onboarding'],
    access: workspaceAccess,
    options: { title: 'Company Profile' },
  },
  {
    name: 'JobFailure',
    component: JobFailureScreen,
    path: 'product-studio/job-failure',
    params: ['jobId'],
    access: workspaceAccess,
    options: { title: 'Failure details' },
  },
  {
    name: 'ReviewApproval',
    component: ReviewApprovalScreen,
    workspaceTab: true,
    path: 'review',
    access: workspaceAccess,
    options: { title: 'Review and approval' },
  },
  {
    name: 'PlanPost',
    component: PlanPostScreen,
    path: 'calendar/plan-post',
    params: ['date'],
    access: workspaceAccess,
    options: { title: 'Plan a post' },
  },
  {
    name: 'PlanMonth',
    component: PlanMonthScreen,
    path: 'calendar/plan-month',
    access: workspaceAccess,
    options: { title: 'Plan this month' },
  },
  {
    name: 'SlotReview',
    component: SlotReviewScreen,
    path: 'review/post',
    params: ['slotId'],
    access: workspaceAccess,
    options: { title: 'Review post' },
  },
  {
    name: 'Instagram',
    component: InstagramScreen,
    path: 'account/instagram',
    access: workspaceAccess,
    options: { title: 'Instagram' },
  },
  {
    name: 'SignIn',
    component: SignInScreen,
    path: 'sign-in',
    access: config.features.auth ? 'guest' : 'public',
    options: { title: `Sign In — ${config.app.displayName} AI Studio` },
  },
  {
    name: 'Dashboard',
    workspaceTab: true,
    component: DashboardScreen,
    path: 'dashboard',
    access: workspaceAccess,
    options: { title: 'Dashboard — Redesigned' },
  },
  {
    name: 'ProductStudio',
    workspaceTab: true,
    component: ProductStudioScreen,
    path: 'product-studio',
    access: workspaceAccess,
    options: { title: 'Product Studio — Redesigned' },
  },
  {
    name: 'Wallet',
    component: WalletScreen,
    path: 'wallet',
    access: workspaceAccess,
    options: { title: 'Wallet — Redesigned' },
  },
  {
    name: 'ContentLibrary',
    component: ContentLibraryScreen,
    path: 'content-library',
    access: workspaceAccess,
    options: { title: 'Content Library — Redesigned' },
  },
  {
    name: 'ReviewOutput',
    component: ReviewOutputScreen,
    path: 'review-output',
    params: ['runId', 'assetId'],
    access: workspaceAccess,
    options: { title: 'Review Output' },
  },
  {
    name: 'Account',
    workspaceTab: true,
    component: AccountScreen,
    path: 'account',
    access: workspaceAccess,
    options: { title: 'Account — Aurora AI' },
  },
  {
    name: 'BrandKitConfiguration',
    component: BrandKitConfigurationScreen,
    path: 'brand-kit',
    access: workspaceAccess,
    options: { title: 'Brand Kit Configuration — Redesigned' },
  },
  {
    name: 'ProfileSecurityProfile',
    params: ['section'],
    component: ProfileSecurityProfileScreen,
    path: 'account/profile',
    access: workspaceAccess,
    options: { title: 'Profile & Security — Profile' },
  },
  {
    name: 'ProfileSecurityPassword',
    params: ['section'],
    component: ProfileSecurityPasswordScreen,
    path: 'account/password',
    access: workspaceAccess,
    options: { title: 'Profile & Security — Password' },
  },
  {
    name: 'ProfileSecuritySessions',
    params: ['section'],
    component: ProfileSecuritySessionsScreen,
    path: 'account/sessions',
    access: workspaceAccess,
    options: { title: 'Profile & Security — Sessions' },
  },
  {
    name: 'Notification',
    component: NotificationScreen,
    path: 'notifications',
    access: workspaceAccess,
    options: { title: 'Notification' },
  },
];
