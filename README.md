<!-- created by Lakshit Desai -->

# Xtensoft — Complete Guide

The November 28 Plan a post update follows the current deployed Calendar form (`calendar.js` / `calendar-markup.js`). It adds editable SKU, product category/type, fabric/colour, detail level, creative direction, preferred background, model look/hair/pose and age range. Photo analysis reads `facts` and fills these fields; user corrections are included in the versioned multipart `/calendar/slots/with-photo` request. Model suggestions come from `/studio/options` with the same `men`/`women` segment selection as the web form; submitted optional suggestions retain their labels. The web's controlled category/gender/framing/detail/age choices remain available, and returned product categories are used when supplied. Age detail determines the `child`/`adult` group, while scene detail accompanies the canonical scene. Scheduling checks the 72-hour lead time, keeps idempotency on retry, resets photo confirmations on replacement and shows the API's `plan_included` message rather than assuming a wallet charge. No live post was scheduled during implementation.

The November 28 Wallet update follows the deployed [Wallet page](http://200.141.8.36:8001/static/js/pages/wallet.js) and [subscription view](http://200.141.8.36:8001/static/js/core/subscription-view.js). Plan and usage load from `/billing/subscription`, replacing the failing `/team/billing` dependency. It renders `subscription.plan`, status, `period_start`/`period_end`, `usage.credits.balance/plan/pack`, monthly post/carousel/reel quotas, team `usage.seats`, and returned plan banners. Missing usage stays unknown; explicit null limits display unlimited usage. Transactions and orders use server filters, page sizes 10/25/50 and returned pagination totals. Orders include their plan snapshot, amount, credits, status and India-time date. Owners can open the web Recharge page; members can confirm a notify-owner request. No screenshots' balances, quotas or account-specific history are copied into the app.

Dashboard and Library display existing API videos, including files attached to failed runs. Missing playback URLs are resolved through run details regardless of the summary status. These cards only fetch and play existing media; they do not start video generation.

The November 27 screenshot follow-up fixes shared outlined/disabled button labels and expands Calendar slot details into an editable garment form: SKU, name, fabric, colour, model direction, price, MOQ, detail level, rate slabs and caption/consent flags. A replacement photo uses the existing versioned multipart endpoint; metadata-only changes use PATCH on the selected slot. The form reloads the slot after saving and reports a mismatch instead of claiming success when a field was not retained. Field aliases and existing rate-row keys are preserved from the returned slot; new price/MOQ/rate fields still require validation against the deployed schema.

Calendar dropdowns read matching fields from the authenticated taxonomy response or options included in the slot/photo-analysis response. Fields absent from those responses retain only documented enum choices and the current saved value; a complete Calendar-options response is still needed to supply additional enum values. Studio taxonomy/relations and other existing resource dropdowns continue to use their APIs. Filter/page-size and contract enum choices remain local UI values.

Video mapping accepts structured/signed URLs and video lists. Dashboard and Library resolve missing playback URLs through live run details, show failure information for records with no generated file and keep playback inside the app. Retry refreshes the run/review response to obtain a renewed URL. Signed query strings are used unchanged rather than adding cache/download parameters. Device decoding and the deployed video response fields still require authenticated verification; a failure status alone does not determine whether an existing video file can be played.

The November 27 client update follows [Mobile App Integration Changes](config/contracts/mobile-client-changes.md). Account → Company Profile supports the Step 1 business fields and required English/Hindi/Hinglish/Gujarati content language, prefilled from the server. Dashboard offers a Step 1 setup link when requested by the profile response. Saving sends the four documented Step 1 fields; later onboarding steps are not implemented by this update. Product Studio shows held/charged/returned credit status and opens a live job failure screen with reason, attempts, completion time and expandable technical details. Calendar fetches active festivals in cached month ranges, shows up to two names per day and opens all names and notes in a bottom sheet.

Video form updates include a 15s/30s duration choice, a required 500-character theme description, one reference image and gender/model count/relation. The garment section and image-only controls are hidden in video mode; image generation controls and payload remain unchanged. Video requests through the existing asynchronous `/product-studio/jobs` adapter now include `photoshoot.video.duration_seconds`, use `theme_custom` exclusively and omit removed garment/appearance fields. The new guide also illustrates a direct `/product-studio/generate` body with uploaded URL references, but supplies neither the native upload-to-URL contract nor its response shape. Migration to that direct route is pending those details; the existing job/scenario flow is retained. No live 15s/30s video has been generated or charged as part of this update. Thirty-second credit cost is left to the provider rather than inferred from the fifteen-second price.

The November 17 design update implements the supplied XTENSOFT.zip screens. The bottom navigation is **Dashboard, Calendar, Studio, Review, Account**. Calendar opens Plan a post, Plan this month and Calendar post details; Review opens post details, copy editing and approval actions. Account includes Instagram, Content Library and Wallet. Wallet is also available from the header credit balance. The visible app brand remains Sneezeit.

The November 19 API update follows the supplied Calendar, Review and Integrations guides and the authoritative Postman folder `24 Mobile App - Calendar, Review and Integrations`. Its credential-free contract snapshot is [config/contracts/mobile-api.postman_collection.json](config/contracts/mobile-api.postman_collection.json). Single-post creation uses atomic multipart upload, explicit India-time offsets, three square carousel slides or a 16-second portrait Reel. Calendar uses backend quota and availability, versioned edits and lifecycle status queries. Smart Plan renders all server preview rows, including blocked/unavailable messages, and applies the same confirmed payload. Review uses current revision IDs, refreshes after copy/image edits and restricts decisions to approvers. Instagram uses the returned OAuth URL, refreshes on browser return, supports pending Page selection and requires confirmation before account replacement or disconnect. Requests preserve idempotency keys for retries of the same create, duplicate, decision or Smart Plan action; conflicts refresh server data and display its message.

Product Studio sources load through the Smart Plan image endpoint. The November 30 picker fix reads the returned `thumbnail`, keeps every source card visible, supports `has_more` and pagination metadata, and carries the chosen photo/title into the monthly plan. The deployed web Calendar confirms the direct `{ source: "studio", studio_run_id, format }` contract; Studio selections now use the original run reference for preview/apply instead of downloading and re-uploading a thumbnail. Photos without a preview can still be selected when the run reference exists; records without a run reference are disabled. Adding a photo resets the image confirmations. Protected same-origin previews use workspace authentication, and external hosts do not receive the access token. No live schedule was created during verification.

The November 30 calendar view update preserves the original gradient banner, Calendar/Review tabs, Plan this month and Plan a post buttons, period navigation, Week/Month selector, Search, Status and Rows per page controls. **Plan this month** opens the new month grid; **Week** opens the seven-day strip. Selecting a date keeps the current view and shows that day's time-ordered posts underneath, with status dots, festival details, post navigation and a New post action prefilled for the selected date. Festivals are enabled by default and can be toggled independently of post-status filters. The status chips below the original controls follow the web groups, including photo-less reservations, auto-approved schedules and generation/publishing failures, and stay synchronized with the Status dropdown. Clear all restores All posts and Festivals. Slot data and festival notes come from the existing authenticated APIs. The bulk upload/Studio photo planning form remains accessible as **Plan multiple posts**.

This Xtensoft app includes the screens below, using the supplied sign-in, dashboard, Wallet and Product Studio SVG references and available Figma design context. Original artwork is bundled in `src/assets/`; Plus Jakarta Sans and Inter fonts are registered for Android and iOS. Rebuild the native app after pulling these changes to include the fonts. The sign-in banner retains its two orbiting dots, with background/reduced-motion handling. Font licenses are in `src/assets/fonts/`.

The supplied `AppIcons (2).zip` now provides the Xtensoft launcher icon, sign-in/header logo and native launch-screen artwork. Brand sources live in `src/assets/branding/`: `xtensoft-app-icon.png` is the original 1024px master, `xtensoft-logo.png` is its 256px in-app version, `xtensoft-adaptive-foreground.png` preserves the supplied Android padding/transparency, and `xtensoft-play-store-icon.png` is the supplied 512px store export. Android uses standard `ic_launcher`, `ic_launcher_round` and `ic_launcher_foreground` resource names; iOS icon filenames state their device, point size and scale. Rebuild the native app to see launcher/splash changes.

All UI assets have descriptive kebab-case names. Look in `src/assets/icons/` for icons such as `header-notifications.svg`, `nav-dashboard-active.svg` and `settings-password.svg`; `src/assets/images/` contains photos such as `library-women-kurti.jpg`; `src/assets/illustrations/sign-in-orbit-rings.svg` contains the sign-in decoration. `src/designSystem/workspaceAssets.js` is the searchable catalog, used as `<DesignAsset id="header-notifications" />`. Original SVG contents, colors and root dimensions are preserved. Selected navigation icons use the `-active` suffix.

| Route                     | Figma screen title                   | Source                                         |
| ------------------------- | ------------------------------------ | ---------------------------------------------- |
| `SignIn`                  | Sign In — Xtensoft AI Studio         | `src/screens/SignInScreen.js`                  |
| `Dashboard`               | Dashboard — Redesigned               | `src/screens/DashboardScreen.js`               |
| `Wallet`                  | Wallet — Redesigned                  | `src/screens/WalletScreen.js`                  |
| `ProductStudio`           | Product Studio — Redesigned          | `src/screens/ProductStudioScreen.js`           |
| `ContentLibrary`          | Content Library — Redesigned         | `src/screens/ContentLibraryScreen.js`          |
| `ReviewOutput`            | Review Output                        | `src/screens/ReviewOutputScreen.js`            |
| `Account`                 | Account — Aurora AI                  | `src/screens/AccountScreen.js`                 |
| `ProfileSecurityProfile`  | Profile & Security — Profile         | `src/screens/ProfileSecurityProfileScreen.js`  |
| `BrandKitConfiguration`   | Brand Kit Configuration — Redesigned | `src/screens/BrandKitConfigurationScreen.js`   |
| `ProfileSecurityPassword` | Profile & Security — Password        | `src/screens/ProfileSecurityPasswordScreen.js` |
| `ProfileSecuritySessions` | Profile & Security — Sessions        | `src/screens/ProfileSecuritySessionsScreen.js` |
| `Notification`            | Notification                         | `src/screens/NotificationScreen.js`            |
| `Calendar`                | Calendar — Xtensoft AI Studio        | `src/screens/CalendarScreen.js`                |
| `CalendarPost`            | Calendar post details                | `src/screens/CalendarPostScreen.js`            |
| `PlanPost`                | Plan a post — Xtensoft AI Studio     | `src/screens/PlanPostScreen.js`                |
| `PlanMonth`               | Plan this month — Xtensoft AI Studio | `src/screens/PlanMonthScreen.js`               |
| `ReviewApproval`          | Review and approval                  | `src/screens/ReviewApprovalScreen.js`          |
| `SlotReview`              | Review post details                  | `src/screens/SlotReviewScreen.js`              |
| `Instagram`               | Instagram — Xtensoft AI Studio       | `src/screens/InstagramScreen.js`               |

The app opens on **Sign In**, matching the supplied SVG, including its typography, navy banner, original artwork and credential card. The active configuration enables JWT authentication against the supplied Xtensoft API at `http://200.141.8.36:8001/api`. Workspace routes require a session. Dashboard, Content Library, Wallet, Notifications, Brand Kit, Account Info, Password and Security use API responses with loading, error, retry and empty states. Reference fixtures are used only when API integration is explicitly disabled for local UI previews. HTTP and HTTPS backends are supported in release builds as well as debug builds. A production profile is not required to build a release.

Wallet and the shared header read the same authenticated balance; transaction history comes from the server. Recharge and setup continue to direct users to their Provider Admin. Product Studio loads taxonomy options and credit costs, uploads selected reference images as base64 data URLs, confirms generation, submits an idempotent photoshoot job and polls its status. The currently deployed server has no `/studio/options` endpoint, so the client falls back to the individual taxonomy endpoints. Category and segment selections send their keys; the remaining taxonomy fields send the labels expected by the server. Library sends search, type, status, date range and pagination parameters to the server. Its custom date picker supports inclusive ranges, cancellation and calendar presets. Library, Studio and Brand Kit animation controls share the themed dropdown; workspace confirmations use the shared themed alert host.

Product video uses the same Product Studio screen. Switching image/video preserves separate drafts and references. Video references must be JPG, PNG or WEBP, larger than 50 KB and smaller than 5 MB. Groups of two or more models require a relation. Themes are free text in video mode and do not call `/themes`. Saved Brand Kit outro duration is reflected in the preview. The existing asynchronous adapter first requests a scenario from `/studio/plan-video`, allows prompt editing, then sends `approved_video_plan` with an idempotent `/product-studio/jobs` request. Form/reference changes invalidate the previous review. See the November 27 integration note above for the pending direct-generation contract and live verification limits.

After the server accepts a photoshoot, Studio opens Content Library. The pending photoshoot card appears above Search and status updates automatically every three seconds. A shared monitor follows the job across screens; the Studio summary and Generate button no longer show generation spinners. Failed status requests retry every ten seconds; polling has no five-minute cutoff and refreshes when the app regains focus or reconnects. Creation controls remain locked until the job reaches a terminal state. Successful completion clears both mode drafts, reference photos and reviewed video prompts, while Content Library keeps the result link and preview. Failed/cancelled jobs and failed submissions preserve inputs for correction or an explicit retry. Plan a post and successful monthly scheduling also clear their creation drafts. Saved account, company and Brand Kit settings remain visible after saving; password fields clear after a successful change. Calendar generation and publishing show progress loaders.

The public demo credentials **`demo@xtensoft.com` / `Demo@123`** apply only to development UI previews with authentication disabled. They are disabled in the active API configuration and are not backend credentials. Sign in with an existing backend account. The supplied Postman sample account returned `email_not_found`; authenticated live verification still needs a working test account. No live generation, payment, password or account mutation has been performed during implementation.

Sign-in normalizes the server's `access_token`, `expires_in` and user fields. Refresh uses the server-managed native refresh cookie when no refresh token is returned; it does not create a placeholder token. Account Settings remains one page with Account Info, Password and Security sections. Switching sections hides inactive content, preserves drafts and keeps the surrounding frame in place. Account Info updates first and last name through `/auth/profile`; email remains read-only. Password changes replace the session from the server response. Security lists actual sessions and supports revocation. The three existing account deep links select the corresponding section of this shared page.

Profile pictures now use a shared `UserAvatar` instead of the bundled static portrait. Account Info provides a camera menu with Upload photo, Choose avatar and Use initials. The avatar picker includes Atlas, Nova, Sage, Luna, Rio and Sol. Uploads use the native photo library, resize to at most 512×512 and persist base64 image data, so temporary picker file paths are not retained. JPG, PNG and WEBP photos up to 5 MB are accepted. The header, Account card and Account Settings identity update together. Initials follow the current saved name; changing an avatar preserves form drafts. Avatar preferences are scoped to the backend, tenant and user and persist on this device. This matches the supplied website's local avatar behavior; the existing backend profile endpoint accepts names, without a photo upload field. Cancelling an upload or failing to save leaves the previous choice intact.

Backend images share `mediaSource` and `BackendImage`: `/api/...` paths are resolved from the server origin before reaching React Native's URL implementation, preventing duplicated `/api/api/` paths. The content mapper reads the server's `images[]` field. Same-origin image requests include the current access token; external image hosts do not receive it. Signed query parameters are preserved. Library, Dashboard, Brand Kit and full-screen previews show a loading indicator and a retry state on failure. A retry checks token expiry for protected images. Local uploads and base64 previews remain supported. Device image decoding and authenticated server image responses still require verification with a working account on the running app.

`src/services/xtensoftEndpoints.js` contains 223 named request definitions from the supplied Postman collection without example credentials. `xtensoftApi.request` expands and encodes path identifiers. This catalog includes endpoints beyond the currently deployed server; inclusion does not mean every endpoint or corresponding UI flow has been verified live.

Dashboard, Calendar, Studio, Review and Account use one persistent bottom-tab navigator with the supplied custom tab bar in that order. A shared WorkspaceFrame owns the header and bottom bar outside the page navigator. Detail pages update the middle content while the header and bottom bar stay mounted, with no full-page slide animation. Every workspace screen shows the same five equal-width tabs, safe-area spacing and normalized icons. Plan a post and Plan this month select Calendar; post approval details select Review; Instagram, Wallet, Library, account settings and Brand Kit select Account. Notifications retain their source tab. Wallet and Library keep their original deep-link paths and remain accessible through Account; the header credit balance also opens Wallet. Visible Back controls and detail-link parent history return to the workspace. Account settings preserve section drafts, and the five main tabs retain their mounted state. Signing out returns to Sign In, which has no bottom bar. Full-screen image previews retain their own Close control.

The native app name, AppRegistry module, Android project and iOS target/scheme are **Xtensoft**, version **1.0.1**. Android application ID and namespace and the iOS bundle ID are **com.technodha.xtensoft**. Kotlin sources live under `android/app/src/main/java/com/technodha/xtensoft/`; iOS sources and project live under `ios/Xtensoft/` and `ios/Xtensoft.xcodeproj/`. Deep links use `xtensoft://`. The npm package name is `xtensoft`. This is a new install identity relative to previous development builds; their local sessions/preferences are not transferred. Rebuild the native app after pulling these changes.

All screens using `SafeAreaScreen` and `AppTextInput` share keyboard avoidance and focused-field scrolling. iOS uses one padding strategy, Android uses the resized viewport, and the focused input is measured against the keyboard and screen bounds. Bottom navigation hides while typing, input refs and form callbacks remain supported, and Next moves between password fields. Device keyboard/visual verification was not run; the device-access request was declined. The guide below describes the reusable foundation.

Reusable React Native **Community CLI** foundation with JavaScript application source (`.js`, including components containing JSX syntax), Android and iOS native projects, Hermes and the New Architecture. Xtensoft registers its sign-in and workspace screens through the screen registry. Root `index.js` registers root `App.js`.

This is the project's single documentation file. Use the contents to jump to setup, code examples, configuration, releases and current validation evidence. The foundation still has open production release checks; see [Validation status](#validation-status).

Source files begin with `created by Lakshit Desai` in the file format's comment syntax. Configuration/branding generators and new client projects preserve it. JSON and binary assets cannot contain comments. Required XML/interpreter/Xcode declarations retain their first position. Native files keep their native formats.

Review Output now opens from Library and Dashboard assets inside the shared workspace frame. It shows the server's product name, generation type, status, revision, timestamp, aspect ratio, image gallery, optional post data and regeneration feedback. Processing and failed outputs can also be reviewed. Regeneration validates feedback and carousel slide selection, displays the actual credit cost, asks for confirmation and submits the deployed `/runs/{run_id}/approval` contract. The page polls processing runs, keeps prior media and feedback after failures and preserves Library filters on Back. Open provides an explicit full-image preview; videos play inline inside the app, including when Open is pressed. Download offers original files and the server's image/video upscaling tiers; paid upscaling requires confirmation and disables automatic mutation retries. Download streams the file into app-private temporary storage with workspace authentication and then opens the native Save file dialog through the existing document picker. Success is shown only after saving; cancelling keeps the download options available, and temporary files are removed after export. Original downloads refresh the run first to renew signed links. Expired bearer sessions retry once with a refreshed token; cross-origin redirects and external hosts never receive workspace credentials. Use for Marketing has been removed. Both Android and iOS include the WorkspaceDownloads native bridge, so rebuild/reinstall the app after this update; a Metro reload alone cannot activate downloads. Existing signed URL parameters are preserved exactly. API behavior is covered by mocks; authenticated live regeneration/upscaling still needs a working account.

Videos and reels in Review Output, Library and Dashboard use the shared `BackendVideo` player with Play/Pause, progress seeking, elapsed time, mute, replay and loading/retry states. Native playback uses pinned `react-native-video` 6.19.3; sources retain signed query parameters and only same-origin requests receive authentication headers. Players load on demand, one plays at a time, and leaving a screen or backgrounding the app pauses playback without automatically resuming it. Playback stays inside its existing card and never launches an external player. Library/Dashboard details remain separately tappable to open Review. The dependency autolinks on Android/iOS and requires a native rebuild; a JavaScript reload alone cannot add it. On macOS run `bundle exec pod install --project-directory=ios` before rebuilding iOS. See the [native player documentation](https://docs.thewidlarzgroup.com/react-native-video/docs/v6/installation/). Device playback and iOS compilation still require their platform checks.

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

`src/navigation/screenRegistry.js` is the screen registration point. This app registers Sign In, five workspace tabs and their detail screens. Add further components there. Network state remains available without an automatically inserted offline banner.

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

The screens folder contains the Xtensoft screens listed above. Related feedback/layout/media primitives share the component module; their exports are listed in the reusable components section. Add `src/features/<feature>/{screens,components,repositories,hooks}` when business modules arrive. Keep business rules out of core.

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

Xtensoft uses a root native stack and a nested workspace bottom-tab navigator. The registry includes the supplied sign-in and workspace screens. Headers are hidden by default because WorkspaceFrame owns the shared header and footer. An empty registry remains supported by the reusable foundation.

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

Open `ios/Xtensoft.xcworkspace`, not the `.xcodeproj`, after CocoaPods installation. Select your development team and a simulator. Configure `ios/.xcode.env` for Node if necessary. `.xcode.env.local` is ignored.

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

The internal AppRegistry name stays Xtensoft; displayName is the user-visible name. Public package/bundle identifiers are synchronized while Kotlin namespace/project target names stay stable. Mark `app.published: true` before your first store release. Once locally tracked as published, identity changes and counter decreases are rejected. This is an accidental-change guard, not tamper-proof security: keep store identities in protected release review as well.

Sync generates app.json, runtime config, theme tokens, Android metadata/labels/permissions/links, iOS versions/Info.plist/entitlements, permission Pod settings, Firebase imports and native initialization. Existing unknown native settings are preserved. Changed managed files are backed up to `.config/backups/<id>/snapshot.json`. All changes are restored on a write failure. A local hash manifest detects manual edits; do not delete it to bypass a warning. Reconcile custom native edits with the generator and commit that deliberate change.

```sh
npm run config:rollback -- --backup .config/backups/<id> --confirm
```

Rollback restores files from that snapshot; if the central JSON was edited before sync, restore its intended previous values too. Backups are local, ignored by Git, and may include public client configuration. Sync does not reinstall packages or provision console resources.

Profiles remain an optional way to select `environments.<name>` URL, timeout and logLevel. Only the selected profile is bundled; omitting `environment` selects development. Release builds use that same configuration without requiring a switch to production. Backend URLs may use HTTP or HTTPS in any profile; credentials, query strings, fragments and non-HTTP schemes are rejected. Android permits cleartext traffic and iOS allows arbitrary network loads. HTTP traffic is unencrypted; HTTPS certificate validation remains unchanged. All bundled configuration is public. No `.env` secret is safe inside a mobile app.

The build policy is controlled by `"release": { "requireProductionHttps": false }` in `config/app.config.json`. This app uses false: release builds accept the selected profile and an HTTP backend. Omitting the setting also defaults to false for compatibility. Setting it to true requires the production profile and HTTPS for a configured backend when running release validation; ordinary config sync/debug validation remains available. The setting is validated as a boolean and stays in the build configuration rather than the public runtime bundle.

For permissions add `{ "name": "camera", "reason": "Scan a document selected by the user." }`, run sync, then reinstall iOS pods. Background location requires foreground location. Use system file/photo pickers wherever possible.

For branding set a square 1024px+ PNG path at `branding.logo`, then run `npm run app:branding -- --dry-run` and `npm run app:branding`. Optional `branding.adaptiveForeground` accepts an already-padded, transparent 1024px+ PNG; `branding.iconBackground` sets the native background without changing UI theme colors. The command generates launcher, round/adaptive, iOS and logo-based launch-screen assets with local backups. Independently composed custom splash artwork through `branding.splash` remains unsupported.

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
2. Download `google-services.json` to `android/app/`. Download `GoogleService-Info.plist` to `ios/Xtensoft/`. These files are ignored; use secure CI file injection. Their mobile API identifiers are public, but service-account keys are forbidden in the app.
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
- Android allows HTTP traffic in all variants. Release remains non-debuggable, backup is disabled, native components have explicit export configuration, and only selected app permissions are generated. Audit the merged manifest too: SDKs may contribute permissions.
- iOS ATS arbitrary loads are enabled for HTTP support in every profile. Usage descriptions are generated only for configured permissions.
- Release signing uses private `android/signing.properties` or CI/session variables. There is no fallback to the public debug keystore. Signing properties and private keystores are ignored by Git and excluded when generating another client. No production key is generated or replaced by any tool.
- Logging retains metadata only in development. Authorization, cookies, tokens, passwords, OTP and arbitrary payloads are excluded. Optional telemetry needs consent and per-project privacy declarations.
- API paths are restricted to relative paths so a caller cannot trivially send tokens to an arbitrary host. Backends must validate TLS, redirects, tokens and roles. Client role checks cannot replace server authorization.
- Deep links accept only declared schemes/hosts/routes. Do not send secrets in URLs or notification payloads.

Run `npm run security:audit`. The audit intentionally fails on high-severity dependency findings; CI does not bypass it. Read the current validation report and stored audit output. Do not use `npm audit fix --force` across a React Native upgrade without aligning native files and rerunning all gates.

Signing paths, credentials, `.env*`, service files, local native paths, backups, Pods and build artifacts are ignored. `.gitignore` is not a secret scanner. Review staged files and run your organization's secret scanning before pushing. No repository commit was created during assembly.

Optional certificate pinning, Play Integrity, jailbreak/root signals, screen-capture restrictions, clipboard expiry and WebView policy are not globally enabled. They require operational recovery and accessibility decisions. There is no generic WebView in the sample. Do not add root-blocking or pinning merely to claim security.

Sensitive permissions (background location, contacts, media, Bluetooth) require actual feature justification and Play policy review. Prefer system pickers and foreground-only access. The config reason text is not a substitute for Play declarations or in-app consent.

<a id="android-release"></a>

## Android release

Before building: validate the selected backend URL, identity and permissions, review audit findings, set the intended versionCode/buildNumber and run config:sync. HTTP and the current profile are accepted for release. Protect published identifiers in your review process.

You must provide an existing upload keystore or explicitly choose to create one outside the template. No script creates/replaces production signing keys.

Local builds read `android/signing.properties` with `MYAPP_UPLOAD_STORE_FILE`, `MYAPP_UPLOAD_STORE_PASSWORD`, `MYAPP_UPLOAD_KEY_ALIAS` and `MYAPP_UPLOAD_KEY_PASSWORD`. An example with placeholder values is in `android/signing.properties.example`; preserve your existing private file. A bare keystore filename resolves from `android/app`, `app/...` resolves from `android`, and absolute paths are supported. The configured `Techhodha.keystore` is the current local key. Passwords are never printed or included in generated public configuration.

```powershell
# Your existing android/signing.properties is sufficient for local builds.
npm run android:aab
npm run android:release:verify
```

CI may provide `RN_UPLOAD_STORE_FILE`, `RN_UPLOAD_STORE_PASSWORD`, `RN_UPLOAD_KEY_ALIAS` and `RN_UPLOAD_KEY_PASSWORD`; these take precedence over local properties. `MYAPP_UPLOAD_*` variables and `RN_UPLOAD_*` property names are also accepted. Release tasks verify the store, alias, private-key password and certificate validity before packaging. `android:release:verify` checks the bundle signature, rejects unsigned content and compares the signer to the configured keystore. Optional `RN_UPLOAD_CERT_SHA256` adds an independent expected fingerprint; it is not required for local verification. Only a public certificate fingerprint is written to `artifacts/upload-signing.json`. Android upload certificates may be self-signed. R8 and resource shrinking follow android.shrinkRelease. Default ABI coverage is retained.

Expected AAB location: `android/app/build/outputs/bundle/release/app-release.aab`. Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`. Commands print actual absolute paths, size and SHA-256 only after a file exists; metadata is saved in artifacts. No signed AAB is included unless the validation report says one was built.

`android:release:verify` runs strict JAR signature verification and matches the upload certificate. Supply the appropriate trust chain for a self-signed upload certificate; strict verification may require trust configuration. Do not weaken verification just to get a green result. Independently run official bundletool validate, inspect the merged release manifest, generate device APKs, validate apksigner output and test an internal Play track. JAR verification alone is not complete Play acceptance validation.

Check native 16KB page-size compatibility of all transitive .so libraries using Android's current tooling and real device/emulator tests. Hermes and New Architecture are enabled; that alone does not prove every SDK complies. Measure startup using `node scripts/android/measure-startup.js` after installing the relevant APK. Record device, variant and artifact checksum. Release bundle size, memory, startup and native-library page alignment remain unverified until measured.

Google Play App Signing keeps the distribution app-signing key; your upload key authenticates uploaded bundles. Back up your upload keystore and passwords separately with access control and tested recovery. Never commit either. See [official app signing](https://developer.android.com/studio/publish/app-signing) and [current target API policy](https://developer.android.com/google/play/requirements/target-sdk).

<a id="ios-release"></a>

## iOS release

Use a Mac with an eligible current Xcode and Apple Developer account. At the time of authoring, consult [Apple's upload requirements](https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds/) and [submission requirements](https://developer.apple.com/app-store/submitting/) before choosing the CI image. Store policy changes independently of this template.

Set the selected backend configuration, correct bundle ID, version/buildNumber and ios.teamId; run config:sync and CocoaPods installation. Open the workspace, review the target's Signing & Capabilities, choose the correct distribution profile and set the Release APS environment to production if push is enabled. Generated entitlements need matching portal capabilities and profiles.

```sh
npm run project:validate
npm run ios:doctor
npm run ios:archive
```

Archive path is `artifacts/Xtensoft.xcarchive`. This is not an exported/signed IPA promise. Export via Xcode Organizer or an audited exportOptions.plist for your team's distribution method. Do not commit certificates/private keys/profiles. Upload through authorized App Store Connect tooling only after deliberate release approval.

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

`validate.yml` prepares JavaScript validation, high-severity npm audit and an Android debug build. `release-android.yml` is manual, uses repository secrets, builds a signed AAB and checks its certificate without requiring a GitHub production environment. Neither workflow publishes to a store. `ios.yml` is manual and performs an unsigned simulator build on macOS.

Release builds accept the checked-in profile and HTTP backend. Before a release run, review the selected configuration, synchronize generated files and update versions. CI runs npm ci; do not edit package-lock.json manually. Generated file consistency is a gate. Dependency audit failures still require remediation/review.

GitHub repository secrets for the optional release workflow:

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

Logo branding generates launcher, round/adaptive, iOS and logo-based native launch-screen assets and is fixture-tested. The Xtensoft logo is bundled; replace the branding sources for a new client. Independently composed custom splash artwork through `branding.splash` remains unsupported. Schema/runtime tokens cover supported theme settings; not every widget spacing/style constant is configurable.

Firebase Messaging exposes reusable handlers and backend hooks for client screens; actual channel/push delivery, retries across process death and authenticated deferred notification navigation still need project-specific/device validation. The duplicate-message cache is bounded in memory, not a durable cross-process inbox. Generic HTTP transport cannot reliably distinguish every native DNS/connectivity failure.

<a id="validation-status"></a>

## Validation status

Current audit: **2026-10-24**. The executed results and unresolved release/SOP items below apply to this Xtensoft checkout. They do not certify a generated client or Play Console approval.

<!-- validation-status:start -->

Audit date: **2026-10-24**, Windows, React Native **0.86.3**, React **19.2.3**, JDK **17**, Android target/compile SDK **36**. **Not ready for a Play Store production upload.** No signed production AAB has been created.

| Check                      | Result                            | Evidence / limit                                                                                                                                                                                                                                                                                                                                                                                                                                |
| -------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App identity               | Passed                            | Xtensoft AppRegistry, native startup loaders, Android namespace/application ID, iOS target/scheme/bundle ID, deep links, npm metadata and build scripts agree. Source scans exclude historical Git data, ignored backups/reports and old binaries.                                                                                                                                                                                              |
| Automated tests            | **193 tests passed in 32 suites** | Full core/UI suite, including auth/session behavior, API contracts with mocks, uploads/planning, filters, review/regeneration, inline playback, account sections, avatars and navigation. This does not prove authenticated live behavior.                                                                                                                                                                                                      |
| Android native build       | Passed                            | ARM64 development debug APK with package com.technodha.xtensoft. It is not a Play upload artifact.                                                                                                                                                                                                                                                                                                                                              |
| Configuration              | Passed for development            | Repeated config sync is stable. Release validation accepts the current HTTP profile without a production switch.                                                                                                                                                                                                                                                                                                                                |
| Permissions                | Corrected                         | iOS has the photo-library usage description for reference/logo/avatar selection. Android does not request broad image/video library permissions.                                                                                                                                                                                                                                                                                                |
| Native compatibility       | Requires release qualification    | ARM64 PT_LOAD and APK zip alignment checks pass. The app and generated native targets now pass RELRO alignment after the linker correction. Ten SDK libraries still fail the stricter RELRO end-alignment check in this debug artifact. App CMake receives both max-page-size and common-page-size 16384 flags. Inspect reports/native-alignment.json for the latest results, then verify the final release AAB/device APKs and a 16 KB device. |
| Source security scan       | Passed                            | No credential-pattern or debug-release-signing findings in the limited source scanner. This is not a complete security assessment.                                                                                                                                                                                                                                                                                                              |
| Dependency advisory lookup | Unverified                        | Online npm audit permission was declined. No dependency vulnerability result is claimed.                                                                                                                                                                                                                                                                                                                                                        |
| Device/live account QA     | Pending                           | The supplied sample account was rejected. A working account and real-device checks for sign-in/refresh, uploads, generation, review, playback and sign-out are still needed. iOS build/archive needs macOS.                                                                                                                                                                                                                                     |

### Release setup and remaining audit items

1. **Updated 2026-10-27:** HTTP/HTTPS and any selected profile are accepted for release. There is no production-environment build requirement; omitting the selector defaults to development. The current HTTP server remains configured. Native Android HTTP support is explicit in the generated manifest so the React Native plugin cannot disable it in release; iOS permits arbitrary network loads. HTTP is unencrypted.
2. **Updated 2026-10-27:** the existing local upload keystore and its private signing properties are configured, and Gradle has verified its passwords, alias and private key. Local builds require no signing environment variables. CI may use RN_UPLOAD_* variables instead; an independent expected certificate fingerprint is optional locally. Build with npm run android:aab and run npm run android:release:verify to compare the AAB signer with the configured key. Never use the debug APK as the store release. Preserve the private upload key for future updates.
3. Provide and expose an approved **privacy policy** inside the app and in Play Console, with company contact, actual photo/account data handling, AI processors and retention/deletion practices. Complete Data safety accurately. The policy URL/support contact have not been supplied. [Google Play User Data policy](https://support.google.com/googleplay/android-developer/answer/10144311).
4. Add functioning **in-app reporting for offensive AI-generated output**, backed by an actual submission/moderation service. The current Review UI has no reporting flow and the saved deployed OpenAPI does not expose a reporting endpoint. An external email/browser handoff alone does not meet this requirement. [Google Play AI-generated content policy](https://support.google.com/googleplay/android-developer/answer/13985936).
5. Resolve remaining **native RELRO compatibility concerns** in upstream/prebuilt libraries using verified compatible SDK binaries or verified rebuilds. Validate the final release artifact; debug alignment results are insufficient. [Android native page-size guidance](https://developer.android.com/guide/practices/page-sizes).
6. Complete authenticated device QA and Play Console setup: reviewer access, screenshots/store copy, content rating/target audience, developer verification and testing-track requirements for the actual account. Target SDK 36 is already configured. [Current target API requirements](https://support.google.com/googleplay/android-developer/answer/11926878).

The app currently offers sign-in to provisioned workspaces and has no self-registration screen. Confirm whether any app-linked flow permits account creation: if it does, provide working in-app and external account deletion paths. The Postman collection lists privacy routes, but these are absent from the saved deployed OpenAPI; they have not been presented as working UI. [Account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111).

Recharge currently asks users to contact their Provider Admin, with no in-app purchase integration. Confirm the distribution/payment model with the Play policy for the actual enterprise/consumption-only use case before adding or advertising paid credits; a future in-app purchase flow needs its own billing implementation and verification.

### Company SOP naming review

Reviewed all five pages of the supplied Naming Convention Guidelines, Company Standard v1.0. **Not fully compliant.** The root README, semantic version, PascalCase component identifiers, mostly camelCase function/variable names, meaningful asset names, ESLint and Prettier are present. The automated audit checks **151 owned JavaScript/JSX files** and records locations in reports/naming-audit.json:

| Naming item                     | Findings | Example / action                                                                                                                                                              |
| ------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Utilities/config/test filenames | 73       | CamelCase filenames such as keyboardLayout.js differ from kebab-case utility examples. Normalize paths and imports together.                                                  |
| Component file extension/style  | 41       | PascalCase .js component files differ from the SOP's UserCard.jsx example. Decide one company convention or record an approved exception; none is assumed here.               |
| Directory casing                | 4        | designSystem, crashReporting, productStudio and signIn use camelCase directories.                                                                                             |
| Ambiguous bindings              | 257      | Short aliases and generic bindings such as c, f, cfg and data need descriptive internal names. Industry-standard identifiers and common loop counters are handled separately. |
| Module constant candidates      | 54       | Review immutable configuration/literal bindings for UPPER_SNAKE_CASE; const alone does not mean every binding is a semantic constant.                                         |

Run **npm run naming:audit** to refresh the detailed report. **npm run naming:check** exits nonzero while deviations remain; it is not a false compliance badge. It does not automatically rename business identifiers or API properties. Snake-case query/body keys such as page_size and slide_numbers are required by the existing backend contract and require a coordinated backend migration to satisfy the SOP's query naming convention. Backend databases/Python/Java/C# service source are outside this repository and were not audited.

Fixes included in this review: native identity migration, matching package version, iOS photo disclosure, stable plist generation after permission changes, removal of an iOS scheme reference to a nonexistent test target, truthful account build/auth labels and app-native linker flags. Ignored migration snapshots preserve pre-rename source/state for recovery. No signing key was invented, no live account was mutated and no app was uploaded.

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
android/app/src/main/java/com/technodha/
android/app/src/main/java/com/technodha/xtensoft/
android/app/src/main/java/com/technodha/xtensoft/MainActivity.kt
android/app/src/main/java/com/technodha/xtensoft/MainApplication.kt
android/app/src/main/res/
android/app/src/main/res/drawable/
android/app/src/main/res/drawable/app_splash_background.xml
android/app/src/main/res/drawable/rn_edit_text_material.xml
android/app/src/main/res/drawable-hdpi/
android/app/src/main/res/drawable-hdpi/app_brand_logo.png
android/app/src/main/res/drawable-mdpi/
android/app/src/main/res/drawable-mdpi/app_brand_logo.png
android/app/src/main/res/drawable-xhdpi/
android/app/src/main/res/drawable-xhdpi/app_brand_logo.png
android/app/src/main/res/drawable-xxhdpi/
android/app/src/main/res/drawable-xxhdpi/app_brand_logo.png
android/app/src/main/res/drawable-xxxhdpi/
android/app/src/main/res/drawable-xxxhdpi/app_brand_logo.png
android/app/src/main/res/mipmap-anydpi-v26/
android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml
android/app/src/main/res/mipmap-anydpi-v26/ic_launcher_round.xml
android/app/src/main/res/mipmap-hdpi/
android/app/src/main/res/mipmap-hdpi/ic_launcher.png
android/app/src/main/res/mipmap-hdpi/ic_launcher_foreground.png
android/app/src/main/res/mipmap-hdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-mdpi/
android/app/src/main/res/mipmap-mdpi/ic_launcher.png
android/app/src/main/res/mipmap-mdpi/ic_launcher_foreground.png
android/app/src/main/res/mipmap-mdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-xhdpi/
android/app/src/main/res/mipmap-xhdpi/ic_launcher.png
android/app/src/main/res/mipmap-xhdpi/ic_launcher_foreground.png
android/app/src/main/res/mipmap-xhdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-xxhdpi/
android/app/src/main/res/mipmap-xxhdpi/ic_launcher.png
android/app/src/main/res/mipmap-xxhdpi/ic_launcher_foreground.png
android/app/src/main/res/mipmap-xxhdpi/ic_launcher_round.png
android/app/src/main/res/mipmap-xxxhdpi/
android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png
android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_foreground.png
android/app/src/main/res/mipmap-xxxhdpi/ic_launcher_round.png
android/app/src/main/res/values/
android/app/src/main/res/values/branding.xml
android/app/src/main/res/values/strings.xml
android/app/src/main/res/values/styles.xml
android/app/src/main/res/values-v31/
android/app/src/main/res/values-v31/branding_styles.xml
android/app/src/main/res/xml/
android/app/src/main/res/xml/data_extraction_rules.xml
android/app/Techhodha.keystore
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
android/signing.properties.example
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
ios/Xtensoft/
ios/Xtensoft/AppDelegate.swift
ios/Xtensoft/Enterprise.entitlements
ios/Xtensoft/Images.xcassets/
ios/Xtensoft/Images.xcassets/AppBrandLogo.imageset/
ios/Xtensoft/Images.xcassets/AppBrandLogo.imageset/app-brand-logo-1x.png
ios/Xtensoft/Images.xcassets/AppBrandLogo.imageset/app-brand-logo-2x.png
ios/Xtensoft/Images.xcassets/AppBrandLogo.imageset/app-brand-logo-3x.png
ios/Xtensoft/Images.xcassets/AppBrandLogo.imageset/Contents.json
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ios-marketing-1024pt-1x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-20pt-1x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-20pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-29pt-1x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-29pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-40pt-1x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-40pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-76pt-1x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-76pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-ipad-83.5pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-20pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-20pt-3x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-29pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-29pt-3x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-40pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-40pt-3x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-60pt-2x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/app-icon-iphone-60pt-3x.png
ios/Xtensoft/Images.xcassets/AppIcon.appiconset/Contents.json
ios/Xtensoft/Images.xcassets/Contents.json
ios/Xtensoft/Info.plist
ios/Xtensoft/LaunchScreen.storyboard
ios/Xtensoft/PrivacyInfo.xcprivacy
ios/Xtensoft.xcodeproj/
ios/Xtensoft.xcodeproj/project.pbxproj
ios/Xtensoft.xcodeproj/xcshareddata/
ios/Xtensoft.xcodeproj/xcshareddata/xcschemes/
ios/Xtensoft.xcodeproj/xcshareddata/xcschemes/Xtensoft.xcscheme
jest.config.js
metro.config.js
package-lock.json
package.json
README.md
scripts/
scripts/android/
scripts/android/measure-startup.js
scripts/android/verify-signature.js
scripts/branding/
scripts/branding/generateBranding.js
scripts/branding/generateSplashAssets.js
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
scripts/validation/naming-audit.js
scripts/validation/security.js
src/
src/app/
src/app/AppBootstrap.js
src/app/AppLifecycle.js
src/app/AppProviders.js
src/assets/
src/assets/branding/
src/assets/branding/xtensoft-adaptive-foreground.png
src/assets/branding/xtensoft-app-icon.png
src/assets/branding/xtensoft-logo.png
src/assets/branding/xtensoft-play-store-icon.png
src/assets/fonts/
src/assets/fonts/Inter-OFL.txt
src/assets/fonts/InterVariable.ttf
src/assets/fonts/OFL.txt
src/assets/fonts/PlusJakartaSans-Bold.ttf
src/assets/fonts/PlusJakartaSans-Regular.ttf
src/assets/fonts/PlusJakartaSans-SemiBold.ttf
src/assets/icons/
src/assets/icons/account-brand-kit.svg
src/assets/icons/account-credit-pass.svg
src/assets/icons/account-gpu-priority.svg
src/assets/icons/account-profile-security.svg
src/assets/icons/account-session-security.svg
src/assets/icons/account-sign-out.svg
src/assets/icons/account-studio-version.svg
src/assets/icons/asset-delete.svg
src/assets/icons/asset-view.svg
src/assets/icons/brand-kit-chevron-down.svg
src/assets/icons/brand-kit-logo.svg
src/assets/icons/brand-kit-reset-preview.svg
src/assets/icons/brand-kit-save.svg
src/assets/icons/brand-kit-upload.svg
src/assets/icons/brand-kit-watermark.svg
src/assets/icons/checkmark.svg
src/assets/icons/chevron-right.svg
src/assets/icons/credits-balance.svg
src/assets/icons/header-credits.svg
src/assets/icons/header-notifications.svg
src/assets/icons/library-calendar.svg
src/assets/icons/library-chevron-down.svg
src/assets/icons/library-completed-dot.svg
src/assets/icons/library-grid-view.svg
src/assets/icons/library-image-type.svg
src/assets/icons/library-list-view.svg
src/assets/icons/library-new-generation.svg
src/assets/icons/library-search.svg
src/assets/icons/metrics-credits-used.svg
src/assets/icons/metrics-generations.svg
src/assets/icons/metrics-in-progress.svg
src/assets/icons/nav-account-active.svg
src/assets/icons/nav-account.svg
src/assets/icons/nav-dashboard-active.svg
src/assets/icons/nav-dashboard.svg
src/assets/icons/nav-library-active.svg
src/assets/icons/nav-library.svg
src/assets/icons/nav-studio-active.svg
src/assets/icons/nav-studio.svg
src/assets/icons/nav-wallet-active.svg
src/assets/icons/nav-wallet.svg
src/assets/icons/notification-sign-in-muted.svg
src/assets/icons/notification-sign-in-primary.svg
src/assets/icons/password-lock.svg
src/assets/icons/session-sign-out.svg
src/assets/icons/settings-password-active.svg
src/assets/icons/settings-password.svg
src/assets/icons/settings-profile.svg
src/assets/icons/settings-sessions-active.svg
src/assets/icons/settings-sessions.svg
src/assets/icons/sign-in-email.svg
src/assets/icons/sign-in-password.svg
src/assets/icons/slider-thumb.svg
src/assets/icons/status-wifi.svg
src/assets/icons/studio-check.svg
src/assets/icons/studio-chevron.svg
src/assets/icons/studio-generate-plus.svg
src/assets/icons/studio-image.svg
src/assets/icons/studio-summary-chevron.svg
src/assets/icons/studio-upload.svg
src/assets/icons/studio-video.svg
src/assets/icons/usage-breakdown.svg
src/assets/icons/usage-chart-point.svg
src/assets/icons/wallet-add.svg
src/assets/icons/wallet-bolt.svg
src/assets/illustrations/
src/assets/illustrations/sign-in-orbit-rings.svg
src/assets/images/
src/assets/images/brand-kit-preview-photo.jpg
src/assets/images/dashboard-silk-slip-dress.jpg
src/assets/images/library-boy-kurta-white-salwar.jpg
src/assets/images/library-girl-ethnic-wear.jpg
src/assets/images/library-girl-frock-01.jpg
src/assets/images/library-girl-frock-02.jpg
src/assets/images/library-girl-midi.jpg
src/assets/images/library-girl-party-midi.jpg
src/assets/images/library-girl-western-wear.jpg
src/assets/images/library-women-kurti.jpg
src/assets/signIn/
src/assets/workspace/
src/components/
src/components/charts/
src/components/charts/BarChart.js
src/components/common/
src/components/common/CommonComponents.js
src/components/common/KeyboardScreenContext.js
src/components/forms/
src/components/forms/Form.js
src/components/forms/NativePickers.js
src/components/signIn/
src/components/signIn/OrbitingDots.js
src/components/workspace/
src/components/workspace/AccountSettingsLayout.js
src/components/workspace/BackendImage.js
src/components/workspace/BackendVideo.js
src/components/workspace/DesignSlider.js
src/components/workspace/inlineVideoPlayback.js
src/components/workspace/LibraryDateRangePicker.js
src/components/workspace/StudioFormComponents.js
src/components/workspace/UserAvatar.js
src/components/workspace/WorkspaceAlertHost.js
src/components/workspace/workspaceAlerts.js
src/components/workspace/WorkspaceComponents.js
src/components/workspace/WorkspaceDropdown.js
src/components/workspace/WorkspaceFrame.js
src/components/workspace/WorkspaceFrameContext.js
src/components/workspace/WorkspaceRequestState.js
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
src/designSystem/tokens/signInTokens.js
src/designSystem/tokens/themeTokens.js
src/designSystem/tokens/workspaceTokens.js
src/designSystem/workspaceAssets.js
src/features/
src/features/account/
src/features/account/AccountInformationPanel.js
src/features/account/avatarModel.js
src/features/account/createAvatarPreferences.js
src/features/account/PasswordPanel.js
src/features/account/ProfileAvatarEditor.js
src/features/account/SecurityPanel.js
src/features/account/workspaceAvatar.js
src/features/account/workspaceProfile.js
src/features/auth/
src/features/auth/demoLogin.js
src/features/library/
src/features/library/libraryModel.js
src/features/productStudio/
src/features/productStudio/studioModel.js
src/features/productStudio/videoPlan.js
src/features/review/
src/features/review/reviewModel.js
src/hooks/
src/hooks/useUnsavedChanges.js
src/navigation/
src/navigation/navigationService.js
src/navigation/RootNavigator.js
src/navigation/routes.js
src/navigation/screenRegistry.js
src/navigation/workspaceNavigation.js
src/navigation/WorkspaceNavigator.js
src/navigation/workspaceRoutes.js
src/repositories/
src/repositories/createRepository.js
src/screens/
src/screens/.gitkeep
src/screens/AccountScreen.js
src/screens/AccountSettingsScreen.js
src/screens/BrandKitConfigurationScreen.js
src/screens/ContentLibraryScreen.js
src/screens/DashboardScreen.js
src/screens/NotificationScreen.js
src/screens/ProductStudioScreen.js
src/screens/ProfileSecurityPasswordScreen.js
src/screens/ProfileSecurityProfileScreen.js
src/screens/ProfileSecuritySessionsScreen.js
src/screens/ReviewOutputScreen.js
src/screens/SignInScreen.js
src/screens/WalletScreen.js
src/services/
src/services/projectAdapters.js
src/services/reviewMedia.js
src/services/runtime.js
src/services/useXtensoftQuery.js
src/services/xtensoftApi.js
src/services/xtensoftAuth.js
src/services/xtensoftEndpoints.js
src/services/xtensoftModels.js
src/store/
src/store/stores.js
src/utils/
src/utils/commonUtils.js
src/utils/keyboardLayout.js
src/utils/native.js
__tests__/
__tests__/core/
__tests__/core/api.test.js
__tests__/core/appRegistration.test.js
__tests__/core/assetCatalog.test.js
__tests__/core/attribution.test.js
__tests__/core/avatarPreferences.test.js
__tests__/core/config.test.js
__tests__/core/demoLogin.test.js
__tests__/core/generatorBranding.test.js
__tests__/core/keyboardLayout.test.js
__tests__/core/libraryFilters.test.js
__tests__/core/namingAudit.test.js
__tests__/core/release-signing.test.js
__tests__/core/reviewModel.test.js
__tests__/core/routes.test.js
__tests__/core/session.test.js
__tests__/core/storageQueue.test.js
__tests__/core/studioModel.test.js
__tests__/core/workspaceNavigation.test.js
__tests__/core/xtensoftApi.test.js
__tests__/setup.js
__tests__/ui/
__tests__/ui/applicationFlow.test.js
__tests__/ui/backendImage.test.js
__tests__/ui/backendVideo.test.js
__tests__/ui/components.test.js
__tests__/ui/helpers/
__tests__/ui/helpers/dropdown.js
__tests__/ui/keyboardScreen.test.js
__tests__/ui/libraryFilters.test.js
__tests__/ui/profileAvatar.test.js
__tests__/ui/reviewOutput.test.js
__tests__/ui/rootNavigator.test.js
__tests__/ui/signIn.test.js
__tests__/ui/studioWallet.test.js
__tests__/ui/workspaceAlerts.test.js
__tests__/ui/workspaceScreens.test.js
__tests__/ui/xtensoftIntegration.test.js
```

<!-- project-file-tree:end -->
