// created by Lakshit Desai
import React from 'react';
import { Modal } from 'react-native';
import {
  act,
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';
import CalendarScreen from '../../src/screens/CalendarScreen';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';
import { xtensoftApi } from '../../src/services/xtensoftApi';
import { planningApi } from '../../src/services/planningApi';
import { openDropdown } from './helpers/dropdown';

jest.mock('../../src/services/planningApi', () => ({
  planningApi: { slots: jest.fn(), quota: jest.fn(), pendingCount: jest.fn() },
}));
jest.mock('../../src/services/xtensoftApi', () => {
  const actual = jest.requireActual('../../src/services/xtensoftApi');
  return {
    ...actual,
    xtensoftApi: {
      me: jest.fn(),
      wallet: jest.fn(),
      unread: jest.fn(),
      festivals: jest.fn(),
    },
  };
});

const original = {
  auth: config.features.auth,
  flag: config.flags.xtensoftApi,
  base: config.network.apiBaseUrl,
};
let navigation, posts;
beforeEach(async () => {
  jest.clearAllMocks();
  jest.useFakeTimers({
    now: new Date('2026-11-30T07:00:00Z'),
    doNotFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'setImmediate',
      'clearImmediate',
      'nextTick',
      'queueMicrotask',
      'performance',
    ],
  });
  config.features.auth = true;
  config.flags.xtensoftApi = true;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  await act(async () =>
    session.login({
      accessToken: 'calendar-test',
      expiresAt: Date.now() + 3600000,
      refreshToken: null,
      refreshMode: 'cookie',
      user: { id: 'calendar-user', role: 'member' },
      roles: ['member'],
    }),
  );
  navigation = { navigate: jest.fn() };
  const statuses = [
    ['reserved', 'slot_reserved', true],
    ['missing-photo', 'slot_reserved', false],
    ['generating', 'generating'],
    ['review', 'pending_approval'],
    ['scheduled', 'scheduled_auto_approved'],
    ['published', 'published'],
    ['generation-failure', 'generation_failed'],
    ['publish-failure', 'publishing_failed'],
  ];
  posts = statuses.map(([id, status, has_photo], index) => ({
    id,
    status,
    has_photo,
    garment_name: `API ${id}`,
    post_format: 'carousel',
    scheduled_at: `2026-11-30T${String(20 - index).padStart(2, '0')}:00:00+05:30`,
  }));
  planningApi.slots.mockImplementation(async ({ q }) =>
    q ? posts.filter(post => post.garment_name.includes(q)) : posts,
  );
  planningApi.quota.mockResolvedValue({ remaining: { carousel: 4, reel: 2 } });
  planningApi.pendingCount.mockResolvedValue({ count: 0 });
  xtensoftApi.me.mockResolvedValue({ id: 'calendar-user', role: 'member' });
  xtensoftApi.wallet.mockResolvedValue({ balance: 100 });
  xtensoftApi.unread.mockResolvedValue({ unread_count: 0 });
  xtensoftApi.festivals.mockImplementation(async ({ from }) =>
    from === '2026-11-01'
      ? [
          {
            id: 'festival',
            festival_date: '2026-11-30',
            name: 'API festival',
            note: 'Live festival note',
          },
        ]
      : [],
  );
});
afterEach(async () => {
  jest.restoreAllMocks();
  jest.useRealTimers();
  await act(async () => session.logout());
  config.features.auth = original.auth;
  config.flags.xtensoftApi = original.flag;
  config.network.apiBaseUrl = original.base;
});
async function calendar() {
  const screen = render(
    <ThemeProvider>
      <CalendarScreen navigation={navigation} />
    </ThemeProvider>,
  );
  // Select the test date without depending on the test runner's wall-clock date.
  fireEvent.press(screen.getByRole('tab', { name: 'Month' }));
  return screen;
}

