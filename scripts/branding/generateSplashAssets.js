// created by Lakshit Desai
const sharp = require('sharp');

async function addSplashAssets(outputs, source, background) {
  for (const [density, scale] of Object.entries({
    mdpi: 1,
    hdpi: 1.5,
    xhdpi: 2,
    xxhdpi: 3,
    xxxhdpi: 4,
  }))
    outputs.set(
      `android/app/src/main/res/drawable-${density}/app_brand_logo.png`,
      await sharp(source)
        .resize(Math.round(96 * scale))
        .png()
        .toBuffer(),
    );
  outputs.set(
    'android/app/src/main/res/drawable/app_splash_background.xml',
    Buffer.from(
      '<layer-list xmlns:android="http://schemas.android.com/apk/res/android"><item android:drawable="@color/launcher_background"/><item><bitmap android:gravity="center" android:src="@drawable/app_brand_logo"/></item></layer-list>',
    ),
  );
  outputs.set(
    'android/app/src/main/res/values-v31/branding_styles.xml',
    Buffer.from(
      '<resources><style name="AppTheme" parent="Theme.AppCompat.DayNight.NoActionBar"><item name="android:editTextBackground">@drawable/rn_edit_text_material</item><item name="android:windowBackground">@drawable/app_splash_background</item><item name="android:windowSplashScreenBackground">@color/launcher_background</item><item name="android:windowSplashScreenAnimatedIcon">@mipmap/ic_launcher_foreground</item><item name="android:windowSplashScreenIconBackgroundColor">@color/launcher_background</item></style></resources>',
    ),
  );
  const images = [];
  const folder = 'ios/Xtensoft/Images.xcassets/AppBrandLogo.imageset';
  for (const scale of [1, 2, 3]) {
    const filename = `app-brand-logo-${scale}x.png`;
    outputs.set(
      `${folder}/${filename}`,
      await sharp(source)
        .resize(96 * scale)
        .png()
        .toBuffer(),
    );
    images.push({ idiom: 'universal', scale: `${scale}x`, filename });
  }
  outputs.set(
    `${folder}/Contents.json`,
    Buffer.from(
      JSON.stringify(
        { images, info: { version: 1, author: 'xcode' } },
        null,
        2,
      ) + '\n',
    ),
  );
  const [red, green, blue] = [1, 3, 5].map(
    offset => parseInt(background.slice(offset, offset + 2), 16) / 255,
  );
  outputs.set(
    'ios/Xtensoft/LaunchScreen.storyboard',
    Buffer.from(`<?xml version="1.0" encoding="UTF-8"?>
<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" version="3.0" toolsVersion="15702" targetRuntime="iOS.CocoaTouch" useAutolayout="YES" launchScreen="YES" useTraitCollections="YES" useSafeAreas="YES" colorMatched="YES" initialViewController="brand-controller">
  <device id="retina4_7" orientation="portrait" appearance="light"/>
  <dependencies><deployment identifier="iOS"/><plugIn identifier="com.apple.InterfaceBuilder.IBCocoaTouchPlugin" version="15704"/><capability name="Safe area layout guides" minToolsVersion="9.0"/><capability name="documents saved in the Xcode 8 format" minToolsVersion="8.0"/></dependencies>
  <scenes><scene sceneID="brand-scene"><objects>
    <viewController id="brand-controller" sceneMemberID="viewController"><view key="view" contentMode="scaleToFill" id="brand-view">
      <rect key="frame" x="0.0" y="0.0" width="375" height="667"/><autoresizingMask key="autoresizingMask" widthSizable="YES" heightSizable="YES"/>
      <subviews><imageView clipsSubviews="YES" userInteractionEnabled="NO" contentMode="scaleAspectFit" image="AppBrandLogo" translatesAutoresizingMaskIntoConstraints="NO" id="brand-logo"><rect key="frame" x="139.5" y="285.5" width="96" height="96"/><constraints><constraint firstAttribute="width" constant="96" id="brand-width"/><constraint firstAttribute="height" constant="96" id="brand-height"/></constraints></imageView></subviews>
      <color key="backgroundColor" red="${red}" green="${green}" blue="${blue}" alpha="1" colorSpace="custom" customColorSpace="sRGB"/>
      <constraints><constraint firstItem="brand-logo" firstAttribute="centerX" secondItem="brand-view" secondAttribute="centerX" id="brand-center-x"/><constraint firstItem="brand-logo" firstAttribute="centerY" secondItem="brand-view" secondAttribute="centerY" id="brand-center-y"/></constraints>
      <viewLayoutGuide key="safeArea" id="brand-safe-area"/>
    </view></viewController><placeholder placeholderIdentifier="IBFirstResponder" id="brand-responder" userLabel="First Responder" sceneMemberID="firstResponder"/>
  </objects></scene></scenes><resources><image name="AppBrandLogo" width="96" height="96"/></resources>
</document>
`),
  );
}

module.exports = { addSplashAssets };
