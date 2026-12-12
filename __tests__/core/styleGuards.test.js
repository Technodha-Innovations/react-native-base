// created by Lakshit Desai
const fs = require('fs');
const path = require('path');

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sources(full);
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

test('overlays use StyleSheet.absoluteFill, which React Native 0.86 still provides', () => {
  // `absoluteFillObject` no longer exists: spreading it silently drops the
  // absolute position, so play buttons and backdrops collapse to the top.
  const offenders = sources(path.join(__dirname, '../../src')).filter(file =>
    fs.readFileSync(file, 'utf8').includes('absoluteFillObject'),
  );
  expect(offenders).toEqual([]);
});
