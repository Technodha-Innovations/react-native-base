// created by Lakshit Desai
const { inspectSource } = require('../../scripts/validation/naming-audit');

test('company filename rules distinguish JSX components from utilities', () => {
  expect(
    inspectSource(
      'src/components/UserCard.js',
      'export default function UserCard(){return <View/>;}',
    ),
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: 'COMPONENT_FILENAME' }),
    ]),
  );
  expect(
    inspectSource(
      'src/components/UserCard.jsx',
      'export default function UserCard(){return <View/>;}',
    ),
  ).toEqual([]);
  expect(
    inspectSource(
      'src/utils/stringHelpers.js',
      'export function trimName(userName){return userName.trim();}',
    ),
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: 'UTILITY_FILENAME' }),
    ]),
  );
});

test('naming checks inspect owned bindings without renaming API object keys', () => {
  const findings = inspectSource(
    'src/services/request.js',
    'export function sendRequest(requestBody){return {data:requestBody,created_at:"date"};}',
  );
  expect(findings).toEqual([]);
  expect(
    inspectSource(
      'src/services/request.js',
      'export function sendRequest(data){return data;}',
    ),
  ).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ code: 'AMBIGUOUS_IDENTIFIER', name: 'data' }),
    ]),
  );
  expect(
    inspectSource('src/utils/constants.js', 'export const MAX_RETRIES=3;'),
  ).toEqual([]);
});
