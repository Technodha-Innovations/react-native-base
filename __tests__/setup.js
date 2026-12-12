// created by Lakshit Desai
import { act } from '@testing-library/react-native';
import { queryClient } from '../src/core/api/queryClient';
import { useWorkspaceAlertStore } from '../src/components/workspace/workspaceAlerts';
import { useInlineVideoPlayback } from '../src/components/workspace/inlineVideoPlayback';
import { useStudioGeneration } from '../src/features/productStudio/studioGeneration';
jest.mock('../src/config/runtimeConfig', () => {
  const actual = jest.requireActual('../src/config/runtimeConfig');
  return {
    ...actual,
    features: { ...actual.features, auth: false },
    network: { ...actual.network, apiBaseUrl: null },
    flags: { ...actual.flags, xtensoftApi: false },
  };
});
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View, Circle: View, Path: View };
});
jest.mock('react-native-svg/css', () => ({
  LocalSvg: require('react-native').View,
  SvgCss: require('react-native').View,
}));
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: jest.fn(),
}));
jest.mock('@react-native-documents/picker', () => ({
  saveDocuments: jest.fn(),
  pick: jest.fn(),
  types: { allFiles: '*/*' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: error => Boolean(error?.code),
}));
jest.mock('react-native-video', () => {
  const React = require('react');
  const { View } = require('react-native');
  const seek = jest.fn();
  return {
    __esModule: true,
    ViewType: { TEXTURE: 0 },
    __seek: seek,
    default: React.forwardRef((props, ref) => {
      React.useImperativeHandle(ref, () => ({ seek }));
      return <View {...props} />;
    }),
  };
});
jest.mock('../src/core/storage/nativeStorage', () => ({
  preferences: {
    save: jest.fn(),
    read: jest.fn(async () => null),
    update: jest.fn(async () => {}),
  },
  cache: { read: jest.fn(), save: jest.fn() },
  credentials: {
    read: jest.fn(async () => null),
    save: jest.fn(async () => {}),
    clear: jest.fn(async () => {}),
  },
  offlineStorage: {
    read: jest.fn(async () => null),
    save: jest.fn(async () => {}),
    clear: jest.fn(async () => {}),
    remove: jest.fn(async () => {}),
  },
  clearSessionData: jest.fn(async () => {}),
}));

afterEach(() => {
  queryClient.clear();
  act(() => useWorkspaceAlertStore.getState().reset());
  act(() => useInlineVideoPlayback.setState({ activeId: null }));
  act(() =>
    require('../src/features/notifications/notificationModel').useClearedNotifications.setState(
      { byUser: {} },
    ),
  );
  act(() =>
    useStudioGeneration.setState({
      tasks: [],
      restore: null,
      monitorMounted: false,
    }),
  );
});
