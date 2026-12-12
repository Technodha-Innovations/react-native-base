// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../config/sync');
const { replaceDocumentationSection } = require('../lib/documentation');
const skip = new Set([
  'signing.properties',
  'keystore.properties',
  'node_modules',
  '.git',
  '.config',
  '.gradle',
  '.cxx',
  '.kotlin',
  'build',
  'Pods',
  'artifacts',
  'reports',
]);
function walk(dir, prefix = '') {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter(e => !skip.has(e.name))
    .flatMap(e => {
      const p = prefix + e.name;
      return e.isDirectory()
        ? [p + '/', ...walk(path.join(dir, e.name), p + '/')]
        : [p];
    });
}
function inventory(root = ROOT) {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
  );
  const files = walk(root);
  const readmePath = path.join(root, 'README.md');
  const readme = replaceDocumentationSection(
    fs.readFileSync(readmePath, 'utf8'),
    'project-file-tree',
    '```text\n' + files.join('\n') + '\n```',
  );
  const report = {
    generatedAt: new Date().toISOString(),
    dependencies: pkg.dependencies,
    devDependencies: pkg.devDependencies,
    scripts: pkg.scripts,
    files,
  };
  fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
  fs.writeFileSync(
    path.join(root, 'reports/inventory.json'),
    JSON.stringify(report, null, 2),
  );
  fs.writeFileSync(readmePath, readme);
  console.log(
    `Inventoried ${files.length} files and directories. See reports/inventory.json and README.md#complete-file-tree`,
  );
}
if (require.main === module) inventory();
module.exports = { walk, inventory };
