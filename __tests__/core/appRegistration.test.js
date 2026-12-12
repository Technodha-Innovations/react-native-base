// created by Lakshit Desai
const fs = require('node:fs');
const path = require('node:path');
const app = require('../../app.json');
const config = require('../../config/app.config.json');
const runtime = require('../../src/config/runtimeConfig');
const root = path.resolve(__dirname, '../..');

test('JavaScript registers the same component Android and iOS load at startup', () => {
  const activity = fs.readFileSync(
    path.join(
      root,
      'android/app/src/main/java/com/technodha/xtensoft/MainActivity.kt',
    ),
    'utf8',
  );
  const delegate = fs.readFileSync(
    path.join(root, 'ios/Xtensoft/AppDelegate.swift'),
    'utf8',
  );
  const androidName = activity.match(
    /getMainComponentName\(\):\s*String\s*=\s*"([^"]+)"/,
  )?.[1];
  const iosName = delegate.match(/withModuleName:\s*"([^"]+)"/)?.[1];
  expect(androidName).toBe(app.name);
  expect(iosName).toBe(app.name);
  expect(config.app.name).toBe(app.name);
});

test('visible branding and version agree with the authoritative configuration', () => {
  expect(app.displayName).toBe(config.app.displayName);
  expect(runtime.app.displayName).toBe(config.app.displayName);
  expect(runtime.app.version).toBe(config.app.version);
});

test('native identity, build tooling and package folders use the Xtensoft application ID', () => {
  expect(app.name).toBe('Xtensoft');
  expect(config.android.applicationId).toBe('com.technodha.xtensoft');
  expect(config.ios.bundleId).toBe('com.technodha.xtensoft');
  expect(config.navigation.scheme).toBe('xtensoft');
  const activity = fs.readFileSync(
    path.join(
      root,
      'android/app/src/main/java/com/technodha/xtensoft/MainActivity.kt',
    ),
    'utf8',
  );
  expect(activity).toContain('package com.technodha.xtensoft');
  expect(
    fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8'),
  ).toContain('namespace "com.technodha.xtensoft"');
  expect(fs.readFileSync(path.join(root, 'ios/Podfile'), 'utf8')).toContain(
    "target 'Xtensoft'",
  );
  const scheme = fs.readFileSync(
    path.join(
      root,
      'ios/Xtensoft.xcodeproj/xcshareddata/xcschemes/Xtensoft.xcscheme',
    ),
    'utf8',
  );
  expect(scheme).toContain('container:Xtensoft.xcodeproj');
  expect(scheme).not.toContain('XtensoftTests.xctest');
});
