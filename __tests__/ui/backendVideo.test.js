// created by Lakshit Desai
import React from 'react';
import { AppState } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import {
  act,
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';
import { __seek as seek } from 'react-native-video';
import BackendVideo, {
  fitBox,
  videoAspectRatio,
} from '../../src/components/workspace/BackendVideo';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';

let token, getToken, appState, handlers;
const base = config.network.apiBaseUrl;
beforeEach(() => {
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  token = jest.spyOn(session, 'peekToken').mockReturnValue('video-access');
  getToken = jest.spyOn(session, 'getToken').mockResolvedValue('video-access');
  handlers = [];
  appState = jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_, handler) => {
      handlers.push(handler);
      return { remove: jest.fn() };
    });
  seek.mockClear();
});
afterEach(() => {
  config.network.apiBaseUrl = base;
  token.mockRestore();
  getToken.mockRestore();
  appState.mockRestore();
});
const video = props => (
  <BackendVideo
    source="/api/clip.mp4?token=signed%2Fclip"
    label="Product video"
    style={{ width: 300, height: 400 }}
    {...props}
  />
);

test('native video mounts only on Play and supports pause, seek, sound and replay inside its frame', () => {
  const screen = render(video());
  expect(screen.queryByTestId('inline-video-Product video')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  let player = screen.getByTestId('inline-video-Product video');
  expect(player.props.source).toEqual({
    uri: 'https://api.xtensoft.test/api/clip.mp4?token=signed%2Fclip',
    headers: { Authorization: 'Bearer video-access' },
  });
  expect(player.props).toMatchObject({
    paused: false,
    controls: false,
    playInBackground: false,
    allowsExternalPlayback: false,
  });
  fireEvent(player, 'load', { duration: 15 });
  fireEvent(player, 'progress', { currentTime: 4 });
  expect(screen.getByText('0:04 / 0:15')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Pause Product video' }));
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    true,
  );
  fireEvent(screen.getByLabelText('Seek Product video'), 'slidingStart');
  fireEvent(screen.getByLabelText('Seek Product video'), 'slidingComplete', 8);
  expect(seek).toHaveBeenCalledWith(8);
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    true,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Mute Product video' }));
  expect(screen.getByTestId('inline-video-Product video').props.muted).toBe(
    true,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  fireEvent(screen.getByTestId('inline-video-Product video'), 'end');
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    true,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Replay Product video' }));
  expect(seek).toHaveBeenLastCalledWith(0);
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    false,
  );
});

test('only one card plays at a time, changing sources resets playback and unmount releases ownership', () => {
  const screen = render(
    <>
      {video({ label: 'First' })}
      {video({ label: 'Second', source: 'https://cdn.test/second.mp4' })}
    </>,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Play First' }));
  fireEvent.press(screen.getByRole('button', { name: 'Play Second' }));
  expect(screen.getByTestId('inline-video-First').props.paused).toBe(true);
  expect(screen.getByTestId('inline-video-Second').props.paused).toBe(false);
  expect(
    screen.getByTestId('inline-video-Second').props.source.headers,
  ).toBeUndefined();
  screen.rerender(
    video({ label: 'New revision', source: '/api/revised.mp4?v=2' }),
  );
  expect(screen.queryByTestId('inline-video-New revision')).toBeNull();
  expect(
    screen.getByRole('button', { name: 'Play New revision' }),
  ).toBeTruthy();
});

test('leaving a screen or backgrounding the app pauses playback without automatic resume', () => {
  let blur;
  const navigation = {
    isFocused: () => true,
    addListener: (_, callback) => {
      blur = callback;
      return jest.fn();
    },
  };
  const screen = render(
    <NavigationContext.Provider value={navigation}>
      {video()}
    </NavigationContext.Provider>,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  act(() => blur());
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    true,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  act(() => handlers.forEach(handler => handler('background')));
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    true,
  );
  act(() => handlers.forEach(handler => handler('active')));
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    true,
  );
});

test('playback errors stay in the card and retry renews protected credentials', async () => {
  getToken.mockImplementation(async () => {
    token.mockReturnValue('renewed-access');
    return 'renewed-access';
  });
  const screen = render(video());
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  fireEvent(screen.getByTestId('inline-video-Product video'), 'error', {
    error: { errorString: 'native error containing a signed URL' },
  });
  expect(screen.getByRole('alert')).toHaveTextContent('Video could not play.');
  expect(screen.queryByTestId('inline-video-Product video')).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Retry Product video' }));
  await waitFor(() => expect(getToken).toHaveBeenCalled());
  await screen.findByTestId('inline-video-Product video');
  screen.rerender(video());
  expect(
    screen.getByTestId('inline-video-Product video').props.source.headers,
  ).toEqual({ Authorization: 'Bearer renewed-access' });
  expect(screen.getByTestId('inline-video-Product video').props.paused).toBe(
    false,
  );
});

test('full screen keeps the position, and small thumbnails open full screen on Play', () => {
  const screen = render(video());
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  fireEvent(screen.getByTestId('inline-video-Product video'), 'load', {
    duration: 20,
  });
  fireEvent(screen.getByTestId('inline-video-Product video'), 'progress', {
    currentTime: 6,
  });
  fireEvent.press(
    screen.getByRole('button', { name: 'Full screen Product video' }),
  );
  const [inline, full] = screen.getAllByTestId('inline-video-Product video');
  expect(inline.props.paused).toBe(true);
  expect(full.props.paused).toBe(false);
  fireEvent(full, 'load', { duration: 20 });
  expect(seek).toHaveBeenLastCalledWith(6);
  fireEvent.press(
    screen.getByRole('button', { name: 'Exit full screen Product video' }),
  );
  expect(screen.queryByTestId('fullscreen-video-Product video')).toBeNull();
  screen.unmount();

  const thumbnail = render(video({ compact: true, fullScreenOnPlay: true }));
  fireEvent.press(
    thumbnail.getByRole('button', { name: 'Play Product video' }),
  );
  expect(thumbnail.getByTestId('fullscreen-video-Product video')).toBeTruthy();
  expect(thumbnail.getAllByTestId('inline-video-Product video')).toHaveLength(
    1,
  );
});

test('controls fade away after three seconds of playback, return on tap and stay while paused', () => {
  jest.useFakeTimers();
  const screen = render(video());
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  fireEvent(screen.getByTestId('inline-video-Product video'), 'load', {
    duration: 20,
  });
  expect(
    screen.getByRole('button', { name: 'Pause Product video' }),
  ).toBeTruthy();
  act(() => jest.advanceTimersByTime(3100));
  expect(
    screen.queryByRole('button', { name: 'Pause Product video' }),
  ).toBeNull();
  fireEvent.press(
    screen.getByRole('button', { name: 'Show Product video controls' }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Pause Product video' }));
  act(() => jest.advanceTimersByTime(5000));
  // Paused video keeps its controls.
  expect(
    screen.getByRole('button', { name: 'Play Product video' }),
  ).toBeTruthy();
  jest.useRealTimers();
});

test('the playing video keeps its own shape inside the frame, never cropped', () => {
  expect(videoAspectRatio({ width: 1080, height: 1920 })).toBeCloseTo(0.5625);
  expect(
    videoAspectRatio({ width: 1920, height: 1080, orientation: 'portrait' }),
  ).toBeCloseTo(0.5625);
  expect(videoAspectRatio({ width: 0, height: 0 })).toBeNull();
  // A 4:5 clip in a tall 300 × 400 frame fills the width, centred vertically.
  expect(fitBox({ width: 300, height: 400 }, 0.8)).toEqual({
    position: 'absolute',
    width: 300,
    height: 375,
    left: 0,
    top: 12.5,
  });
  // A 9:16 clip in a wide frame fills the height, centred horizontally.
  expect(fitBox({ width: 400, height: 320 }, 0.5625)).toEqual({
    position: 'absolute',
    width: 180,
    height: 320,
    left: 110,
    top: 0,
  });
  const screen = render(video({ poster: '/api/poster.jpg' }));
  fireEvent(screen.getByTestId('video-frame-Product video'), 'layout', {
    nativeEvent: { layout: { width: 300, height: 400 } },
  });
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  fireEvent(screen.getByTestId('inline-video-Product video'), 'load', {
    duration: 10,
    naturalSize: { width: 1080, height: 1350, orientation: 'portrait' },
  });
  const player = () => screen.getByTestId('inline-video-Product video');
  expect(player().props.style[0]).toEqual({
    position: 'absolute',
    width: 300,
    height: 375,
    left: 0,
    top: 12.5,
  });
  // Until the first frame is drawn the poster stays and the video is hidden.
  expect(player().props.style[1]).toEqual({ opacity: 0 });
  expect(screen.getByLabelText('Product video poster')).toBeTruthy();
  fireEvent(player(), 'readyForDisplay');
  expect(player().props.style[1]).toBe(false);
  expect(screen.queryByLabelText('Product video poster')).toBeNull();
  expect(
    screen.getByTestId('inline-video-Product video').props.resizeMode,
  ).toBe('contain');
});

test('small players keep the time beside Play and sound with full screen on the right', () => {
  const screen = render(video({ compact: true }));
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  fireEvent(screen.getByTestId('inline-video-Product video'), 'load', {
    duration: 15,
  });
  const side = screen.getByTestId('video-side-controls-Product video');
  const names = side
    .findAll(node => node.props.accessibilityRole === 'button')
    .map(node => node.props.accessibilityLabel);
  expect([...new Set(names)]).toEqual([
    'Mute Product video',
    'Full screen Product video',
  ]);
  // One row: Play, the time (taking the free space), then the side group.
  const row = within(screen.getByTestId('video-control-row-Product video'));
  expect(
    row.getByRole('button', { name: /^(Play|Pause) Product video$/ }),
  ).toBeTruthy();
  expect(row.getByText('0:00 / 0:15')).toBeTruthy();
  expect(screen.getAllByText('0:00 / 0:15')).toHaveLength(1);
});
