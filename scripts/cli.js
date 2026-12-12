// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const { ROOT, sync, plan, firebaseCheck } = require('./config/sync');
const { validate } = require('./config/schema');
const {
  assertVerifiedJar,
  assertSignerFingerprint,
} = require('./android/verify-signature');
const root = ROOT;
const args = process.argv.slice(3);
const option = name => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? args[i + 1] : undefined;
};
const config = () =>
  JSON.parse(
    fs.readFileSync(path.join(root, 'config/app.config.json'), 'utf8'),
  );
function run(command, argv = [], options = {}) {
  const result = cp.spawnSync(command, argv, {
    cwd: root,
    stdio: 'inherit',
    timeout: options.timeout || 1800000,
    env: { ...process.env, ...options.env },
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${path.basename(command)} exited ${result.status}`);
  return result;
}
function npm(argv, options = {}) {
  // Windows .cmd execution requires cmd.exe; arguments here are fixed commands or validated paths, never shell snippets.
  return process.platform === 'win32'
    ? run('cmd.exe', ['/d', '/s', '/c', 'npm.cmd', ...argv], options)
    : run('npm', argv, options);
}
function probe(command, argv) {
  const result = cp.spawnSync(command, argv, {
    encoding: 'utf8',
    timeout: 15000,
    windowsHide: true,
  });
  return {
    ok: result.status === 0,
    output: (result.stdout || result.stderr || result.error?.message || '')
      .trim()
      .slice(0, 1500),
  };
}
function androidEnv() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  const java = process.env.JAVA_HOME;
  if (!sdk || !fs.existsSync(sdk))
    throw new Error(
      'Set ANDROID_HOME to your installed Android SDK (README.md#android-setup).',
    );
  if (
    !java ||
    !fs.existsSync(
      path.join(
        java,
        'bin',
        process.platform === 'win32' ? 'java.exe' : 'java',
      ),
    )
  )
    throw new Error('Set JAVA_HOME to JDK 17.');
  return { ANDROID_HOME: sdk, ANDROID_SDK_ROOT: sdk, JAVA_HOME: java };
}
function gradle(tasks) {
  const env = androidEnv();
  return process.platform === 'win32'
    ? run('cmd.exe', ['/d', '/s', '/c', 'gradlew.bat', ...tasks], {
        cwd: path.join(root, 'android'),
        env: { ...process.env, ...env },
      })
    : run('./gradlew', tasks, {
        cwd: path.join(root, 'android'),
        env: { ...process.env, ...env },
      });
}
function doctor(ios = false) {
  const c = config();
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  const checks = [
    {
      name: 'Node LTS (22.13+ or 24.3+)',
      ok: require('semver').satisfies(
        process.version,
        '^22.13.0 || ^24.3.0 || >=26.0.0',
      ),
      output: process.version,
    },
    {
      name: 'JAVA_HOME / JDK 17',
      ...probe(
        process.env.JAVA_HOME
          ? path.join(
              process.env.JAVA_HOME,
              'bin',
              process.platform === 'win32' ? 'java.exe' : 'java',
            )
          : 'java',
        ['-version'],
      ),
    },
    {
      name: 'JAVA_HOME defined',
      ok: !!process.env.JAVA_HOME,
      output:
        process.env.JAVA_HOME ||
        'Set JAVA_HOME to JDK 17; avoid an Oracle javapath shim.',
    },
    {
      name: 'Android SDK',
      ok: !!sdk && fs.existsSync(sdk),
      output: sdk || 'Set ANDROID_HOME; open Android Studio SDK Manager.',
    },
    {
      name: 'SDK platform',
      ok:
        !!sdk &&
        fs.existsSync(
          path.join(sdk, `platforms/android-${c.android.compileSdk}`),
        ),
      output: `Install platforms;android-${c.android.compileSdk}`,
    },
    {
      name: 'Build tools',
      ok: !!sdk && fs.existsSync(path.join(sdk, 'build-tools/36.0.0')),
      output: 'Install build-tools;36.0.0',
    },
    {
      name: 'NDK',
      ok: !!sdk && fs.existsSync(path.join(sdk, 'ndk/27.1.12297006')),
      output: 'Install ndk;27.1.12297006',
    },
    {
      name: 'adb / device connectivity',
      ...probe(
        sdk
          ? path.join(
              sdk,
              'platform-tools',
              process.platform === 'win32' ? 'adb.exe' : 'adb',
            )
          : 'adb',
        ['devices'],
      ),
    },
    {
      name: 'Gradle wrapper',
      ok: fs.existsSync(
        path.join(root, 'android/gradle/wrapper/gradle-wrapper.jar'),
      ),
      output: 'Use the committed Gradle wrapper, never a global Gradle.',
    },
  ];
  const j = checks.find(x => x.name === 'JAVA_HOME / JDK 17');
  j.ok = j.ok && /version "17\./.test(j.output);
  const adb = checks.find(x => x.name === 'adb / device connectivity');
  adb.ok = adb.ok && /\sdevice\r?\n|\sdevice$/.test(adb.output);
  adb.output ||= 'Connect an authorized emulator or device.';
  if (ios || process.platform === 'darwin') {
    checks.push({
      name: 'macOS for iOS builds',
      ok: process.platform === 'darwin',
      output: 'iOS native builds require macOS and Xcode.',
    });
    if (process.platform === 'darwin')
      for (const [command, argv] of [
        ['ruby', ['--version']],
        ['pod', ['--version']],
        ['xcodebuild', ['-version']],
        ['xcode-select', ['-p']],
      ])
        checks.push({ name: command, ...probe(command, argv) });
  }
  fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'reports/environment.json'),
    JSON.stringify({ date: new Date().toISOString(), checks }, null, 2),
  );
  for (const c1 of checks)
    console.log(`${c1.ok ? 'OK' : 'FAIL'} ${c1.name}: ${c1.output}`);
  if (checks.some(x => !x.ok))
    throw new Error(
      'Environment diagnostics found missing prerequisites. See reports/environment.json',
    );
}
function artifactMetadata(file) {
  if (!fs.existsSync(file)) throw new Error('Artifact missing: ' + file);
  const bytes = fs.readFileSync(file);
  const metadata = {
    file: path.resolve(file),
    sizeBytes: bytes.length,
    sha256: crypto.createHash('sha256').update(bytes).digest('hex'),
    app: config().app,
    environment: config().environment,
    created: new Date().toISOString(),
  };
  fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'artifacts', path.basename(file) + '.json'),
    JSON.stringify(metadata, null, 2),
  );
  console.log(JSON.stringify(metadata, null, 2));
  return metadata;
}
async function main(command) {
  switch (command) {
    case 'setup':
      sync(root);
      doctor();
      break;
    case 'doctor':
      doctor();
      break;
    case 'ios:doctor':
      doctor(true);
      break;
    case 'config:validate': {
      const c = validate(config());
      const p = plan(root, c, {
        confirmIdentity: true,
        release: args.includes('--release'),
      });
      if (p.changes.length)
        throw new Error(
          `Configuration is out of sync: ${p.changes.join(', ')}. Run config:sync.`,
        );
      console.log(
        'Configuration schema and native/runtime synchronization verified.',
      );
      break;
    }
    case 'config:doctor': {
      console.log(
        JSON.stringify(
          sync(root, null, { dryRun: true, confirmIdentity: true }),
          (_key, value) => (_key === 'files' ? undefined : value),
          2,
        ),
      );
      break;
    }
    case 'app:rename': {
      const c = config();
      if (option('name')) c.app.displayName = option('name');
      if (option('android-id')) c.android.applicationId = option('android-id');
      if (option('ios-id')) c.ios.bundleId = option('ios-id');
      if (!option('name') && !option('android-id') && !option('ios-id'))
        throw new Error(
          'Use --name "Client Name" --android-id com.client.app --ios-id com.client.app',
        );
      console.log(
        sync(root, c, {
          confirmIdentity: args.includes('--confirm-identity'),
          dryRun: args.includes('--dry-run'),
          writeConfig: true,
        }).changes,
      );
      break;
    }
    case 'app:version': {
      const c = config();
      if (!option('version'))
        throw new Error('Use --version 1.1.0 --code 2 --build 2');
      c.app.version = option('version');
      c.app.versionCode = Number(option('code'));
      c.app.buildNumber = Number(option('build'));
      console.log(
        sync(root, c, { writeConfig: true, dryRun: args.includes('--dry-run') })
          .changes,
      );
      break;
    }
    case 'config:rollback': {
      const dir = option('backup');
      if (!dir) throw new Error('Use --backup <backup-directory> --confirm');
      const resolved = path.resolve(dir);
      if (!resolved.startsWith(path.join(root, '.config/backups') + path.sep))
        throw new Error('Backup must be inside this project .config/backups');
      if (!args.includes('--confirm'))
        throw new Error(
          'Rollback overwrites the listed files. Pass --confirm after review.',
        );
      const snapshot = JSON.parse(
        fs.readFileSync(path.join(resolved, 'snapshot.json'), 'utf8'),
      );
      for (const [name, content] of Object.entries(snapshot)) {
        const target = path.resolve(root, name);
        if (!target.startsWith(root + path.sep))
          throw new Error('Unsafe backup path');
        if (content === null) fs.rmSync(target, { force: true });
        else {
          fs.mkdirSync(path.dirname(target), { recursive: true });
          fs.writeFileSync(target, Buffer.from(content, 'base64'));
        }
      }
      console.log(
        'Restored backup. Central JSON may need to be reverted before resynchronizing.',
      );
      break;
    }
    case 'firebase:setup':
      console.log(
        'Read README.md#firebase. Register exact Android/iOS IDs. Download native configuration files. Install matching RN Firebase 26.4.0 packages for enabled services; enable Firebase in central JSON and run config:sync. Console provisioning is never automatic.',
      );
      break;
    case 'firebase:validate':
      console.log(firebaseCheck(root, validate(config())).join('\n'));
      break;
    case 'android:clean':
      gradle(['clean']);
      break;
    case 'android:health':
      sync(root);
      gradle([':app:tasks', '--all']);
      break;
    case 'android:apk':
      sync(root);
      {
        const arch = option('architectures');
        if (
          arch &&
          !/^(arm64-v8a|armeabi-v7a|x86|x86_64)(,(arm64-v8a|armeabi-v7a|x86|x86_64))*$/.test(
            arch,
          )
        )
          throw new Error('Invalid Android architecture list');
        gradle([
          ':app:assembleDebug',
          ...(arch ? [`-PreactNativeArchitectures=${arch}`] : []),
        ]);
      }
      artifactMetadata(
        path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk'),
      );
      break;
    case 'android:staging': {
      const c = config();
      c.environment = 'staging';
      if (c.firebase.enabled)
        throw new Error(
          'Staging suffix needs separately registered Firebase application IDs. Generate a separate staging project.',
        );
      sync(root, c, { writeConfig: true });
      gradle([':app:assembleStaging']);
      artifactMetadata(
        path.join(
          root,
          'android/app/build/outputs/apk/staging/app-staging.apk',
        ),
      );
      break;
    }
    case 'android:aab':
      sync(root, null, { release: true });
      gradle([':app:bundleRelease']);
      artifactMetadata(
        path.join(
          root,
          'android/app/build/outputs/bundle/release/app-release.aab',
        ),
      );
      break;
    case 'android:release:verify': {
      sync(root, null, { release: true, dryRun: true });
      // Resolve the current local/CI upload key without exposing passwords.
      gradle([':app:validateUploadSigning']);
      const file = path.resolve(
        option('artifact') ||
          path.join(
            root,
            'android/app/build/outputs/bundle/release/app-release.aab',
          ),
      );
      artifactMetadata(file);
      const java = androidEnv().JAVA_HOME;
      const verification = cp.spawnSync(
        path.join(
          java,
          'bin',
          process.platform === 'win32' ? 'jarsigner.exe' : 'jarsigner',
        ),
        ['-J-Duser.language=en', '-J-Duser.country=US', '-verify', file],
        { encoding: 'utf8', windowsHide: true },
      );
      // Android upload certificates can be self-signed. Verify signatures and
      // complete content coverage, then compare the signer with our actual key.
      assertVerifiedJar(verification);
      const expected =
        process.env.RN_UPLOAD_CERT_SHA256 ||
        JSON.parse(
          fs.readFileSync(
            path.join(root, 'artifacts/upload-signing.json'),
            'utf8',
          ),
        ).certificateSha256;
      if (!expected)
        throw new Error(
          'No upload certificate fingerprint was available for verification.',
        );
      const cert = probe(
        path.join(
          java,
          'bin',
          process.platform === 'win32' ? 'keytool.exe' : 'keytool',
        ),
        [
          '-J-Duser.language=en',
          '-J-Duser.country=US',
          '-printcert',
          '-jarfile',
          file,
        ],
      );
      assertSignerFingerprint(cert, expected);
      console.log(
        'AAB signing certificate matched. Run bundletool validate and inspect device APKs before release (README.md#android-release).',
      );
      break;
    }
    case 'ios:archive': {
      if (process.platform !== 'darwin')
        throw new Error(
          'iOS archives require macOS; run the optional macOS workflow.',
        );
      sync(root, null, { release: true });
      run('xcodebuild', [
        '-workspace',
        'ios/Xtensoft.xcworkspace',
        '-scheme',
        'Xtensoft',
        '-configuration',
        'Release',
        '-destination',
        'generic/platform=iOS',
        '-archivePath',
        'artifacts/Xtensoft.xcarchive',
        'archive',
      ]);
      break;
    }
    case 'metro:clean': {
      const cache = path.join(root, 'node_modules/.cache/metro');
      if (fs.existsSync(cache))
        fs.rmSync(cache, { recursive: true, force: true });
      console.log(
        'Removed project Metro cache only. For OS temporary cache use start:reset.',
      );
      break;
    }
    case 'bundle:android':
      fs.mkdirSync(path.join(root, 'artifacts'), { recursive: true });
      npm([
        'exec',
        '--',
        'react-native',
        'bundle',
        '--platform',
        'android',
        '--dev',
        'false',
        '--entry-file',
        'index.js',
        '--bundle-output',
        'artifacts/index.android.bundle',
        '--assets-dest',
        'artifacts/assets',
      ]);
      artifactMetadata(path.join(root, 'artifacts/index.android.bundle'));
      break;
    default:
      throw new Error(`Unknown command ${command}`);
  }
}
if (require.main === module)
  main(process.argv[2]).catch(e => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { doctor, artifactMetadata, run, npm };
