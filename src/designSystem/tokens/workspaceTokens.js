// created by Lakshit Desai
import { Platform } from 'react-native';
import { signInFonts } from './signInTokens';

export const workspaceColors = {
  background: '#F7F8FB',
  surface: '#FFFFFF',
  border: '#E5E8F0',
  text: '#192234',
  muted: '#697386',
  faint: '#939BAD',
  primary: '#4955C6',
  pale: '#EEF0FC',
  paleBorder: '#DDE2FA',
  navy: '#111638',
  violet: '#4E3BDB',
  danger: '#B44C59',
  error: '#D92D20',
  errorPale: '#FEF3F2',
  success: '#00B879',
  accountBackground: '#FBF8FF',
};
export const workspaceFonts = {
  ...signInFonts,
  inter: Platform.OS === 'android' ? 'InterVariable' : 'Inter',
};
