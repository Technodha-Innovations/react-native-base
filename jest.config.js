// created by Lakshit Desai
module.exports = {
  projects: [
    {
      displayName: 'core',
      testEnvironment: 'node',
      testMatch: ['<rootDir>/__tests__/core/**/*.test.js'],
      transform: { '^.+\\.jsx?$': 'babel-jest' },
      transformIgnorePatterns: ['node_modules/(?!plist/)'],
    },
    {
      displayName: 'ui',
      preset: '@react-native/jest-preset',
      testMatch: ['<rootDir>/__tests__/ui/**/*.test.js'],
      transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
      setupFilesAfterEnv: ['<rootDir>/__tests__/setup.js'],
      transformIgnorePatterns: [
        'node_modules/(?!((jest-)?react-native|@react-native(-community)?|@react-navigation|react-native-svg)/)',
      ],
    },
  ],
  collectCoverageFrom: [
    'src/core/{api,auth,storage,offline,errors,logging}/**/*.js',
    'scripts/config/*.js',
  ],
  coverageDirectory: 'reports/coverage',
};
