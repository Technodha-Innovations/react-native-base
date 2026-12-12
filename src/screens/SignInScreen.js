// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgCss } from 'react-native-svg/css';
import { localSvgXml } from '../designSystem/localSvgXml';
import {
  AppButton,
  AppSurface,
  AppText,
  AppTextInput,
  SafeAreaScreen,
} from '../components/common/CommonComponents';
import OrbitingDots from '../components/signIn/OrbitingDots';
import LineIcon from '../components/common/LineIcon';
import config from '../config/runtimeConfig';
import { useAuth } from '../core/auth/AuthProvider';
import {
  isDemoLoginEnabled,
  matchesDemoCredentials,
} from '../features/auth/demoLogin';
import {
  signInColors as colors,
  signInFonts as fonts,
} from '../designSystem/tokens/signInTokens';

const brandMark = require('../assets/branding/sneezeit-logo.png');
const emailIcon = localSvgXml['sign-in-email'];
const passwordIcon = localSvgXml['sign-in-password'];

function SignInText({ style, ...props }) {
  return (
    <AppText
      textBreakStrategy="simple"
      lineBreakStrategyIOS="none"
      {...props}
      style={[styles.text, style]}
    />
  );
}

function SignInField({
  label,
  icon,
  iconHeight = 13.333,
  error,
  trailing,
  inputRef,
  ...props
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <SignInText style={styles.fieldLabel}>{label}</SignInText>
      <View
        style={[
          styles.inputRow,
          focused && styles.focusedInput,
          error && styles.invalidInput,
        ]}
      >
        <View
          pointerEvents="none"
          style={[styles.inputIcon, { top: (48 - iconHeight) / 2 }]}
        >
          <SvgCss xml={icon} />
        </View>
        <AppTextInput
          ref={inputRef}
          accessibilityLabel={label}
          accessibilityHint={error || undefined}
          autoCapitalize="none"
          autoCorrect={false}
          placeholderTextColor={colors.placeholder}
          containerStyle={styles.inputContainer}
          style={[styles.input, trailing && styles.passwordInput]}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...props}
        />
        {trailing}
      </View>
      {error ? (
        <SignInText accessibilityRole="alert" style={styles.error}>
          {error}
        </SignInText>
      ) : null}
    </View>
  );
}

