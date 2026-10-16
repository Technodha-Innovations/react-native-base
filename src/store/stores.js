// created by Lakshit Desai
import { create } from 'zustand';
export const useAuthStore = create(set => ({
  authenticated: false,
  user: null,
  roles: [],
  ready: false,
  setSession: session => set({ ...session, ready: true }),
}));
export const useThemeStore = create(set => ({
  mode: 'system',
  setMode: mode => set({ mode }),
}));
export const usePreferencesStore = create(set => ({
  language: 'en',
  setLanguage: language => set({ language }),
}));
export const useNetworkStore = create(set => ({
  connected: null,
  reachable: null,
  type: 'unknown',
  setNetwork: state => set(state),
}));
export const useNotificationStore = create(set => ({
  permission: 'unknown',
  lastMessageId: null,
  setNotification: state => set(state),
}));
export const useUIStore = create(set => ({
  busy: false,
  toast: null,
  setBusy: busy => set({ busy }),
  notify: toast => set({ toast }),
}));
