// created by Lakshit Desai
import {
  Keyboard,
  Platform,
  Share,
  AccessibilityInfo,
  useWindowDimensions,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import DeviceInfo from 'react-native-device-info';
export { Platform, Share, Keyboard, AccessibilityInfo, useWindowDimensions };
export const clipboard = {
  write: Clipboard.setString,
  read: Clipboard.getString,
};
export const device = {
  version: DeviceInfo.getVersion,
  buildNumber: DeviceInfo.getBuildNumber,
  model: DeviceInfo.getModel,
  isTablet: DeviceInfo.isTablet,
};
