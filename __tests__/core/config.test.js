// created by Lakshit Desai
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { sync, ROOT, plan } = require('../../scripts/config/sync');
const { validate } = require('../../scripts/config/schema');
const original = require('../../config/app.config.json');
let root, c;
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'rn-config-'));
  c = JSON.parse(JSON.stringify(original));
  for (const p of [
    'android/app/src/main/AndroidManifest.xml',
    'ios/Xtensoft/Info.plist',
    'ios/Xtensoft.xcodeproj/project.pbxproj',
    'ios/Xtensoft/AppDelegate.swift',
    'package.json',
  ]) {
    fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, p), path.join(root, p));
  }
  fs.mkdirSync(path.join(root, 'config'));
  fs.writeFileSync(
    path.join(root, 'config/app.config.json'),
    JSON.stringify(c),
  );
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
test.each(['app', 'android', 'ios', 'theme', 'features', 'environments'])(
  'rejects missing required %s',
  field => {
    delete c[field];
    expect(() => validate(c)).toThrow();
  },
);
test('rejects unknown settings instead of silently ignoring them', () => {
  c.apiSecret = 'never-bundle';
  expect(() => validate(c)).toThrow();
});
test.each(['bad package', 'com.1bad', 'Com.company', 'com.class'])(
  'invalid identity %s rejected',
  id => {
    c.android.applicationId = id;
    expect(() => validate(c)).toThrow();
  },
);
test('enforces supported target SDK and allows HTTP backends in every profile', () => {
  c.android.targetSdk = 35;
  expect(() => validate(c)).toThrow();
  c.android.targetSdk = 36;
  c.environments.production.apiBaseUrl = 'http://api.example.com';
  expect(() => validate(c)).not.toThrow();
  c.environments.production.apiBaseUrl = 'ftp://api.example.com';
  expect(() => validate(c)).toThrow(/HTTP or HTTPS/);
});
test('validates theme colors', () => {
  c.theme.primary = 'red';
  expect(() => validate(c)).toThrow();
});

