// created by Lakshit Desai
import { useEffect, useMemo } from 'react';
import { create } from 'zustand';
import { preferences } from '../../core/storage/nativeStorage';
import { useAuthStore } from '../../store/stores';
import { xtensoftApi } from '../../services/xtensoftApi';
import { personProfile, responseData } from '../../services/xtensoftModels';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../../services/useXtensoftQuery';
import { session } from '../../services/runtime';
import { AppError } from '../../core/errors/AppError';

const key = 'xtensoft.profile';
const useProfileStore = create((set, get) => ({
  profile: {
    name: 'Technodha 01',
    email: 'technodhainnovation01@gmail.com',
  },
  loaded: false,
  loading: false,
  async load() {
    if (get().loaded || get().loading) return;
    set({ loading: true });
    try {
      const saved = await preferences.read(key);
      if (typeof saved?.name === 'string' && typeof saved?.email === 'string')
        set({ profile: { name: saved.name, email: saved.email } });
    } finally {
      set({ loaded: true, loading: false });
    }
  },
  async save(profile) {
    await preferences.save(key, profile);
    set({ profile });
  },
}));

export function useWorkspaceProfile() {
  const state = useProfileStore();
  const user = useAuthStore(current => current.user);
  const query = useXtensoftQuery(['me'], async signal =>
    responseData(await xtensoftApi.me(signal)),
  );
  const profile = useMemo(
    () => personProfile(query.data || user),
    [query.data, user],
  );
  const { load } = state;
  useEffect(() => {
    if (!query.live) load().catch(() => {});
  }, [load, query.live]);
  if (!query.live) return state;
  return {
    profile,
    live: true,
    loading: query.isPending && !user,
    error: query.error,
    async save(next) {
      const [first, ...rest] = next.name.trim().split(/\s+/);
      if (!rest.length)
        throw new AppError('VALIDATION', 'Enter your first and last name.');
      const updated = responseData(
        await xtensoftApi.updateProfile({
          first_name: first,
          last_name: rest.join(' '),
        }),
      );
      await session.updateUser(updated);
      await refreshWorkspaceData();
      return personProfile(updated);
    },
  };
}
