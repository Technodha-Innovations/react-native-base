// created by Lakshit Desai
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../config/sync');
const config = require('../../config/app.config.json');
function measure() {
  const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT;
  if (!sdk) throw new Error('Set ANDROID_HOME');
  const adb = path.join(
    sdk,
    'platform-tools',
    process.platform === 'win32' ? 'adb.exe' : 'adb',
  );
  const command = args => {
    const r = cp.spawnSync(adb, args, { encoding: 'utf8', timeout: 30000 });
    if (r.status !== 0) throw new Error(r.stderr || 'adb failed');
    return r.stdout;
  };
  const samples = [];
  for (let i = 0; i < 5; i++) {
    command(['shell', 'am', 'force-stop', config.android.applicationId]);
    const text = command([
      'shell',
      'am',
      'start',
      '-W',
      '-n',
      `${config.android.applicationId}/com.technodha.xtensoft.MainActivity`,
    ]);
    const timing = /TotalTime:\s*(\d+)/.exec(text);
    if (!timing)
      throw new Error(
        'No launch timing; install the APK and authorize the device first.',
      );
    samples.push(Number(timing[1]));
  }
  const report = {
    timestamp: new Date().toISOString(),
    build: 'installed variant (record APK checksum separately)',
    samplesMs: samples,
    meanMs: samples.reduce((a, b) => a + b, 0) / samples.length,
  };
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'reports/startup.json'),
    JSON.stringify(report, null, 2),
  );
  console.log(report);
}
if (require.main === module)
  try {
    measure();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
