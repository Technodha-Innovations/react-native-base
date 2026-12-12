// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const { ROOT, sync } = require('../config/sync');
const { validate } = require('../config/schema');
const { replaceDocumentationSection } = require('../lib/documentation');
const { inventory } = require('../validation/inventory');
const skipped = new Set([
  'node_modules',
  '.git',
  '.config',
  'build',
  '.gradle',
  '.cxx',
  '.kotlin',
  'Pods',
  'artifacts',
  'reports',
  'generated-projects',
]);
const excluded = new Set([
  'signing.properties',
  'keystore.properties',
  'google-services.json',
  'GoogleService-Info.plist',
  'local.properties',
  '.xcode.env.local',
]);
function generate({ destination, config, install = true }) {
  validate(config);
  const target = path.resolve(destination);
  if (
    target === ROOT ||
    ROOT.startsWith(target + path.sep) ||
    target.startsWith(ROOT + path.sep)
  )
    throw new Error('Choose a destination outside the master project.');
  if (fs.existsSync(target))
    throw new Error('Destination already exists; nothing was changed.');
  // Never copy signing or local credentials to a new client.
  fs.cpSync(ROOT, target, {
    recursive: true,
    filter: source => {
      const name = path.basename(source);
      return (
        !skipped.has(name) &&
        !excluded.has(name) &&
        (!name.startsWith('.env') || name === '.env.example') &&
        !/\.(jks|p12|mobileprovision)$/.test(name) &&
        (!name.endsWith('.keystore') || name === 'debug.keystore')
      );
    },
  });
  try {
    config.app.published = false;
    fs.writeFileSync(
      path.join(target, 'config/app.config.json'),
      JSON.stringify(config, null, 2) + '\n',
    );
    sync(target);
    const readmePath = path.join(target, 'README.md');
    fs.writeFileSync(
      readmePath,
      replaceDocumentationSection(
        fs.readFileSync(readmePath, 'utf8'),
        'validation-status',
        `Client: ${JSON.stringify(config.app.displayName)}\n\nREQUIRES EXTERNAL CONFIGURATION. Configuration generation succeeded. Native builds, client credentials, device tests, release signing and store readiness have not been verified for this generated client. Master-project build/test claims do not certify this client.\n\nRun npm run doctor, npm run project:validate, npm run security:audit, npm run bundle:android and npm run android:apk. Record actual results in this section. iOS compilation requires macOS. Review the known limitations and platform checklists in this guide before release.`,
      ),
    );
    inventory(target);
    if (install) {
      const windows = process.platform === 'win32';
      const r = cp.spawnSync(
        windows ? 'cmd.exe' : 'npm',
        windows ? ['/d', '/s', '/c', 'npm.cmd', 'ci'] : ['ci'],
        { cwd: target, stdio: 'inherit', timeout: 600000 },
      );
      if (r.status !== 0) throw new Error('Dependency installation failed');
    }
    sync(target, null, { dryRun: true });
    console.log(
      `${install ? 'Generated and installed' : 'Generated (dependency installation NOT VERIFIED)'}: ${target}\nRun npm run doctor, npm run project:validate and npm run android:apk in the new project. Native builds have not been executed for this client.`,
    );
    return target;
  } catch (error) {
    throw new Error(
      `Project generation incomplete at ${target}: ${error.message}. Files retained for inspection.`,
      { cause: error },
    );
  }
}
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const opt = n => {
      const i = args.indexOf('--' + n);
      return i >= 0 ? args[i + 1] : undefined;
    };
    if (!opt('out') || !opt('name') || !opt('android-id') || !opt('ios-id'))
      throw new Error(
        'Usage: npm run project:new -- --out ../ClientApp --name "Client App" --android-id com.client.app --ios-id com.client.app [--config client.config.json] [--skip-install]',
      );
    const config = JSON.parse(
      fs.readFileSync(
        opt('config') || path.join(ROOT, 'config/app.config.json'),
        'utf8',
      ),
    );
    config.app.displayName = opt('name');
    config.android.applicationId = opt('android-id');
    config.ios.bundleId = opt('ios-id');
    if (opt('version')) config.app.version = opt('version');
    if (opt('environment')) config.environment = opt('environment');
    if (opt('primary')) config.theme.primary = opt('primary');
    if (opt('secondary')) config.theme.secondary = opt('secondary');
    for (const f of ['auth', 'offline', 'notifications'])
      if (opt(f) !== undefined) {
        if (!['true', 'false'].includes(opt(f)))
          throw new Error(`${f} must be true or false`);
        config.features[f] = opt(f) === 'true';
      }
    if (opt('firebase') !== undefined) {
      if (!['true', 'false'].includes(opt('firebase')))
        throw new Error('firebase must be true or false');
      config.firebase.enabled = opt('firebase') === 'true';
    }
    generate({
      destination: opt('out'),
      config,
      install: !args.includes('--skip-install'),
    });
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = { generate };
