// created by Lakshit Desai
import { NativeModules } from 'react-native';
import { act } from '@testing-library/react-native';
import { saveDocuments } from '@react-native-documents/picker';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';
import { saveReviewDownload } from '../../src/services/reviewDownloads';

const original = {
  auth: config.features.auth,
  base: config.network.apiBaseUrl,
  bridge: NativeModules.WorkspaceDownloads,
};
let bridge;
beforeEach(async () => {
  jest.clearAllMocks();
  config.features.auth = true;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  await act(async () =>
    session.login({
      accessToken: 'download-token',
      refreshToken: null,
      refreshMode: 'cookie',
      expiresAt: Date.now() + 3600000,
      user: { id: 'download-user' },
      roles: ['member'],
    }),
  );
  bridge = {
    download: jest.fn().mockResolvedValue({
      uri: 'file:///cache/media/photo.png',
      fileName: 'photo.png',
      mimeType: 'image/png',
    }),
    remove: jest.fn().mockResolvedValue(null),
  };
  NativeModules.WorkspaceDownloads = bridge;
  saveDocuments.mockResolvedValue([
    {
      uri: 'content://documents/chosen-file',
      name: 'my-photo.png',
      error: null,
    },
  ]);
});
afterEach(async () => {
  jest.restoreAllMocks();
  NativeModules.WorkspaceDownloads = original.bridge;
  await act(async () => session.logout());
  config.features.auth = original.auth;
  config.network.apiBaseUrl = original.base;
});
const options = { title: 'Kids blazer', isVideo: false };

test('protected media downloads with current authentication and exact signed parameters, then saves and removes the temporary copy', async () => {
  const result = await saveReviewDownload(
    '/api/photo.png?token=a%2Fb&v=4',
    options,
  );
  expect(bridge.download).toHaveBeenCalledWith(
    'https://api.xtensoft.test/api/photo.png?token=a%2Fb&v=4',
    { Authorization: 'Bearer download-token' },
    'Kids-blazer-original.jpg',
    'image/jpeg',
  );
  expect(saveDocuments).toHaveBeenCalledWith({
    sourceUris: ['file:///cache/media/photo.png'],
    fileName: 'photo.png',
    mimeType: 'image/png',
    copy: true,
  });
  expect(result).toEqual({ saved: true, fileName: 'my-photo.png' });
  expect(bridge.remove).toHaveBeenCalledWith('file:///cache/media/photo.png');
});
test('external signed video receives no app credentials', async () => {
  await saveReviewDownload('https://cdn.test/video.mp4?signature=x%2Fy', {
    title: 'Video',
    isVideo: true,
  });
  expect(bridge.download).toHaveBeenCalledWith(
    'https://cdn.test/video.mp4?signature=x%2Fy',
    {},
    'Video-original.mp4',
    'video/mp4',
  );
});
test('an expired protected session refreshes once and retries with the renewed token', async () => {
  let token = 'old';
  jest.spyOn(session, 'peekToken').mockImplementation(() => token);
  jest.spyOn(session, 'refresh').mockImplementation(async () => {
    token = 'new';
  });
  bridge.download.mockRejectedValueOnce({ code: 'DOWNLOAD_UNAUTHORIZED' });
  await saveReviewDownload('/api/photo.png', options);
  expect(bridge.download.mock.calls.map(call => call[1])).toEqual([
    { Authorization: 'Bearer old' },
    { Authorization: 'Bearer new' },
  ]);
  expect(session.refresh).toHaveBeenCalledTimes(1);
});
test('external authentication failures never retry with the workspace token', async () => {
  const refresh = jest.spyOn(session, 'refresh');
  bridge.download.mockRejectedValueOnce({ code: 'DOWNLOAD_UNAUTHORIZED' });
  await expect(
    saveReviewDownload('https://cdn.test/expired.mp4?signature=old', options),
  ).rejects.toMatchObject({ code: 'DOWNLOAD_UNAUTHORIZED' });
  expect(refresh).not.toHaveBeenCalled();
  expect(bridge.download).toHaveBeenCalledTimes(1);
});
test('cancelling the Save dialog cleans up and does not report a saved file', async () => {
  saveDocuments.mockRejectedValueOnce({ code: 'OPERATION_CANCELED' });
  await expect(saveReviewDownload('/api/photo.png', options)).resolves.toEqual({
    cancelled: true,
  });
  expect(bridge.remove).toHaveBeenCalledTimes(1);
});
test('failed saving cleans up the downloaded file and surfaces an error', async () => {
  saveDocuments.mockResolvedValueOnce([
    { uri: 'content://failed', error: 'Disk full' },
  ]);
  await expect(saveReviewDownload('/api/photo.png', options)).rejects.toThrow(
    'could not be saved',
  );
  expect(bridge.remove).toHaveBeenCalledTimes(1);
});
test('a failed network download never launches Save or claims a downloaded file', async () => {
  bridge.download.mockRejectedValueOnce(new Error('Connection interrupted'));
  await expect(saveReviewDownload('/api/photo.png', options)).rejects.toThrow(
    'Connection interrupted',
  );
  expect(saveDocuments).not.toHaveBeenCalled();
});
test('a missing native download module asks for the updated app', async () => {
  NativeModules.WorkspaceDownloads = undefined;
  await expect(saveReviewDownload('/api/photo.png', options)).rejects.toThrow(
    'Please update the app',
  );
  expect(saveDocuments).not.toHaveBeenCalled();
});
