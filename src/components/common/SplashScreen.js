// created by Lakshit Desai
import React, { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import config from '../../config/runtimeConfig';
import { AppText } from './CommonComponents';
import {
  signInColors as colors,
  signInFonts as fonts,
} from '../../designSystem/tokens/signInTokens';

const brandMark = require('../../assets/branding/sneezeit-logo.png');

// Continues the white native launch screen: the logo settles in, the name
// appears and a slim bar shows the app is getting ready.
export default function SplashScreen() {
  const enter = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop;
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then(reduce => {
        if (!mounted) return;
        if (reduce) {
          enter.setValue(1);
          return;
        }
        Animated.timing(enter, {
          toValue: 1,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }).start();
        loop = Animated.loop(
          Animated.timing(progress, {
            toValue: 1,
            duration: 1100,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        );
        loop.start();
      });
    return () => {
      mounted = false;
      loop?.stop();
    };
  }, [enter, progress]);
  return (
    <View
      testID="app-splash"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${config.app.displayName} is starting`}
      style={styles.screen}
    >
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <Animated.View
        style={[
          styles.brand,
          {
            opacity: enter,
            transform: [
              {
                scale: enter.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.92, 1],
                }),
              },
            ],
          },
        ]}
      >
        <Image source={brandMark} style={styles.logo} resizeMode="contain" />
        <AppText style={styles.name}>{config.app.displayName}</AppText>
        <AppText style={styles.studio}>AI STUDIO</AppText>
      </Animated.View>
      <View style={styles.footer}>
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.bar,
              {
                transform: [
                  {
                    translateX: progress.interpolate({
                      inputRange: [0, 1],
                      outputRange: [-64, 128],
                    }),
                  },
                ],
              },
            ]}
          />
        </View>
        <AppText style={styles.caption}>Preparing your workspace</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { alignItems: 'center' },
  logo: { width: 96, height: 96, borderRadius: 20, marginBottom: 18 },
  name: {
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
    color: colors.navy,
  },
  studio: {
    marginTop: 4,
    fontFamily: fonts.bold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 2,
    color: '#4E3BDB',
  },
  footer: {
    position: 'absolute',
    bottom: 64,
    alignItems: 'center',
    gap: 12,
  },
  track: {
    width: 128,
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: '#EEF0FC',
  },
  bar: { width: 64, height: 4, borderRadius: 2, backgroundColor: '#4E3BDB' },
  caption: { fontSize: 12, lineHeight: 16, color: '#697386' },
});
