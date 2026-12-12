// created by Lakshit Desai
import React from 'react';
import { AccessibilityInfo, Animated, AppState } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import { useAuth } from '../../src/core/auth/AuthProvider';
import SignInScreen from '../../src/screens/SignInScreen';
import OrbitingDots from '../../src/components/signIn/OrbitingDots';
import { demoCredentials } from '../../src/features/auth/demoLogin';
import config from '../../src/config/runtimeConfig';

jest.mock('../../src/core/auth/AuthProvider', () => ({ useAuth: jest.fn() }));

const navigation = { reset: jest.fn() };
const wrap = () =>
  render(
    <ThemeProvider>
      <SignInScreen navigation={navigation} />
    </ThemeProvider>,
  );
let motionListener;
let appListener;
let loops;
const environment = config.environment;

beforeEach(() => {
  navigation.reset.mockClear();
  config.environment = 'development';
  useAuth.mockReturnValue({ enabled: false, login: jest.fn() });
  AppState.currentState = 'active';
  loops = [];
  jest
    .spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
    .mockResolvedValue(true);
  jest
    .spyOn(AccessibilityInfo, 'addEventListener')
    .mockImplementation((_event, handler) => {
      motionListener = handler;
      return { remove: jest.fn() };
    });
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event, handler) => {
      appListener = handler;
      return { remove: jest.fn() };
    });
  jest.spyOn(Animated, 'loop').mockImplementation(() => {
    const loop = { start: jest.fn(), stop: jest.fn() };
    loops.push(loop);
    return loop;
  });
});

afterEach(() => {
  config.environment = environment;
  jest.restoreAllMocks();
});

test('sign-in shows the reference copy and toggles password visibility', async () => {
  const screen = wrap();
  await act(async () => {});
  expect(
    screen.getByText('One workspace for every content decision.'),
  ).toBeTruthy();
  const password = screen.getByLabelText('Password');
  expect(password.props.secureTextEntry).toBe(true);
  fireEvent.press(screen.getByRole('button', { name: 'Show password' }));
  expect(password.props.secureTextEntry).toBe(false);
  fireEvent.press(screen.getByRole('button', { name: 'Hide password' }));
  expect(password.props.secureTextEntry).toBe(true);
});

test('invalid credentials stay local and show useful field errors', async () => {
  const login = jest.fn();
  useAuth.mockReturnValue({ enabled: true, login });
  const screen = wrap();
  await act(async () => {});
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
  expect(screen.getByText('Enter your password.')).toBeTruthy();
  expect(login).not.toHaveBeenCalled();
});

test('incorrect demo credentials do not open the workspace or call the backend', async () => {
  const screen = wrap();
  await act(async () => {});
  fireEvent.changeText(
    screen.getByLabelText('Email address'),
    'person@example.com',
  );
  fireEvent.changeText(screen.getByLabelText('Password'), 'a password');
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(screen.getByRole('alert')).toHaveTextContent(
    /Incorrect demo email or password\./,
  );
  expect(useAuth().login).not.toHaveBeenCalled();
  expect(navigation.reset).not.toHaveBeenCalled();
});

test('shared demo credentials open Dashboard without creating a backend session', async () => {
  const screen = wrap();
  await act(async () => {});
  fireEvent.changeText(
    screen.getByLabelText('Email address'),
    ` ${demoCredentials.email.toUpperCase()} `,
  );
  fireEvent.changeText(
    screen.getByLabelText('Password'),
    demoCredentials.password,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  expect(navigation.reset).toHaveBeenCalledWith({
    index: 0,
    routes: [{ name: 'Workspace' }],
  });
  expect(screen.getByLabelText('Password').props.value).toBe('');
  expect(useAuth().login).not.toHaveBeenCalled();
});

test('enabled authentication always sends demo-looking credentials to the real provider', async () => {
  const login = jest.fn().mockResolvedValue(undefined);
  useAuth.mockReturnValue({ enabled: true, login });
  const screen = wrap();
  await act(async () => {});
  fireEvent.changeText(
    screen.getByLabelText('Email address'),
    demoCredentials.email,
  );
  fireEvent.changeText(
    screen.getByLabelText('Password'),
    demoCredentials.password,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  await waitFor(() => expect(login).toHaveBeenCalledWith(demoCredentials));
  expect(navigation.reset).not.toHaveBeenCalled();
});

test('sign-in trims email, preserves password, blocks repeated submits and reports failure', async () => {
  let rejectLogin;
  const login = jest.fn(
    () =>
      new Promise((_resolve, reject) => {
        rejectLogin = reject;
      }),
  );
  useAuth.mockReturnValue({ enabled: true, login });
  const screen = wrap();
  await act(async () => {});
  fireEvent.changeText(
    screen.getByLabelText('Email address'),
    '  person@example.com  ',
  );
  fireEvent.changeText(
    screen.getByLabelText('Password'),
    ' password with spaces ',
  );
  fireEvent.press(screen.getByRole('button', { name: 'Sign in' }));
  fireEvent(screen.getByLabelText('Password'), 'submitEditing');
  expect(login).toHaveBeenCalledTimes(1);
  expect(login).toHaveBeenCalledWith({
    email: 'person@example.com',
    password: ' password with spaces ',
  });
  await act(async () => rejectLogin(new Error('server response')));
  expect(screen.getByRole('alert')).toHaveTextContent(/Unable to sign in\./);
  expect(screen.getByRole('button', { name: 'Sign in' })).not.toBeDisabled();
});

test('dots rotate while active, pause in the background, and stop for Reduce Motion', async () => {
  AccessibilityInfo.isReduceMotionEnabled.mockResolvedValue(false);
  const screen = render(<OrbitingDots />);
  await waitFor(() => expect(loops).toHaveLength(2));
  expect(loops.every(loop => loop.start.mock.calls.length === 1)).toBe(true);
  act(() => appListener('background'));
  expect(loops.every(loop => loop.stop.mock.calls.length === 1)).toBe(true);
  act(() => appListener('active'));
  expect(loops).toHaveLength(4);
  act(() => motionListener(true));
  expect(loops.slice(2).every(loop => loop.stop.mock.calls.length === 1)).toBe(
    true,
  );
  screen.unmount();
});
