// created by Lakshit Desai
const {
  studioDefaults,
  studioSummary,
  validateGarmentImages,
  validateStudioForm,
} = require('../../src/features/productStudio/studioModel');

const image = {
  uri: 'file:///garment.jpg',
  type: 'image/jpeg',
  fileSize: 1000,
};
test('photoshoot estimates track quality, model count and selected branding', () => {
  expect(studioSummary(studioDefaults, 0)).toMatchObject({
    cost: 40,
    dimensions: '916 × 1374 px',
    gender: 'Not set',
    references: '0 images',
    branding: 'None',
  });
  expect(
    studioSummary(
      {
        ...studioDefaults,
        quality: 'Premium',
        models: '2',
        logo: true,
        watermark: true,
      },
      1,
    ),
  ).toMatchObject({
    cost: 120,
    references: '1 image',
    branding: 'Logo, Watermark',
  });
});

test('video validates only its visible fields: a single reference and the theme', () => {
  const video = {
    ...studioDefaults,
    postType: 'video',
    category: 'saree',
    gender: 'women',
    theme: 'Wedding',
    age: '0',
    secondary: true,
  };
  const reference = { ...image, fileSize: 100 * 1024 };
  expect(validateStudioForm(video, [reference])).toEqual({});
  // There is no Model step for video, so gender and model count are not asked.
  expect(
    validateStudioForm({ ...video, gender: '', models: '7' }, [reference]),
  ).toEqual({});
  expect(
    validateStudioForm({ ...video, theme: '' }, [reference]),
  ).toHaveProperty('theme');
  expect(validateStudioForm(video, [reference, reference])).toHaveProperty(
    'images',
  );
  expect(
    studioSummary({ ...video, models: '2', logo: true, watermark: true }, 1),
  ).toMatchObject({
    cost: 500,
    dimensions: '15s',
    garment: 'From reference image',
    theme: 'Wedding',
    quality: 'Standard – 500 credits',
    branding: 'Logo',
  });
});

test('video reference limits reject both size boundaries and unknown file sizes', () => {
  const validate = fileSize =>
    validateGarmentImages([{ ...image, fileSize }], 0, 'video');
  for (const size of [undefined, 50 * 1024, 5 * 1024 * 1024])
    expect(validate(size)).toMatch(/50 KB.*5 MB/);
  expect(validate(50 * 1024 + 1)).toBeNull();
  expect(validate(5 * 1024 * 1024 - 1)).toBeNull();
  expect(validateGarmentImages([image, image], 0, 'video')).toMatch(/Only 1/);
});
test('generation requires the garment, gender, background and references', () => {
  expect(Object.keys(validateStudioForm(studioDefaults, []))).toEqual(
    expect.arrayContaining([
      'images',
      'garmentType',
      'category',
      'gender',
      'background',
    ]),
  );
  expect(
    validateStudioForm(
      {
        ...studioDefaults,
        garmentType: 'Upper wear',
        category: 'Hand-embroidered shirt',
        gender: 'Female',
        background: 'My own scene',
      },
      [image],
    ),
  ).toEqual({});
});
test('invalid model ages and incomplete secondary garments are rejected', () => {
  expect(
    validateStudioForm(
      { ...studioDefaults, age: '0', secondary: true, models: '' },
      [image],
    ),
  ).toMatchObject({
    age: expect.any(String),
    secondaryType: expect.any(String),
    secondaryCategory: expect.any(String),
    models: expect.any(String),
  });
});
test('reference selection enforces the five-image, type and size limits', () => {
  expect(validateGarmentImages([image], 4)).toBeNull();
  expect(validateGarmentImages([image], 5)).toMatch(/5 garment images/);
  expect(validateGarmentImages([{ ...image, type: 'image/gif' }])).toMatch(
    /JPG, PNG or WEBP/,
  );
  expect(
    validateGarmentImages([{ ...image, fileSize: 11 * 1024 * 1024 }]),
  ).toMatch(/10 MB/);
});
