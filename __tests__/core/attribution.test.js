// created by Lakshit Desai
const {
  withAttribution,
  commentFor,
} = require('../../scripts/lib/attribution');
const plist = require('plist');

test('JavaScript credit is first and applying it again is idempotent', () => {
  const source = withAttribution('App.js', 'export default 1;\n');
  expect(source).toBe('// created by Lakshit Desai\nexport default 1;\n');
  expect(withAttribution('App.js', source)).toBe(source);
});
test('shell scripts retain their interpreter declaration and CRLF endings', () => {
  const source = '#!/bin/sh\r\necho ready\r\n';
  const result = withAttribution('android/gradlew', source);
  expect(result).toBe(
    '#!/bin/sh\r\n# created by Lakshit Desai\r\necho ready\r\n',
  );
  expect(withAttribution('android/gradlew', result)).toBe(result);
});
test('XML and entitlements keep valid declarations and parseable plist values', () => {
  const source = withAttribution(
    'ios/Enterprise.entitlements',
    plist.build({ example: true }),
  );
  expect(source.split('\n')[0]).toMatch(/^<\?xml/);
  expect(source.split('\n')[1]).toBe('<!-- created by Lakshit Desai -->');
  expect(plist.parse(source)).toEqual({ example: true });
  expect(withAttribution('ios/Enterprise.entitlements', source)).toBe(source);
});
test('Xcode encoding marker stays first', () => {
  const result = withAttribution('project.pbxproj', '// !$*UTF8*$!\n{ }\n');
  expect(result).toBe('// !$*UTF8*$!\n// created by Lakshit Desai\n{ }\n');
});
test('JSON and binary assets are kept intact', () => {
  const json = '{"enabled":true}\n';
  expect(commentFor('config/app.config.json')).toBeNull();
  expect(withAttribution('config/app.config.json', json)).toBe(json);
  expect(JSON.parse(json)).toEqual({ enabled: true });
  expect(commentFor('icon.png')).toBeNull();
});
test('generated YAML, Markdown and batch scripts use valid comment syntax', () => {
  expect(withAttribution('workflow.yml', 'name: Validate\n')).toMatch(
    /^# created by Lakshit Desai\n/,
  );
  expect(withAttribution('README.md', '# App\n')).toMatch(
    /^<!-- created by Lakshit Desai -->\n/,
  );
  expect(withAttribution('gradlew.bat', '@echo off\r\n')).toMatch(
    /^@rem created by Lakshit Desai\r\n/,
  );
});
