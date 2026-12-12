// created by Lakshit Desai
import { AppError } from '../../core/errors/AppError';

export const avatarPresets = [
  {
    id: 'atlas',
    label: 'Atlas',
    background: '#E9EEF8',
    hair: '#30343C',
    skin: '#F0BE99',
    shirt: '#4D687D',
    trim: '#879AB1',
  },
  {
    id: 'nova',
    label: 'Nova',
    background: '#F0ECE6',
    hair: '#54382D',
    skin: '#DDA67F',
    shirt: '#A26B47',
    trim: '#9C8C7A',
  },
  {
    id: 'sage',
    label: 'Sage',
    background: '#EDF3EA',
    hair: '#394C3D',
    skin: '#D9AC84',
    shirt: '#648269',
    trim: '#8C9B88',
  },
  {
    id: 'luna',
    label: 'Luna',
    background: '#F3EBF5',
    hair: '#342842',
    skin: '#E7B28E',
    shirt: '#785C8B',
    trim: '#A48CA3',
  },
  {
    id: 'rio',
    label: 'Rio',
    background: '#E8F4F5',
    hair: '#20323A',
    skin: '#C98E64',
    shirt: '#3E7480',
    trim: '#84A8AD',
  },
  {
    id: 'sol',
    label: 'Sol',
    background: '#F8F0E1',
    hair: '#61432E',
    skin: '#D99E68',
    shirt: '#B87D37',
    trim: '#CBA366',
  },
];

export function avatarInitials(name, email = '') {
  const words = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return Array.from(email.trim())[0]?.toUpperCase() || 'U';
  return [words[0], ...(words.length > 1 ? [words[words.length - 1]] : [])]
    .map(word => Array.from(word)[0])
    .join('')
    .toUpperCase();
}

export function avatarAccountKey(user, baseUrl, live) {
  if (!live) return 'xtensoft.avatar.preview';
  const identity = user?.id || user?.email;
  return identity
    ? `xtensoft.avatar.${encodeURIComponent(`${baseUrl}|${user.tenant_id || ''}|${identity}`)}`
    : null;
}

export function normalizeAvatar(value) {
  if (value?.type === 'initials') return { type: 'initials' };
  if (
    value?.type === 'preset' &&
    avatarPresets.some(preset => preset.id === value.id)
  )
    return { type: 'preset', id: value.id };
  if (
    value?.type === 'photo' &&
    typeof value.uri === 'string' &&
    value.uri.length <= 7 * 1024 * 1024 &&
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(value.uri)
  )
    return { type: 'photo', uri: value.uri };
  return null;
}

export function uploadedAvatar(asset) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(asset?.type))
    throw new AppError('VALIDATION', 'Choose a JPG, PNG or WEBP photo.');
  if (
    !Number.isFinite(asset.fileSize) ||
    asset.fileSize <= 0 ||
    asset.fileSize > 5 * 1024 * 1024
  )
    throw new AppError(
      'VALIDATION',
      'Choose a profile photo no larger than 5 MB.',
    );
  const value = normalizeAvatar({
    type: 'photo',
    uri: `data:${asset.type};base64,${asset.base64 || ''}`,
  });
  if (!value)
    throw new AppError(
      'VALIDATION',
      'The photo could not be read. Please select it again.',
    );
  return value;
}
