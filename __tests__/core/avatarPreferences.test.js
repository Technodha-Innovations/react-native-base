// created by Lakshit Desai
import {
  avatarAccountKey,
  avatarInitials,
  avatarPresets,
  normalizeAvatar,
  uploadedAvatar,
} from '../../src/features/account/avatarModel';
import { createAvatarPreferences } from '../../src/features/account/createAvatarPreferences';

test('avatar choices match the reference names and initials follow the current user', () => {
  expect(avatarPresets.map(item => item.label)).toEqual([
    'Atlas',
    'Nova',
    'Sage',
    'Luna',
    'Rio',
    'Sol',
  ]);
  expect(avatarInitials('Technodha 01')).toBe('T0');
  expect(avatarInitials('  Ada   Lovelace ')).toBe('AL');
  expect(avatarInitials('李 明')).toBe('李明');
  expect(avatarInitials('', 'member@example.test')).toBe('M');
  expect(normalizeAvatar({ type: 'preset', id: 'unknown' })).toBeNull();
  expect(
    normalizeAvatar({ type: 'photo', uri: 'file:///temporary-photo.jpg' }),
  ).toBeNull();
  const photo = uploadedAvatar({
    type: 'image/jpeg',
    fileSize: 1024,
    base64: 'cGhvdG8=',
  });
  expect(photo).toEqual({
    type: 'photo',
    uri: 'data:image/jpeg;base64,cGhvdG8=',
  });
  expect(() =>
    uploadedAvatar({ type: 'image/gif', fileSize: 1024, base64: 'cGhvdG8=' }),
  ).toThrow(/JPG, PNG or WEBP/);
  expect(() =>
    uploadedAvatar({
      type: 'image/jpeg',
      fileSize: 6 * 1024 * 1024,
      base64: 'cGhvdG8=',
    }),
  ).toThrow(/5 MB/);
  expect(() => uploadedAvatar({ type: 'image/jpeg', fileSize: 1024 })).toThrow(
    /could not be read/,
  );
});

test('pictures persist independently for each backend account and survive recreating the store', async () => {
  const values = new Map();
  const storage = {
    read: jest.fn(async key => values.get(key)),
    save: jest.fn(async (key, value) => values.set(key, value)),
  };
  const a = avatarAccountKey(
    { id: 'a', tenant_id: 'tenant' },
    'https://api.example.test/api',
    true,
  );
  const b = avatarAccountKey(
    { id: 'b', tenant_id: 'tenant' },
    'https://api.example.test/api',
    true,
  );
  expect(a).not.toBe(b);
  expect(a).not.toBe(
    avatarAccountKey(
      { id: 'a', tenant_id: 'other' },
      'https://api.example.test/api',
      true,
    ),
  );
  expect(a).not.toBe(
    avatarAccountKey(
      { id: 'a', tenant_id: 'tenant' },
      'https://another.example.test/api',
      true,
    ),
  );
  expect(
    avatarAccountKey(null, 'https://api.example.test/api', true),
  ).toBeNull();
  const store = createAvatarPreferences(storage);
  await store.getState().save(a, { type: 'preset', id: 'nova' });
  await store.getState().load(b);
  expect(store.getState().entries[b].value).toBeNull();
  const restored = createAvatarPreferences(storage);
  await restored.getState().load(a);
  expect(restored.getState().entries[a].value).toEqual({
    type: 'preset',
    id: 'nova',
  });
  await restored.getState().save(a, { type: 'initials' });
  expect(values.get(a)).toEqual({ type: 'initials' });
});

test('late hydration cannot replace an avatar selected during the read', async () => {
  let finish;
  const storage = {
    read: jest.fn(
      () =>
        new Promise(resolve => {
          finish = resolve;
        }),
    ),
    save: jest.fn(async () => {}),
  };
  const store = createAvatarPreferences(storage);
  const loading = store.getState().load('account');
  await Promise.resolve();
  await store.getState().save('account', { type: 'preset', id: 'sol' });
  finish({ type: 'preset', id: 'atlas' });
  await loading;
  expect(store.getState().entries.account.value).toEqual({
    type: 'preset',
    id: 'sol',
  });
});

test('failed persistence keeps the previous picture and a later save can recover', async () => {
  const storage = {
    read: jest.fn(async () => ({ type: 'preset', id: 'sage' })),
    save: jest
      .fn()
      .mockRejectedValueOnce(new Error('disk full'))
      .mockResolvedValue(undefined),
  };
  const store = createAvatarPreferences(storage);
  await store.getState().load('account');
  await expect(
    store.getState().save('account', { type: 'initials' }),
  ).rejects.toThrow('disk full');
  expect(store.getState().entries.account).toMatchObject({
    value: { type: 'preset', id: 'sage' },
    saving: false,
    error: expect.any(String),
  });
  await store.getState().save('account', { type: 'initials' });
  expect(store.getState().entries.account).toMatchObject({
    value: { type: 'initials' },
    error: null,
  });
});
