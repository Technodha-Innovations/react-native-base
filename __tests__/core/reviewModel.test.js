// created by Lakshit Desai
import {
  addMediaParameter,
  creditCost,
  imageAspectRatio,
  regenerationCostKey,
  regenerationRequest,
  reviewRun,
} from '../../src/features/review/reviewModel';

test('review normalizes actual run metadata, failures and media-less processing outputs', () => {
  const run = reviewRun({
    run_id: 'run-1',
    product_name: 'Blazer',
    product_line: 'catalog',
    post_type: 'image',
    approval_status: 'pending',
    revision: 3,
    images: ['/photo.jpg'],
    aspect_ratio: '2:3',
    created_at: '2026-10-20',
    post_data: { quality_tier: 'premium' },
  });
  expect(run).toMatchObject({
    title: 'Blazer',
    source: 'Product Studio',
    revision: 3,
    status: 'Completed',
    images: ['/photo.jpg'],
  });
  expect(regenerationCostKey(run)).toBe('image_regeneration_premium');
  const video = reviewRun({
    run_id: 'v',
    post_type: 'video',
    video: '/clip.mp4',
    images: null,
  });
  expect(video.images).toEqual([]);
  expect(regenerationCostKey(video)).toBe('video_regeneration');
  expect(
    reviewRun({
      run_id: 'poster-only',
      post_type: 'video',
      image_url: '/poster.jpg',
    }),
  ).toMatchObject({ isVideo: true, video: null });
  for (const fields of [
    { video_url: { signed_url: 'https://cdn.test/clip?token=a%2Fb' } },
    { videos: [{ url: 'https://cdn.test/clip?token=a%2Fb' }] },
    {
      current_revision: {
        media: { video_url: 'https://cdn.test/clip?token=a%2Fb' },
      },
    },
    {
      media: [
        { content_type: 'video/mp4', url: 'https://cdn.test/clip?token=a%2Fb' },
      ],
    },
  ]) {
    expect(
      reviewRun({ run_id: 'failed-attempt', status: 'failed', ...fields }),
    ).toMatchObject({
      isVideo: true,
      video: 'https://cdn.test/clip?token=a%2Fb',
      status: 'Failed',
    });
  }
  expect(
    reviewRun({ run_id: 'p', approval_status: 'generating' }),
  ).toMatchObject({ processing: true, images: [] });
  expect(
    reviewRun({
      run_id: 'f',
      approval_status: 'regeneration_failed',
      images: ['/old.jpg'],
      last_error: { message: 'Try again' },
    }),
  ).toMatchObject({
    status: 'Failed',
    lastError: 'Try again',
    images: ['/old.jpg'],
  });
  expect(() => reviewRun({})).toThrow(/invalid review/);
});

test('regeneration validates feedback and uses the deployed one-based slide contract', () => {
  expect(regenerationRequest(' Change pose ', 'all', [2], 3)).toEqual({
    changes: 'Change pose',
    slide_numbers: [],
  });
  expect(
    regenerationRequest('Fix sleeves', 'specific', [3, 1, 3, 0, 8, 1.5], 3),
  ).toEqual({ changes: 'Fix sleeves', slide_numbers: [1, 3] });
  expect(() => regenerationRequest(' ', 'all', [], 1)).toThrow(
    /required changes/,
  );
  expect(() => regenerationRequest('x'.repeat(3001), 'all', [], 1)).toThrow(
    /3000/,
  );
  expect(() => regenerationRequest('Fix', 'specific', [], 3)).toThrow(
    /Select at least/,
  );
});

test('signed query parameters survive cache busting and downloads; unknown costs are not free', () => {
  const uri = addMediaParameter(
    'https://host/photo?token=a%2Fb&v=1#preview',
    'v',
    4,
  );
  expect(uri).toBe('https://host/photo?token=a%2Fb&v=4#preview');
  expect(addMediaParameter(uri, 'download', 'true')).toBe(
    'https://host/photo?token=a%2Fb&v=4&download=true#preview',
  );
  expect(creditCost(undefined, 'image_regeneration')).toBeNull();
  expect(creditCost([{ key: 'free', credits: 0 }], 'free')).toBe(0);
  expect(creditCost([{ key: 'bad', credits: -2 }], 'bad')).toBeNull();
  expect(imageAspectRatio('2:3')).toBeCloseTo(2 / 3);
  expect(imageAspectRatio('0:3')).toBeCloseTo(2 / 3);
});
