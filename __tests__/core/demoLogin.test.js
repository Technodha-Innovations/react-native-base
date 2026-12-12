// created by Lakshit Desai
import {
  demoCredentials,
  isDemoLoginEnabled,
  matchesDemoCredentials,
} from '../../src/features/auth/demoLogin';

test.each([
  ['development', false, true],
  ['development', true, false],
  ['staging', false, false],
  ['production', false, false],
  ['production', true, false],
])('demo entry in %s with auth=%s is %s', (environment, auth, enabled) => {
  expect(isDemoLoginEnabled({ environment, features: { auth } })).toBe(enabled);
});

test('demo email is normalized but the password must match exactly', () => {
  expect(matchesDemoCredentials(demoCredentials)).toBe(true);
  expect(
    matchesDemoCredentials({
      ...demoCredentials,
      email: ` ${demoCredentials.email.toUpperCase()} `,
    }),
  ).toBe(true);
  expect(
    matchesDemoCredentials({ ...demoCredentials, email: 'other@example.com' }),
  ).toBe(false);
  expect(
    matchesDemoCredentials({
      ...demoCredentials,
      password: demoCredentials.password.toLowerCase(),
    }),
  ).toBe(false);
  expect(
    matchesDemoCredentials({
      ...demoCredentials,
      password: ` ${demoCredentials.password} `,
    }),
  ).toBe(false);
});
