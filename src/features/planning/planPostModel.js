// created by Lakshit Desai
import { responseData } from '../../services/xtensoftModels';
import { dropdownOptions } from '../../utils/dropdownOptions';
import { scheduledTimestamp } from './planningModel';

// Controlled choices match the deployed calendar-markup.js form. Studio
// suggestions are fetched separately and keep their labels as submitted values.
export const planPostDefaults = {
  sku: '',
  garment_name: '',
  product_category: '',
  product_type: '',
  fabric: '',
  color: '',
  detail_level: 'normal',
  creative_direction: '',
  preferred_background: '',
  model_gender: 'any',
  model_framing: 'full_body',
  model_scene_detail: 'Clean studio',
  model_age_detail: 'Adult 25-34',
  model_look: '',
  model_hair: '',
  model_pose: '',
};
export const planPostCategories = [
  'clothing',
  'kidswear',
  'jewellery',
  'gold',
  'diamonds',
  'watches',
  'cosmetics',
  'footwear',
  'accessories',
  'home_essentials',
  'kitchenware',
  'electronics',
  'retail_store',
  'other',
].map(value => ({
  value,
  label: (value[0].toUpperCase() + value.slice(1)).replaceAll('_', ' '),
}));
export const planPostGenders = [
  { value: 'any', label: 'Best fit for garment' },
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
];
export const planPostFraming = [
  { value: 'full_body', label: 'Full outfit' },
  { value: 'waist_up', label: 'Waist up' },
  { value: 'detail', label: 'Garment detail' },
];
export const planPostAges = [
  'Toddler 3-5',
  'Child 6-9',
  'Child 10-12',
  'Teen 13-17',
  'Adult 18-24',
  'Adult 25-34',
  'Adult 35-49',
  'Adult 50+',
];
export const planPostDetails = [
  { value: 'normal', label: 'Normal' },
  { value: 'fine_detail', label: 'Fine detail / craftsmanship' },
];
export const creativeDirections = [
  'Luxury editorial minimalism',
  'Cinematic storytelling',
  'Contemporary lifestyle campaign',
  'Architectural modern campaign',
  'Warm handcrafted premium',
  'Clean high-fashion studio',
  'Festive Indian luxury',
  'Soft natural daylight',
  'Bold colour-block campaign',
  'Quiet premium elegance',
];
export const preferredBackgrounds = [
  'Clean editorial studio',
  'Warm luxury interior',
  'Contemporary retail space',
  'Sunlit rooftop garden',
  'Modern city terrace',
  'Minimal marble gallery',
  'Soft neutral cyclorama',
  'Heritage palace corridor',
  'Boutique hotel lobby',
  'Artistic textured wall',
  'Natural garden setting',
  'Modern kitchen interior',
  'Elegant living room',
  'Architectural concrete space',
  'Coastal daylight setting',
  'Premium jewellery salon',
  'Luxury dressing room',
  'Contemporary cafe terrace',
  'Festive floral decor',
  'Clean product display set',
];
export function directionSuggestions(
  remote,
  fallback = [],
  optional = false,
  selected = '',
) {
  const values = (Array.isArray(remote) ? remote : [])
    .map(value =>
      typeof value === 'string'
        ? value
        : value?.label || value?.value || value?.key,
    )
    .filter(value => typeof value === 'string' && value.trim());
  return dropdownOptions([
    ...(optional ? [{ value: '', label: 'Not specified' }] : []),
    ...fallback,
    ...values,
    ...(selected ? [selected] : []),
  ]);
}
export function planPostAnalysis(response) {
  const data = responseData(response) || {};
  const facts = data.facts || data.product_facts || data.analysis || data;
  const changes = {};
  for (const field of [
    'garment_name',
    'product_category',
    'product_type',
    'fabric',
    'color',
    'detail_level',
  ]) {
    if (typeof facts[field] === 'string' && facts[field].trim())
      changes[field] = facts[field].trim();
  }
  if (!changes.product_type && changes.garment_name)
    changes.product_type = changes.garment_name;
  if (facts.recommended_model_age_group === 'child')
    changes.model_age_detail = 'Child 6-9';
  if (planPostGenders.some(option => option.value === facts.model_gender))
    changes.model_gender = facts.model_gender;
  if (planPostFraming.some(option => option.value === facts.model_framing))
    changes.model_framing = facts.model_framing;
  if (facts.model_scene === 'studio' || facts.model_scene === 'lifestyle')
    changes.model_scene_detail =
      facts.model_scene === 'studio' ? 'Clean studio' : 'Lifestyle setting';
  return changes;
}
export function modelAgeGroup(detail) {
  const ages = String(detail).match(/\d+/g)?.map(Number) || [];
  return /\b(toddler|child|children|kid|teen|minor|baby|infant)\b/i.test(
    detail,
  ) || ages.some(age => age < 18)
    ? 'child'
    : 'adult';
}
export const minimumPostDate = (now = Date.now()) =>
  new Date(Math.ceil((now + 72 * 60 * 60 * 1000) / 300000) * 300000);
export function planPostErrors(
  form,
  schedule,
  now = Date.now(),
  format = 'carousel',
) {
  const errors = {};
  if (!form.product_category)
    errors.product_category = 'Choose a product category.';
  if (!form.product_type.trim())
    errors.product_type = 'Enter the product type.';
  if (
    !Number.isFinite(schedule?.getTime()) ||
    schedule.getTime() < now + 72 * 60 * 60 * 1000
  )
    errors.schedule = 'Choose a posting time at least 72 hours from now.';
  if (form.sku && !/^[A-Za-z0-9._/-]{0,60}$/.test(form.sku.trim()))
    errors.sku =
      'Use up to 60 letters, numbers, dots, underscores, slashes or hyphens.';
  for (const [field, max] of [
    ['product_type', 120],
    ['fabric', 120],
    ['color', 60],
    ['creative_direction', 500],
    ['preferred_background', 200],
  ])
    if (form[field].length > max)
      errors[field] = 'Keep this field to ' + max + ' characters or fewer.';
  if (format !== 'reel')
    for (const field of [
      'model_gender',
      'model_framing',
      'model_scene_detail',
      'model_age_detail',
    ])
      if (!String(form[field] || '').trim())
        errors[field] = 'Choose a model direction.';
  return errors;
}
export function planPostPayload(
  form,
  schedule,
  format,
  audio,
  confirmations,
  now = Date.now(),
) {
  const errors = planPostErrors(form, schedule, now, format);
  if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
  if (!confirmations.rights || !confirmations.visible)
    throw new Error('Confirm garment visibility and image rights.');
  return {
    scheduled_at: scheduledTimestamp(schedule),
    post_format: format,
    aspect_ratio: format === 'reel' ? '9:16' : '1:1',
    carousel_slide_count: 3,
    reel_seconds: 16,
    audio_enabled: format === 'reel' && audio,
    version: 1,
    rights_confirmed: true,
    garment_visible: true,
    ...Object.fromEntries(
      Object.entries(form)
        .filter(([field]) => format !== 'reel' || !field.startsWith('model_'))
        .map(([field, value]) => [field, String(value).trim()]),
    ),
    garment_name: (form.garment_name || form.product_type).trim(),
    ...(format !== 'reel'
      ? {
          model_age_group: modelAgeGroup(form.model_age_detail),
          model_scene: /\b(studio|catalog|catalogue|cyclorama|indoor)\b/i.test(
            form.model_scene_detail,
          )
            ? 'studio'
            : 'lifestyle',
        }
      : {}),
    price_currency: 'INR',
    show_rate_in_caption: false,
    rate_slabs: [],
  };
}
