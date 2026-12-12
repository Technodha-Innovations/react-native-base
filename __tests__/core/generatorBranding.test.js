// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const sharp = require('sharp');
const { generate } = require('../../scripts/project/new');
const { brand } = require('../../scripts/branding/generateBranding');
const { ROOT, sync, hash } = require('../../scripts/config/sync');
const { walk } = require('../../scripts/validation/inventory');
const original = require('../../config/app.config.json');
let directory;
beforeEach(() => {
  directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-generator-'));
});
afterEach(() => fs.rmSync(directory, { recursive: true, force: true }));
const config = () => JSON.parse(JSON.stringify(original));
test('client generation preserves master and creates independent native identities', () => {
  const before = hash(
    fs.readFileSync(path.join(ROOT, 'config/app.config.json')),
  );
  const c = config();
  c.app.displayName = 'Test Client';
  c.android.applicationId = 'com.client.android';
  c.ios.bundleId = 'com.client.ios';
  const target = path.join(directory, 'Client');
  generate({ destination: target, config: c, install: false });
  expect(hash(fs.readFileSync(path.join(ROOT, 'config/app.config.json')))).toBe(
    before,
  );
  expect(fs.existsSync(path.join(target, 'node_modules'))).toBe(false);
  expect(fs.existsSync(path.join(target, 'android/signing.properties'))).toBe(
    false,
  );
  expect(
    fs.existsSync(path.join(target, 'android/app/Techhodha.keystore')),
  ).toBe(false);
  expect(fs.existsSync(path.join(target, 'android/app/build'))).toBe(false);
  expect(fs.existsSync(path.join(target, 'android/.kotlin'))).toBe(false);
  expect(
    fs.readFileSync(
      path.join(target, 'android/enterprise.generated.gradle'),
      'utf8',
    ),
  ).toContain('com.client.android');
  expect(
    fs.readFileSync(
      path.join(target, 'ios/Xtensoft.xcodeproj/project.pbxproj'),
      'utf8',
    ),
  ).toContain('com.client.ios');
  expect(sync(target, null, { dryRun: true }).changes).toEqual([]);
  const readme = fs.readFileSync(path.join(target, 'README.md'), 'utf8');
  expect(walk(target).filter(file => file.endsWith('.md'))).toEqual([
    'config/contracts/mobile-client-changes.md',
    'README.md',
  ]);
  expect(readme).toContain('Client: "Test Client"');
  expect(readme).toContain('have not been verified for this generated client');
  expect(readme).not.toMatch(/\*\*\d+ tests (?:passed|in)/);
  expect(readme).not.toContain('reports/root-index-android.log');
  expect(readme).toContain('## Known limitations');
  expect(readme).toContain('src/screens/.gitkeep');
  expect(() =>
    generate({ destination: target, config: c, install: false }),
  ).toThrow(/already exists/);
});
test('generator refuses modification inside master and invalid identities', () => {
  expect(() =>
    generate({
      destination: path.join(ROOT, 'Client'),
      config: config(),
      install: false,
    }),
  ).toThrow(/outside/);
  const c = config();
  c.android.applicationId = 'bad id';
  expect(() =>
    generate({
      destination: path.join(directory, 'Bad'),
      config: c,
      install: false,
    }),
  ).toThrow();
  expect(fs.existsSync(path.join(directory, 'Bad'))).toBe(false);
});
test('branding generates valid native assets, backups and idempotent repeat', async () => {
  const c = config();
  const target = path.join(directory, 'Brand');
  generate({ destination: target, config: c, install: false });
  await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: '#315BDE' },
  })
    .png()
    .toFile(path.join(target, 'test-logo.png'));
  c.branding.logo = 'test-logo.png';
  fs.writeFileSync(
    path.join(target, 'config/app.config.json'),
    JSON.stringify(c),
  );
  const marketingIcon = path.join(
    target,
    'ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ios-marketing-1024pt-1x.png',
  );
  const beforePreview = fs.existsSync(marketingIcon)
    ? hash(fs.readFileSync(marketingIcon))
    : null;
  const preview = await brand({ root: target, dryRun: true });
  expect(preview.changes.length).toBeGreaterThan(20);
  expect(
    fs.existsSync(marketingIcon) ? hash(fs.readFileSync(marketingIcon)) : null,
  ).toBe(beforePreview);
  const result = await brand({ root: target });
  expect(fs.existsSync(path.join(result.backup, 'snapshot.json'))).toBe(true);
  const icon = await sharp(
    path.join(
      target,
      'ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ios-marketing-1024pt-1x.png',
    ),
  ).metadata();
  expect(icon.width).toBe(1024);
  expect(icon.hasAlpha).toBe(false);
  const roundIcon = await sharp(
    path.join(
      target,
      'android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png',
    ),
  )
    .raw()
    .toBuffer({ resolveWithObject: true });
  expect(roundIcon.info.channels).toBe(4);
  expect(roundIcon.data[3]).toBe(0);
  expect(
    fs.readFileSync(
      path.join(target, 'ios/Xtensoft/LaunchScreen.storyboard'),
      'utf8',
    ),
  ).toContain('image="AppBrandLogo"');
  expect(
    fs.readFileSync(
      path.join(
        target,
        'android/app/src/main/res/values-v31/branding_styles.xml',
      ),
      'utf8',
    ),
  ).toContain('android:windowSplashScreenAnimatedIcon');
  expect((await brand({ root: target })).changes).toEqual([]);
}, 30000);
