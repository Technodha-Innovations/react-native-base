// created by Lakshit Desai
import React from 'react';
import { Linking } from 'react-native';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';
import { xtensoftApi } from '../../src/services/xtensoftApi';
import WorkspaceAlertHost from '../../src/components/workspace/WorkspaceAlertHost';
import ReviewOutputScreen from '../../src/screens/ReviewOutputScreen';
import RunVideo from '../../src/components/workspace/RunVideo';
import { openDropdown } from './helpers/dropdown';
import { saveReviewDownload } from '../../src/services/reviewDownloads';

jest.mock('../../src/services/reviewDownloads', () => ({
  saveReviewDownload: jest.fn(),
}));

jest.setTimeout(15000);

jest.mock('../../src/services/xtensoftApi', () => {
  const actual = jest.requireActual('../../src/services/xtensoftApi');
  return {
    ...actual,
    xtensoftApi: Object.fromEntries(
      [
        'me',
        'wallet',
        'unread',
        'run',
        'creditCosts',
        'regenerate',
        'upscale',
      ].map(name => [name, jest.fn()]),
    ),
  };
});
const original = {
  auth: config.features.auth,
  flag: config.flags.xtensoftApi,
  base: config.network.apiBaseUrl,
};
let run, browser;
const wrap = () =>
  render(
    <ThemeProvider>
      <ReviewOutputScreen
        navigation={{ navigate: jest.fn() }}
        route={{ params: { runId: 'run-1' } }}
      />
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );
beforeEach(async () => {
  jest.clearAllMocks();
  config.features.auth = true;
  config.flags.xtensoftApi = true;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  await act(async () =>
    session.login({
      accessToken: 'test-access',
      refreshToken: null,
      refreshMode: 'cookie',
      expiresAt: Date.now() + 3600000,
      user: { id: 'review-user', first_name: 'Review' },
      roles: ['member'],
    }),
  );
  run = {
    run_id: 'run-1',
    product_name: 'Kids blazer',
    product_line: 'catalog',
    post_type: 'image',
    approval_status: 'pending',
    revision: 1,
    created_at: '2026-10-20T12:59:00',
    aspect_ratio: '2:3',
    images: [
      '/api/runs/run-1/photo.jpg?token=signed%2Fone',
      '/api/runs/run-1/second.jpg?token=signed%2Ftwo',
    ],
  };
  xtensoftApi.run.mockImplementation(async () => ({ ...run }));
  xtensoftApi.me.mockResolvedValue({ id: 'review-user', first_name: 'Review' });
  xtensoftApi.wallet.mockResolvedValue({ balance: 500 });
  xtensoftApi.unread.mockResolvedValue({ unread_count: 0 });
  xtensoftApi.creditCosts.mockResolvedValue([
    { key: 'image_regeneration', credits: 10 },
    { key: 'image_upscale_standard', credits: 25 },
    { key: 'video_regeneration', credits: 150 },
  ]);
  xtensoftApi.regenerate.mockImplementation(async () => {
    run = { ...run, revision: 2 };
    return {};
  });
  xtensoftApi.upscale.mockResolvedValue({
    file: '/api/upscaled.jpg?token=upscale',
  });
  saveReviewDownload.mockResolvedValue({
    saved: true,
    fileName: 'Kids-blazer.jpg',
  });
  browser = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
});

