// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const plist = require('plist');
const { validate } = require('./schema');
const { withAttribution } = require('../lib/attribution');
const ROOT = path.resolve(__dirname, '../..');
const STATE = '.config/state.json';
const hash = b => crypto.createHash('sha256').update(b).digest('hex');
const json = o => JSON.stringify(o, null, 2) + '\n';
const read = (root, p) => fs.readFileSync(path.join(root, p), 'utf8');
const xml = s =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
const permissions = {
  camera: {
    android: ['CAMERA'],
    ios: ['NSCameraUsageDescription'],
    pod: 'Camera',
  },
  photos: {
    android: [],
    ios: ['NSPhotoLibraryUsageDescription'],
    pod: 'PhotoLibrary',
  },
  microphone: {
    android: ['RECORD_AUDIO'],
    ios: ['NSMicrophoneUsageDescription'],
    pod: 'Microphone',
  },
  location: {
    android: ['ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION'],
    ios: ['NSLocationWhenInUseUsageDescription'],
    pod: 'LocationWhenInUse',
  },
  backgroundLocation: {
    android: ['ACCESS_BACKGROUND_LOCATION'],
    ios: ['NSLocationAlwaysAndWhenInUseUsageDescription'],
    pod: 'LocationAlways',
  },
  notifications: {
    android: ['POST_NOTIFICATIONS'],
    ios: [],
    pod: 'Notifications',
  },
  bluetooth: {
    android: ['BLUETOOTH_SCAN', 'BLUETOOTH_CONNECT'],
    ios: ['NSBluetoothAlwaysUsageDescription'],
    pod: 'Bluetooth',
  },
  contacts: {
    android: ['READ_CONTACTS'],
    ios: ['NSContactsUsageDescription'],
    pod: 'Contacts',
  },
  calendar: {
    android: ['READ_CALENDAR', 'WRITE_CALENDAR'],
    ios: ['NSCalendarsFullAccessUsageDescription'],
    pod: 'Calendars',
  },
  media: {
    android: ['READ_MEDIA_IMAGES', 'READ_MEDIA_VIDEO'],
    ios: ['NSPhotoLibraryUsageDescription'],
    pod: 'PhotoLibrary',
  },
};
function replaceExactly(source, regex, value, label, expected = 1) {
  const matches = [
    ...source.matchAll(
      new RegExp(
        regex.source,
        regex.flags.includes('g') ? regex.flags : regex.flags + 'g',
      ),
    ),
  ];
  if (matches.length !== expected)
    throw new Error(
      `${label}: expected ${expected} anchors, found ${matches.length}. Reconcile native edits before sync.`,
    );
  return source.replace(regex, () => value);
}
function firebaseCheck(root, c) {
  if (!c.firebase.enabled)
    return [
      'Firebase disabled; no credentials or native Firebase initialization required.',
    ];
  const pkg = JSON.parse(read(root, 'package.json'));
  const names = [
    'app',
    ...[
      'notifications',
      'analytics',
      'crashlytics',
      'remoteConfig',
      'performance',
    ]
      .filter(k => c.features[k])
      .map(
        k =>
          ({
            notifications: 'messaging',
            remoteConfig: 'remote-config',
            performance: 'perf',
          })[k] || k,
      ),
    ...(c.firebase.auth ? ['auth'] : []),
  ];
  for (const name of names)
    if (!pkg.dependencies?.[`@react-native-firebase/${name}`])
      throw new Error(
        `Install @react-native-firebase/${name}@26.4.0; see README.md#firebase`,
      );
  for (const name of names)
    if (
      pkg.dependencies[`@react-native-firebase/${name}`] !==
      pkg.dependencies['@react-native-firebase/app']
    )
      throw new Error(
        'All React Native Firebase packages must have the same exact version',
      );
  const android = JSON.parse(read(root, 'android/app/google-services.json'));
  if (
    !android.client?.some(
      x =>
        x.client_info?.android_client_info?.package_name ===
        c.android.applicationId,
    )
  )
    throw new Error('google-services.json package mismatch');
  const ios = plist.parse(read(root, 'ios/Xtensoft/GoogleService-Info.plist'));
  if (ios.BUNDLE_ID !== c.ios.bundleId)
    throw new Error('GoogleService-Info.plist bundle mismatch');
  if (android.project_info?.project_id !== ios.PROJECT_ID)
    throw new Error('Android/iOS Firebase project mismatch');
  return [
    'Firebase files and dependency declarations validated. APNs, capabilities, provisioning and console services still require setup.',
  ];
}
function plan(root, input, options = {}) {
  const c = validate(input);
  const old = fs.existsSync(path.join(root, STATE))
    ? JSON.parse(read(root, STATE))
    : null;
  const identity = { android: c.android.applicationId, ios: c.ios.bundleId };
  const identityChanged =
    old &&
    (old.identity.android !== identity.android ||
      old.identity.ios !== identity.ios);
  if (identityChanged && !options.confirmIdentity && !options.dryRun)
    throw new Error(
      'Identity changed. Review config:preview then pass --confirm-identity. Published apps normally require a new project.',
    );
  if (old?.published && identityChanged)
    throw new Error(
      'Published identity is immutable. Use project:new for a different app.',
    );
  if (
    old?.published &&
    (c.app.versionCode < old.versionCode || c.app.buildNumber < old.buildNumber)
  )
    throw new Error('Published build counters cannot decrease');
  if (old?.published && !c.app.published)
    throw new Error('Published protection cannot be unset');
  const report = firebaseCheck(root, c);
  const selected = c.environments[c.environment];
  if (options.release && !selected.apiBaseUrl && c.features.auth)
    throw new Error('An active backend is required');
  if (options.release && c.release.requireProductionHttps) {
    if (c.environment !== 'production')
      throw new Error(
        'Release requires the production profile when release.requireProductionHttps is true.',
      );
    if (
      selected.apiBaseUrl &&
      new URL(selected.apiBaseUrl).protocol !== 'https:'
    )
      throw new Error(
        'Release requires an HTTPS backend when release.requireProductionHttps is true.',
      );
  }
  const files = {};
  const put = (p, v) => {
    files[p] = withAttribution(p, v);
  };
  put('app.json', json({ name: c.app.name, displayName: c.app.displayName }));
  // Only explicitly public fields from the active environment enter the mobile bundle.
  const runtime = {
    app: { displayName: c.app.displayName, version: c.app.version },
    environment: c.environment,
    network: selected,
    features: c.features,
    auth: c.auth,
    offline: c.offline,
    navigation: c.navigation,
    permissions: c.permissions.map(p => p.name),
    localization: c.localization,
    security: c.security,
    flags: c.flags,
  };
  if (c.firebase.enabled) {
    const android = JSON.parse(read(root, 'android/app/google-services.json'));
    const client = android.client.find(
      x =>
        x.client_info?.android_client_info?.package_name ===
        c.android.applicationId,
    );
    runtime.firebasePublic = {
      apiKey: client.api_key?.[0]?.current_key,
      projectId: android.project_info.project_id,
    };
    if (c.firebase.auth && !runtime.firebasePublic.apiKey)
      throw new Error(
        'Firebase authentication requires a public API key in google-services.json',
      );
  }
  put(
    'src/config/runtimeConfig.js',
    `// Generated by config:sync. Public values only.\nmodule.exports = ${json(runtime).trim()};\n`,
  );
  put(
    'src/designSystem/tokens/themeTokens.js',
    `// Generated by config:sync.\nmodule.exports = ${json(c.theme).trim()};\n`,
  );
  put(
    'android/enterprise.generated.gradle',
    `// Generated by config:sync\next.enterprise = ${JSON.stringify({ applicationId: c.android.applicationId, version: c.app.version, versionCode: c.app.versionCode, minSdk: c.android.minSdk, targetSdk: c.android.targetSdk, shrinkRelease: c.android.shrinkRelease, firebase: c.firebase.enabled, crashlytics: c.features.crashlytics, performance: c.features.performance, notifications: c.features.notifications })}\n`.replace(
      /= (\{.*\})\n/,
      (_, o) => `= new groovy.json.JsonSlurper().parseText('''${o}''')\n`,
    ),
  );
  put(
    'android/app/src/main/res/values/strings.xml',
    `<resources>\n  <string name="app_name" formatted="false">${xml(
      c.app.displayName,
    )
      .replace(/&apos;/g, "\\'")
      .replace(/&quot;/g, '\\"')}</string>\n</resources>\n`,
  );
  let manifest = read(root, 'android/app/src/main/AndroidManifest.xml');
  // React Native's Gradle plugin forces its cleartext placeholder off in release.
  // Keep this requested app-wide HTTP policy explicit in the actual manifest.
  manifest = replaceExactly(
    manifest,
    /android:usesCleartextTraffic="[^"]*"/,
    'android:usesCleartextTraffic="true"',
    'HTTP transport policy',
  );
  manifest = manifest.replace(
    /android:allowBackup="false"(?:\s+android:dataExtractionRules="@xml\/data_extraction_rules")?/,
    'android:allowBackup="false"\n      android:dataExtractionRules="@xml/data_extraction_rules"',
  );
  put(
    'android/app/src/main/res/xml/data_extraction_rules.xml',
    '<?xml version="1.0" encoding="utf-8"?>\n<data-extraction-rules>\n  <cloud-backup>\n    <exclude domain="root" path="."/><exclude domain="file" path="."/><exclude domain="database" path="."/><exclude domain="sharedpref" path="."/><exclude domain="external" path="."/>\n  </cloud-backup>\n  <device-transfer>\n    <exclude domain="root" path="."/><exclude domain="file" path="."/><exclude domain="database" path="."/><exclude domain="sharedpref" path="."/><exclude domain="external" path="."/>\n  </device-transfer>\n</data-extraction-rules>\n',
  );
  const declared = new Set(['INTERNET', 'ACCESS_NETWORK_STATE']);
  const enabled = [...c.permissions];
  if (
    c.features.notifications &&
    !enabled.some(p => p.name === 'notifications')
  )
    enabled.push({
      name: 'notifications',
      reason: 'Receive notifications you choose to enable.',
    });
  enabled.forEach(p =>
    permissions[p.name].android.forEach(v => declared.add(v)),
  );
  manifest = replaceExactly(
    manifest,
    /<!-- ENTERPRISE_PERMISSIONS_START -->[\s\S]*?<!-- ENTERPRISE_PERMISSIONS_END -->/,
    `<!-- ENTERPRISE_PERMISSIONS_START -->\n${[...declared].map(p => `    <uses-permission android:name="android.permission.${p}" />`).join('\n')}\n    <!-- ENTERPRISE_PERMISSIONS_END -->`,
    'manifest permissions',
  );
  const links =
    `<intent-filter><action android:name="android.intent.action.VIEW" /><category android:name="android.intent.category.DEFAULT" /><category android:name="android.intent.category.BROWSABLE" /><data android:scheme="${c.navigation.scheme}" /></intent-filter>\n` +
    c.navigation.universalLinks
      .map(
        h =>
          `<intent-filter android:autoVerify="true"><action android:name="android.intent.action.VIEW" /><category android:name="android.intent.category.DEFAULT" /><category android:name="android.intent.category.BROWSABLE" /><data android:scheme="https" android:host="${h}" /></intent-filter>`,
      )
      .join('\n');
  manifest = manifest.replace(
    /\s*<meta-data android:name="com.google.firebase.messaging.default_notification_channel_id"[^>]*\/>/g,
    '',
  );
  if (c.features.notifications)
    manifest = manifest.replace(
      '      <activity',
      '      <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="enterprise_default" />\n      <activity',
    );
  put(
    'android/app/src/main/AndroidManifest.xml',
    replaceExactly(
      manifest,
      /<!-- ENTERPRISE_LINKS_START -->[\s\S]*?<!-- ENTERPRISE_LINKS_END -->/,
      `<!-- ENTERPRISE_LINKS_START -->\n${links}\n<!-- ENTERPRISE_LINKS_END -->`,
      'manifest links',
    ),
  );
  const info = plist.parse(read(root, 'ios/Xtensoft/Info.plist'));
  Object.values(permissions)
    .flatMap(p => p.ios)
    .forEach(k => delete info[k]);
  enabled.forEach(p =>
    permissions[p.name].ios.forEach(k => {
      info[k] = p.reason;
    }),
  );
  info.CFBundleDisplayName = c.app.displayName;
  info.CFBundleURLTypes = [
    {
      CFBundleURLName: c.ios.bundleId,
      CFBundleURLSchemes: [c.navigation.scheme],
    },
  ];
  info.NSAppTransportSecurity = {
    NSAllowsArbitraryLoads: true,
  };
  if (c.features.notifications)
    info.UIBackgroundModes = ['remote-notification'];
  else delete info.UIBackgroundModes;
  const orderedInfo = Object.fromEntries(
    Object.entries(info).sort(([first], [second]) =>
      first.localeCompare(second),
    ),
  );
  put('ios/Xtensoft/Info.plist', plist.build(orderedInfo) + '\n');
  const entitlements = {
    'com.apple.developer.associated-domains': c.navigation.universalLinks.map(
      h => 'applinks:' + h,
    ),
  };
  if (c.features.notifications)
    entitlements['aps-environment'] = '$(APS_ENVIRONMENT)';
  put('ios/Xtensoft/Enterprise.entitlements', plist.build(entitlements) + '\n');
  let project = read(root, 'ios/Xtensoft.xcodeproj/project.pbxproj');
  project = replaceExactly(
    project,
    /PRODUCT_BUNDLE_IDENTIFIER = [^;]+;/g,
    `PRODUCT_BUNDLE_IDENTIFIER = "${c.ios.bundleId}";`,
    'bundle ID',
    2,
  );
  project = replaceExactly(
    project,
    /MARKETING_VERSION = [^;]+;/g,
    `MARKETING_VERSION = ${c.app.version};`,
    'iOS version',
    2,
  );
  project = replaceExactly(
    project,
    /CURRENT_PROJECT_VERSION = [^;]+;/g,
    `CURRENT_PROJECT_VERSION = ${c.app.buildNumber};`,
    'iOS build',
    2,
  );
  project = replaceExactly(
    project,
    /DEVELOPMENT_TEAM = [^;]*;/g,
    `DEVELOPMENT_TEAM = "${c.ios.teamId}";`,
    'team',
    2,
  );
  project = project.replace(
    /(\/\* Release \*\/ = \{[\s\S]*?buildSettings = \{)([\s\S]*?)(\n\s*\};\n\s*name = Release;)/g,
    (_all, start, settings, end) =>
      start +
      settings.replace(
        /APS_ENVIRONMENT = [^;]+;/,
        'APS_ENVIRONMENT = production;',
      ) +
      end,
  );
  if (
    c.firebase.enabled &&
    !project.includes(
      'EE0000000000000000000001 /* GoogleService-Info.plist in Resources */',
    )
  ) {
    project = replaceExactly(
      project,
      /\/\* Begin PBXBuildFile section \*\//,
      `/* Begin PBXBuildFile section */\n\t\tEE0000000000000000000001 /* GoogleService-Info.plist in Resources */ = {isa = PBXBuildFile; fileRef = EE0000000000000000000002; };`,
      'Firebase resource build',
    );
    project = replaceExactly(
      project,
      /\/\* Begin PBXFileReference section \*\//,
      `/* Begin PBXFileReference section */\n\t\tEE0000000000000000000002 /* GoogleService-Info.plist */ = {isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = "Xtensoft/GoogleService-Info.plist"; sourceTree = "<group>"; };`,
      'Firebase file reference',
    );
    project = replaceExactly(
      project,
      /13B07FBF1A68108700A75B9A \/\* Images.xcassets in Resources \*\//g,
      '13B07FBF1A68108700A75B9A /* Images.xcassets in Resources */',
      'Firebase resource anchors',
      2,
    );
    project = project.replace(
      '13B07FBF1A68108700A75B9A /* Images.xcassets in Resources */,',
      '13B07FBF1A68108700A75B9A /* Images.xcassets in Resources */,\n                EE0000000000000000000001 /* GoogleService-Info.plist in Resources */,',
    );
    project = project.replace(
      '13B07FB61A68108700A75B9A /* Info.plist */,',
      '13B07FB61A68108700A75B9A /* Info.plist */,\n                EE0000000000000000000002 /* GoogleService-Info.plist */,',
    );
  }
  if (!c.firebase.enabled)
    project = project
      .split('\n')
      .filter(
        line =>
          !line.includes('EE0000000000000000000001') &&
          !line.includes('EE0000000000000000000002'),
      )
      .join('\n');
  put('ios/Xtensoft.xcodeproj/project.pbxproj', project);
  let delegate = read(root, 'ios/Xtensoft/AppDelegate.swift');
  delegate = replaceExactly(
    delegate,
    /\/\/ ENTERPRISE_FIREBASE_IMPORT_START[\s\S]*?\/\/ ENTERPRISE_FIREBASE_IMPORT_END/,
    `// ENTERPRISE_FIREBASE_IMPORT_START\n${c.firebase.enabled ? 'import FirebaseCore' : ''}\n// ENTERPRISE_FIREBASE_IMPORT_END`,
    'Firebase import',
  );
  delegate = replaceExactly(
    delegate,
    /\/\/ ENTERPRISE_FIREBASE_INIT_START[\s\S]*?\/\/ ENTERPRISE_FIREBASE_INIT_END/,
    `// ENTERPRISE_FIREBASE_INIT_START\n${c.firebase.enabled ? '    FirebaseApp.configure()' : ''}\n    // ENTERPRISE_FIREBASE_INIT_END`,
    'Firebase init',
  );
  delegate = replaceExactly(
    delegate,
    /forBundleRoot: "(?:index|registerApplication)"/,
    'forBundleRoot: "index"',
    'iOS development entry',
  );
  put('ios/Xtensoft/AppDelegate.swift', delegate);
  put(
    'ios/enterprise.generated.json',
    json({
      firebase: c.firebase.enabled,
      permissions: [...new Set(enabled.map(p => permissions[p.name].pod))],
    }),
  );
  const firebaseEnabled = c.firebase.enabled;
  const modules = {
    core: 'app',
    messaging: 'messaging',
    analytics: 'analytics',
    crashlytics: 'crashlytics',
    remoteConfig: 'remote-config',
    performance: 'perf',
    auth: 'auth',
  };
  const use = {
    core: firebaseEnabled,
    messaging: c.features.notifications,
    analytics: c.features.analytics,
    crashlytics: c.features.crashlytics,
    remoteConfig: c.features.remoteConfig,
    performance: c.features.performance,
    auth: c.firebase.auth,
  };
  put(
    'src/config/firebase.selected.js',
    `// Generated. Disabled integrations are absent from the Metro dependency graph.\nmodule.exports = {\n${Object.entries(
      modules,
    )
      .filter(([k]) => use[k])
      .map(
        ([key, name]) => `  ${key}: require('@react-native-firebase/${name}'),`,
      )
      .join('\n')}\n};\n`,
  );
  if (c.branding.logo)
    report.push(
      'Run app:branding after changing logo; assets are not silently overwritten by sync.',
    );
  if (c.navigation.universalLinks.length)
    report.push(
      'Host apple-app-site-association and .well-known/assetlinks.json for each configured host.',
    );
  const changes = Object.entries(files)
    .filter(
      ([p, v]) => !fs.existsSync(path.join(root, p)) || read(root, p) !== v,
    )
    .map(([p]) => p);
  // Check every tracked file, even when the desired generated output happens to be identical.
  for (const [p, digest] of Object.entries(old?.hashes || {}))
    if (
      !fs.existsSync(path.join(root, p)) ||
      hash(fs.readFileSync(path.join(root, p))) !== digest
    )
      throw new Error(
        `Manual modification detected: ${p}. Restore from backup or deliberately reconcile generator and native edits.`,
      );
  return { config: c, files, changes, report, identity, previous: old };
}
function sync(root = ROOT, input, options = {}) {
  input = input || JSON.parse(read(root, 'config/app.config.json'));
  const result = plan(root, input, options);
  if (options.dryRun) return result;
  fs.mkdirSync(path.join(root, '.config'), { recursive: true });
  const lock = path.join(root, '.config/sync.lock');
  const fd = fs.openSync(lock, 'wx');
  const all = { ...result.files };
  if (options.writeConfig) all['config/app.config.json'] = json(result.config);
  const state = {
    identity: result.identity,
    published: result.config.app.published,
    versionCode: result.config.app.versionCode,
    buildNumber: result.config.app.buildNumber,
    hashes: Object.fromEntries(
      Object.entries(result.files).map(([p, v]) => [p, hash(v)]),
    ),
  };
  all[STATE] = json(state);
  const changes = Object.entries(all).filter(
    ([p, v]) => !fs.existsSync(path.join(root, p)) || read(root, p) !== v,
  );
  const backupDir = path.join(
    root,
    '.config/backups',
    `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
  );
  const before = {};
  try {
    if (changes.length) {
      fs.mkdirSync(backupDir, { recursive: true });
      for (const [p] of changes)
        before[p] = fs.existsSync(path.join(root, p))
          ? fs.readFileSync(path.join(root, p)).toString('base64')
          : null;
      fs.writeFileSync(path.join(backupDir, 'snapshot.json'), json(before));
    }
    for (const [index, [p, v]] of changes.entries()) {
      options.beforeWrite?.(p, index);
      fs.mkdirSync(path.dirname(path.join(root, p)), { recursive: true });
      fs.writeFileSync(path.join(root, p), v);
    }
    return { ...result, backup: changes.length ? backupDir : null };
  } catch (error) {
    for (const [p, v] of Object.entries(before))
      if (v === null) fs.rmSync(path.join(root, p), { force: true });
      else fs.writeFileSync(path.join(root, p), Buffer.from(v, 'base64'));
    throw new Error(`Synchronization rolled back: ${error.message}`, {
      cause: error,
    });
  } finally {
    fs.closeSync(fd);
    fs.rmSync(lock, { force: true });
  }
}
if (require.main === module) {
  try {
    const r = sync(ROOT, null, {
      dryRun: process.argv.includes('--dry-run'),
      confirmIdentity: process.argv.includes('--confirm-identity'),
      release: process.argv.includes('--release'),
    });
    console.log(
      json({ changes: r.changes, backup: r.backup, report: r.report }),
    );
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
module.exports = { ROOT, STATE, plan, sync, hash, firebaseCheck };
