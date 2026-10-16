// created by Lakshit Desai
const path = require('node:path');

const CREDIT = 'created by Lakshit Desai';
function commentFor(filename) {
  const extension = path.extname(filename).toLowerCase();
  const name = path.basename(filename);
  if (
    [
      '.js',
      '.jsx',
      '.ts',
      '.tsx',
      '.cjs',
      '.mjs',
      '.kt',
      '.java',
      '.swift',
      '.gradle',
      '.h',
      '.m',
      '.mm',
      '.c',
      '.cpp',
      '.pbxproj',
    ].includes(extension)
  )
    return `// ${CREDIT}`;
  if (
    [
      '.xml',
      '.plist',
      '.entitlements',
      '.storyboard',
      '.xcprivacy',
      '.xcscheme',
      '.xcworkspacedata',
      '.md',
    ].includes(extension)
  )
    return `<!-- ${CREDIT} -->`;
  if (extension === '.bat') return `@rem ${CREDIT}`;
  if (
    ['.yml', '.yaml', '.properties', '.pro', '.rb', '.sh'].includes(
      extension,
    ) ||
    [
      'Gemfile',
      'Podfile',
      'gradlew',
      '.gitignore',
      '.prettierignore',
      '.xcode.env',
    ].includes(name) ||
    filename.replace(/\\/g, '/') === '.bundle/config'
  )
    return `# ${CREDIT}`;
  return null;
}

function withAttribution(filename, source) {
  const comment = commentFor(filename);
  if (!comment) return source; // JSON and binary assets cannot contain comments.
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const bom = source.startsWith('\uFEFF') ? '\uFEFF' : '';
  let body = bom ? source.slice(1) : source;
  const firstLine = body.split(/\r?\n/, 1)[0];
  // Preserve interpreter/XML declarations and Xcode's file-encoding marker.
  const declaration =
    firstLine.startsWith('#!') ||
    firstLine.startsWith('<?xml') ||
    firstLine === '// !$*UTF8*$!';
  if (declaration) {
    const offset =
      firstLine.length +
      (body.slice(firstLine.length).startsWith('\r\n') ? 2 : 1);
    const rest = body.slice(offset);
    if (
      rest.startsWith(comment + '\n') ||
      rest.startsWith(comment + '\r\n') ||
      rest === comment
    )
      return source;
    return bom + firstLine + newline + comment + newline + rest;
  }
  if (
    body.startsWith(comment + '\n') ||
    body.startsWith(comment + '\r\n') ||
    body === comment
  )
    return source;
  return (
    bom + comment + newline + (filename.endsWith('.md') ? newline : '') + body
  );
}

module.exports = { CREDIT, commentFor, withAttribution };
