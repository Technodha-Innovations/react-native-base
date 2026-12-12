// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

async function prepareBrandLogo() {
  const folder = path.resolve(__dirname, '../../src/assets/branding');
  const source = path.join(folder, 'sneezeit-logo-source.png');
  const mark = await sharp(source).trim().png().toBuffer();
  const canvas = async (size, inner, background) => {
    const logo = await sharp(mark)
      .resize(inner, inner, { fit: 'contain', background: '#00000000' })
      .png()
      .toBuffer();
    return sharp({
      create: { width: size, height: size, channels: 4, background },
    })
      .composite([{ input: logo, gravity: 'centre' }])
      .png()
      .toBuffer();
  };
  // Separate padding for app UI, legacy icons and the smaller adaptive safe zone.
  for (const [name, size, inner, background] of [
    ['sneezeit-logo.png', 256, 208, '#FFFFFF'],
    ['sneezeit-app-icon.png', 1024, 704, '#FFFFFF'],
    ['sneezeit-adaptive-foreground.png', 1024, 544, '#00000000'],
    ['sneezeit-play-store-icon.png', 512, 352, '#FFFFFF'],
  ])
    fs.writeFileSync(
      path.join(folder, name),
      await canvas(size, inner, background),
    );
  console.log(
    'Prepared Sneezeit logo assets with centered artwork and safe padding.',
  );
}

if (require.main === module)
  prepareBrandLogo().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });

module.exports = { prepareBrandLogo };
