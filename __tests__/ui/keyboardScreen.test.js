// created by Lakshit Desai
import React from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
} from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import {
  AppTextInput,
  SafeAreaScreen,
} from '../../src/components/common/CommonComponents';
import WorkspaceFrame from '../../src/components/workspace/WorkspaceFrame';
import { WorkspaceScreen } from '../../src/components/workspace/WorkspaceComponents';

let listeners;
const originalPlatform = Platform.OS;
beforeEach(() => {
  listeners = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation((name, callback) => {
    (listeners[name] ||= []).push(callback);
    return { remove: jest.fn() };
  });
});
afterEach(() => {
  Platform.OS = originalPlatform;
  jest.restoreAllMocks();
});

test.each(['ios', 'android'])(
  '%s uses one keyboard inset strategy and hides bottom navigation while typing',
  platform => {
    Platform.OS = platform;
    const screen = render(
      <ThemeProvider>
        <SafeAreaScreen footer={<Text>Bottom navigation</Text>}>
          <AppTextInput label="Last field" />
        </SafeAreaScreen>
      </ThemeProvider>,
    );
    expect(screen.UNSAFE_getByType(KeyboardAvoidingView).props.behavior).toBe(
      platform === 'ios' ? 'padding' : 'height',
    );
    expect(
      screen.UNSAFE_getByType(ScrollView).props
        .automaticallyAdjustKeyboardInsets,
    ).toBe(false);
    expect(screen.getByText('Bottom navigation')).toBeTruthy();
    act(() =>
      listeners.keyboardDidShow.forEach(callback =>
        callback({
          duration: 0,
          endCoordinates: { screenY: 500, screenX: 0, height: 300, width: 390 },
        }),
      ),
    );
    expect(screen.queryByText('Bottom navigation')).toBeNull();
    act(() =>
      listeners.keyboardDidHide.forEach(callback =>
        callback({
          duration: 0,
          endCoordinates: { screenY: 800, screenX: 0, height: 0, width: 390 },
        }),
      ),
    );
    expect(screen.getByText('Bottom navigation')).toBeTruthy();
  },
);

test('shared input keeps form focus and blur callbacks and the native input ref', () => {
  const focus = jest.fn(),
    blur = jest.fn(),
    nativeRef = React.createRef();
  const screen = render(
    <ThemeProvider>
      <SafeAreaScreen>
        <AppTextInput
          ref={nativeRef}
          label="Email"
          onFocus={focus}
          onBlur={blur}
        />
      </SafeAreaScreen>
    </ThemeProvider>,
  );
  fireEvent(screen.getByLabelText('Email'), 'focus', {});
  fireEvent(screen.getByLabelText('Email'), 'blur', {});
  expect(focus).toHaveBeenCalledTimes(1);
  expect(blur).toHaveBeenCalledTimes(1);
  expect(typeof nativeRef.current.focus).toBe('function');
});

test('the shared workspace frame keeps one header and hides its single footer while typing', () => {
  const state = { routes: [{ name: 'Workspace' }] };
  const navigation = { getState: () => state, navigate: jest.fn() };
  const screen = render(
    <ThemeProvider>
      <WorkspaceFrame enabled navigation={navigation} state={state}>
        <WorkspaceScreen navigation={navigation}>
          <AppTextInput label="Workspace field" />
        </WorkspaceScreen>
      </WorkspaceFrame>
    </ThemeProvider>,
  );
  const header = screen.getByTestId('workspace-header');
  expect(screen.getAllByTestId('workspace-bottom-navigation')).toHaveLength(1);
  act(() =>
    listeners.keyboardDidShow.forEach(callback =>
      callback({ endCoordinates: { screenY: 500 } }),
    ),
  );
  expect(screen.queryByTestId('workspace-bottom-navigation')).toBeNull();
  expect(screen.getByTestId('workspace-header')).toBe(header);
  act(() => listeners.keyboardDidHide.forEach(callback => callback({})));
  expect(screen.getAllByTestId('workspace-bottom-navigation')).toHaveLength(1);
  expect(screen.getByLabelText('Workspace field')).toBeTruthy();
});
