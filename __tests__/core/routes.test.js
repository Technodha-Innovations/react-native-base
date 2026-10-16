// created by Lakshit Desai
const {
  validateRoute,
  validateLink,
  validateScreenDefinitions,
  getAvailableScreens,
} = require('../../src/navigation/routes');
const config = { scheme: 'testapp', universalLinks: ['app.example.com'] };
const screens = [
  { name: 'Dashboard', path: 'dashboard' },
  {
    name: 'Profile',
    path: 'account/profile',
    params: ['id'],
    access: 'authenticated',
  },
  { name: 'SignIn', access: 'guest' },
];
test('empty registry accepts no leftover demo routes', () => {
  expect(getAvailableScreens([])).toEqual([]);
  expect(() => validateRoute('Home')).toThrow();
  expect(validateLink('testapp://home', config)).toBeNull();
});
test('route contract uses only client-registered names and parameters', () => {
  expect(validateRoute('Dashboard', undefined, screens)).toEqual({
    name: 'Dashboard',
    params: undefined,
  });
  expect(validateRoute('Profile', { id: '123' }, screens).params).toEqual({
    id: '123',
  });
  expect(() => validateRoute('Missing', undefined, screens)).toThrow();
  expect(() => validateRoute('Profile', { admin: true }, screens)).toThrow();
  expect(() => validateRoute('Profile', '123', screens)).toThrow();
});
test('client deep links accept only allowed hosts and declared paths', () => {
  expect(validateLink('testapp://dashboard', config, screens)).toBe(
    'Dashboard',
  );
  expect(
    validateLink('https://app.example.com/account/profile', config, screens),
  ).toBe('Profile');
  expect(
    validateLink('https://evil.example.com/dashboard', config, screens),
  ).toBeNull();
  expect(
    validateLink('testapp://dashboard?token=secret', config, screens),
  ).toBeNull();
  expect(validateLink('testapp://unknown', config, screens)).toBeNull();
});
test('authentication filters client screens and never exposes protected screens when auth is disabled', () => {
  expect(getAvailableScreens(screens).map(s => s.name)).toEqual(['Dashboard']);
  expect(
    getAvailableScreens(screens, { enabled: true, authenticated: false }).map(
      s => s.name,
    ),
  ).toEqual(['Dashboard', 'SignIn']);
  expect(
    getAvailableScreens(screens, { enabled: true, authenticated: true }).map(
      s => s.name,
    ),
  ).toEqual(['Dashboard', 'Profile']);
});
test('registry rejects duplicate names, paths and invalid access', () => {
  expect(() => validateScreenDefinitions(screens)).not.toThrow();
  expect(() => validateScreenDefinitions([...screens, screens[0]])).toThrow();
  expect(() =>
    validateScreenDefinitions([
      { name: 'One', path: 'same' },
      { name: 'Two', path: 'same' },
    ]),
  ).toThrow();
  expect(() =>
    validateScreenDefinitions([{ name: 'One', access: 'admin' }]),
  ).toThrow();
});
