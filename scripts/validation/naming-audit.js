// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const babel = require('@babel/core');
const { ROOT } = require('../config/sync');
const { walk } = require('./inventory');

const AMBIGUOUS_NAMES = new Set([
  'data',
  'info',
  'stuff',
  'cfg',
  'cnt',
  'usr',
  'tmpVar',
]);
const LOOP_COUNTERS = new Set(['i', 'j', 'k']);

function inspectSource(filename, source) {
  const findings = [];
  const add = (code, name, line = 1) =>
    findings.push({ file: filename, line, code, name });
  const syntax = babel.parseSync(source, {
    configFile: false,
    babelrc: false,
    sourceType: 'unambiguous',
    parserOpts: { plugins: ['jsx'] },
  });
  const basename = path.basename(filename);
  const componentFile = /^[A-Z]/.test(basename) && /<\w/.test(source);
  if (componentFile && !/^[A-Z][A-Za-z0-9]*\.jsx$/.test(basename))
    add('COMPONENT_FILENAME', basename);
  if (
    !/^[A-Z]/.test(basename) &&
    !/^[a-z0-9]+(?:[-.][a-z0-9]+)*\.js$/.test(basename)
  )
    add('UTILITY_FILENAME', basename);
  babel.traverse(syntax, {
    Identifier(identifierPath) {
      const name = identifierPath.node.name;
      const binding = identifierPath.scope.getBinding(name);
      if (!binding || binding.identifier !== identifierPath.node) return;
      if (
        AMBIGUOUS_NAMES.has(name) ||
        (/^[a-z]$/.test(name) && !LOOP_COUNTERS.has(name))
      )
        add('AMBIGUOUS_IDENTIFIER', name, identifierPath.node.loc.start.line);
    },
    VariableDeclarator(declarationPath) {
      if (
        !declarationPath.scope.path.isProgram() ||
        declarationPath.node.id.type !== 'Identifier'
      )
        return;
      const initializer = declarationPath.node.init;
      if (
        !initializer ||
        ![
          'ObjectExpression',
          'ArrayExpression',
          'StringLiteral',
          'NumericLiteral',
          'BooleanLiteral',
        ].includes(initializer.type)
      )
        return;
      if (declarationPath.parent.kind !== 'const') return;
      const name = declarationPath.node.id.name;
      if (!/^[A-Z][A-Z0-9_]*$/.test(name))
        add(
          'MODULE_CONSTANT_REVIEW',
          name,
          declarationPath.node.loc.start.line,
        );
    },
  });
  return findings;
}
function auditNaming(root = ROOT) {
  const findings = [];
  const filenames = walk(root).filter(
    filename =>
      (/^(?:src\/|scripts\/|__tests__\/)/.test(filename) ||
        !filename.includes('/')) &&
      /\.jsx?$/.test(filename),
  );
  const folders = new Set();
  for (const filename of filenames) {
    const segments = filename.split('/').slice(0, -1);
    segments.forEach((segment, index) => {
      if (/[A-Z]/.test(segment))
        folders.add(segments.slice(0, index + 1).join('/'));
    });
    findings.push(
      ...inspectSource(
        filename,
        fs.readFileSync(path.join(root, filename), 'utf8'),
      ),
    );
  }
  folders.forEach(folder =>
    findings.push({
      file: folder,
      line: 1,
      code: 'DIRECTORY_CASE',
      name: folder,
    }),
  );
  const counts = findings.reduce(
    (totals, finding) => ({
      ...totals,
      [finding.code]: (totals[finding.code] || 0) + 1,
    }),
    {},
  );
  return {
    generatedAt: new Date().toISOString(),
    scope:
      'Owned JavaScript/JSX in root, src, scripts and tests; not third-party dependencies or platform-owned native names.',
    standard: 'Naming Convention Guidelines, Company Standard version 1.0',
    compliant: findings.length === 0,
    checkedFiles: filenames.length,
    counts,
    findings,
    reviewNotes: [
      'Module constant findings require checking whether a binding represents an immutable configuration or a variable; const alone does not determine the company naming category.',
      'Loop counters i, j and k are excluded; other single-letter bindings need descriptive names.',
      'Existing backend endpoint/query/body keys are external contracts. Changing snake_case fields requires a coordinated backend change.',
      'The backend database and Python/Java/C# services are not present in this repository and were not audited.',
    ],
  };
}
if (require.main === module) {
  const report = auditNaming();
  fs.mkdirSync(path.join(ROOT, 'reports'), { recursive: true });
  fs.writeFileSync(
    path.join(ROOT, 'reports/naming-audit.json'),
    JSON.stringify(report, null, 2) + '\n',
  );
  console.log(
    JSON.stringify(
      {
        compliant: report.compliant,
        checkedFiles: report.checkedFiles,
        counts: report.counts,
        report: 'reports/naming-audit.json',
      },
      null,
      2,
    ),
  );
  if (process.argv.includes('--strict') && !report.compliant)
    process.exitCode = 1;
}
module.exports = { auditNaming, inspectSource };
