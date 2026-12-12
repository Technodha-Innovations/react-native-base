// created by Lakshit Desai
import React from 'react';
import { fireEvent, render, within } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import RecentContentCarousel from '../../src/components/workspace/RecentContentCarousel';
import { useInlineVideoPlayback } from '../../src/components/workspace/inlineVideoPlayback';
import config from '../../src/config/runtimeConfig';

const originalBase = config.network.apiBaseUrl;
beforeEach(() => {
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
});
afterEach(() => {
  config.network.apiBaseUrl = originalBase;
});
const items = [
  {
    id: 'one',
    title: 'First photo',
    status: 'Completed',
    preview: '/api/one.jpg',
    createdAt: '2026-11-30T10:00:00Z',
    width: 2048,
    height: 2560,
    generationCount: 1,
  },
  {
    id: 'two',
    title: 'Second photo',
    status: 'Completed',
    preview: '/api/two.jpg',
    createdAt: '2026-11-29T10:00:00Z',
  },
  {
    id: 'three',
    title: 'Third photo',
    status: 'Completed',
    preview: '/api/three.jpg',
  },
];
const wrap = (data, props = {}) => (
  <ThemeProvider>
    <RecentContentCarousel
      items={data}
      onLibrary={jest.fn()}
      onReview={jest.fn()}
      onRemove={jest.fn()}
      {...props}
    />
  </ThemeProvider>
);

test('cards use actual data and pagination follows swiping and dot selection', () => {
  const onReview = jest.fn(),
    onRemove = jest.fn(),
    onLibrary = jest.fn();
  const screen = render(wrap(items, { onReview, onRemove, onLibrary }));
  expect(screen.getByText('2048 × 2560')).toBeTruthy();
  expect(screen.getByText('30 Nov 2026 • 1 generation')).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Show recent content 1 of 3' }).props
      .accessibilityState.selected,
  ).toBe(true);
  const slider = screen.getByTestId('dashboard-recent-carousel');
  fireEvent(slider, 'layout', { nativeEvent: { layout: { width: 358 } } });
  fireEvent(slider, 'momentumScrollEnd', {
    nativeEvent: { contentOffset: { x: 370 } },
  });
  expect(
    screen.getByRole('button', { name: 'Show recent content 2 of 3' }).props
      .accessibilityState.selected,
  ).toBe(true);
  fireEvent.press(
    screen.getByRole('button', { name: 'Show recent content 3 of 3' }),
  );
  expect(
    screen.getByRole('button', { name: 'Show recent content 3 of 3' }).props
      .accessibilityState.selected,
  ).toBe(true);
  fireEvent.press(screen.getByRole('button', { name: 'Review Third photo' }));
  expect(onReview).toHaveBeenCalledWith(items[2]);
  // The delete button uses a red trash icon.
  const trash = within(
    screen.getByRole('button', { name: 'Delete Third photo' }),
  ).getByTestId('icon-trash', { includeHiddenElements: true });
  expect(
    trash.findAll(node => node.props.stroke === '#D92D20').length,
  ).toBeGreaterThan(0);
  fireEvent.press(screen.getByRole('button', { name: 'Delete Third photo' }));
  expect(onRemove).toHaveBeenCalledWith(items[2]);
  fireEvent.press(screen.getByRole('button', { name: 'Open Content Library' }));
  expect(onLibrary).toHaveBeenCalled();
});
test('removing slides clamps the active position and an empty list has no fake dots', () => {
  const screen = render(wrap(items));
  fireEvent.press(
    screen.getByRole('button', { name: 'Show recent content 3 of 3' }),
  );
  screen.rerender(wrap([items[0]]));
  expect(
    screen.getByRole('button', { name: 'Show recent content 1 of 1' }).props
      .accessibilityState.selected,
  ).toBe(true);
  screen.rerender(wrap([]));
  expect(screen.getByText('No recent content.')).toBeTruthy();
  expect(
    screen.queryByRole('button', { name: /Show recent content/ }),
  ).toBeNull();
});
test('swiping away from a playing video stops off-screen playback', () => {
  const video = {
    ...items[0],
    isVideo: true,
    video: '/api/video.mp4',
    title: 'Product video',
  };
  const screen = render(wrap([video, items[1]]));
  // The poster carries only a top-right media icon, no run ID or type text.
  expect(screen.queryByText('VIDEO')).toBeNull();
  expect(screen.queryByText(/^#/)).toBeNull();
  expect(screen.getAllByLabelText('Video').length).toBeGreaterThan(0);
  fireEvent.press(screen.getByRole('button', { name: 'Play Product video' }));
  expect(useInlineVideoPlayback.getState().activeId).not.toBeNull();
  fireEvent.press(
    screen.getByRole('button', { name: 'Show recent content 2 of 2' }),
  );
  expect(useInlineVideoPlayback.getState().activeId).toBeNull();
  expect(screen.queryByTestId('inline-video-Product video')).toBeNull();
});
