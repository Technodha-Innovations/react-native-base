// created by Lakshit Desai
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-svg', () => {
  const { View } = require('react-native');
  return { __esModule: true, default: View, Circle: View, Path: View };
});
jest.mock('../src/core/storage/nativeStorage', () => ({
  preferences: { save: jest.fn(), read: jest.fn() },
  cache: { read: jest.fn(), save: jest.fn() },
}));
