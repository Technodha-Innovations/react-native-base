// created by Lakshit Desai
import { Platform } from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  openSettings,
  checkNotifications,
  requestNotifications,
} from 'react-native-permissions';
import config from '../../config/runtimeConfig';
import { AppError } from '../errors/AppError';
const mapping = {
  camera: ['CAMERA', 'CAMERA'],
  photos: ['READ_MEDIA_IMAGES', 'PHOTO_LIBRARY'],
  microphone: ['RECORD_AUDIO', 'MICROPHONE'],
  location: ['ACCESS_FINE_LOCATION', 'LOCATION_WHEN_IN_USE'],
  backgroundLocation: ['ACCESS_BACKGROUND_LOCATION', 'LOCATION_ALWAYS'],
  bluetooth: ['BLUETOOTH_CONNECT', 'BLUETOOTH'],
  contacts: ['READ_CONTACTS', 'CONTACTS'],
  calendar: ['READ_CALENDAR', 'CALENDARS_FULL_ACCESS'],
  media: ['READ_MEDIA_IMAGES', 'PHOTO_LIBRARY'],
};
function resolve(name) {
  if (
    !config.permissions.includes(name) &&
    !(name === 'notifications' && config.features.notifications)
  )
    throw new AppError('PERMISSION_DISABLED', `${name} is not configured`);
  if (name === 'notifications') return null;
  const keys = mapping[name];
  if (!keys) throw new AppError('PERMISSION_UNKNOWN', 'Unknown permission');
  if (
    Platform.OS === 'android' &&
    ['photos', 'media'].includes(name) &&
    Platform.Version < 33
  )
    throw new AppError(
      'USE_SYSTEM_PICKER',
      'Use a system photo picker without broad media permission on older Android',
    );
  if (
    Platform.OS === 'android' &&
    name === 'bluetooth' &&
    Platform.Version < 31
  )
    return null;
  const permission =
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS[keys[1]]
      : PERMISSIONS.ANDROID[keys[0]];
  if (!permission)
    throw new AppError(
      'PERMISSION_UNAVAILABLE',
      'Permission unavailable on this platform',
    );
  return permission;
}
export const permissionManager = {
  async check(name) {
    const p = resolve(name);
    return name === 'notifications'
      ? (await checkNotifications()).status
      : p
        ? check(p)
        : RESULTS.GRANTED;
  },
  async request(name, rationale) {
    const p = resolve(name);
    return name === 'notifications'
      ? (await requestNotifications(['alert', 'badge', 'sound'])).status
      : p
        ? request(p, rationale)
        : RESULTS.GRANTED;
  },
  openSettings,
  RESULTS,
};
