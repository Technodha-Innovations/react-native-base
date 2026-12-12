// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const crypto = require('node:crypto');
const { ROOT: DEFAULT_ROOT, sync } = require('../config/sync');
const { withAttribution } = require('../lib/attribution');
const { addSplashAssets } = require('./generateSplashAssets');
async function brand({
  root: ROOT = DEFAULT_ROOT,
  dryRun = process.argv.includes('--dry-run'),
} = {}) {
  const c = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'config/app.config.json'), 'utf8'),
  );
  const source = c.branding.logo && path.resolve(ROOT, c.branding.logo);
  if (!source)
    throw new Error(
      'Set branding.logo to a square PNG of at least 1024 x 1024.',
    );
  const m = await sharp(source).metadata();
  if (m.format !== 'png' || m.width !== m.height || m.width < 1024)
    throw new Error('Logo must be square PNG, at least 1024 x 1024.');
  const adaptiveSource =
    c.branding.adaptiveForeground &&
    path.resolve(ROOT, c.branding.adaptiveForeground);
  if (adaptiveSource) {
    const adaptive = await sharp(adaptiveSource).metadata();
    if (
      adaptive.format !== 'png' ||
      adaptive.width !== adaptive.height ||
      adaptive.width < 1024 ||
      !adaptive.hasAlpha
    )
      throw new Error(
        'Adaptive foreground must be a square transparent PNG, at least 1024 x 1024.',
      );
  }
  const background = c.branding.iconBackground || c.theme.primary;
  const flatBackground = c.branding.iconBackground || c.theme.light.background;
  const outputs = new Map();
  for (const [density, size] of Object.entries({
    mdpi: 48,
    hdpi: 72,
    xhdpi: 96,
    xxhdpi: 144,
    xxxhdpi: 192,
  })) {
    for (const name of ['ic_launcher', 'ic_launcher_round']) {
      const image = sharp(source)
        .resize(size, size)
        .flatten({ background: flatBackground });
      if (name === 'ic_launcher_round')
        image.ensureAlpha().composite([
          {
            input: Buffer.from(
              `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="white"/></svg>`,
            ),
            blend: 'dest-in',
          },
        ]);
      outputs.set(
        `android/app/src/main/res/mipmap-${density}/${name}.png`,
        await image.png().toBuffer(),
      );
    }
    const dimension = Math.round((size * 108) / 48),
      inner = Math.round(dimension * 0.6);
    outputs.set(
      `android/app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`,
      adaptiveSource
        ? await sharp(adaptiveSource)
            .resize(dimension, dimension)
            .png()
            .toBuffer()
        : await sharp(source)
            .resize(inner, inner)
            .extend({
              top: Math.floor((dimension - inner) / 2),
              bottom: Math.ceil((dimension - inner) / 2),
              left: Math.floor((dimension - inner) / 2),
              right: Math.ceil((dimension - inner) / 2),
              background: '#00000000',
            })
            .png()
            .toBuffer(),
    );
  }
  const items = [];
  for (const [idiom, size, scales] of [
    ['iphone', 20, [2, 3]],
    ['iphone', 29, [2, 3]],
    ['iphone', 40, [2, 3]],
    ['iphone', 60, [2, 3]],
    ['ipad', 20, [1, 2]],
    ['ipad', 29, [1, 2]],
    ['ipad', 40, [1, 2]],
    ['ipad', 76, [1, 2]],
    ['ipad', 83.5, [2]],
    ['ios-marketing', 1024, [1]],
  ])
    for (const scale of scales) {
      const filename = `app-icon-${idiom}-${size}pt-${scale}x.png`;
      outputs.set(
        `ios/Xtensoft/Images.xcassets/AppIcon.appiconset/${filename}`,
        await sharp(source)
          .resize(Math.round(size * scale))
          .flatten({ background: flatBackground })
          .removeAlpha()
          .png()
          .toBuffer(),
      );
      items.push({
        idiom,
        size: `${size}x${size}`,
        scale: `${scale}x`,
        filename,
      });
    }
  outputs.set(
    'ios/Xtensoft/Images.xcassets/AppIcon.appiconset/Contents.json',
    Buffer.from(
      JSON.stringify(
        { images: items, info: { version: 1, author: 'xcode' } },
        null,
        2,
      ),
    ),
  );
  for (const name of ['ic_launcher', 'ic_launcher_round'])
    outputs.set(
      `android/app/src/main/res/mipmap-anydpi-v26/${name}.xml`,
      Buffer.from(
        `<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/launcher_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>`,
      ),
    );
  outputs.set(
    'android/app/src/main/res/values/branding.xml',
    Buffer.from(
      `<resources><color name="launcher_background">${background}</color></resources>`,
    ),
  );
  if (c.branding.splash)
    throw new Error(
      'Custom splash artwork is not automated yet. Use native Android windowSplashScreen and iOS LaunchScreen.storyboard; see README.md#configuration. No assets were changed.',
    );
  await addSplashAssets(outputs, source, background);
  for (const [filename, content] of outputs)
    if (filename.endsWith('.xml') || filename.endsWith('.storyboard'))
      outputs.set(
        filename,
        Buffer.from(withAttribution(filename, content.toString('utf8'))),
      );
  const changed = [...outputs].filter(
    ([p, v]) =>
      !fs.existsSync(path.join(ROOT, p)) ||
      !fs.readFileSync(path.join(ROOT, p)).equals(v),
  );
  if (dryRun) {
    console.log(changed.map(([p]) => p));
    return { changes: changed.map(([p]) => p), backup: null };
  }
  if (!changed.length) {
    console.log('Branding assets already synchronized.');
    return { changes: [], backup: null };
  }
  const backup = path.join(
    ROOT,
    '.config/backups',
    `branding-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
  );
  fs.mkdirSync(backup, { recursive: true });
  const snapshot = Object.fromEntries(
    changed.map(([p]) => [
      p,
      fs.existsSync(path.join(ROOT, p))
        ? fs.readFileSync(path.join(ROOT, p)).toString('base64')
        : null,
    ]),
  );
  fs.writeFileSync(
    path.join(backup, 'snapshot.json'),
    JSON.stringify(snapshot, null, 2),
  );
  try {
    for (const [p, v] of changed) {
      fs.mkdirSync(path.dirname(path.join(ROOT, p)), { recursive: true });
      fs.writeFileSync(path.join(ROOT, p), v);
    }
    sync(ROOT);
    console.log(`Generated ${changed.length} icon assets. Backup: ${backup}`);
    return { changes: changed.map(([p]) => p), backup };
  } catch (error) {
    for (const [p, b] of Object.entries(snapshot)) {
      if (b === null) fs.rmSync(path.join(ROOT, p), { force: true });
      else fs.writeFileSync(path.join(ROOT, p), Buffer.from(b, 'base64'));
    }
    throw error;
  }
}
if (require.main === module)
  brand().catch(e => {
    console.error(e.message);
    process.exitCode = 1;
  });
module.exports = { brand };
