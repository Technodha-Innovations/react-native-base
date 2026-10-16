// created by Lakshit Desai
const { z } = require('zod');
const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const id = z
  .string()
  .regex(/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/)
  .refine(
    v =>
      !v
        .split('.')
        .some(p =>
          [
            'class',
            'package',
            'public',
            'private',
            'null',
            'true',
            'false',
            'int',
            'void',
            'new',
            'return',
            'switch',
            'default',
          ].includes(p),
        ),
    'Reserved identifier segment',
  );
const palette = z
  .object({
    background: color,
    surface: color,
    text: color,
    muted: color,
    border: color,
  })
  .strict();
const env = z
  .object({
    apiBaseUrl: z.string().url().nullable(),
    timeoutMs: z.number().int().min(1000).max(120000),
    logLevel: z.enum(['DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL']),
  })
  .strict();
const bool = z.boolean();
const permissionNames = [
  'camera',
  'photos',
  'microphone',
  'location',
  'backgroundLocation',
  'notifications',
  'bluetooth',
  'contacts',
  'calendar',
  'media',
];
const schema = z
  .object({
    schemaVersion: z.literal(1),
    app: z
      .object({
        name: z.literal('RNEnterpriseBase'),
        displayName: z
          .string()
          .min(1)
          .max(60)
          .refine(
            s => ![...s].some(ch => ch.charCodeAt(0) < 32),
            'Control characters are forbidden',
          ),
        published: bool,
        version: z.string().regex(/^\d+\.\d+\.\d+$/),
        versionCode: z.number().int().positive().max(2100000000),
        buildNumber: z.number().int().positive(),
      })
      .strict(),
    android: z
      .object({
        applicationId: id,
        minSdk: z.number().int().min(24).max(36),
        targetSdk: z.number().int().min(36).max(36),
        compileSdk: z.literal(36),
        shrinkRelease: bool,
      })
      .strict(),
    ios: z
      .object({
        bundleId: id,
        deploymentTarget: z.literal('15.1'),
        teamId: z.string().regex(/^([A-Z0-9]{10})?$/),
      })
      .strict(),
    environment: z.enum(['development', 'staging', 'production']),
    environments: z
      .object({ development: env, staging: env, production: env })
      .strict(),
    theme: z
      .object({
        mode: z.enum(['system', 'light', 'dark']),
        primary: color,
        secondary: color,
        light: palette,
        dark: palette,
        fontFamily: z.string().min(1).max(80),
        fontSizes: z
          .object({
            caption: z.number().min(10).max(24),
            body: z.number().min(14).max(32),
            title: z.number().min(18).max(48),
            hero: z.number().min(24).max(72),
          })
          .strict(),
        lineHeight: z.number().min(1.2).max(2),
        spacing: z.array(z.number().min(0).max(128)).length(8),
        status: z
          .object({ success: color, warning: color, error: color })
          .strict(),
        controlHeight: z.number().min(44).max(72),
        disabledOpacity: z.number().min(0.2).max(1),
        radius: z.number().min(0).max(40),
      })
      .strict(),
    features: z
      .object({
        auth: bool,
        offline: bool,
        notifications: bool,
        analytics: bool,
        crashlytics: bool,
        remoteConfig: bool,
        performance: bool,
      })
      .strict(),
    firebase: z.object({ enabled: bool, auth: bool }).strict(),
    auth: z
      .object({
        adapter: z.enum(['jwt', 'oidc', 'firebase']),
        refreshPath: z.string().regex(/^\/[a-zA-Z0-9/_-]+$/),
        sessionTimeoutMinutes: z.number().positive().max(1440),
      })
      .strict(),
    offline: z
      .object({
        queueEnabled: bool,
        maxOperations: z.number().int().min(1).max(1000),
        cacheTtlMs: z.number().int().positive(),
      })
      .strict(),
    navigation: z
      .object({
        layout: z.enum(['stack', 'tabs']),
        scheme: z.string().regex(/^[a-z][a-z0-9+.-]*$/),
        universalLinks: z.array(z.string().regex(/^[a-z0-9.-]+\.[a-z]{2,}$/)),
      })
      .strict(),
    permissions: z
      .array(
        z
          .object({
            name: z.enum(permissionNames),
            reason: z.string().min(10).max(250),
          })
          .strict(),
      )
      .refine(
        a => new Set(a.map(p => p.name)).size === a.length,
        'Duplicate permissions',
      ),
    localization: z
      .object({
        defaultLanguage: z.enum(['en', 'gu']),
        languages: z.array(z.enum(['en', 'gu'])).min(1),
        rtl: bool,
      })
      .strict(),
    security: z
      .object({ allowDevelopmentHttp: bool, diagnostics: bool })
      .strict(),
    branding: z
      .object({ logo: z.string().nullable(), splash: z.string().nullable() })
      .strict(),
    flags: z.record(z.string(), bool),
  })
  .strict()
  .superRefine((c, ctx) => {
    const fail = (path, message) =>
      ctx.addIssue({ code: 'custom', path: path.split('.'), message });
    if (c.android.minSdk > c.android.targetSdk)
      fail('android.minSdk', 'minSdk exceeds targetSdk');
    if (!c.localization.languages.includes(c.localization.defaultLanguage))
      fail('localization.defaultLanguage', 'Default language must be enabled');
    for (const [name, e] of Object.entries(c.environments)) {
      if (!e.apiBaseUrl) continue;
      const u = new URL(e.apiBaseUrl);
      if (u.username || u.password || u.search || u.hash)
        fail(
          `environments.${name}.apiBaseUrl`,
          'Credentials, query and fragment are forbidden',
        );
      if (
        u.protocol !== 'https:' &&
        !(
          name === 'development' &&
          c.security.allowDevelopmentHttp &&
          u.protocol === 'http:'
        )
      )
        fail(`environments.${name}.apiBaseUrl`, 'HTTPS required');
      if (
        name === 'production' &&
        /localhost|127\.0\.0\.1|\.test$|\.invalid$|staging|development/i.test(
          u.hostname,
        )
      )
        fail(
          'environments.production.apiBaseUrl',
          'Non-production host rejected',
        );
    }
    if (
      c.features.auth &&
      c.auth.adapter === 'jwt' &&
      !c.environments[c.environment].apiBaseUrl
    )
      fail('features.auth', 'JWT authentication needs a real backend URL');
    if (
      c.features.auth &&
      c.auth.adapter === 'firebase' &&
      (!c.firebase.enabled || !c.firebase.auth)
    )
      fail('firebase.auth', 'Firebase auth must be enabled');
    if (
      c.firebase.auth &&
      (!c.firebase.enabled || !c.features.auth || c.auth.adapter !== 'firebase')
    )
      fail(
        'firebase.auth',
        'Select Firebase auth adapter and enable authentication',
      );
    for (const f of [
      'notifications',
      'analytics',
      'crashlytics',
      'remoteConfig',
      'performance',
    ])
      if (c.features[f] && !c.firebase.enabled)
        fail(`features.${f}`, 'Requires Firebase');
    if (c.offline.queueEnabled && !c.features.offline)
      fail('offline.queueEnabled', 'Enable offline feature first');
    if (
      c.permissions.some(p => p.name === 'backgroundLocation') &&
      !c.permissions.some(p => p.name === 'location')
    )
      fail('permissions', 'Background location requires foreground location');
    if (
      c.permissions.some(p => p.name === 'notifications') &&
      !c.features.notifications
    )
      fail('permissions', 'Enable notifications first');
  });
function validate(config) {
  return schema.parse(config);
}
module.exports = { schema, validate, permissionNames };
