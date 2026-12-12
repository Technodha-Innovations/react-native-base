// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const { parse } = require('@babel/parser');
const root = path.resolve(__dirname, '../..');
const catalogFile = path.join(root, 'src/designSystem/workspaceAssets.js');
const catalog = parse(fs.readFileSync(catalogFile, 'utf8'), {
  sourceType: 'module',
})
  .program.body.find(node => node.type === 'ExportNamedDeclaration')
  .declaration.declarations[0].init.properties.map(property => ({
    name: property.key.name || property.key.value,
    ...Object.fromEntries(
      property.value.properties.map(item => [
        item.key.name,
        item.value.type === 'CallExpression'
          ? item.value.arguments[0].value
          : item.value.value,
      ]),
    ),
  }));

test('all catalog assets have descriptive names, existing files and accurate dimensions', async () => {
  expect(catalog.length).toBeGreaterThan(70);
  for (const asset of catalog) {
    expect(asset.name).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
    const file = path.resolve(path.dirname(catalogFile), asset.source);
    expect(path.basename(file, path.extname(file))).toBe(asset.name);
    expect(fs.statSync(file).size).toBeGreaterThan(0);
    if (asset.svg) {
      const tag = fs.readFileSync(file, 'utf8').match(/<svg\b[^>]*>/)[0];
      expect(parseFloat(tag.match(/\bwidth="([^"]+)"/)[1])).toBeCloseTo(
        asset.width,
        3,
      );
      expect(parseFloat(tag.match(/\bheight="([^"]+)"/)[1])).toBeCloseTo(
        asset.height,
        3,
      );
    } else {
      const metadata = await sharp(file).metadata();
      expect(metadata.format).toBe(
        { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp' }[
          path.extname(file)
        ],
      );
      expect(metadata.width).toBe(asset.width);
      expect(metadata.height).toBe(asset.height);
    }
  }
});

test('iOS icons match their declared sizes and contain no alpha channel', async () => {
  const folder = path.join(
    root,
    'ios/Xtensoft/Images.xcassets/AppIcon.appiconset',
  );
  const { images } = JSON.parse(
    fs.readFileSync(path.join(folder, 'Contents.json'), 'utf8'),
  );
  for (const image of images) {
    expect(image.filename).toMatch(/^app-icon-/);
    const expected = Math.round(
      parseFloat(image.size) * parseFloat(image.scale),
    );
    const metadata = await sharp(path.join(folder, image.filename)).metadata();
    expect(metadata.width).toBe(expected);
    expect(metadata.height).toBe(expected);
    expect(metadata.hasAlpha).toBe(false);
  }
});

test('Android launchers have correct density sizes and round icons have transparent corners', async () => {
  for (const [density, size] of Object.entries({
    mdpi: 48,
    hdpi: 72,
    xhdpi: 96,
    xxhdpi: 144,
    xxxhdpi: 192,
  })) {
    const folder = path.join(
      root,
      `android/app/src/main/res/mipmap-${density}`,
    );
    for (const name of [
      'ic_launcher',
      'ic_launcher_round',
      'ic_launcher_foreground',
    ]) {
      const file = path.join(folder, `${name}.png`);
      const metadata = await sharp(file).metadata();
      const expected = name.endsWith('foreground')
        ? Math.round((size * 108) / 48)
        : size;
      expect(metadata.width).toBe(expected);
      expect(metadata.height).toBe(expected);
      if (name.endsWith('round')) {
        const corner = await sharp(file)
          .extract({ left: 0, top: 0, width: 1, height: 1 })
          .raw()
          .toBuffer();
        expect(corner[3]).toBe(0);
      }
    }
  }
});