test('month and week stay in Calendar, selecting a day opens its live agenda and New post uses that date', async () => {
  const screen = await calendar();
  expect(
    screen.getByText(
      'Schedule, organize and automate product posts in one place.',
    ),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Plan a post' })).toBeTruthy();
  const controls = within(screen.getByTestId('calendar-controls'));
  expect(
    controls.getByRole('tab', { name: 'Month' }).props.accessibilityState
      .selected,
  ).toBe(true);
  expect(controls.getByLabelText('Search')).toBeTruthy();
  expect(
    controls.getByRole('button', { name: 'Status filter: all' }),
  ).toHaveTextContent('All statuses');
  expect(
    controls.getByRole('button', { name: 'Rows per page filter: 10' }),
  ).toBeTruthy();
  await screen.findByTestId('calendar-month-grid');
  const day = await screen.findByRole('button', {
    name: '2026-11-30, 8 posts, 1 festivals',
  });
  fireEvent.press(day);
  expect(screen.getByTestId('calendar-month-grid')).toBeTruthy();
  expect(day.props.accessibilityState.selected).toBe(true);
  expect(
    within(screen.getByTestId('calendar-day-agenda')).getByText('API reserved'),
  ).toBeTruthy();
  expect(navigation.navigate).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Plan a post' }));
  expect(navigation.navigate).toHaveBeenCalledWith(
    'PlanPost',
    { date: '2026-11-30' },
    { pop: true },
  );
  fireEvent.press(screen.getByRole('button', { name: 'Open API reserved' }));
  expect(navigation.navigate).toHaveBeenCalledWith(
    'CalendarPost',
    { slotId: 'reserved' },
    { pop: true },
  );
  fireEvent.press(screen.getByRole('button', { name: 'New post' }));
  expect(navigation.navigate).toHaveBeenCalledWith(
    'PlanPost',
    { date: '2026-11-30' },
    { pop: true },
  );
  fireEvent.press(screen.getByRole('tab', { name: 'Week' }));
  await waitFor(() =>
    expect(
      within(screen.getByTestId('calendar-week-grid')).getAllByRole('button'),
    ).toHaveLength(7),
  );
  await waitFor(() =>
    expect(planningApi.slots).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: '2026-11-30T00:00:00+05:30',
        to: '2026-12-06T23:59:59.999+05:30',
      }),
      expect.anything(),
    ),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Plan this month' }));
  expect(navigation.navigate).toHaveBeenCalledWith('PlanMonth', undefined, {
    pop: true,
  });
}, 20000);