test('video and processing outputs use the video cost and do not treat poster images as downloadable videos', async () => {
  run = {
    ...run,
    post_type: 'video',
    approval_status: 'generating',
    images: ['/poster.jpg'],
    video: null,
  };
  const screen = wrap();
  await screen.findByText('Asset Details');
  expect(screen.getByText('Generated video')).toBeTruthy();
  expect(screen.getByText('● Processing')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Download' })).toBeDisabled();
  // No separate Open button: the player has its own full-screen control.
  expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
  expect(screen.getByLabelText('Changes required').props.editable).toBe(false);
  expect(
    await screen.findByText(
      'Regeneration uses 150 credits and creates a new revision.',
    ),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Regenerating…' })).toBeDisabled();
  expect(xtensoftApi.regenerate).not.toHaveBeenCalled();
});

test('a completed video plays its signed clip inline and opens full screen in the app', async () => {
  run = { ...run, post_type: 'video', video: '/clip.mp4?token=video' };
  const screen = wrap();
  await screen.findByText('Asset Details');
  fireEvent.press(screen.getByRole('button', { name: 'Play video' }));
  expect(screen.getByTestId('inline-video-video').props.source).toMatchObject({
    uri: 'https://api.xtensoft.test/clip.mp4?token=video',
    headers: { Authorization: 'Bearer test-access' },
  });
  expect(screen.getByTestId('inline-video-video').props.paused).toBe(false);
  fireEvent.press(screen.getByRole('button', { name: 'Pause video' }));
  expect(screen.getByTestId('inline-video-video').props.paused).toBe(true);
  // Full screen shows the same signed clip inside the app.
  expect(screen.queryByRole('button', { name: 'Open' })).toBeNull();
  fireEvent.press(screen.getByRole('button', { name: 'Full screen video' }));
  expect(screen.getByTestId('fullscreen-video-video')).toBeTruthy();
  const [inline, full] = screen.getAllByTestId('inline-video-video');
  expect(inline.props.paused).toBe(true);
  expect(full.props.paused).toBe(false);
  expect(full.props.source).toMatchObject({
    uri: 'https://api.xtensoft.test/clip.mp4?token=video',
  });
  expect(browser).not.toHaveBeenCalled();
  fireEvent.press(
    screen.getByRole('button', { name: 'Close full screen video' }),
  );
  expect(screen.queryByTestId('fullscreen-video-video')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Close preview' })).toBeNull();
  screen.unmount();

  // A list can report a failed attempt while run details still contain video.
  xtensoftApi.run.mockClear();
  run = {
    ...run,
    status: 'failed',
    video: null,
    current_revision: {
      media: { video_url: '/api/clip.mp4?token=existing%2Fvideo' },
    },
  };
  const card = render(
    <ThemeProvider>
      <RunVideo runId="run-1" status="Failed" label="Existing video" />
    </ThemeProvider>,
  );
  fireEvent.press(
    await card.findByRole('button', { name: 'Play Existing video' }),
  );
  expect(xtensoftApi.run).toHaveBeenCalledTimes(1);
  expect(card.getByTestId('inline-video-Existing video').props.source.uri).toBe(
    'https://api.xtensoft.test/api/clip.mp4?token=existing%2Fvideo',
  );
  expect(card.queryByText('Video generation failed')).toBeNull();
  expect(card.queryByText('Create new video')).toBeNull();
  run.current_revision.media.video_url = '/api/clip.mp4?token=renewed%2Fvideo';
  fireEvent(card.getByTestId('inline-video-Existing video'), 'error', {});
  fireEvent.press(card.getByRole('button', { name: 'Retry Existing video' }));
  await waitFor(() =>
    expect(
      card.getByTestId('inline-video-Existing video').props.source.uri,
    ).toBe('https://api.xtensoft.test/api/clip.mp4?token=renewed%2Fvideo'),
  );
  expect(xtensoftApi.regenerate).not.toHaveBeenCalled();
  expect(xtensoftApi.upscale).not.toHaveBeenCalled();
  expect(browser).not.toHaveBeenCalled();
});
afterEach(async () => {
  await act(async () => session.logout());
  config.features.auth = original.auth;
  config.flags.xtensoftApi = original.flag;
  config.network.apiBaseUrl = original.base;
  browser.mockRestore();
});

test('review shows backend details, switches images and opens the explicit full preview', async () => {
  const screen = wrap();
  await screen.findByText('Asset Details');
  expect(screen.getByText('v1')).toBeTruthy();
  expect(screen.getByText('20-10-2026, 12:59')).toBeTruthy();
  expect(screen.getByText('● Completed')).toBeTruthy();
  expect(screen.getByLabelText('Generated image 1').props.source).toMatchObject(
    {
      uri: 'https://api.xtensoft.test/api/runs/run-1/photo.jpg?token=signed%2Fone',
      headers: { Authorization: 'Bearer test-access' },
    },
  );
  fireEvent.press(screen.getByRole('radio', { name: 'View image 2' }));
  expect(screen.getByLabelText('Generated image 2').props.source.uri).toContain(
    'second.jpg?token=signed%2Ftwo',
  );
  fireEvent.press(screen.getByRole('button', { name: 'Open image full size' }));
  expect(screen.getByRole('button', { name: 'Close preview' })).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Close preview' }));
  expect(screen.getByLabelText('Changes required')).toBeTruthy();
});

test('inline backend image data remains decodable without an HTTP cache query', async () => {
  run = { ...run, images: ['data:image/png;base64,aW1hZ2U='] };
  const screen = wrap();
  await screen.findByText('Asset Details');
  expect(screen.getByLabelText('Generated image 1').props.source).toEqual({
    uri: 'data:image/png;base64,aW1hZ2U=',
  });
});

test('regeneration validates, cancels without mutation and submits selected slides after confirmation', async () => {
  const screen = wrap();
  const regenerate = await screen.findByRole('button', {
    name: 'Regenerate · 10 credits',
  });
  fireEvent.press(regenerate);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Please enter the required changes.',
  );
  fireEvent.changeText(
    screen.getByLabelText('Changes required'),
    ' Change sleeves ',
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Selected images' }));
  fireEvent.press(regenerate);
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Select at least one image.',
  );
  fireEvent.press(screen.getByRole('checkbox', { name: 'Regenerate image 2' }));
  fireEvent.press(regenerate);
  fireEvent.press(await screen.findByRole('button', { name: 'Cancel' }));
  expect(xtensoftApi.regenerate).not.toHaveBeenCalled();
  expect(screen.getByLabelText('Changes required').props.value).toBe(
    ' Change sleeves ',
  );
  fireEvent.press(regenerate);
  fireEvent.press(await screen.findByRole('button', { name: 'Confirm' }));
  await waitFor(() =>
    expect(xtensoftApi.regenerate).toHaveBeenCalledWith('run-1', {
      changes: 'Change sleeves',
      slide_numbers: [2],
    }),
  );
  await screen.findByText('v2');
  await waitFor(() =>
    expect(screen.getByLabelText('Changes required').props.value).toBe(''),
  );
});

test('failed regeneration keeps feedback and existing output available', async () => {
  xtensoftApi.regenerate.mockRejectedValue(new Error('Service unavailable'));
  const screen = wrap();
  await screen.findByText('Asset Details');
  fireEvent.changeText(
    screen.getByLabelText('Changes required'),
    'Keep the garment unchanged',
  );
  fireEvent.press(
    await screen.findByRole('button', { name: 'Regenerate · 10 credits' }),
  );
  fireEvent.press(await screen.findByRole('button', { name: 'Confirm' }));
  await screen.findByText('Service unavailable');
  expect(screen.getByLabelText('Changes required').props.value).toBe(
    'Keep the garment unchanged',
  );
  expect(screen.getByText('v1')).toBeTruthy();
  expect(screen.getByLabelText('Generated image 1').props.source.uri).toContain(
    'photo.jpg',
  );
});

test('download saves the selected file with its signature, paid upscaling confirms cost and marketing is removed', async () => {
  const screen = wrap();
  await screen.findByText('Asset Details');
  fireEvent.press(screen.getByRole('button', { name: 'Download' }));
  fireEvent.press(screen.getByRole('button', { name: 'Download file' }));
  await waitFor(() =>
    expect(saveReviewDownload).toHaveBeenCalledWith(
      '/api/runs/run-1/photo.jpg?token=signed%2Fone',
      { title: 'Kids blazer', isVideo: false, tier: 'original' },
    ),
  );
  expect(xtensoftApi.upscale).not.toHaveBeenCalled();
  expect(await screen.findByText('Saved Kids-blazer.jpg')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Download' }));
  openDropdown(screen, 'Download size');
  fireEvent.press(
    await screen.findByRole('radio', {
      name: 'Poster — Standard — 25 credits',
    }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Download file' }));
  expect(xtensoftApi.upscale).not.toHaveBeenCalled();
  fireEvent.press(await screen.findByRole('button', { name: 'Confirm' }));
  await waitFor(() =>
    expect(xtensoftApi.upscale).toHaveBeenCalledWith(
      'run-1',
      'standard',
      false,
    ),
  );
  await waitFor(() =>
    expect(saveReviewDownload).toHaveBeenCalledWith(
      '/api/upscaled.jpg?token=upscale',
      { title: 'Kids blazer', isVideo: false, tier: 'standard' },
    ),
  );
  await waitFor(() =>
    expect(
      screen.queryByRole('button', { name: 'Cancel download' }),
    ).toBeNull(),
  );
  expect(
    screen.queryByRole('button', { name: 'Use for Marketing' }),
  ).toBeNull();
  expect(browser).not.toHaveBeenCalled();
});

test('cancelled or failed saving keeps Download available and never claims success', async () => {
  const screen = wrap();
  await screen.findByText('Asset Details');
  saveReviewDownload.mockResolvedValueOnce({ cancelled: true });
  fireEvent.press(screen.getByRole('button', { name: 'Download' }));
  fireEvent.press(screen.getByRole('button', { name: 'Download file' }));
  await waitFor(() =>
    expect(screen.getByRole('button', { name: 'Download file' })).toBeEnabled(),
  );
  expect(screen.queryByText(/^Saved /)).toBeNull();
  saveReviewDownload.mockRejectedValueOnce(new Error('Unable to save file.'));
  fireEvent.press(screen.getByRole('button', { name: 'Download file' }));
  expect(await screen.findByText('Unable to save file.')).toBeTruthy();
  expect(screen.queryByText(/^Saved /)).toBeNull();
  expect(browser).not.toHaveBeenCalled();
});

test('video downloads use the video file and lock duplicate downloads until saving finishes', async () => {
  run = { ...run, post_type: 'video', video: '/api/video.mp4?token=original' };
  let finish;
  saveReviewDownload.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finish = resolve;
      }),
  );
  const screen = wrap();
  await screen.findByText('Asset Details');
  fireEvent.press(screen.getByRole('button', { name: 'Download' }));
  fireEvent.press(screen.getByRole('button', { name: 'Download file' }));
  await waitFor(() =>
    expect(saveReviewDownload).toHaveBeenCalledWith(
      '/api/video.mp4?token=original',
      { title: 'Kids blazer', isVideo: true, tier: 'original' },
    ),
  );
  expect(screen.getByRole('button', { name: 'Download' })).toBeDisabled();
  expect(
    screen.getByRole('button', { name: 'Cancel download' }),
  ).toBeDisabled();
  await act(async () => finish({ saved: true, fileName: 'Kids-blazer.mp4' }));
  expect(await screen.findByText('Saved Kids-blazer.mp4')).toBeTruthy();
  expect(saveReviewDownload).toHaveBeenCalledTimes(1);
});
