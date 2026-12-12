// created by Lakshit Desai
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import ReviewApprovalScreen from '../../src/screens/ReviewApprovalScreen';
import SlotReviewScreen from '../../src/screens/SlotReviewScreen';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';
import { xtensoftApi } from '../../src/services/xtensoftApi';
import { planningApi } from '../../src/services/planningApi';

jest.mock('../../src/services/planningApi', () => ({
  planningApi: {
    pendingCount: jest.fn(),
    reviewQueue: jest.fn(),
    review: jest.fn(),
    apiImage: jest.fn(),
    slotPhoto: jest.fn(),
  },
}));
jest.mock('../../src/services/xtensoftApi', () => {
  const actual = jest.requireActual('../../src/services/xtensoftApi');
  return {
    ...actual,
    xtensoftApi: {
      me: jest.fn(),
      wallet: jest.fn(),
      unread: jest.fn(),
      run: jest.fn(),
    },
  };
});

const original = {
  auth: config.features.auth,
  flag: config.flags.xtensoftApi,
  base: config.network.apiBaseUrl,
};
const user = { id: 'review-user', role: 'provider_admin' };
const kurti = {
  slot_id: 'slot-kurti',
  garment_name: 'Kurti',
  scheduled_at: '2026-12-06T16:35:00+05:30',
  status: 'pending_approval',
};
let navigation;
beforeEach(async () => {
  jest.clearAllMocks();
  config.features.auth = true;
  config.flags.xtensoftApi = true;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  await act(async () =>
    session.login({
      accessToken: 'review-test',
      expiresAt: Date.now() + 3600000,
      refreshToken: null,
      refreshMode: 'cookie',
      user,
      roles: ['provider_admin'],
    }),
  );
  navigation = { navigate: jest.fn(), addListener: jest.fn(() => jest.fn()) };
  xtensoftApi.me.mockResolvedValue(user);
  xtensoftApi.wallet.mockResolvedValue({ balance: 10 });
  xtensoftApi.unread.mockResolvedValue({ unread_count: 0 });
  planningApi.pendingCount.mockResolvedValue({ pending_count: 1 });
  planningApi.slotPhoto.mockResolvedValue('data:image/jpeg;base64,/9j/kurti');
  planningApi.review.mockResolvedValue({
    slot: kurti,
    revision: {
      id: 'rev-1',
      images: [{ url: 'https://api.xtensoft.test/api/media/kurti.jpg' }],
    },
  });
});
afterEach(async () => {
  await act(async () => session.logout());
  config.features.auth = original.auth;
  config.flags.xtensoftApi = original.flag;
  config.network.apiBaseUrl = original.base;
});

test('a stale empty queue reloads to match the pending badge and shows a compact card with its original photo', async () => {
  planningApi.reviewQueue
    .mockResolvedValueOnce({ items: [], total: 0 })
    .mockResolvedValue({ items: [kurti], total: 1 });
  const screen = render(
    <ThemeProvider>
      <ReviewApprovalScreen navigation={navigation} />
    </ThemeProvider>,
  );
  expect(await screen.findByText('Kurti')).toBeTruthy();
  expect(planningApi.reviewQueue).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Showing 1–1 of 1')).toBeTruthy();
  expect(screen.getByText('Pending approval')).toBeTruthy();
  await waitFor(() =>
    expect(screen.getByLabelText('Kurti original photo')).toBeTruthy(),
  );
  expect(screen.getByLabelText('Kurti original photo').props.source.uri).toBe(
    'data:image/jpeg;base64,/9j/kurti',
  );
  expect(planningApi.slotPhoto).toHaveBeenCalledWith(
    'slot-kurti',
    undefined,
    expect.anything(),
    'thumbnail',
  );
  expect(planningApi.review).not.toHaveBeenCalled();
  const select = screen.getByRole('checkbox', { name: 'Select Kurti' });
  expect(
    screen.getByRole('button', { name: 'Approve selected' }),
  ).toBeDisabled();
  fireEvent.press(select);
  expect(select).toBeChecked();
  expect(
    screen.getByRole('button', { name: 'Approve selected' }),
  ).toBeEnabled();
  fireEvent.press(screen.getByRole('button', { name: 'Review post' }));
  expect(navigation.navigate).toHaveBeenCalledWith(
    'SlotReview',
    { slotId: 'slot-kurti' },
    { pop: true },
  );
}, 20000);