test('festival toggle defaults on, retains its choice between views and clear filters restores it', async () => {
  const screen = await calendar();
  await screen.findByTestId('calendar-month-grid');
  fireEvent.press(
    await screen.findByRole('button', {
      name: '2026-11-30, 8 posts, 1 festivals',
    }),
  );
  expect(screen.getByRole('checkbox', { name: 'Festivals' })).toBeChecked();
  fireEvent.press(
    screen.getByRole('button', { name: 'API festival, festival details' }),
    { stopPropagation: jest.fn() },
  );
  expect(await screen.findByText('Live festival note')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Close' }));
  fireEvent.press(screen.getByRole('checkbox', { name: 'Festivals' }));
  expect(
    screen.queryByRole('button', { name: 'API festival, festival details' }),
  ).toBeNull();
  expect(
    screen.getByRole('button', { name: '2026-11-30, 8 posts, 0 festivals' }),
  ).toBeTruthy();
  fireEvent.press(screen.getByRole('tab', { name: 'Week' }));
  expect(screen.getByRole('checkbox', { name: 'Festivals' })).not.toBeChecked();
  fireEvent.press(
    screen.getByRole('button', { name: 'Clear calendar filters' }),
  );
  expect(screen.getByRole('checkbox', { name: 'Festivals' })).toBeChecked();
  expect(
    await screen.findByRole('button', {
      name: 'API festival, festival details',
    }),
  ).toBeTruthy();
}, 20000);

test('web status chips filter live posts including photo-less slots, auto-approved slots and both failure kinds', async () => {
  const screen = await calendar();
  fireEvent.press(
    await screen.findByRole('button', {
      name: '2026-11-30, 8 posts, 1 festivals',
    }),
  );
  for (const [label, expected] of [
    ['Reserved', ['reserved']],
    ['Add photo', ['missing-photo']],
    ['Creating', ['generating']],
    ['Needs review', ['review']],
    ['Scheduled', ['scheduled']],
    ['Published', ['published']],
    ['Needs attention', ['generation-failure', 'publish-failure']],
  ]) {
    fireEvent.press(screen.getByRole('radio', { name: label }));
    expect(screen.getByRole('radio', { name: label })).toBeChecked();
    const agenda = within(screen.getByTestId('calendar-day-agenda'));
    expect(agenda.getAllByRole('button', { name: /^Open API/ })).toHaveLength(
      expected.length,
    );
    expected.forEach(id => expect(agenda.getByText(`API ${id}`)).toBeTruthy());
    expect(
      screen.getByRole('button', { name: 'API festival, festival details' }),
    ).toBeTruthy();
  }
  fireEvent.press(screen.getByRole('radio', { name: 'All posts' }));
  expect(
    within(screen.getByTestId('calendar-day-agenda')).getAllByRole('button', {
      name: /^Open API/,
    }),
  ).toHaveLength(8);
  openDropdown(screen, 'Status filter: all');
  const statusPicker = screen
    .UNSAFE_getAllByType(Modal)
    .find(modal => modal.props.visible);
  fireEvent.press(
    within(statusPicker).getByRole('radio', { name: 'Needs review' }),
  );
  expect(screen.getByRole('radio', { name: 'Needs review' })).toBeChecked();
  expect(
    within(screen.getByTestId('calendar-day-agenda')).getAllByRole('button', {
      name: /^Open API/,
    }),
  ).toHaveLength(1);
}, 20000);

test('selected-day agenda paginates, search uses the API and failures allow retry', async () => {
  posts = Array.from({ length: 12 }, (_, index) => ({
    ...posts[0],
    id: `post-${index}`,
    garment_name: `API post ${index}`,
  }));
  planningApi.slots.mockRejectedValue(new Error('Calendar unavailable'));
  const screen = await calendar();
  await screen.findByText('Calendar unavailable');
  planningApi.slots.mockImplementation(async ({ q }) =>
    q ? posts.filter(post => post.garment_name.includes(q)) : posts,
  );
  fireEvent.press(screen.getByRole('button', { name: 'Retry loading data' }));
  fireEvent.press(
    await screen.findByRole('button', {
      name: '2026-11-30, 12 posts, 1 festivals',
    }),
  );
  const agenda = within(screen.getByTestId('calendar-day-agenda'));
  expect(agenda.getAllByRole('button', { name: /^Open API/ })).toHaveLength(10);
  fireEvent.press(screen.getByRole('button', { name: 'Show more posts' }));
  expect(agenda.getAllByRole('button', { name: /^Open API/ })).toHaveLength(12);
  fireEvent.changeText(screen.getByLabelText('Search'), 'post 11');
  await waitFor(() =>
    expect(planningApi.slots).toHaveBeenLastCalledWith(
      expect.objectContaining({ q: 'post 11' }),
      expect.anything(),
    ),
  );
  await waitFor(() =>
    expect(
      within(screen.getByTestId('calendar-day-agenda')).getAllByRole('button', {
        name: /^Open API/,
      }),
    ).toHaveLength(1),
  );
  fireEvent.press(
    screen.getByRole('button', { name: 'Clear calendar filters' }),
  );
  await waitFor(() =>
    expect(
      within(screen.getByTestId('calendar-day-agenda')).getAllByRole('button', {
        name: /^Open API/,
      }),
    ).toHaveLength(10),
  );
  openDropdown(screen, 'Rows per page filter: 10');
  fireEvent.press(screen.getByRole('radio', { name: '20' }));
  expect(
    within(screen.getByTestId('calendar-day-agenda')).getAllByRole('button', {
      name: /^Open API/,
    }),
  ).toHaveLength(12);
}, 20000);

test('date controls offer a direct date picker, labelled previous/next/today buttons and a compact week/month toggle', async () => {
  const screen = await calendar();
  const controls = within(screen.getByTestId('calendar-controls'));
  expect(
    controls.getByRole('button', {
      name: 'Choose month. Showing November 2026',
    }),
  ).toBeTruthy();
  expect(controls.getByRole('button', { name: 'Previous month' })).toBeTruthy();
  expect(controls.getByRole('button', { name: 'Next month' })).toBeTruthy();
  expect(
    controls.getByRole('button', { name: 'Go to today' }).props
      .accessibilityState.selected,
  ).toBe(true);
  fireEvent.press(controls.getByRole('tab', { name: 'Week' }));
  fireEvent.press(controls.getByRole('button', { name: 'Next week' }));
  await waitFor(() =>
    expect(planningApi.slots).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: '2026-12-07T00:00:00+05:30',
        to: '2026-12-13T23:59:59.999+05:30',
      }),
      expect.anything(),
    ),
  );
  expect(
    controls.getByRole('button', { name: 'Go to today' }).props
      .accessibilityState.selected,
  ).toBe(false);
  fireEvent.press(controls.getByRole('button', { name: 'Go to today' }));
  await waitFor(() =>
    expect(planningApi.slots).toHaveBeenLastCalledWith(
      expect.objectContaining({ from: '2026-11-30T00:00:00+05:30' }),
      expect.anything(),
    ),
  );
  // In Week view the picker starts a custom 7-day week on any tapped day.
  fireEvent.press(screen.getByTestId('calendar-date-picker'));
  expect(await screen.findByText('Choose week start')).toBeTruthy();
  fireEvent.press(
    screen.getByRole('button', { name: 'Select 18 November 2026' }),
  );
  for (const day of [18, 19, 20, 21, 22, 23, 24])
    expect(
      screen.getByRole('button', { name: `Select ${day} November 2026` }).props
        .accessibilityState.selected,
    ).toBe(true);
  expect(
    screen.getByRole('button', { name: 'Select 17 November 2026' }).props
      .accessibilityState.selected,
  ).toBe(false);
  fireEvent.press(screen.getByRole('button', { name: 'Apply date range' }));
  await waitFor(() =>
    expect(planningApi.slots).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: '2026-11-18T00:00:00+05:30',
        to: '2026-11-24T23:59:59.999+05:30',
      }),
      expect.anything(),
    ),
  );
  await waitFor(() =>
    expect(screen.queryByText('Choose week start')).toBeNull(),
  );
  // Headings follow the custom start day.
  const grid = within(screen.getByTestId('calendar-week-grid'));
  expect(
    ['We', 'Th', 'Fr', 'Sa', 'Su', 'Mo', 'Tu'].every(day =>
      grid.getByText(day),
    ),
  ).toBe(true);
  expect(
    controls.getByRole('button', {
      name: 'Choose week. Showing 18 Nov – 24 Nov 2026',
    }),
  ).toBeTruthy();
  // Next keeps the custom alignment.
  fireEvent.press(controls.getByRole('button', { name: 'Next week' }));
  await waitFor(() =>
    expect(planningApi.slots).toHaveBeenLastCalledWith(
      expect.objectContaining({
        from: '2026-11-25T00:00:00+05:30',
        to: '2026-12-01T23:59:59.999+05:30',
      }),
      expect.anything(),
    ),
  );
  // Today returns to the normal Monday–Sunday week.
  fireEvent.press(controls.getByRole('button', { name: 'Go to today' }));
  expect(
    await controls.findByRole('button', {
      name: 'Choose week. Showing 30 Nov – 6 Dec 2026',
    }),
  ).toBeTruthy();
}, 20000);