export default function SignInScreen({ navigation }) {
  const auth = useAuth();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  // Fit the whole sign-in on a phone screen; scrolling is only needed for the
  // keyboard, very short screens or large accessibility text.
  const compact = height < 860;
  const tight = height < 700;
  const form = tight ? { fontSize: 22, lineHeight: 28 } : null;
  // On ordinary phones the banner takes about a third of the screen so the
  // page feels balanced; very short screens keep the small banner.
  const banner =
    compact && !tight
      ? { minHeight: Math.round(height * 0.34), ...styles.bannerRoomy }
      : null;
  const passwordRef = useRef(null);
  const submitting = useRef(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');

  async function signIn() {
    if (submitting.current) return;
    const nextErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      nextErrors.email = 'Enter a valid email address.';
    if (!password) nextErrors.password = 'Enter your password.';
    setErrors(nextErrors);
    setMessage('');
    if (Object.keys(nextErrors).length) return;
    Keyboard.dismiss();
    if (!auth?.enabled) {
      if (isDemoLoginEnabled()) {
        if (matchesDemoCredentials({ email, password })) {
          setPassword('');
          navigation.reset({ index: 0, routes: [{ name: 'Workspace' }] });
        } else {
          setMessage('Incorrect demo email or password.');
        }
        return;
      }
      setMessage(
        'Workspace sign-in is not configured yet. Contact your Provider Admin.',
      );
      return;
    }
    submitting.current = true;
    setLoading(true);
    try {
      await auth.login({ email: email.trim(), password });
      setPassword('');
    } catch (error) {
      setMessage(
        error?.status
          ? error.message
          : 'Unable to sign in. Check your details and try again.',
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <SafeAreaScreen
      edges={['top', 'left', 'right']}
      style={styles.screen}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
    >
      <StatusBar barStyle="dark-content" />
      <View style={[styles.banner, compact && styles.bannerCompact, banner]}>
        <OrbitingDots />
        <View style={styles.brand}>
          <Image
            source={brandMark}
            accessibilityLabel={`${config.app.displayName} logo`}
            style={styles.brandMark}
            resizeMode="contain"
          />
          <View>
            <SignInText style={styles.brandName}>
              {config.app.displayName}
            </SignInText>
            <SignInText style={styles.brandSubtitle}>AI STUDIO</SignInText>
          </View>
        </View>
        <View>
          <SignInText style={styles.bannerEyebrow}>
            CREATIVE OPERATIONS
          </SignInText>
          <SignInText
            accessibilityRole="header"
            style={[
              styles.headline,
              compact && styles.headlineCompact,
              banner && styles.headlineRoomy,
              form,
            ]}
          >
            One workspace for every content decision.
          </SignInText>
          <SignInText
            style={[
              styles.bannerDescription,
              compact && styles.bannerDescriptionCompact,
              banner && styles.bannerDescriptionRoomy,
            ]}
          >
            Create, review and approve product content with your team.
          </SignInText>
        </View>
      </View>
      <View
        style={[
          styles.formSection,
          compact && styles.formSectionCompact,
          { paddingBottom: (compact ? 16 : 32) + insets.bottom },
        ]}
      >
        <AppSurface style={[styles.card, compact && styles.cardCompact]}>
          <View
            style={[styles.formHeading, compact && styles.formHeadingCompact]}
          >
            <SignInText style={styles.welcome}>WELCOME BACK</SignInText>
            <SignInText accessibilityRole="header" style={styles.title}>
              Sign in to your workspace
            </SignInText>
            <SignInText style={styles.description}>
              Use the email and password from your administrator.
            </SignInText>
          </View>
          <SignInField
            label="Email address"
            icon={emailIcon}
            error={errors.email}
            placeholder="you@example.com"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="username"
            value={email}
            onChangeText={value => {
              setEmail(value);
              setErrors(current => ({ ...current, email: undefined }));
            }}
            returnKeyType="next"
            submitBehavior="submit"
            onSubmitEditing={() => passwordRef.current?.focus()}
            editable={!loading}
          />
          <View style={styles.passwordField}>
            <SignInField
              label="Password"
              icon={passwordIcon}
              iconHeight={17.5}
              error={errors.password}
              inputRef={passwordRef}
              placeholder="Enter your password"
              autoComplete="current-password"
              textContentType="password"
              secureTextEntry={!visible}
              value={password}
              onChangeText={value => {
                setPassword(value);
                setErrors(current => ({ ...current, password: undefined }));
              }}
              returnKeyType="go"
              onSubmitEditing={signIn}
              editable={!loading}
              trailing={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    visible ? 'Hide password' : 'Show password'
                  }
                  accessibilityState={{ expanded: visible }}
                  onPress={() => setVisible(current => !current)}
                  style={styles.visibilityToggle}
                  hitSlop={4}
                >
                  <LineIcon
                    name={visible ? 'eye-off' : 'eye'}
                    size={20}
                    color={colors.accent}
                  />
                </Pressable>
              }
            />
          </View>
          {message ? (
            <SignInText accessibilityRole="alert" style={styles.submitMessage}>
              {message}
            </SignInText>
          ) : null}
          <AppButton
            title="Sign in"
            onPress={signIn}
            loading={loading}
            style={[styles.submit, compact && { marginTop: 20 }]}
            textStyle={[styles.text, styles.submitText]}
          />
          <SignInText
            style={[styles.supportNote, compact && { marginTop: 16 }]}
          >
            Need access?{' '}
            <SignInText style={styles.supportEmphasis}>
              Contact your Provider Admin.
            </SignInText>
          </SignInText>
        </AppSurface>
      </View>
    </SafeAreaScreen>
  );
}

const styles = StyleSheet.create({
  text: { includeFontPadding: false },
  screen: { backgroundColor: colors.surface },
  scrollContent: {
    flexGrow: 1,
    padding: 0,
    gap: 0,
    backgroundColor: colors.background,
  },
  banner: {
    overflow: 'hidden',
    backgroundColor: colors.navy,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 32,
    gap: 32,
    boxShadow:
      '0px 4px 6px -1px rgba(0,0,0,0.1), 0px 2px 4px -2px rgba(0,0,0,0.1)',
  },
  bannerCompact: { paddingTop: 18, paddingBottom: 20, gap: 16 },
  bannerRoomy: {
    paddingTop: 24,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  headlineRoomy: { fontSize: 28, lineHeight: 34, marginBottom: 10 },
  bannerDescriptionRoomy: { fontSize: 14, lineHeight: 21 },
  headlineCompact: { fontSize: 24, lineHeight: 30, marginBottom: 8 },
  bannerDescriptionCompact: { fontSize: 13, lineHeight: 19, marginBottom: 0 },
  formSectionCompact: { paddingTop: 16 },
  cardCompact: { padding: 20 },
  formHeadingCompact: { marginBottom: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  brandName: {
    color: colors.surface,
    fontFamily: fonts.semibold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.45,
  },
  brandSubtitle: {
    color: colors.lavender,
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 1,
  },
  bannerEyebrow: {
    color: colors.lavender,
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  headline: {
    fontFamily: fonts.bold,
    fontSize: 28,
    lineHeight: 35,
    letterSpacing: -0.7,
    color: colors.surface,
    marginBottom: 12,
  },
  bannerDescription: {
    color: colors.bannerCopy,
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 22.75,
  },
  formSection: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingTop: 24,
    paddingHorizontal: 20,
  },
  card: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: colors.surface,
    boxShadow: '0px 1px 1px rgba(0,0,0,0.05)',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  formHeading: { marginBottom: 24 },
  welcome: {
    fontFamily: fonts.bold,
    fontSize: 10,
    lineHeight: 14,
    letterSpacing: 0.5,
    color: colors.accent,
    marginBottom: 4,
  },
  title: {
    fontFamily: fonts.bold,
    fontSize: 24,
    lineHeight: 30,
    letterSpacing: -0.36,
    color: colors.text,
    marginBottom: 8,
  },
  description: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.12,
    color: colors.muted,
  },
  field: { gap: 6 },
  fieldLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.24,
    color: colors.text,
  },
  inputRow: {
    borderRadius: 12,
    backgroundColor: colors.surface,
    boxShadow: '0px 1px 1px rgba(0,0,0,0.05)',
  },
  focusedInput: {
    outlineColor: colors.primary,
    outlineWidth: 1,
    outlineStyle: 'solid',
  },
  invalidInput: {
    outlineColor: colors.error,
    outlineWidth: 1,
    outlineStyle: 'solid',
  },
  inputContainer: { marginVertical: 0 },
  input: {
    height: 48,
    borderWidth: 0,
    borderRadius: 12,
    paddingLeft: 40.667,
    paddingRight: 14,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
    fontFamily: fonts.regular,
    fontSize: 14,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  inputIcon: { position: 'absolute', left: 14, zIndex: 1 },
  passwordInput: { paddingLeft: 37.333, paddingRight: 52 },
  passwordField: { marginTop: 16 },
  visibilityToggle: {
    position: 'absolute',
    right: 4,
    top: 2,
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submit: {
    marginTop: 24,
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 48,
  },
  submitText: {
    fontFamily: fonts.semibold,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.07,
    color: colors.surface,
  },
  supportNote: {
    marginTop: 24,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.12,
    color: colors.muted,
    textAlign: 'center',
  },
  supportEmphasis: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.12,
    color: colors.text,
  },
  error: {
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 11,
    lineHeight: 16,
  },
  submitMessage: {
    marginTop: 16,
    color: colors.error,
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
});