test('review detail shows the original photo and every generated slide with full-size view', async () => {
  planningApi.review.mockResolvedValue({
    slot: { ...kurti, post_format: 'carousel', version: 3 },
    revision: {
      id: 'rev-1',
      slides: [
        { url: '/api/slots/slot-kurti/slides/1.jpg', slide_index: 0 },
        { url: '/api/slots/slot-kurti/slides/2.jpg', slide_index: 1 },
        { url: '/api/slots/slot-kurti/slides/3.jpg', slide_index: 2 },
      ],
    },
  });
  planningApi.slotPhoto.mockResolvedValue('data:image/jpeg;base64,/9j/source');
  planningApi.apiImage.mockImplementation(async ([uri]) =>
    uri ? `data:image/jpeg;base64,/9j/${uri.split('/').pop()}` : null,
  );
  const screen = render(
    <ThemeProvider>
      <SlotReviewScreen
        navigation={navigation}
        route={{ params: { slotId: 'slot-kurti' } }}
      />
    </ThemeProvider>,
  );
  expect(await screen.findByText('Original photo')).toBeTruthy();
  expect(
    (await screen.findByLabelText('Original garment photo')).props.source.uri,
  ).toBe('data:image/jpeg;base64,/9j/source');
  expect(planningApi.slotPhoto).toHaveBeenCalledWith(
    'slot-kurti',
    3,
    expect.anything(),
  );
  expect(screen.getByText('AI preview')).toBeTruthy();
  expect(screen.getByText('GENERATED · CAROUSEL')).toBeTruthy();
  expect(screen.getAllByText('Slide 1 of 3')).toHaveLength(2);
  expect(
    (await screen.findByLabelText('Generated slide 1')).props.source.uri,
  ).toBe('data:image/jpeg;base64,/9j/1.jpg');
  fireEvent.press(screen.getByRole('tab', { name: 'Slide 3 of 3' }));
  expect(screen.getAllByText('Slide 3 of 3')).toHaveLength(2);
  expect(screen.getByRole('tab', { name: 'Slide 3 of 3' })).toBeSelected();
  expect(
    (await screen.findByLabelText('Generated slide 3')).props.source.uri,
  ).toBe('data:image/jpeg;base64,/9j/3.jpg');
  fireEvent.press(screen.getByRole('button', { name: 'Open full size' }));
  expect(
    screen.getByLabelText('Generated slide 3 full size').props.source.uri,
  ).toBe('data:image/jpeg;base64,/9j/3.jpg');
  fireEvent.press(
    screen.getByRole('button', { name: 'Close full size image' }),
  );
}, 20000);

test('a revision that only names its generation run loads the slides from that run', async () => {
  planningApi.review.mockResolvedValue({
    slot: { ...kurti, post_format: 'carousel', version: 4 },
    revision: { id: 'rev-1', run_id: 'run-kurti' },
  });
  xtensoftApi.run.mockResolvedValue({
    run_id: 'run-kurti',
    images: [
      '/api/runs/run-kurti/artifacts/carousel-1.jpg',
      '/api/runs/run-kurti/artifacts/carousel-2.jpg',
    ],
  });
  planningApi.slotPhoto.mockResolvedValue('data:image/jpeg;base64,/9j/source');
  planningApi.apiImage.mockImplementation(async ([uri]) =>
    uri ? `data:image/jpeg;base64,/9j/${uri.split('/').pop()}` : null,
  );
  const screen = render(
    <ThemeProvider>
      <SlotReviewScreen
        navigation={navigation}
        route={{ params: { slotId: 'slot-kurti' } }}
      />
    </ThemeProvider>,
  );
  expect(
    (await screen.findByLabelText('Generated slide 1')).props.source.uri,
  ).toBe('data:image/jpeg;base64,/9j/carousel-1.jpg');
  expect(xtensoftApi.run).toHaveBeenCalledWith('run-kurti', expect.anything());
  expect(screen.getAllByText('Slide 1 of 2')).toHaveLength(2);
}, 20000);
