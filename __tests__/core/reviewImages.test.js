// created by Lakshit Desai
import {
  reviewImages,
  reviewSnapshot,
} from '../../src/features/planning/planningModel';

test('generated slides are read from revision, media and slide fields in slide order', () => {
  expect(
    reviewImages({
      revision: {
        media: {
          slides: [
            { url: '/api/slides/2.jpg', slide_index: 1 },
            { url: '/api/slides/1.jpg', slide_index: 0 },
          ],
        },
      },
    }).map(image => image.url),
  ).toEqual(['/api/slides/1.jpg', '/api/slides/2.jpg']);
  expect(
    reviewImages({
      current_revision: { image_urls: ['/a.jpg', '/b.jpg', '/a.jpg'] },
    }).map(image => image.url),
  ).toEqual(['/a.jpg', '/b.jpg']);
  expect(
    reviewImages({ images: ['/clip.mp4', { url: '/c.png' }] }).map(
      image => image.url,
    ),
  ).toEqual(['/c.png']);
  expect(
    reviewImages({ revision: { preview_url: '/single.jpg' } }).map(
      image => image.url,
    ),
  ).toEqual(['/single.jpg']);
  expect(reviewImages({})).toEqual([]);
  expect(
    reviewSnapshot({
      slot: { id: 's' },
      revision: { id: 'r', slides: [{ image_url: '/x.jpg' }] },
    }).images.map(image => image.url),
  ).toEqual(['/x.jpg']);
});

test('unknown field names still find generated image links but skip the source photo', () => {
  expect(
    reviewImages({
      slot: { photo_url: '/api/calendar/slots/s/photo', id: 's' },
      revision: {
        output: {
          rendered: [
            { path: '/api/slots/s/revisions/r/slide-1.jpg' },
            { path: '/api/slots/s/revisions/r/slide-2.png' },
          ],
        },
        logo_url: '/api/settings/brand-kit/logo.png',
      },
    }).map(image => image.url),
  ).toEqual([
    '/api/slots/s/revisions/r/slide-1.jpg',
    '/api/slots/s/revisions/r/slide-2.png',
  ]);
});
