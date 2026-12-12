// created by Lakshit Desai
const {
  assertVerifiedJar,
  assertSignerFingerprint,
} = require('../../scripts/android/verify-signature');

test('upload verification accepts self-signed Android certificates and rejects unsigned or damaged content', () => {
  expect(() =>
    assertVerifiedJar({
      status: 0,
      stdout: 'jar verified.\nWarning: signer certificate is self-signed.',
    }),
  ).not.toThrow();
  expect(() =>
    assertVerifiedJar({ status: 0, stdout: 'jar is unsigned.' }),
  ).toThrow(/signature verification/);
  expect(() =>
    assertVerifiedJar({
      status: 0,
      stdout: 'jar verified.\nThis jar contains unsigned entries.',
    }),
  ).toThrow(/unsigned content/);
  expect(() =>
    assertVerifiedJar({
      status: 1,
      stdout: 'jar verified.',
      stderr: 'Invalid signature',
    }),
  ).toThrow();
});

test('verification matches the configured upload signer leaf rather than a later certificate', () => {
  const fingerprint = 'AB'.repeat(32);
  const otherFingerprint = 'CD'.repeat(32);
  expect(() =>
    assertSignerFingerprint(
      { ok: true, output: `SHA256: ${fingerprint.match(/../g).join(':')}` },
      fingerprint.toLowerCase(),
    ),
  ).not.toThrow();
  expect(() =>
    assertSignerFingerprint(
      {
        ok: true,
        output: `SHA256: ${otherFingerprint}\nSHA256: ${fingerprint}`,
      },
      fingerprint,
    ),
  ).toThrow(/fingerprint mismatch/);
  expect(() =>
    assertSignerFingerprint(
      { ok: false, output: `SHA256: ${fingerprint}` },
      fingerprint,
    ),
  ).toThrow();
  expect(() =>
    assertSignerFingerprint({ ok: true, output: 'SHA256: AB' }, 'AB'),
  ).toThrow();
});
