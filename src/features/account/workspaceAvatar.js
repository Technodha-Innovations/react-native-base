// created by Lakshit Desai
import { useEffect } from 'react';
import { useStore } from 'zustand';
import { preferences } from '../../core/storage/nativeStorage';
import { useAuthStore } from '../../store/stores';
import config from '../../config/runtimeConfig';
import { isXtensoftApiEnabled } from '../../services/xtensoftApi';
import { avatarAccountKey } from './avatarModel';
import { createAvatarPreferences } from './createAvatarPreferences';

export const workspaceAvatarStore = createAvatarPreferences(preferences);

export function useWorkspaceAvatar() {
  const user = useAuthStore(state => state.user);
  const account = avatarAccountKey(
    user,
    config.network.apiBaseUrl,
    isXtensoftApiEnabled(),
  );
  const entry = useStore(workspaceAvatarStore, state =>
    account ? state.entries[account] : null,
  );
  useEffect(() => {
    workspaceAvatarStore.getState().load(account);
  }, [account]);
  return {
    selection: entry?.value || null,
    loading: Boolean(account && !entry?.loaded),
    saving: Boolean(entry?.saving),
    available: Boolean(account),
    error: entry?.error,
    save: value => workspaceAvatarStore.getState().save(account, value),
  };
}
