// created by Lakshit Desai
import { usePreferencesStore } from '../../store/stores';
import { preferences } from '../storage/nativeStorage';
const messages = {
  en: {
    offline: 'You are offline',
  },
  gu: {
    offline: 'ઇન્ટરનેટ જોડાણ નથી',
  },
};
export function translate(
  key,
  language = usePreferencesStore.getState().language,
) {
  return messages[language]?.[key] || messages.en[key] || key;
}
export async function setLanguage(language) {
  if (!messages[language]) throw new Error('Unsupported language');
  await preferences.save('language', language);
  usePreferencesStore.getState().setLanguage(language);
}
