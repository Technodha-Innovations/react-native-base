// created by Lakshit Desai
import { createAsyncStorage } from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import { createStorage } from './createStorage';

const AsyncStorage = createAsyncStorage('enterprise');
export const preferences = createStorage(AsyncStorage, {
  namespace: 'preferences',
});
export const cache = createStorage(AsyncStorage, { namespace: 'cache' });
export const documents = createStorage(AsyncStorage, {
  namespace: 'documents',
});
export const offlineStorage = createStorage(AsyncStorage, {
  namespace: 'offline',
});
const service = 'rnenterprisebase.session.v1';
export const credentials = {
  async read() {
    const entry = await Keychain.getGenericPassword({ service });
    if (!entry) return null;
    try {
      return JSON.parse(entry.password);
    } catch (error) {
      await this.clear();
      throw error;
    }
  },
  async save(session) {
    await Keychain.setGenericPassword('session', JSON.stringify(session), {
      service,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
  },
  async clear() {
    await Keychain.resetGenericPassword({ service });
  },
};
export const biometricVault = {
  supported: () => Keychain.getSupportedBiometryType(),
  async save(value) {
    return Keychain.setGenericPassword('unlock', value, {
      service: service + '.biometric',
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
      accessible: Keychain.ACCESSIBLE.WHEN_PASSCODE_SET_THIS_DEVICE_ONLY,
    });
  },
  async unlock() {
    return Keychain.getGenericPassword({
      service: service + '.biometric',
      authenticationPrompt: { title: 'Unlock application' },
    });
  },
  clear: () =>
    Keychain.resetGenericPassword({ service: service + '.biometric' }),
};
export async function clearSessionData() {
  await Promise.all([
    cache.clear(),
    offlineStorage.clear(),
    biometricVault.clear(),
  ]);
}
