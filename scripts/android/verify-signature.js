// created by Lakshit Desai
function assertVerifiedJar(verification) {
  const output = `${verification.stdout || ''}\n${verification.stderr || ''}`;
  if (
    verification.status !== 0 ||
    !/jar verified\./i.test(output) ||
    /unsigned entries|jar is unsigned|treated as unsigned/i.test(output)
  )
    throw new Error(
      'AAB signature verification failed or contains unsigned content.',
    );
}

function assertSignerFingerprint(certificate, expected) {
  // The first fingerprint belongs to the signer leaf, not another chain entry.
  const actual = certificate.output.match(/SHA256:\s*([a-f\d:]+)/i)?.[1];
  const normalizedActual = actual?.replace(/:/g, '').toUpperCase();
  const normalizedExpected = expected?.replace(/:/g, '').toUpperCase();
  if (
    !certificate.ok ||
    !/^[A-F\d]{64}$/.test(normalizedExpected || '') ||
    normalizedActual !== normalizedExpected
  )
    throw new Error('Signing fingerprint mismatch');
}

module.exports = { assertVerifiedJar, assertSignerFingerprint };
