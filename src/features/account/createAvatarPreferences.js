// created by Lakshit Desai
import { createStore } from 'zustand/vanilla';
import { normalizeAvatar } from './avatarModel';
import { AppError } from '../../core/errors/AppError';

export function createAvatarPreferences(storage) {
  const loads = new Map();
  const writes = new Map();
  const revisions = new Map();
  return createStore((set, get) => {
    const update = (key, patch) =>
      set(state => ({
        entries: {
          ...state.entries,
          [key]: { ...state.entries[key], ...patch },
        },
      }));
    return {
      entries: {},
      async load(key) {
        if (!key || get().entries[key]?.loaded) return;
        if (loads.has(key)) return loads.get(key);
        const revision = revisions.get(key) || 0;
        const work = Promise.resolve()
          .then(() => storage.read(key))
          .then(value => {
            if ((revisions.get(key) || 0) === revision)
              update(key, {
                value: normalizeAvatar(value),
                loaded: true,
                error: null,
              });
          })
          .catch(() => {
            if ((revisions.get(key) || 0) === revision)
              update(key, {
                loaded: true,
                error: 'Unable to load your saved avatar.',
              });
          })
          .finally(() => loads.delete(key));
        loads.set(key, work);
        return work;
      },
      async save(key, value) {
        const valid = normalizeAvatar(value);
        if (!key || !valid)
          throw new AppError('VALIDATION', 'Choose a valid profile picture.');
        const revision = (revisions.get(key) || 0) + 1;
        revisions.set(key, revision);
        update(key, { saving: true, error: null });
        const work = (writes.get(key) || Promise.resolve())
          .catch(() => {})
          .then(() => storage.save(key, valid))
          .then(() => {
            if (revisions.get(key) === revision)
              update(key, {
                value: valid,
                saving: false,
                loaded: true,
                error: null,
              });
          })
          .catch(error => {
            if (revisions.get(key) === revision)
              update(key, {
                saving: false,
                loaded: true,
                error: 'Unable to save your avatar. Please try again.',
              });
            throw error;
          })
          .finally(() => {
            if (writes.get(key) === work) writes.delete(key);
          });
        writes.set(key, work);
        return work;
      },
    };
  });
}
