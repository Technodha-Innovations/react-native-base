<!-- created by Lakshit Desai -->

# RN Enterprise Base — Complete Guide

Reusable React Native **Community CLI** foundation with JavaScript application source (`.js`, including components containing JSX syntax), Android and iOS native projects, Hermes and the New Architecture. The base starts blank; add your own screens. Root `index.js` registers root `App.js`.

This is the project's single documentation file. Use the contents to jump to setup, code examples, configuration, releases and current validation evidence. The foundation still has open production release checks; see [Validation status](#validation-status).

Source files begin with `created by Lakshit Desai` in the file format's comment syntax. Configuration/branding generators and new client projects preserve it. JSON and binary assets cannot contain comments. Required XML/interpreter/Xcode declarations retain their first position. Native files keep their native formats.

## Contents

- [Junior handoff: first screen](#junior-handoff)
- [Quick start on Windows](#quick-start)
- [File names and entry points](#entry-files)
- [Architecture and folder responsibilities](#architecture)
- [Navigation and your own screens](#navigation)
- [Android setup](#android-setup)
- [iOS setup](#ios-setup)
- [Central configuration, permissions and branding](#configuration)
- [Create a new client project](#new-client-project)
- [API integration](#api)
- [Authentication and sessions](#authentication)
- [Reusable components and forms](#components)
- [Offline storage and synchronization](#offline-storage)
- [Optional Firebase and notifications](#firebase)
- [Security boundaries](#security)
- [Android release](#android-release)
- [iOS release](#ios-release)
- [Google Play checklist](#google-play-checklist)
- [App Store checklist](#app-store-checklist)
- [CI/CD and secrets](#ci-cd)
- [Troubleshooting](#troubleshooting)
- [Upgrade strategy](#upgrades)
- [Dependency compatibility record](#dependency-compatibility)
- [Known limitations](#known-limitations)
- [Validation status](#validation-status)
- [Complete file tree](#complete-file-tree)

<a id="junior-handoff"></a>

## Junior handoff: first screen

Clone the shared base with `git clone https://github.com/technodhainnovations/react-native-base.git`, then open the `react-native-base` folder. Use [Create a new client project](#new-client-project) when you need a separate app identity.

Use Node 24, JDK 17 and the Android SDK versions in [Android setup](#android-setup). For iOS use a Mac and follow [iOS setup](#ios-setup). The first screen needs no backend, Firebase credentials or production signing. A blank screen before registering your screen is expected.

1. Open a terminal in the folder containing `package.json`. Set your machine's `JAVA_HOME` and `ANDROID_HOME`, then run:

   ```sh
   npm ci
   npm run config:sync
   ```

2. Create `src/screens/MyScreen.js`. This complete example uses the existing theme, safe area and button:

   ```js
   // created by Lakshit Desai
   import React, { useState } from 'react';
   import {
     SafeAreaScreen,
     AppText,
     AppButton,
   } from '../components/common/CommonComponents';

   export default function MyScreen() {
     const [count, setCount] = useState(0);
     return (
       <SafeAreaScreen>
         <AppText variant="title">My screen</AppText>
         <AppText>Button presses: {count}</AppText>
         <AppButton title="Test button" onPress={() => setCount(n => n + 1)} />
       </SafeAreaScreen>
     );
   }
   ```

   Replace the empty list in `src/navigation/screenRegistry.js` with:

   ```js
   // created by Lakshit Desai
   import MyScreen from '../screens/MyScreen';

   export const screens = [
     { name: 'MyScreen', component: MyScreen, path: 'my-screen' },
   ];
   ```

3. Start an Android emulator or connect an authorized phone. In one terminal run `npm start`; in another terminal in the same folder run `npm run android`. Your screen opens first. Press **Test button** and the count should increase. For USB Metro connectivity, run `adb reverse tcp:8081 tcp:8081` if needed. On macOS, install pods before `npm run ios`.

Keep root `index.js` and `App.js` as they are. Add further screen components to the same registry and use `navigation.navigate('YourRouteName')`. Run `npm run project:validate` before handing in changes. `SafeAreaScreen` includes all safe-area edges by default; if a visible navigation header already supplies the top inset, use `edges={['left', 'right', 'bottom']}`.

For a separate client's app identity and branding, create an independent project using [Create a new client project](#new-client-project). Share source and `package-lock.json`; omit `node_modules`, `.config`, native build/cache folders, `android/local.properties`, local credentials and `reports`. Every developer installs dependencies with `npm ci` on their machine.

<a id="quick-start"></a>

## Quick start on Windows

```powershell
# Open PowerShell in your project folder first.
$env:JAVA_HOME='C:\Program Files\Java\jdk-17'
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
npm ci
npm run config:sync
npm run doctor
npm run project:validate
npm run android:apk
# With a device/emulator connected:
npm start
# In a second terminal:
npm run android
```

Doctor fails when no authorized device is connected; compilation can still work without a device. Set permanent environment variables yourself in Windows settings if desired. The scripts never modify global machine configuration.

<a id="entry-files"></a>

## File names and entry points

| File                                        | Responsibility                                                          |
| ------------------------------------------- | ----------------------------------------------------------------------- |
| `App.js`                                    | Main application component at the project root                          |
| `index.js`                                  | Registers the app and background notification handler with React Native |
| `src/navigation/screenRegistry.js`          | Add/import your own screens here                                        |
| `src/screens/`                              | Create your own screen components here                                  |
| `src/components/common/CommonComponents.js` | Shared reusable UI controls                                             |
| `src/config/runtimeConfig.js`               | Generated public app configuration                                      |
| `src/designSystem/tokens/themeTokens.js`    | Generated theme values                                                  |
| `scripts/branding/generateBranding.js`      | Branding asset generation command                                       |

The project root keeps the standard `index.js` entry file, and `App.js` is the main app component. Files inside folders have unique, descriptive JavaScript names. Add your screens through `screenRegistry.js`.

<a id="architecture"></a>

## Architecture and folder responsibilities

`index.js → App.js (project root) → AppProviders → bootstrap → RootNavigator` is the startup path. Bootstrap shares a promise to prevent duplicate session restoration. A failed bootstrap presents a retry action. Network subscriptions and AppState subscriptions are installed in effect scopes and removed on unmount.

`src/navigation/screenRegistry.js` is the only screen registration point. It starts empty, so bootstrap finishes on a blank surface. Add your own components there; no Home, Login, Settings, About or showcase UI is bundled as an application screen. Network state remains available without an automatically inserted offline banner.

`config/app.config.json → schema → plan → transaction → native files / runtime / theme` is the configuration path. The planner preserves unrelated native configuration. It requires known anchors and rejects changes to tracked files. It generates only the selected public environment into the app bundle.

`feature → repository → API client → credential session → backend` is the data path. Server data belongs in TanStack Query. Zustand contains small UI, connectivity, theme, preference, auth-view and notification stores. Credentials are not copied into Zustand. The session manager owns concurrency and OS-backed token persistence.

| Directory                                                        | Responsibility                                                       |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| `src/app`                                                        | Startup, providers and app lifecycle                                 |
| `src/config`                                                     | Generated public runtime values and conditional service imports      |
| `src/core/api`                                                   | HTTP transport policies, QueryClient and optimistic mutation helpers |
| `src/core/auth`                                                  | Session lifecycle, auth context and adapter contracts                |
| `src/core/storage`                                               | Namespace/TTL/migrations and native credential integration           |
| `src/core/offline`                                               | Explicit, bounded operation queue                                    |
| `src/core/network`                                               | One NetInfo subscription and query online state                      |
| `src/core/permissions`                                           | Config-gated permission checks and requests                          |
| `src/core/notifications`                                         | Optional modular Firebase messaging lifecycle                        |
| `src/core/analytics`, `crashReporting`, `logging`                | Opt-in telemetry and sanitized diagnostics                           |
| `src/core/errors`, `events`, `security`, `localization`          | Errors, events, flags and translations                               |
| `src/components/common/CommonComponents.js`, `forms`, `charts`   | Shared themed UI, native pickers and forms                           |
| `src/designSystem`                                               | Theme context and generated design tokens                            |
| `src/navigation`, `hooks`                                        | Route contracts, stacks, tabs, links and unsaved-change guard        |
| `src/store`                                                      | Small UI state stores                                                |
| `src/services`                                                   | Runtime composition and project-specific adapters                    |
| `src/repositories`                                               | Resource repository construction                                     |
| `src/screens`                                                    | Your own screen components                                           |
| `src/utils`                                                      | Stateless formatting and native utilities                            |
| `scripts/config`, `branding`, `project`, `android`, `validation` | Sync, branding, project cloning, performance and reports             |
| `android`, `ios`                                                 | Full native projects, never replaced with managed builds             |
| `__tests__/core`, `__tests__/ui`                                 | Deterministic policy tests and component interactions                |
| `.maestro`, `.github/workflows`                                  | Device smoke flow and prepared CI jobs                               |

The screens folder starts empty, ready for your components. Related feedback/layout/media primitives share the component module; their exports are listed in the reusable components section. Add `src/features/<feature>/{screens,components,repositories,hooks}` when business modules arrive. Keep business rules out of core.

Forms, pickers, charts, permission helpers, localization, analytics, feature flags, navigation guards, repository factories and utilities are reusable modules for client screens. Import them when a feature needs them; a blank app does not load every module. JWT requests and the configured refresh path are handled in `src/services/runtime.js`; OIDC integrations belong in `src/services/projectAdapters.js`.

Example feature repository:

```js
import { z } from 'zod';
import { api } from '../../services/runtime';
import { createRepository } from '../../repositories/createRepository';
const schema = z.object({ id: z.string(), title: z.string() });
export const resources = createRepository(api, { path: '/resources', schema });
```

The Kotlin namespace and Xcode project target remain stable internal implementation names. Public Android applicationId and iOS bundle ID are independently configurable. This avoids fragile native source relocation during client generation.

<a id="navigation"></a>

## Navigation and your own screens

Create each screen in `src/screens/` as a `.js` file with a descriptive, unique filename (for example `DashboardScreen.js`). Adding screens does not require editing root `index.js` or root `App.js`.

The base starts blank with no demo or login screens. React Navigation native stack and bottom tabs remain installed; `navigation.layout` defaults to `stack`. Headers are hidden by default so your screen owns its layout. No navigator is mounted while the screen registry is empty.

Create your actual `.js` component under `src/screens` (or your feature folder), then register it in **one file**, `src/navigation/screenRegistry.js`:

```js
// created by Lakshit Desai
import MyScreen from '../screens/MyScreen';

export const screens = [
  { name: 'MyScreen', component: MyScreen, path: 'my-screen' },
];
```

The first available entry is the initial screen. Add additional entries for your own pages. Call `navigation.navigate('MyScreen')` from a screen or `navigate('MyScreen')` from navigationService. No duplicate hardcoded route list needs editing. Names and static link paths must be unique. Optional `params: ['id']` declares allowed navigation parameter names; types and business validation remain your feature's responsibility. Optional `options` passes React Navigation screen options, e.g. `{ headerShown: true, title: 'My page' }` or `{ presentation: 'modal' }` for stack screens.

Optional `access` is `public` by default. With auth enabled, `guest` entries appear before login and `authenticated` entries after login. Protected entries stay unavailable while auth is disabled. Supply your own login screen and call `useAuth().login()`; no login UI is supplied by the base. Changing auth state resets the navigation tree. For tab navigation select `navigation.layout: 'tabs'` in central config and run config:sync; your registered screens become the tabs.

The configured custom scheme and HTTPS universal-link hosts are generated into both native projects. Runtime link filtering rejects unknown schemes/hosts/routes, query strings and fragments. Add safe parameter parsing deliberately rather than trusting arbitrary notification payloads.

Notification routing accepts only your registered route names. Deep links are filtered against currently available screens. Deferred notification navigation during an auth transition needs a client-specific policy. Navigation state is not persisted, to avoid restoring private screens across sessions. Native stacks handle standard Android back behavior. `useUnsavedChanges` uses React Navigation's prevent-remove hook with a real discard dialog.

A gesture drawer and optional double-back-to-exit policy are not installed. Add maintained drawer/gesture/animation dependencies only when a project needs that navigation pattern. Application routing remains stack/tab based in the base.

<a id="android-setup"></a>

## Android setup

Use Node 24 LTS, npm from that distribution and JDK 17. This template retains React Native 0.86.3 native versions: Gradle 9.3.1, AGP 8.12.0, Kotlin 2.1.20, NDK 27.1.12297006, build tools 36.0.0, compile/target SDK 36, minimum SDK 24.

Install Android Studio, SDK platform 36, build tools 36.0.0, platform tools, command-line tools, NDK 27.1.12297006 and CMake 3.22.1 from SDK Manager. Accept the licenses. Set JAVA_HOME to the JDK directory and ANDROID_HOME to the SDK directory; add `platform-tools` to PATH. Do not point JAVA_HOME at Oracle's `javapath` shim.

```powershell
$env:JAVA_HOME='C:\Program Files\Java\jdk-17'
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
npm ci
npm run config:sync
npm run doctor
npm run doctor:rn
npm run android:health
npm run android:apk
```

Use `adb devices` to check authorization. For USB development, enable developer options and authorize your computer. Start an emulator via Android Studio Device Manager. Run `adb reverse tcp:8081 tcp:8081` for USB Metro access, then `npm start` and `npm run android`.

On macOS/Linux use `export JAVA_HOME=...`, `export ANDROID_HOME=...` and `chmod +x android/gradlew`. npm helper scripts select the appropriate wrapper automatically. No script wipes emulator/user data. Project build cleanup is `npm run android:clean`.

Official setup: [React Native environment guide](https://reactnative.dev/docs/set-up-your-environment). Native versions are taken from the actual installed template rather than inferred from an outdated setup snippet.

<a id="ios-setup"></a>

## iOS setup

Native iOS compilation requires macOS and Xcode. Windows cannot create a local iOS archive. Copy or clone the project onto a Mac, install Node 24, a maintained Ruby and Bundler, and a current compatible Xcode with iOS simulator runtimes. Deployment target is 15.1. App Store submission additionally needs Apple's current SDK requirements; see [iOS release](#ios-release).

```sh
npm ci
npm run config:sync
bundle install
bundle exec pod install --project-directory=ios
npm run ios:doctor
npm run ios
```

Open `ios/RNEnterpriseBase.xcworkspace`, not the `.xcodeproj`, after CocoaPods installation. Select your development team and a simulator. Configure `ios/.xcode.env` for Node if necessary. `.xcode.env.local` is ignored.

The generated permission list is read by the Podfile. Reinstall pods whenever permissions, Firebase or native dependencies change. Firebase uses static frameworks only when enabled. Keep Pods and the native SDK privacy manifests under review.

The optional GitHub Actions iOS workflow performs an unsigned simulator build on a Mac. Its existence is not evidence that it has run. Signed archives need your Apple team, certificate and provisioning profile. See [official setup](https://reactnative.dev/docs/set-up-your-environment).

<a id="configuration"></a>

## Central configuration, permissions and branding

`config/app.config.json` is the only supported settings source. The strict Zod schema rejects unknown properties, malformed identities, unsupported SDKs, invalid colors and incompatible service combinations. SDK 36 is the supported target/compile pair for this template; update the native toolchain and schema together when adopting a newer platform.

```sh
npm run config:validate
npm run config:preview
npm run config:sync
npm run app:rename -- --name "Client App" --android-id com.client.app --ios-id com.client.app --dry-run --confirm-identity
npm run app:rename -- --name "Client App" --android-id com.client.app --ios-id com.client.app --confirm-identity
npm run app:version -- --version 1.1.0 --code 2 --build 2
```

The internal AppRegistry name stays RNEnterpriseBase; displayName is the user-visible name. Public package/bundle identifiers are synchronized while Kotlin namespace/project target names stay stable. Mark `app.published: true` before your first store release. Once locally tracked as published, identity changes and counter decreases are rejected. This is an accidental-change guard, not tamper-proof security: keep store identities in protected release review as well.

Sync generates app.json, runtime config, theme tokens, Android metadata/labels/permissions/links, iOS versions/Info.plist/entitlements, permission Pod settings, Firebase imports and native initialization. Existing unknown native settings are preserved. Changed managed files are backed up to `.config/backups/<id>/snapshot.json`. All changes are restored on a write failure. A local hash manifest detects manual edits; do not delete it to bypass a warning. Reconcile custom native edits with the generator and commit that deliberate change.

```sh
npm run config:rollback -- --backup .config/backups/<id> --confirm
```

Rollback restores files from that snapshot; if the central JSON was edited before sync, restore its intended previous values too. Backups are local, ignored by Git, and may include public client configuration. Sync does not reinstall packages or provision console resources.

For environments change `environment` and the relevant `environments.<name>` URL, timeout and logLevel. Only the selected environment is bundled. HTTPS is enforced except explicitly enabled development HTTP. Production rejects obvious localhost/staging/test hosts; human review must still verify the real production host. All bundled configuration is public. No `.env` secret is safe inside a mobile app.

For permissions add `{ "name": "camera", "reason": "Scan a document selected by the user." }`, run sync, then reinstall iOS pods. Background location requires foreground location. Use system file/photo pickers wherever possible.

For branding set a square 1024px+ PNG path at `branding.logo`, then run `npm run app:branding -- --dry-run` and `npm run app:branding`. Icon assets have local backups. Custom splash artwork is currently explicitly rejected; use the native launch storyboard and Android splash theme under review. The default native launch screen/system splash remains available.

Universal links require hosted `apple-app-site-association` and `.well-known/assetlinks.json`, correct Apple team IDs and signing fingerprints. JSON flags cannot perform those external actions.

<a id="new-client-project"></a>

## Create a new client project

From the master:

```sh
npm run project:new -- --out ../ClientApp --name "Client App" --android-id com.client.app --ios-id com.client.app --version 1.0.0 --environment development --primary "#315BDE" --secondary "#087F8C" --firebase false --auth false --offline true --notifications false
```

For all other supported values, prepare a full strict client config and pass `--config client.config.json`. The explicit name/IDs override it. `--skip-install` exists for offline generation/tests and clearly labels dependency installation unverified; run npm ci in that project before use.

The generator validates first, refuses an existing/ancestor/inside-master destination, copies source without Git, caches, node_modules, native build outputs, local paths, Firebase files or signing material, resets published protection, generates native/runtime identity and installs from the lockfile. It preserves the original master. Generated clients have independent config, local state and dependencies. Each client keeps one `README.md`; its validation section starts unverified and its file tree is refreshed for that client. The shared setup guide and known limitations remain available.

For Firebase-enabled clients, install selected SDKs and supply client-specific native service files after generation; use Firebase-off initially if credentials are not ready. An incomplete generation retains its destination for inspection and reports failure. It never deletes an existing client to retry.

Then:

```sh
cd ../ClientApp
npm run doctor
npm run project:validate
npm run app:branding -- --dry-run
npm run android:apk
```

Set branding.logo before branding. Add backend repositories and actual feature screens. Add permissions only for enabled capabilities. Configure signing/accounts externally and follow platform checklists. Native build success in the master does not certify a changed client configuration.

<a id="api"></a>

## API integration

Set a real active API URL in central config, then sync. `api` in `src/services/runtime.js` is the shared authenticated client; `publicApi` is used for login/refresh. A missing backend produces NOT_CONFIGURED. No production path returns a mocked success.

```js
import { api } from '../services/runtime';
import { z } from 'zod';
const controller = new AbortController();
const result = await api.get('/resources', {
  params: { page: 1, pageSize: 20 },
  schema: z.array(z.object({ id: z.string() })),
  signal: controller.signal,
});
// controller.abort() on feature cancellation or unmount.
```

GET/POST/PUT/PATCH/DELETE, FormData upload and blob download are supported. Let React Native assign the multipart boundary; do not force Content-Type for FormData. Blob download returns a blob; persist/export it through a reviewed native file adapter appropriate to your feature. Callers can receive upload/download progress.

GET/HEAD/OPTIONS alone are automatically retried on transient transport failures and selected statuses, with bounded exponential backoff and Retry-After support. POST is never automatically retried. An unsafe 401 replay additionally requires `retryAfterRefresh: true` and an application-specific idempotency policy. Do not turn that on for payments blindly.

The client injects a correlation ID and the current token. Refresh is single-flight, has one 401 replay ceiling, and invalidates credentials on failure. A caller can explicitly deduplicate GETs with a unique `dedupeKey`; never reuse a key for different params. Queries with independent AbortSignals are not deduplicated.

Errors normalize HTTP 400/401/403/404/408/409/422/429/500/502/503/504, cancellation, timeout, offline, transport/DNS failures and invalid schemas. RN does not reliably distinguish every DNS versus connectivity error; those share NETWORK. 503 means UNAVAILABLE; map a backend maintenance contract at repository level. 204 maps to null.

Use TanStack Query for server data. `optimisticMutation(queryKey, update, mutationFn)` cancels the query, snapshots, updates, rolls back on error and invalidates on settle. Feature repositories own pagination envelopes and response schemas.

Diagnostics records only metadata (timestamp, method, status, duration, error code and correlation ID). Arbitrary payload logging is deliberately excluded because generic redaction cannot guarantee privacy for healthcare/financial data. Production does not retain the diagnostics ring buffer. Trust and validate your backend's redirect behavior; React Native networking has platform-specific redirect handling.

<a id="authentication"></a>

## Authentication and sessions

Auth is optional and disabled by default. Enabling JWT auth requires a real API URL. Login calls POST `/auth/login`; refresh calls the configured `auth.refreshPath`. Adapt endpoint contracts in a project auth adapter if your server differs.

Both endpoints must return:

```js
({
  accessToken: 'server-issued-value',
  refreshToken: 'server-issued-value',
  expiresAt: 1800000000000,
  user: { id: 'server-user-id' },
  roles: ['member'],
});
```

`expiresAt` is epoch milliseconds, not a JWT claim decoded without verification. The backend verifies credentials/tokens and enforces authorization. UI role checks are convenience guards, not a security boundary. Use `useAuth()` for login/logout/authenticated/user/roles/hasRole. Protect entire stacks at RootNavigator. Check feature role requirements before rendering or registering routes.

The session manager restores from react-native-keychain (Android Keystore/iOS Keychain), validates shape, refreshes expired sessions and shares refresh work between concurrent calls. Generation counters prevent a refresh completing after logout from resurrecting a session. Persistence writes are serialized. The app clears session caches/queue and the biometric vault at logout while preserving documents and general preferences.

`services/projectAdapters.js` is the OIDC integration boundary. Implement native system-browser authorization with PKCE, issuer discovery, state/nonce checks and callback verification; supply login, refresh and optional logout. Never embed a confidential OAuth client secret. A real provider/client registration and native OIDC integration remain external project work; the base does not fake successful authorization.

Firebase email/password auth uses Firebase's documented Identity Toolkit/Secure Token HTTPS endpoints and the same OS credential vault. Enable the provider in Firebase Console. This avoids putting session tokens in plain app preferences or maintaining a second JS token store. Native Firebase Auth's currentUser is not the authority for this REST-based adapter. Custom claims/roles require a verified backend contract.

`biometricVault` provides OS biometric storage/access primitives with device-only accessibility. A project must decide unlock/fallback/re-enrollment policy and gate its UI; universal biometric blocking is not enabled. Foreground return after the configured background timeout logs out an active session. Continuous foreground inactivity tracking is not currently implemented.

<a id="components"></a>

## Reusable components and forms

Import shared primitives from `src/components/common/CommonComponents.js`; import native pickers and form controls from their form modules. All visual primitives read the theme context. Text respects system font scaling. Buttons have 48dp minimum targets, disabled/busy semantics and visible loading feedback. Inputs have labels and error hints. Controls expose checked/selected/progress state.

| Group             | Exports                                                                                                                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foundation        | AppText, AppView, AppButton, AppIcon, AppImage, AppCard, AppDivider, AppSpacer, AppBadge, AppAvatar, AppChip, AppSurface, AppContainer, ScreenWrapper, SafeAreaScreen                                                      |
| Forms             | AppTextInput, PasswordInput, EmailInput, PhoneInput, OTPInput, SearchInput, TextArea, Checkbox, RadioButton, Switch, Dropdown, MultiSelect, DatePicker, TimePicker, DateTimePicker, Slider, FilePicker, ImagePicker        |
| Form architecture | Form, FormField, FormPassword, FormError, FormSection                                                                                                                                                                      |
| Feedback          | Toast, Snackbar, Alert, ConfirmationDialog, ActionSheet, BottomSheet, LoadingOverlay, ActivityLoader, SkeletonLoader, ProgressBar, CircularProgress, EmptyState, ErrorState, NoInternetState, RetryState, MaintenanceState |
| Navigation UI     | Header, BackButton, ScreenTitle, StepIndicator, ModalHeader                                                                                                                                                                |
| Data              | ListItem, SectionHeader, KeyValueRow, SearchableList, PaginatedList, InfiniteScrollList, PullToRefreshWrapper, DataCard, StatisticCard, FilterBar, SortSelector                                                            |
| Media             | ImagePreview, ImageViewer, FileAttachment, DocumentPreview, PDFViewer, UploadProgress, DownloadProgress                                                                                                                    |
| Charts            | BarChart                                                                                                                                                                                                                   |

Aliases share behavior intentionally (Card/Surface, InfiniteScroll/Paginated, etc.). DocumentPreview/PDFViewer require a supplied real native renderer; there is no bundled PDF engine. BottomSheet uses a native slide Modal, not a pan-driven physics sheet. SkeletonLoader is a static low-motion loading block. AppIcon has a small explicit SVG set and throws for unknown names. Native tab UI comes from React Navigation; separate custom TabBar/CustomBottomNavigation exports are not implemented.

Example:

```jsx
<AppButton title="Save" loading={saving} disabled={!dirty} onPress={save} />
<Dropdown label="Status" options={options} value={value} onValueChange={setValue} />
<Form schema={schema} defaultValues={{email:''}} onSubmit={save}>
  <FormField name="email" label="Email" keyboardType="email-address" />
</Form>
```

React Hook Form exposes field errors, dirty state, async validation, submission/loading and reset through the FormProvider context. Zod supports cross-field and async refinements. Normalize only fields whose meaning permits it; never trim/transform passwords silently.

Test the final brand with TalkBack/VoiceOver, increased text size, long translations, keyboard focus and real phones. Automated accessibility prop checks are not a substitute for device accessibility testing. The base has no sample screens; import these reusable controls only where your own screens need them.

<a id="offline-storage"></a>

## Offline storage and synchronization

One NetworkProvider owns the NetInfo subscription and coordinates TanStack Query's online state. Unknown reachability is distinct from offline. Network state is available for your screens; no global offline banner is inserted automatically. Foreground events coordinate query refetching.

Storage responsibilities: preferences are lightweight non-sensitive settings; credentials use OS-backed keychain storage; documents are a separate structured namespace; cache is expiring disposable data; offline is the operation queue namespace. AsyncStorage 3 uses a named native database. The abstraction provides save/read/update/remove/clear, TTL, serialized updates, schema versions, migrations and explicit corruption errors. Invalid JSON is removed and reported, never treated as a valid successful read.

Only queries with both `meta: { public: true, persist: true }` are persisted at background time. Do not attach these flags to patient/customer/account data. Cache expires according to config. There is no automatic business-database schema or encrypted document repository; choose those per client.

The optional queue starts disabled. A registered handler, operation ID, idempotency key and explicit non-sensitive persistence declaration are required:

```js
offlineQueue.register('public-preference', (payload, { idempotencyKey }) =>
  api.put('/preferences/public', payload, {
    headers: { 'Idempotency-Key': idempotencyKey },
  }),
);
await offlineQueue.enqueue({
  id: 'operation-1',
  type: 'public-preference',
  idempotencyKey: 'stable-key-1',
  safeToPersist: true,
  payload: { accent: 'blue' },
});
```

The backend must enforce idempotency. Register handlers before flushing. Operations are bounded, deduplicated and replayed sequentially. The first failure stops the queue; conflicts remain for feature-specific resolution. `list()` exposes pending state/attempts; `flush()` is an explicit retry. No default handler replays sensitive payments/orders. Logout clears queued session work. An already in-flight backend operation cannot be undone by local logout.

<a id="firebase"></a>

## Optional Firebase and notifications

Firebase is disabled by default. No Google configuration or Firebase npm package is needed to build the base. Generated conditional imports keep disabled SDKs out of Metro's dependency graph. Enabling JSON flags never installs packages or provisions a Firebase project.

1. Create/select the client's Firebase project. Register Android using the exact applicationId and iOS using the exact bundleId. Do not reuse another client's files.
2. Download `google-services.json` to `android/app/`. Download `GoogleService-Info.plist` to `ios/RNEnterpriseBase/`. These files are ignored; use secure CI file injection. Their mobile API identifiers are public, but service-account keys are forbidden in the app.
3. Install identical **26.4.0** RN Firebase package versions. At minimum install `@react-native-firebase/app`. Add only selected services: messaging, analytics, crashlytics, remote-config, perf, auth.
4. Enable `firebase.enabled` and selected feature flags, then run `npm run firebase:validate`, `npm run config:preview`, `npm run config:sync`. Identifiers and project IDs must match both files. The engine wires Android plugins, iOS FirebaseCore startup, the plist resource reference and static framework mode.
5. On macOS run `bundle exec pod install --project-directory=ios`. Review native capabilities/signing in Xcode. Test actual service calls on devices before release.

```sh
npm install --save-exact @react-native-firebase/app@26.4.0 @react-native-firebase/messaging@26.4.0
npm run firebase:setup
npm run firebase:validate
```

For Android messaging, the app creates enterprise_default when notifications are enabled; send that channel ID from your backend. POST_NOTIFICATIONS is generated only when messaging is enabled (Android 13+). Request permission after explaining its purpose. Firebase-delivered notifications in the background are handled by the OS; foreground display needs an explicit project UI/local-notification policy. Do not display the same notification twice.

For iOS, enable Push Notifications for the App ID and Xcode target, enable Remote notifications background mode, create or select an APNs authentication key/certificate in Apple Developer, upload it in Firebase Console's Cloud Messaging settings and regenerate provisioning profiles. APNs credentials never belong in the app. Set APS_ENVIRONMENT to development for local development and production for distribution. Validate a physical-device push, token refresh and terminated-app tap.

`registerBackgroundNotifications()` is registered in root `index.js`. `startNotifications({registerDeviceToken,onForeground})` owns foreground/token/tap subscriptions and returns cleanup. `removeNotificationToken(unregisterDeviceToken)` supports backend logout cleanup. Implement backend registration hooks; never log tokens. Payload routing permits only registered route names and bounded duplicate-message memory. Notification permission is a separate user action.

Analytics events are allowlisted; add events only after a privacy review. Crash reports record error codes/names rather than sensitive messages. Remote Config reads only declared flags. Performance wraps named operations. These optional adapters are implemented but have not been exercised against a real Firebase project.

Turning Firebase off removes generated imports/init; uninstall unneeded Firebase packages too, then reinstall pods. Services installed in package.json can still autolink native SDKs even if runtime flags are off. For staging with an applicationId suffix, register separate applications/config files or generate an independent staging client project. The staging script rejects an ambiguous Firebase setup.

Official references: [RN Firebase setup](https://rnfirebase.io/), [messaging usage](https://rnfirebase.io/messaging/usage), [Firebase Auth REST](https://firebase.google.com/docs/reference/rest/auth).

<a id="security"></a>

## Security boundaries

This is a generic foundation, not a healthcare/banking compliance product. Each client needs its own threat model, authorization, retention, consent, audit and regulatory review. Mobile applications can be inspected and reverse engineered.

- Tokens use react-native-keychain, never AsyncStorage/Zustand or generated JSON. iOS uses when-unlocked, device-only accessibility. Android uses the library's OS-backed credential facility. Test device lock, reinstall/restore and biometric enrollment behavior on target devices.
- Preferences, structured documents and the offline queue are **not** encrypted secret stores. Persist only data allowed by your client's data policy. Keychain encryption does not encrypt the whole app database.
- Production Android cleartext is disabled, release is non-debuggable, backup is disabled, native components have explicit export configuration, and only selected app permissions are generated. Audit the merged manifest too: SDKs may contribute permissions.
- iOS ATS arbitrary loads are disabled. Local networking is enabled only for the selected development configuration. Usage descriptions are generated only for configured permissions.
- Production signing requires external environment variables. There is no fallback to the public debug keystore. The debug keystore is development-only. No production key is generated by any tool.
- Logging retains metadata only in development. Authorization, cookies, tokens, passwords, OTP and arbitrary payloads are excluded. Optional telemetry needs consent and per-project privacy declarations.
- API paths are restricted to relative paths so a caller cannot trivially send tokens to an arbitrary host. Backends must validate TLS, redirects, tokens and roles. Client role checks cannot replace server authorization.
- Deep links accept only declared schemes/hosts/routes. Do not send secrets in URLs or notification payloads.

Run `npm run security:audit`. The audit intentionally fails on high-severity dependency findings; CI does not bypass it. Read the current validation report and stored audit output. Do not use `npm audit fix --force` across a React Native upgrade without aligning native files and rerunning all gates.

Signing paths, credentials, `.env*`, service files, local native paths, backups, Pods and build artifacts are ignored. `.gitignore` is not a secret scanner. Review staged files and run your organization's secret scanning before pushing. No repository commit was created during assembly.

Optional certificate pinning, Play Integrity, jailbreak/root signals, screen-capture restrictions, clipboard expiry and WebView policy are not globally enabled. They require operational recovery and accessibility decisions. There is no generic WebView in the sample. Do not add root-blocking or pinning merely to claim security.

Sensitive permissions (background location, contacts, media, Bluetooth) require actual feature justification and Play policy review. Prefer system pickers and foreground-only access. The config reason text is not a substitute for Play declarations or in-app consent.

<a id="android-release"></a>

## Android release

Before building: complete project validation, review audit findings, verify production URL/identity/permissions, set `environment: "production"`, increase versionCode/buildNumber, and run config:sync. Protect published identifiers in your review process.

You must provide an existing upload keystore or explicitly choose to create one outside the template. No script creates/replaces production signing keys.

```powershell
$env:RN_UPLOAD_STORE_FILE='D:\secure\client-upload.jks'
# Set RN_UPLOAD_STORE_PASSWORD, RN_UPLOAD_KEY_ALIAS, RN_UPLOAD_KEY_PASSWORD
# through your secret manager/session; do not paste secrets into committed scripts.
npm run android:aab
npm run android:release:verify
```

Also set RN_UPLOAD_CERT_SHA256 to the expected certificate fingerprint for verification. The release script requires production config; Gradle also refuses release tasks without signing variables. R8 and resource shrinking follow android.shrinkRelease. Default React Native ABI support includes arm64-v8a and x86_64 (64-bit), with 32-bit variants retained by the official template.

Expected AAB location: `android/app/build/outputs/bundle/release/app-release.aab`. Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`. Commands print actual absolute paths, size and SHA-256 only after a file exists; metadata is saved in artifacts. No signed AAB is included unless the validation report says one was built.

`android:release:verify` runs strict JAR signature verification and matches the upload certificate. Supply the appropriate trust chain for a self-signed upload certificate; strict verification may require trust configuration. Do not weaken verification just to get a green result. Independently run official bundletool validate, inspect the merged release manifest, generate device APKs, validate apksigner output and test an internal Play track. JAR verification alone is not complete Play acceptance validation.

Check native 16KB page-size compatibility of all transitive .so libraries using Android's current tooling and real device/emulator tests. Hermes and New Architecture are enabled; that alone does not prove every SDK complies. Measure startup using `node scripts/android/measure-startup.js` after installing the relevant APK. Record device, variant and artifact checksum. Release bundle size, memory, startup and native-library page alignment remain unverified until measured.

Google Play App Signing keeps the distribution app-signing key; your upload key authenticates uploaded bundles. Back up your upload keystore and passwords separately with access control and tested recovery. Never commit either. See [official app signing](https://developer.android.com/studio/publish/app-signing) and [current target API policy](https://developer.android.com/google/play/requirements/target-sdk).

<a id="ios-release"></a>

## iOS release

Use a Mac with an eligible current Xcode and Apple Developer account. At the time of authoring, consult [Apple's upload requirements](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/) and [submission requirements](https://developer.apple.com/app-store/submitting/) before choosing the CI image. Store policy changes independently of this template.

Set production config, correct bundle ID, version/buildNumber and ios.teamId; run config:sync and CocoaPods installation. Open the workspace, review the target's Signing & Capabilities, choose the correct distribution profile and set the Release APS environment to production if push is enabled. Generated entitlements need matching portal capabilities and profiles.

```sh
npm run project:validate
npm run ios:doctor
npm run ios:archive
```

Archive path is `artifacts/RNEnterpriseBase.xcarchive`. This is not an exported/signed IPA promise. Export via Xcode Organizer or an audited exportOptions.plist for your team's distribution method. Do not commit certificates/private keys/profiles. Upload through authorized App Store Connect tooling only after deliberate release approval.

Review Info.plist usage descriptions, native PrivacyInfo.xcprivacy, required-reason API declarations, third-party SDK manifests/signatures and data collection before submission. The template retains React Native's privacy manifest; it cannot determine the privacy disclosures for future client features. Test Keychain accessibility, universal links, background/terminated push and accessibility on devices.

The optional macOS workflow performs simulator validation only. Certificate import, provisioning, IPA export and App Store publishing are external project-specific release setup. Native iOS builds were not run locally on Windows.

<a id="google-play-checklist"></a>

## Google Play checklist

Record evidence and responsible owner for each item before every release.

- Exact published applicationId, versionName and monotonically increasing versionCode.
- Target SDK meets the current [Play policy](https://developer.android.com/google/play/requirements/target-sdk). The supported base targets 36; recheck policy for your release date and device category.
- Signed AAB from production config; upload certificate matches; distribution uses Play App Signing; key recovery is documented.
- Native 64-bit support and current 16KB page-size requirements validated for every SDK; inspect actual artifact/device APKs.
- Merged release manifest checked: no unneeded exported components, cleartext, debug flags, accidental permissions or debug-only SDKs.
- Sensitive permission eligibility and declaration forms completed. App must work sensibly on denial.
- Privacy policy URL and in-app access; Data Safety accurately covers app and SDK collection, sharing, purpose, retention, encryption and deletion.
- If accounts can be created, assess in-app/web account deletion requirements and provide working deletion flows.
- Advertising ID only if genuinely needed; assess ads declaration and SDK-contributed AD_ID permission.
- Store title, descriptions, icon, screenshots, contact details, country availability and content rating completed.
- Provide working reviewer app-access instructions/test accounts without exposing real customer data.
- Required testing tracks, tester eligibility, device coverage and developer-verification requirements completed in Console.
- Test login/logout/refresh, offline, permissions, notifications, accessibility, app links, upgrade/migrations and release startup/crash telemetry.

Data Safety worksheet columns: data category; source (app/SDK); collected/shared; purpose; required/optional; encrypted in transit; retention; deletion method; evidence/owner. Complete it for the actual client, not the generic base. Local validation does not guarantee Play approval.

<a id="app-store-checklist"></a>

## App Store checklist

- Current eligible Xcode/iOS SDK; correct bundle identifier, version/build and distribution signing.
- App Store Connect app record, contracts, tax/banking requirements if applicable, availability and age rating.
- App icons, launch experience, screenshots, metadata, support URL and privacy policy.
- Privacy nutrition labels match actual app/SDK behavior. Review PrivacyInfo.xcprivacy and required-reason APIs.
- Usage descriptions clearly explain camera/photos/microphone/location/etc.; deny permissions and verify fallback UX.
- Push/APNs, background modes, universal links and entitlements match the provisioning profile.
- Account deletion, sign-in requirements and third-party authentication policy assessed for the real app.
- Reviewer credentials/instructions, regulated-industry documentation and any required hardware demonstration provided.
- TestFlight/device testing covers offline, upgrades, session refresh/logout, background/foreground, large text, VoiceOver and crash reporting.
- Human release approval recorded before export/upload/submission. No automation here publishes to App Store.

See [Apple submission guidance](https://developer.apple.com/app-store/submitting/) and [complete review information](https://developer.apple.com/help/app-review/before-submitting-for-review/complete-review/). Store eligibility is external; local code cannot guarantee acceptance.

<a id="ci-cd"></a>

## CI/CD and secrets

`validate.yml` prepares JavaScript validation, high-severity npm audit and an Android debug build. `release-android.yml` is manual, uses the protected production environment, builds a signed AAB and checks its certificate. Neither workflow publishes to a store. `ios.yml` is manual and performs an unsigned simulator build on macOS.

The checked-in environment is development. Before a release run, commit reviewed production configuration, synchronize generated files and update versions. CI runs npm ci; do not edit package-lock.json manually. Generated file consistency is a gate. The current dependency audit may fail the workflow; that failure is intentional and requires remediation/review, not continue-on-error.

GitHub production environment secrets:

| Secret                   | Meaning                                                 |
| ------------------------ | ------------------------------------------------------- |
| UPLOAD_KEYSTORE_BASE64   | Existing client upload keystore bytes encoded as base64 |
| RN_UPLOAD_STORE_PASSWORD | Keystore password                                       |
| RN_UPLOAD_KEY_ALIAS      | Upload-key alias                                        |
| RN_UPLOAD_KEY_PASSWORD   | Upload-key password                                     |
| RN_UPLOAD_CERT_SHA256    | Expected upload certificate fingerprint                 |

Native Firebase service files must be injected separately when Firebase is enabled, before config validation. Do not use service-account JSON as mobile configuration. APNs/Apple signing workflows require additional project-specific secrets and access controls; they are not configured here.

Artifacts have limited retention (14 days validation/debug, 30 days release). Archive release evidence in your organization's approved system. Hosted workflows have not been executed in this local session. For stronger supply-chain control, pin reviewed action commit SHAs and enable protected environments, required reviews, dependency alerts and secret scanning in the destination repository.

<a id="troubleshooting"></a>

## Troubleshooting

| Symptom                           | Next diagnostic action                                                                                               |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Node engine mismatch              | Use Node 24 LTS; reinstall exactly with npm ci                                                                       |
| Java command hangs/wrong version  | Set JAVA_HOME to JDK 17; call its bin/java directly; avoid Oracle javapath                                           |
| SDK not found                     | Set ANDROID_HOME; inspect reports/environment.json; use SDK Manager                                                  |
| No device/unauthorized            | Start emulator or authorize USB; check adb devices; restart adb only when appropriate                                |
| Gradle download/lock permission   | Check network and writable Gradle user cache; do not remove another build's live lock                                |
| Missing NDK/CMake/platform        | Install template-pinned versions; do not change SDK numbers just to bypass resolution                                |
| Gradle native dependency conflict | Inspect first failing task and dependency tree; compare module support matrix and RN version                         |
| Metro cannot resolve module       | Check package.json/lock and imports; npm ci; npm run start:reset                                                     |
| Zod namespace export error        | Keep Babel 7 namespace export transform enabled                                                                      |
| Hermes runtime-only failure       | Reproduce in release/device, inspect symbolicated stack, compare exact RN/Hermes pair; do not disable Hermes blindly |
| Manual config drift error         | Review named file and local snapshot; reconcile generator deliberately; never erase protection to silence it         |
| Firebase ID mismatch              | Re-register exact platform app and download correct files; revalidate both project IDs                               |
| iOS missing permission handler    | Run config:sync then bundle exec pod install on macOS                                                                |
| Signing failure                   | Check external key path/alias/password and upload certificate, never fallback to debug signing                       |
| Bootstrap error screen            | Inspect sanitized dev logs, storage schema/migrations and credential state; retry after fixing cause                 |
| npm audit fails                   | Read full advisory chain; apply compatible patches, test upgrades, keep release gate failed until reviewed           |

Use `npm run doctor`, `npm run doctor:rn`, `npm run config:doctor`, `npm run firebase:doctor`, and `npm run android:health`. Cleanup commands remove project build/Metro caches only. They do not clear app documents, emulator data or developer home directories.

When reporting a failure include OS, Node/JDK/RN versions, command, first error, active environment and sanitized dependency/build output. Do not include tokens, passwords, signing material or customer payloads.

<a id="upgrades"></a>

## Upgrade strategy

Keep the selected React Native version, React, Babel/Metro/Jest presets and native template changes aligned. Do not change only the npm React Native version. Read the official [release schedule](https://reactnative.dev/releases/) and [Upgrade Helper](https://react-native-community.github.io/upgrade-helper/), then review every native diff.

1. Create a reviewable branch/backup of the working client. Record Android/iOS build and device baselines.
2. Check official package peer dependencies, native minimum SDKs and New Architecture support. Query npm metadata rather than assuming the docs version equals the registry version.
3. Update React Native/React/presets and the actual Android Gradle wrapper, AGP, Kotlin, NDK, SDK and iOS Podfile/AppDelegate/project as required by the new template.
4. Update central schema/toolchain constraints and compatibility documentation together. Preserve drift-protection logic; reconcile managed native changes explicitly.
5. Reinstall exact dependencies and pods; run config tests, auth concurrency tests, storage migrations, UI checks, lint, format, audit, production Metro bundle, debug native build and signed release validation when credentials exist.
6. Test fresh install and upgrade on devices, including permissions, links, notifications, biometric vault, offline transitions and rollback/recovery. Measure startup, bundle size and memory on comparable devices.

Do not force audit fixes across native major/minor boundaries without this process. Upstream native deprecation warnings should be tracked and resolved through maintained compatible releases, not compiler-warning suppression. Keep a validation report with unexecuted checks clearly marked.

<a id="dependency-compatibility"></a>

## Dependency compatibility record

Verified against npm peer metadata and the actual official Community CLI template during implementation on 2026-10-15. The registry reported React Native latest 0.88.0. This foundation deliberately uses the compatible 0.86.3 template as a pinned baseline; recheck its support window before new commercial releases.

| Layer                      | Selected baseline / evidence                                                                                             |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| React Native / React       | 0.86.3 / 19.2.3; matches RN peer requirement                                                                             |
| Node                       | Host 24.11.0; project supports 22.13+ and 24.3+ LTS families                                                             |
| Community CLI              | 20.2.0; current checked CLI, patched from template 20.1.0                                                                |
| Gradle / AGP               | 9.3.1 / 8.12.0; actual template and Gradle plugin catalog                                                                |
| Kotlin / JDK               | 2.1.20 / 17; template and official setup recommendation                                                                  |
| Android SDK / NDK          | min24, compile36, target36, build-tools36.0.0 / 27.1.12297006                                                            |
| iOS                        | deployment15.1; macOS/Xcode/CocoaPods validation outstanding                                                             |
| Navigation                 | native7.5.1, native-stack7.21.0, tabs7.21.0; compatible peer ranges                                                      |
| Screens / safe area        | 4.30.0 / 5.10.1; Screens Fabric README requires RN0.84+                                                                  |
| Storage / credentials      | AsyncStorage3.1.1, keychain10.0.0; APIs inspected locally                                                                |
| Connectivity / permissions | NetInfo12.0.1 / permissions5.6.2; native autolinking/build checks required                                               |
| Server/UI state            | TanStack Query5.104.3 / Zustand5.0.15                                                                                    |
| Forms                      | React Hook Form7.90.0, resolvers5.9.1, Zod4.6.7; Babel namespace transform needed                                        |
| Optional Firebase          | matching26.4.0 packages required; not installed or service-tested in default base                                        |
| Tooling                    | ESLint10 with compatible hooks rules; Prettier3; Jest30 runner with RN0.86 preset; RNTL13.3.3 matches React19.2 renderer |

`package-lock.json` is the exact resolved authority. `node scripts/validation/inventory.js` writes the dependency declarations and commands to `reports/inventory.json` and refreshes this guide's file tree. Peer metadata does not prove native runtime behavior; see [Validation status](#validation-status) for executed evidence. Transitive dependency advisories remain a separate release gate.

Sources: [React Native setup](https://reactnative.dev/docs/set-up-your-environment), [React Navigation setup](https://reactnavigation.org/docs/getting-started/), [RN Firebase](https://rnfirebase.io/), [Keychain](https://oblador.github.io/react-native-keychain/docs/), [Google Play API policy](https://developer.android.com/google/play/requirements/target-sdk), [Apple upload requirements](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/).

<a id="known-limitations"></a>

## Known limitations

**NOT IMPLEMENTED:** gesture DrawerNavigator, separate custom TabBar/CustomBottomNavigation, optional double-back-exit policy, persisted navigation restoration, automatic per-route role/permission policies, a complete native OIDC provider, custom splash-artwork automation, a bundled PDF renderer, disk image-cache policy, animation toolkit, universal encrypted business database, foreground inactivity timer, orientation adapter, Play Integrity/root-risk/pinning implementations, and automated signed iOS export/store publishing. Some are intentional client-specific extensions; they are not represented as complete generic implementations.

Logo branding generates real launcher/adaptive/iOS icon assets and is fixture-tested; a client logo is still required. Native system splash/launch storyboard exists, while custom splash artwork is explicitly rejected by the branding command. Schema/runtime tokens cover supported theme settings; not every widget spacing/style constant is configurable.

Firebase Messaging exposes reusable handlers and backend hooks for client screens; actual channel/push delivery, retries across process death and authenticated deferred notification navigation still need project-specific/device validation. The duplicate-message cache is bounded in memory, not a durable cross-process inbox. Generic HTTP transport cannot reliably distinguish every native DNS/connectivity failure.

<a id="validation-status"></a>

## Validation status

<!-- validation-status:start -->

Validation baseline: **2026-10-16**, Windows, React Native **0.86.3** / React **19.2.3**, Community CLI **20.2.0**, Node **24.11.0**, JDK **17**, Android SDK **36**, Hermes and the New Architecture.

| Check                                          | Result                                                       | Scope                                                                                                                                                                              |
| ---------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit and integration tests                     | **82 passed, 10 suites**                                     | API/errors/retries, auth/session races, storage/migrations, offline queue, route/link rules, configuration, generators, components, attribution and application startup/navigation |
| First-screen workflow                          | **IMPLEMENTED AND VERIFIED in tests**                        | Actual root App, bootstrap, providers and React Navigation open a registered screen, navigate to details and return; native storage/connectivity use test adapters                 |
| Code quality                                   | **PASSED**                                                   | ESLint, Prettier, valid source imports, unique JavaScript filenames, one Markdown guide and source attribution                                                                     |
| Central configuration                          | **PASSED**                                                   | Schema, repeated sync, native/runtime values, fixture rename/version/permissions/Firebase cases, drift protection and rollback                                                     |
| Android native build                           | **PASSED: arm64 debug APK**                                  | Compiled on Windows with Firebase disabled; this does not certify every ABI or a signed release                                                                                    |
| Android JavaScript bundle                      | **PASSED**                                                   | Production-mode Metro bundle and syntax validation                                                                                                                                 |
| Source security scan                           | **PASSED in stated scope**                                   | Private-key/service-account patterns and debug-release signing policy; not a complete penetration test                                                                             |
| Package declarations                           | **PASSED against installed dependencies**                    | Root requirements match the lockfile and installed package versions; source checkout excludes node_modules                                                                         |
| iOS native build                               | **NOT VERIFIED**                                             | Requires macOS/Xcode; native project/configuration are supplied                                                                                                                    |
| Physical device/emulator launch                | **NOT VERIFIED**                                             | No live device launch was completed during baseline validation                                                                                                                     |
| Clean installation in a separate copy          | **NOT VERIFIED**                                             | Successful baseline checks used the existing installation; run npm ci after cloning                                                                                                |
| Signed production AAB/IPA and store submission | **REQUIRES EXTERNAL CONFIGURATION**                          | Production signing, accounts/provisioning and real-device/store-track validation                                                                                                   |
| Live backend/Firebase services                 | **REQUIRES EXTERNAL CONFIGURATION**                          | Supply client endpoints, service files, SDKs, APNs and backend contracts; default Firebase/auth are disabled                                                                       |
| Dependency audit release gate                  | **OPEN: saved audit has 46 findings (28 high, 18 moderate)** | Re-run npm run security:audit and remediate/review before a commercial release; the CI audit gate remains enabled                                                                  |

The base starts blank. All application components use `.js`. Root `index.js` registers root `App.js`; add client screens through `src/navigation/screenRegistry.js`. `SafeAreaScreen` respects the top safe area by default and supports an explicit edges override. Client generation keeps one guide, removes the master's validation claims and excludes local/build caches.

This is a reusable development foundation with the [known limitations](#known-limitations) and external release work documented above. It is not a certification of production or store readiness.

Local logs, checksums, APKs/bundles and configuration backups are generated output, ignored by Git and removed during repository cleanup. Historical results are recorded in this table; binary artifacts and local evidence files are not part of the source repository. Reproduce and record verification for each client:

```sh
npm ci
npm run config:sync
npm run project:validate
npm run security:scan
npm run security:audit
npm run bundle:android
npm run android:apk -- --architectures arm64-v8a
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk` and needs Metro for application JavaScript. Start `npm start` and `npm run android` with an authorized device/emulator to test your screen. The optional Maestro flow and hosted CI workflows remain unexecuted in the local validation session. iOS builds require a Mac. Never mark an unexecuted check as passed.

<!-- validation-status:end -->

<a id="complete-file-tree"></a>

## Complete file tree

Run `node scripts/validation/inventory.js` to refresh this section and `reports/inventory.json`. It updates this README and does not create another Markdown file. Dependencies, native build outputs, local backups and reports are excluded from the source listing. Keep the section markers used by the inventory and client generators.

<!-- project-file-tree:start -->

```text
.bundle/
.bundle/config
.gitattributes
.github/
.github/workflows/
.github/workflows/ios.yml
.github/workflows/release-android.yml
.github/workflows/validate.yml
.gitignore
.maestro/
.maestro/smoke.yaml
.prettierignore
.prettierrc.js
.watchmanconfig
android/
android/app/
android/app/build.gradle
android/app/debug.keystore
android/app/proguard-rules.pro
android/app/src/
android/app/src/main/
android/app/src/main/AndroidManifest.xml
android/app/src/main/java/
android/app/src/main/java/com/
android/app/src/main/java/com/rnenterprisebase/
android/app/src/main/java/com/rnenterprisebase/MainActivity.kt
android/app/src/main/java/com/rnenterprisebase/MainApplication.kt
android/app/src/main/res/
android/app/src/main/res/drawable/
android/app/src/main/res/drawable/rn_edit_text_material.xml
android/app/src/main/res/mipmap-hdpi/
android/app/src/main/res/mipmap-hdpi/ic_launcher.png
android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-mdpi/
android/app/src/main/res/mipmap-mdpi/ic_launcher.png
android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-xhdpi/
android/app/src/main/res/mipmap-xhdpi/ic_launcher.png
android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-xxhdpi/
android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png
android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-xxxhdpi/
android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png
android/app/src/main/res/values/
android/app/src/main/res/values/strings.xml
android/app/src/main/res/values/styles.xml
android/app/src/main/res/xml/
android/app/src/main/res/xml/data_extraction_rules.xml
android/build.gradle
android/enterprise.generated.gradle
android/gradle/
android/gradle/wrapper/
android/gradle/wrapper/gradle-wrapper.jar
android/gradle/wrapper/gradle-wrapper.properties
android/gradle.properties
android/gradlew
android/gradlew.bat
android/settings.gradle
App.js
app.json
babel.config.js
config/
config/app.config.json
eslint.config.js
firebase.json
Gemfile
index.js
ios/
ios/.xcode.env
ios/enterprise.generated.json
ios/Podfile
ios/RNEnterpriseBase/
ios/RNEnterpriseBase/AppDelegate.swift
ios/RNEnterpriseBase/Enterprise.entitlements
ios/RNEnterpriseBase/Images.xcassets/
ios/RNEnterpriseBase/Images.xcassets/AppIcon.appiconset/
ios/RNEnterpriseBase/Images.xcassets/AppIcon.appiconset/Contents.json
ios/RNEnterpriseBase/Images.xcassets/Contents.json
ios/RNEnterpriseBase/Info.plist
ios/RNEnterpriseBase/LaunchScreen.storyboard
ios/RNEnterpriseBase/PrivacyInfo.xcprivacy
ios/RNEnterpriseBase.xcodeproj/
ios/RNEnterpriseBase.xcodeproj/project.pbxproj
ios/RNEnterpriseBase.xcodeproj/xcshareddata/
ios/RNEnterpriseBase.xcodeproj/xcshareddata/xcschemes/
ios/RNEnterpriseBase.xcodeproj/xcshareddata/xcschemes/RNEnterpriseBase.xcscheme
jest.config.js
metro.config.js
package-lock.json
package.json
README.md
scripts/
scripts/android/
scripts/android/measure-startup.js
scripts/branding/
scripts/branding/generateBranding.js
scripts/cli.js
scripts/config/
scripts/config/schema.js
scripts/config/sync.js
scripts/lib/
scripts/lib/attribution.js
scripts/lib/documentation.js
scripts/project/
scripts/project/new.js
scripts/validation/
scripts/validation/inventory.js
scripts/validation/security.js
src/
src/app/
src/app/AppBootstrap.js
src/app/AppLifecycle.js
src/app/AppProviders.js
src/components/
src/components/charts/
src/components/charts/BarChart.js
src/components/common/
src/components/common/CommonComponents.js
src/components/forms/
src/components/forms/Form.js
src/components/forms/NativePickers.js
src/config/
src/config/firebase.selected.js
src/config/runtimeConfig.js
src/core/
src/core/analytics/
src/core/analytics/analyticsService.js
src/core/api/
src/core/api/createApiClient.js
src/core/api/queryClient.js
src/core/auth/
src/core/auth/AuthProvider.js
src/core/auth/createSession.js
src/core/auth/firebaseRestAdapter.js
src/core/crashReporting/
src/core/crashReporting/crashReportingService.js
src/core/errors/
src/core/errors/AppError.js
src/core/errors/ErrorBoundary.js
src/core/errors/globalHandler.js
src/core/events/
src/core/events/eventBus.js
src/core/localization/
src/core/localization/localizationService.js
src/core/logging/
src/core/logging/logger.js
src/core/network/
src/core/network/NetworkProvider.js
src/core/notifications/
src/core/notifications/firebase.js
src/core/offline/
src/core/offline/createQueue.js
src/core/permissions/
src/core/permissions/permissionManager.js
src/core/security/
src/core/security/features.js
src/core/storage/
src/core/storage/createStorage.js
src/core/storage/nativeStorage.js
src/designSystem/
src/designSystem/ThemeProvider.js
src/designSystem/tokens/
src/designSystem/tokens/themeTokens.js
src/hooks/
src/hooks/useUnsavedChanges.js
src/navigation/
src/navigation/navigationService.js
src/navigation/RootNavigator.js
src/navigation/routes.js
src/navigation/screenRegistry.js
src/repositories/
src/repositories/createRepository.js
src/screens/
src/screens/.gitkeep
src/services/
src/services/projectAdapters.js
src/services/runtime.js
src/store/
src/store/stores.js
src/utils/
src/utils/commonUtils.js
src/utils/native.js
__tests__/
__tests__/core/
__tests__/core/api.test.js
__tests__/core/attribution.test.js
__tests__/core/config.test.js
__tests__/core/generatorBranding.test.js
__tests__/core/routes.test.js
__tests__/core/session.test.js
__tests__/core/storageQueue.test.js
__tests__/setup.js
__tests__/ui/
__tests__/ui/applicationFlow.test.js
__tests__/ui/components.test.js
__tests__/ui/rootNavigator.test.js
```

<!-- project-file-tree:end -->
