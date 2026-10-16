// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../config/sync');
const { walk } = require('./inventory');
function scan() {
  const findings = [];
  const privateKey = new RegExp(
    '-----BEGIN (?:RSA |EC |OPENSSH )?' + 'PRIVATE KEY-----',
  );
  for (const name of walk(ROOT).filter(
    p =>
      !p.endsWith('/') &&
      !/\.(png|jpg|jpeg|gif|keystore|jar|ttf|woff2?|pdf)$/.test(p),
  )) {
    const bytes = fs.readFileSync(path.join(ROOT, name));
    if (bytes.length > 2_000_000) continue;
    const content = bytes.toString('utf8');
    if (
      privateKey.test(content) ||
      /"type"\s*:\s*"service_account"/.test(content)
    )
      findings.push({ file: name, code: 'PRIVATE_CREDENTIAL_MATERIAL' });
  }
  const gradle = fs.readFileSync(
    path.join(ROOT, 'android/app/build.gradle'),
    'utf8',
  );
  const release = gradle.match(/release\s*\{[^{}]*signingConfig[^\n]*/g) || [];
  if (release.some(s => s.includes('signingConfigs.debug')))
    findings.push({
      file: 'android/app/build.gradle',
      code: 'DEBUG_RELEASE_SIGNING',
    });
  const result = {
    scope:
      'Source credential-pattern scan and release signing policy; not a full secret scanner',
    findings,
  };
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'reports/security-scan.json'),
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify(result, null, 2));
  if (findings.length) throw new Error('Security source scan failed');
  return result;
}
if (require.main === module)
  try {
    scan();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
module.exports = { scan };
