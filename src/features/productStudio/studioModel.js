// created by Lakshit Desai
export const studioDefaults = {
  postType: 'image',
  videoAudio: true,
  videoDuration: 15,
  theme: '',
  relation: '',
  quality: 'Standard',
  aspectRatio: 'Portrait – 2:3 (916 × 1374 px)',
  garmentType: '',
  category: '',
  subtype: '',
  fitting: '',
  length: '',
  secondary: false,
  secondaryType: '',
  secondaryCategory: '',
  secondarySubtype: '',
  secondaryFitting: '',
  secondaryLength: '',
  gender: '',
  look: '',
  hair: '',
  pose: '',
  models: '1',
  age: '',
  shoes: '',
  background: '',
  accessories: [],
  requirements: '',
  logo: false,
  designNumber: false,
  designNumberText: '',
  designNumberPosition: 'bottom_right',
  detailInset: false,
  watermark: false,
};
export const studioOptions = {
  aspectRatio: [
    'Portrait – 2:3 (916 × 1374 px)',
    'Square – 1:1 (1374 × 1374 px)',
    'Landscape – 3:2 (1374 × 916 px)',
  ],
  garmentType: ['Full body outfit', 'Upper wear', 'Bottom wear'],
  fitting: ['Regular fit', 'Slim fit', 'Relaxed fit', 'Oversized', 'Tailored'],
  length: [
    'Full length',
    'Ankle length',
    'Knee length',
    'Midi',
    'Mini',
    'Cropped',
  ],
  gender: ['Female', 'Male', 'Girl', 'Boy', 'Non-binary'],
  look: [
    'Indian',
    'South Asian',
    'East Asian',
    'Black',
    'White',
    'Middle Eastern',
    'Latino',
    'Mixed',
  ],
  hair: [
    'Natural black',
    'Dark brown',
    'Light brown',
    'Blonde',
    'Auburn',
    'Grey',
  ],
  pose: [
    'Standing',
    'Walking',
    'Front view',
    'Side view',
    'Seated',
    'Back view',
  ],
  models: ['1', '2', '3', '4'],
  videoModels: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  shoes: [
    'Heels',
    'Sneakers',
    'Sandals',
    'Flats',
    'Boots',
    'Formal shoes',
    'Barefoot',
  ],
  background: [
    'Studio',
    'White seamless',
    'Warm neutral',
    'Outdoor garden',
    'Urban street',
    'Luxury interior',
    'Beach',
  ],
  accessories: [
    'Earrings',
    'Necklace',
    'Bracelet',
    'Watch',
    'Handbag',
    'Belt',
    'Sunglasses',
    'Hat',
  ],
};
const categories = {
  'Full body outfit': [
    'Dress',
    'Saree',
    'Co-ord set',
    'Suit',
    'Jumpsuit',
    'Ethnic wear',
  ],
  'Upper wear': ['Kurti', 'Shirt', 'T-shirt', 'Top', 'Blouse', 'Jacket'],
  'Bottom wear': ['Trousers', 'Jeans', 'Skirt', 'Shorts', 'Leggings', 'Salwar'],
};
export function garmentCategories(type) {
  return categories[type] || Object.values(categories).flat();
}
export function studioSummary(form, referenceCount) {
  const video = form.postType === 'video';
  const cost = video
    ? Number(form.videoDuration ?? 15) === 30
      ? null
      : 500
    : (form.quality === 'Premium' ? 60 : 40) * Number(form.models);
  const branding = [
    form.logo && 'Logo',
    !video && form.designNumber && 'Design number',
    !video && form.detailInset && 'Detail inset',
    !video && form.watermark && 'Watermark',
  ].filter(Boolean);
  return {
    cost,
    dimensions: video
      ? `${form.videoDuration || 15}s`
      : form.aspectRatio.match(/\(([^)]+)\)/)?.[1] || '916 × 1374 px',
    garment:
      (video
        ? 'From reference image'
        : [form.garmentType, form.category].filter(Boolean).join(' · ')) ||
      'Not set',
    gender: form.gender || 'Not set',
    theme: form.theme || 'Not set',
    quality:
      cost === null
        ? 'Standard · provider calculates credits'
        : `${video ? 'Standard' : form.quality} – ${cost} credits`,
    branding: branding.join(', ') || 'None',
    references: `${referenceCount} ${referenceCount === 1 ? 'image' : 'images'}`,
  };
}
export function validateStudioForm(form, images) {
  const errors = {};
  const video = form.postType === 'video';
  if (!images.length)
    errors.images = 'Add at least one garment reference image.';
  if (video) {
    const imageError = validateGarmentImages(images, 0, 'video');
    if (images.length !== 1)
      errors.images = 'Add exactly 1 garment reference image for video.';
    else if (imageError) errors.images = imageError;
    if (!form.theme?.trim())
      errors.theme = 'Describe the theme for your video.';
    else if (form.theme.length > 500)
      errors.theme = 'Keep your theme to 500 characters or fewer.';
    if (![15, 30].includes(Number(form.videoDuration ?? 15)))
      errors.videoDuration = 'Choose a 15 or 30 second video.';
  }
  if (!video && !form.garmentType.trim())
    errors.garmentType = 'Choose a garment type.';
  if (!video && !form.category.trim())
    errors.category = 'Choose or type a category.';
  // Product video has no Model step: the model comes from the reference image.
  if (!video && !form.gender.trim()) errors.gender = 'Choose or type a gender.';
  if (!video && !form.background.trim())
    errors.background = 'Choose or type a background.';
  if (!video && form.quality !== 'Premium' && form.aspectRatio.includes('3:2'))
    errors.aspectRatio = 'Landscape is available with Premium quality only.';
  if (!video && form.designNumber && !form.designNumberText?.trim())
    errors.designNumberText = 'Enter the design number.';
  if (
    !video &&
    form.designNumber &&
    !['bottom_left', 'bottom_right', 'bottom_center'].includes(
      form.designNumberPosition,
    )
  )
    errors.designNumberPosition = 'Choose a design number position.';
  if (!video && !studioOptions.models.includes(form.models))
    errors.models = 'Choose the number of models.';
  if (
    !video &&
    form.age &&
    (!/^\d+$/.test(form.age) || Number(form.age) < 1 || Number(form.age) > 99)
  )
    errors.age = 'Enter a model age from 1 to 99.';
  if (
    !video &&
    form.secondary &&
    !/full[\s_-]*body/i.test(String(form.garmentType || ''))
  ) {
    if (!form.secondaryType)
      errors.secondaryType = 'Choose the secondary garment.';
    if (!String(form.secondaryCategory || '').trim())
      errors.secondaryCategory = 'Choose the secondary garment category.';
  }
  return errors;
}
export function validateGarmentImages(
  images,
  existing = 0,
  postType = 'image',
) {
  const video = postType === 'video';
  if (video && images.length + existing > 1)
    return 'Only 1 reference image is allowed for video generation.';
  if (images.length + existing > 5)
    return 'You can add up to 5 garment images.';
  if (
    images.some(
      image => !['image/jpeg', 'image/png', 'image/webp'].includes(image.type),
    )
  )
    return 'Choose JPG, PNG or WEBP images.';
  if (
    video &&
    images.some(
      image =>
        !Number.isFinite(image.fileSize) ||
        image.fileSize <= 50 * 1024 ||
        image.fileSize >= 5 * 1024 * 1024,
    )
  )
    return 'The video reference image must be larger than 50 KB and smaller than 5 MB.';
  if (
    images.some(
      image =>
        !Number.isFinite(image.fileSize) || image.fileSize > 10 * 1024 * 1024,
    )
  )
    return 'Each garment image must be no larger than 10 MB.';
  if (images.some(image => !image.uri))
    return 'One of the selected images could not be opened.';
  return null;
}