test('an omitted profile selector defaults to the existing development backend for release', () => {
  delete c.environment;
  c.environments.development.apiBaseUrl =
    original.environments.production.apiBaseUrl;
  sync(root, c, { release: true });
  expect(() => plan(root, c, { release: true })).not.toThrow();
  expect(read('src/config/runtimeConfig.js')).toContain(
    original.environments.production.apiBaseUrl,
  );
});
test('Firebase disabled needs no files and generates no Firebase imports', () => {
  sync(root, c);
  expect(read('src/config/firebase.selected.js')).not.toContain(
    '@react-native-firebase',
  );
  expect(read('ios/Xtensoft/AppDelegate.swift')).not.toContain(
    'import FirebaseCore',
  );
});
test('Firebase enabled fails precisely without installed native dependencies', () => {
  c.firebase.enabled = true;
  expect(() => sync(root, c)).toThrow(/Install @react-native-firebase/);
  expect(fs.existsSync(path.join(root, '.config/state.json'))).toBe(false);
});
test('Firebase configuration IDs and projects must match', () => {
  c.firebase.enabled = true;
  const pkg = JSON.parse(read('package.json'));
  pkg.dependencies['@react-native-firebase/app'] = '26.4.0';
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(pkg));
  fs.writeFileSync(
    path.join(root, 'android/app/google-services.json'),
    JSON.stringify({
      client: [
        {
          client_info: {
            android_client_info: { package_name: 'wrong.identity' },
          },
        },
      ],
    }),
  );
  expect(() => sync(root, c)).toThrow(/package mismatch/);
});
test('Firebase can be enabled and disabled idempotently with matching test configuration', () => {
  c.firebase.enabled = true;
  c.features.notifications = true;
  const pkg = JSON.parse(read('package.json'));
  for (const name of ['app', 'messaging'])
    pkg.dependencies[`@react-native-firebase/${name}`] = '26.4.0';
  fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(pkg));
  fs.writeFileSync(
    path.join(root, 'android/app/google-services.json'),
    JSON.stringify({
      project_info: { project_id: 'fixture-project' },
      client: [
        {
          client_info: {
            android_client_info: { package_name: c.android.applicationId },
          },
          api_key: [{ current_key: 'public-test-identifier' }],
        },
      ],
    }),
  );
  const plist = require('plist');
  fs.writeFileSync(
    path.join(root, 'ios/Xtensoft/GoogleService-Info.plist'),
    plist.build({ BUNDLE_ID: c.ios.bundleId, PROJECT_ID: 'fixture-project' }),
  );
  sync(root, c);
  expect(sync(root, c).changes).toEqual([]);
  expect(read('src/config/firebase.selected.js')).toContain(
    '@react-native-firebase/messaging',
  );
  expect(read('ios/Xtensoft.xcodeproj/project.pbxproj')).toContain(
    'GoogleService-Info.plist in Resources',
  );
  expect(read('android/app/src/main/AndroidManifest.xml')).toContain(
    'POST_NOTIFICATIONS',
  );
  c.firebase.enabled = false;
  c.features.notifications = false;
  sync(root, c);
  expect(read('ios/Xtensoft.xcodeproj/project.pbxproj')).not.toContain(
    'GoogleService-Info.plist in Resources',
  );
  expect(read('ios/Xtensoft/AppDelegate.swift')).not.toContain(
    'FirebaseApp.configure',
  );
  expect(sync(root, c).changes).toEqual([]);
});
test('sync is idempotent and generates versions, tokens and minimal permissions', () => {
  const first = sync(root, c);
  const second = sync(root, c);
  expect(first.changes.length).toBeGreaterThan(5);
  expect(second.changes).toEqual([]);
  expect(second.backup).toBeNull();
  expect(read('android/enterprise.generated.gradle')).toContain(
    '"versionCode":1',
  );
  expect(read('src/designSystem/tokens/themeTokens.js')).toContain(
    c.theme.primary,
  );
  expect(read('android/app/src/main/AndroidManifest.xml')).not.toContain(
    'android.permission.CAMERA',
  );
  expect(read('ios/Xtensoft/Info.plist')).not.toContain(
    'NSCameraUsageDescription',
  );
});
test('preview writes nothing', () => {
  sync(root, c, { dryRun: true });
  expect(fs.existsSync(path.join(root, 'app.json'))).toBe(false);
  expect(fs.existsSync(path.join(root, '.config'))).toBe(false);
});
test('changing identity requires explicit confirmation', () => {
  sync(root, c);
  c.android.applicationId = 'com.client.app';
  c.ios.bundleId = 'com.client.ios';
  expect(() => sync(root, c)).toThrow(/Identity changed/);
  sync(root, c, { confirmIdentity: true });
  expect(read('android/enterprise.generated.gradle')).toContain(
    'com.client.app',
  );
  expect(read('ios/Xtensoft.xcodeproj/project.pbxproj')).toContain(
    'com.client.ios',
  );
});
test('published identity cannot change even with confirmation', () => {
  c.app.published = true;
  sync(root, c);
  c.android.applicationId = 'com.other.app';
  expect(() => sync(root, c, { confirmIdentity: true })).toThrow(/immutable/);
});
test('version sync updates both native platforms', () => {
  sync(root, c);
  c.app.version = '2.1.0';
  c.app.versionCode = 9;
  c.app.buildNumber = 10;
  sync(root, c);
  expect(read('android/enterprise.generated.gradle')).toContain(
    '"version":"2.1.0"',
  );
  expect(read('ios/Xtensoft.xcodeproj/project.pbxproj')).toContain(
    'CURRENT_PROJECT_VERSION = 10;',
  );
});
test('permissions add/remove with no stale native declarations', () => {
  c.permissions = [
    { name: 'camera', reason: 'Scan documents selected by the user.' },
  ];
  sync(root, c);
  expect(read('android/app/src/main/AndroidManifest.xml')).toContain(
    'android.permission.CAMERA',
  );
  expect(read('ios/Xtensoft/Info.plist')).toContain('NSCameraUsageDescription');
  c.permissions = [];
  sync(root, c);
  expect(read('ios/Xtensoft/Info.plist')).not.toContain(
    'NSCameraUsageDescription',
  );
});
test('sync rejects manually modified native files', () => {
  sync(root, c);
  const p = path.join(root, 'android/app/src/main/AndroidManifest.xml');
  fs.appendFileSync(p, '\n<!-- manual -->');
  expect(() => sync(root, c)).toThrow(/Manual modification/);
});
test('failed sync restores every modified file and removes new files', () => {
  sync(root, c);
  const state = read('.config/state.json'),
    app = read('app.json'),
    gradle = read('android/enterprise.generated.gradle');
  c.app.displayName = 'Changed App';
  c.app.version = '1.2.0';
  expect(() =>
    sync(root, c, {
      beforeWrite: (_p, index) => {
        if (index === 2) throw new Error('Injected disk failure');
      },
    }),
  ).toThrow(/rolled back/);
  expect(read('app.json')).toBe(app);
  expect(read('android/enterprise.generated.gradle')).toBe(gradle);
  expect(read('.config/state.json')).toBe(state);
  expect(fs.existsSync(path.join(root, '.config/sync.lock'))).toBe(false);
});
test('only active public environment is bundled', () => {
  c.environments.staging.apiBaseUrl = 'https://staging.example.com';
  c.environments.production.apiBaseUrl = 'https://api.example.com';
  c.environment = 'production';
  sync(root, c);
  expect(read('src/config/runtimeConfig.js')).not.toContain(
    'staging.example.com',
  );
  expect(() => plan(root, c, { release: true })).not.toThrow();
  c.environment = 'staging';
  sync(root, c);
  expect(() => plan(root, c, { release: true })).not.toThrow();
});

test.each(['development', 'staging', 'production'])(
  'release accepts the selected %s profile and allows HTTP on iOS',
  profile => {
    c.environment = profile;
    c.environments[profile].apiBaseUrl = 'http://200.141.8.36:8001/api';
    sync(root, c, { release: true });
    expect(() => plan(root, c, { release: true })).not.toThrow();
    const plist = require('plist').parse(read('ios/Xtensoft/Info.plist'));
    expect(plist.NSAppTransportSecurity).toEqual({
      NSAllowsArbitraryLoads: true,
    });
    expect(read('android/app/src/main/AndroidManifest.xml')).toContain(
      'android:usesCleartextTraffic="true"',
    );
    expect(read('src/config/runtimeConfig.js')).toContain(
      'http://200.141.8.36:8001/api',
    );
  },
);

test('photo-library usage is disclosed on iOS without broad Android photo permissions', () => {
  sync(root, c);
  expect(read('ios/Xtensoft/Info.plist')).toContain(
    'NSPhotoLibraryUsageDescription',
  );
  expect(read('android/app/src/main/AndroidManifest.xml')).not.toMatch(
    /READ_MEDIA_IMAGES|READ_MEDIA_VIDEO|READ_EXTERNAL_STORAGE/,
  );
  expect(sync(root, c).changes).toEqual([]);
});
