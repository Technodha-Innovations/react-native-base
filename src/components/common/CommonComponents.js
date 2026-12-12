// created by Lakshit Desai
import React, {
  useState,
  useEffect,
  useRef,
  useContext,
  useCallback,
  useMemo,
  useImperativeHandle,
} from 'react';
import {
  View,
  Text,
  Pressable,
  TextInput,
  Image,
  ActivityIndicator,
  Switch as NativeSwitch,
  Modal,
  ScrollView,
  FlatList,
  StyleSheet,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  RefreshControl,
  Share,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { useTheme } from '../../designSystem/ThemeProvider';
import { KeyboardScreenContext } from './KeyboardScreenContext';
import LineIcon from './LineIcon';
import { keyboardScrollOffset } from '../../utils/keyboardLayout';
import { workspaceAlert } from '../workspace/workspaceAlerts';

export function AppText({
  variant = 'body',
  color,
  style,
  children,
  ...props
}) {
  const t = useTheme();
  return (
    <Text
      {...props}
      style={[
        {
          color: color || t.text,
          fontSize: t.fontSizes[variant] || 16,
          fontFamily: t.fontFamily === 'System' ? undefined : t.fontFamily,
          lineHeight: (t.fontSizes[variant] || 16) * t.lineHeight,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function AppView({ style, ...props }) {
  return <View {...props} style={style} />;
}
export function AppSurface({ style, ...props }) {
  const t = useTheme();
  return (
    <View
      {...props}
      style={[
        {
          backgroundColor: t.surface,
          borderRadius: t.radius,
          padding: t.spacing[4],
        },
        style,
      ]}
    />
  );
}
export const AppCard = AppSurface;
export function AppContainer({ style, ...props }) {
  return <View {...props} style={[styles.container, style]} />;
}
export function SafeAreaScreen({
  screenRef,
  children,
  scroll = true,
  style,
  edges = ['top', 'left', 'right', 'bottom'],
  header,
  footer,
  keyboardVerticalOffset = 0,
  contentContainerStyle,
  onScroll,
  onLayout,
  onContentSizeChange,
  ...props
}) {
  const t = useTheme();
  const scrollRef = useRef(null);
  const focusedInput = useRef(null);
  const scrollOffset = useRef(0);
  const keyboardTop = useRef(Infinity);
  const frame = useRef(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const errorNodes = useRef(new Set());
  // Scrolls so the highest field with an error sits near the top.
  const revealFirstError = useCallback(() => {
    const scroller = scrollRef.current;
    const viewport = scroller?.getNativeScrollRef?.();
    const nodes = [...errorNodes.current]
      .map(holder => holder.current)
      .filter(node => node?.measureInWindow);
    if (!viewport?.measureInWindow || !nodes.length) return;
    const measure = node =>
      new Promise(resolve =>
        node.measureInWindow((_x, y, _width, height) =>
          resolve(height > 0 ? y : Infinity),
        ),
      );
    viewport.measureInWindow((_x, viewportY) => {
      Promise.all(nodes.map(measure)).then(positions => {
        const top = Math.min(...positions);
        if (!Number.isFinite(top)) return;
        scroller.scrollTo({
          y: Math.max(0, scrollOffset.current + top - viewportY - 24),
          animated: true,
        });
      });
    });
  }, []);
  useImperativeHandle(screenRef, () => ({ revealFirstError }), [
    revealFirstError,
  ]);
  const revealFocusedInput = useCallback(() => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const input = focusedInput.current;
      const scroller = scrollRef.current;
      const viewport = scroller?.getNativeScrollRef?.();
      if (!input?.measureInWindow || !viewport?.measureInWindow) return;
      viewport.measureInWindow((_x, viewportY, _width, viewportHeight) => {
        input.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
          if (focusedInput.current !== input || viewportHeight <= 0) return;
          const next = keyboardScrollOffset({
            inputY,
            inputHeight,
            viewportY,
            viewportHeight,
            keyboardTop: keyboardTop.current,
            scrollOffset: scrollOffset.current,
          });
          if (Math.abs(next - scrollOffset.current) > 1)
            scroller.scrollTo({ y: next, animated: true });
        });
      });
    });
  }, []);
  const keyboardContext = useMemo(
    () => ({
      focus(input) {
        focusedInput.current = input;
        revealFocusedInput();
      },
      blur(input) {
        if (focusedInput.current === input) focusedInput.current = null;
      },
      registerError(holder) {
        errorNodes.current.add(holder);
        return () => errorNodes.current.delete(holder);
      },
    }),
    [revealFocusedInput],
  );
  useEffect(() => {
    function show(event) {
      keyboardTop.current = event.endCoordinates.screenY;
      setKeyboardVisible(true);
      revealFocusedInput();
    }
    const subscriptions = [
      Keyboard.addListener('keyboardDidShow', show),
      Keyboard.addListener('keyboardDidHide', () => {
        keyboardTop.current = Infinity;
        setKeyboardVisible(false);
      }),
    ];
    if (Platform.OS === 'ios')
      subscriptions.push(Keyboard.addListener('keyboardWillChangeFrame', show));
    return () => {
      subscriptions.forEach(subscription => subscription.remove());
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    };
  }, [revealFocusedInput]);
  return (
    <SafeAreaView
      style={[styles.fill, { backgroundColor: t.background }, style]}
      edges={edges}
    >
      <KeyboardScreenContext.Provider value={keyboardContext}>
        <KeyboardAvoidingView
          style={styles.fill}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={keyboardVerticalOffset}
        >
          {header}
          {scroll ? (
            <ScrollView
              {...props}
              ref={scrollRef}
              style={styles.fill}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode={
                Platform.OS === 'ios' ? 'interactive' : 'on-drag'
              }
              automaticallyAdjustKeyboardInsets={false}
              contentContainerStyle={[styles.screen, contentContainerStyle]}
              scrollEventThrottle={16}
              onScroll={event => {
                scrollOffset.current = event.nativeEvent.contentOffset.y;
                onScroll?.(event);
              }}
              onLayout={event => {
                onLayout?.(event);
                revealFocusedInput();
              }}
              onContentSizeChange={(width, height) => {
                onContentSizeChange?.(width, height);
                revealFocusedInput();
              }}
            >
              {children}
              {keyboardVisible ? <View style={{ height: 24 }} /> : null}
            </ScrollView>
          ) : (
            children
          )}
          {!keyboardVisible && footer}
        </KeyboardAvoidingView>
      </KeyboardScreenContext.Provider>
    </SafeAreaView>
  );
}
export const ScreenWrapper = SafeAreaScreen;
export function AppButton({
  title,
  children,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
  iconPosition = 'left',
  ...props
}) {
  const t = useTheme();
  const blocked = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      {...props}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor:
            variant === 'primary'
              ? t.primary
              : variant === 'secondary'
                ? t.secondary
                : 'transparent',
          borderColor: t.primary,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderRadius: t.radius,
          minHeight: t.controlHeight,
          opacity: blocked ? t.disabledOpacity : pressed ? 0.75 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={variant === 'primary' ? '#FFFFFF' : t.primary}
        />
      ) : (
        <>
          {iconPosition === 'right' ? null : icon}
          <AppText
            color={
              ['primary', 'secondary'].includes(variant) ? '#FFFFFF' : t.primary
            }
            style={[styles.bold, textStyle]}
          >
            {title || children}
          </AppText>
          {iconPosition === 'right' ? icon : null}
        </>
      )}
    </Pressable>
  );
}
// Placeholders are hints, never values: always a light grey that reads as
// empty next to entered text.
export const placeholderColor = '#9AA3B5';
export function AppTextInput({
  label,
  trailing,
  error,
  style,
  containerStyle,
  ref: forwardedRef,
  onFocus,
  onBlur,
  ...props
}) {
  const t = useTheme();
  const nativeRef = useRef(null);
  const keyboardScreen = useContext(KeyboardScreenContext);
  useImperativeHandle(forwardedRef, () => nativeRef.current);
  const input = (
    <TextInput
      accessibilityLabel={label}
      accessibilityHint={error}
      placeholderTextColor={placeholderColor}
      {...props}
      ref={nativeRef}
      onFocus={event => {
        keyboardScreen?.focus(nativeRef.current);
        onFocus?.(event);
      }}
      onBlur={event => {
        keyboardScreen?.blur(nativeRef.current);
        onBlur?.(event);
      }}
      style={[
        styles.input,
        {
          color: t.text,
          borderColor: error ? t.status.error : t.border,
          backgroundColor: t.surface,
          borderRadius: t.radius,
          minHeight: t.controlHeight,
          fontSize: t.fontSizes.body,
        },
        style,
      ]}
    />
  );
  return (
    <View style={[styles.field, containerStyle]}>
      {label ? <AppText style={styles.bold}>{label}</AppText> : null}
      {trailing ? (
        <View>
          {input}
          {trailing}
        </View>
      ) : (
        input
      )}
      {error ? (
        <AppText
          accessibilityRole="alert"
          color={t.status.error}
          variant="caption"
        >
          {error}
        </AppText>
      ) : null}
    </View>
  );
}
export function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return (
    <AppTextInput
      autoCapitalize="none"
      autoCorrect={false}
      {...props}
      style={[{ paddingRight: 48 }, props.style]}
      secureTextEntry={!visible}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          onPress={() => setVisible(v => !v)}
          hitSlop={6}
          style={styles.passwordEye}
        >
          <LineIcon
            name={visible ? 'eye-off' : 'eye'}
            size={20}
            color="#697386"
          />
        </Pressable>
      }
    />
  );
}
export const EmailInput = props => (
  <AppTextInput
    keyboardType="email-address"
    autoCapitalize="none"
    autoComplete="email"
    {...props}
  />
);
export const PhoneInput = props => (
  <AppTextInput keyboardType="phone-pad" autoComplete="tel" {...props} />
);
export const SearchInput = props => (
  <AppTextInput
    accessibilityLabel="Search"
    placeholder="Search"
    returnKeyType="search"
    {...props}
  />
);
export const TextArea = props => (
  <AppTextInput
    multiline
    textAlignVertical="top"
    {...props}
    style={[styles.textArea, props.style]}
  />
);
export function OTPInput({ length = 6, onChangeText, value = '', ...props }) {
  return (
    <AppTextInput
      label="Verification code"
      placeholder={`${length}-digit code`}
      keyboardType="number-pad"
      textContentType="oneTimeCode"
      autoComplete="one-time-code"
      maxLength={length}
      {...props}
      value={value}
      onChangeText={text =>
        onChangeText(text.replace(/\D/g, '').slice(0, length))
      }
    />
  );
}
export function Checkbox({ label, value, onValueChange, disabled = false }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={styles.row}
    >
      <View
        style={[
          styles.check,
          {
            borderColor: t.primary,
            backgroundColor: value ? t.primary : 'transparent',
          },
        ]}
      >
        {value ? <AppIcon name="check" size={12} color="#FFFFFF" /> : null}
      </View>
      <AppText>{label}</AppText>
    </Pressable>
  );
}
export function RadioButton({ label, value, onValueChange, disabled = false }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(true)}
      style={styles.row}
    >
      <View
        style={[
          styles.check,
          {
            borderRadius: 12,
            borderColor: t.primary,
            backgroundColor: value ? t.primary : 'transparent',
          },
        ]}
      />
      <AppText>{label}</AppText>
    </Pressable>
  );
}
export function Switch({ label, ...props }) {
  return (
    <View style={styles.between}>
      <AppText>{label}</AppText>
      <NativeSwitch accessibilityLabel={label} {...props} />
    </View>
  );
}
export function AppDivider() {
  const t = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: t.border,
        marginVertical: 12,
      }}
    />
  );
}
export const AppSpacer = ({ size = 16 }) => (
  <View style={{ height: size, width: size }} />
);
export function AppBadge({ children, tone = 'primary' }) {
  const t = useTheme();
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: t.status[tone] || t[tone] || t.primary },
      ]}
    >
      <AppText color="#FFFFFF" variant="caption">
        {children}
      </AppText>
    </View>
  );
}
export function AppChip({
  label,
  onPress,
  selected = false,
  disabled = false,
}) {
  return (
    <AppButton
      title={label}
      onPress={onPress}
      disabled={disabled}
      variant={selected ? 'primary' : 'outline'}
    />
  );
}
export function AppImage({ source, accessibilityLabel, style, ...props }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <ErrorState title="Image unavailable" />
  ) : (
    <Image
      source={source}
      accessible
      accessibilityLabel={accessibilityLabel}
      onError={() => setFailed(true)}
      {...props}
      style={[styles.image, style]}
    />
  );
}
export function AppAvatar({ uri, name, size = 44 }) {
  const t = useTheme();
  return uri ? (
    <AppImage
      source={{ uri }}
      accessibilityLabel={name}
      style={{ width: size, height: size, borderRadius: size / 2 }}
    />
  ) : (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: t.primary,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <AppText color="#FFFFFF">
        {name
          ?.split(' ')
          .map(x => x[0])
          .slice(0, 2)
          .join('') || '?'}
      </AppText>
    </View>
  );
}
const iconPaths = {
  back: 'M15 18l-6-6 6-6',
  close: 'M6 6l12 12M6 18L18 6',
  check: 'M5 12l4 4L19 6',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3',
  home: 'M3 11l9-8 9 8M5 10v11h14V10',
};
export function AppIcon({ name, size = 24, color, accessibilityLabel }) {
  const t = useTheme();
  if (!iconPaths[name]) throw new Error(`Unknown icon: ${name}`);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityLabel={accessibilityLabel}
      accessible={!!accessibilityLabel}
    >
      <Path
        d={iconPaths[name]}
        stroke={color || t.text}
        fill="none"
        strokeWidth={2}
      />
    </Svg>
  );
}
export function ActivityLoader({ label = 'Loading' }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={styles.center}
    >
      <ActivityIndicator color={t.primary} />
      <AppText>{label}</AppText>
    </View>
  );
}
export function LoadingOverlay({ visible, label }) {
  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.scrim}>
        <AppSurface>
          <ActivityLoader label={label} />
        </AppSurface>
      </View>
    </Modal>
  );
}
export function ProgressBar({ value = 0, label = 'Progress' }) {
  const t = useTheme();
  const n = Math.min(1, Math.max(0, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(n * 100) }}
      style={[styles.progress, { backgroundColor: t.border }]}
    >
      <View
        style={{ height: 8, width: `${n * 100}%`, backgroundColor: t.primary }}
      />
    </View>
  );
}
export function CircularProgress({ value = 0, size = 56, label = 'Progress' }) {
  const t = useTheme();
  const radius = size / 2 - 4;
  const length = 2 * Math.PI * radius;
  return (
    <Svg
      width={size}
      height={size}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
    >
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={t.border}
        strokeWidth={6}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={t.primary}
        strokeWidth={6}
        fill="none"
        strokeDasharray={`${length} ${length}`}
        strokeDashoffset={length * (1 - Math.min(1, Math.max(0, value)))}
      />
    </Svg>
  );
}
export function SkeletonLoader({ height = 20, width = '100%' }) {
  const t = useTheme();
  return (
    <View
      accessibilityLabel="Loading content"
      style={{ height, width, backgroundColor: t.border, borderRadius: 8 }}
    />
  );
}
export function EmptyState({
  title = 'Nothing here yet',
  message,
  actionLabel,
  onAction,
}) {
  return (
    <View style={styles.center}>
      <AppText variant="title">{title}</AppText>
      {message ? <AppText>{message}</AppText> : null}
      {onAction ? (
        <AppButton title={actionLabel || 'Retry'} onPress={onAction} />
      ) : null}
    </View>
  );
}
export const ErrorState = ({ title = 'Unable to load', ...props }) => (
  <EmptyState title={title} {...props} />
);
export const NoInternetState = props => (
  <EmptyState
    title="You are offline"
    message="Check your connection and try again."
    {...props}
  />
);
export const RetryState = props => (
  <ErrorState actionLabel="Try again" {...props} />
);
export const MaintenanceState = props => (
  <EmptyState title="Service under maintenance" {...props} />
);
export function ConfirmationDialog({
  visible,
  title,
  message,
  onConfirm,
  onCancel,
  confirmLabel = 'Confirm',
}) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.scrim}>
        <AppSurface style={styles.dialog}>
          <AppText variant="title">{title}</AppText>
          <AppText>{message}</AppText>
          <AppButton title={confirmLabel} onPress={onConfirm} />
          <AppButton title="Cancel" variant="text" onPress={onCancel} />
        </AppSurface>
      </View>
    </Modal>
  );
}
export function BottomSheet({ visible, onClose, title, children }) {
  return (
    <Modal
      transparent
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.sheetScrim}>
        <Pressable
          style={styles.fill}
          accessibilityLabel="Close sheet"
          onPress={onClose}
        />
        <AppSurface style={styles.sheet}>
          <ModalHeader title={title} onClose={onClose} />
          <ScrollView keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </AppSurface>
      </View>
    </Modal>
  );
}
export function ActionSheet({ actions = [], ...props }) {
  return (
    <BottomSheet {...props}>
      {actions.map(a => (
        <AppButton
          key={a.label}
          title={a.label}
          disabled={a.disabled}
          variant="text"
          onPress={() => {
            props.onClose();
            a.onPress();
          }}
        />
      ))}
    </BottomSheet>
  );
}
export const Alert = workspaceAlert;
export function Toast({ message, onDismiss, duration = 4000 }) {
  const close = useRef(onDismiss);
  close.current = onDismiss;
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => close.current?.(), duration);
    return () => clearTimeout(timer);
  }, [message, duration]);
  return message ? (
    <AppSurface style={styles.toast}>
      <AppText accessibilityLiveRegion="polite">{message}</AppText>
    </AppSurface>
  ) : null;
}
export function Snackbar({ message, actionLabel, onAction }) {
  return message ? (
    <AppSurface style={styles.between}>
      <AppText accessibilityLiveRegion="polite">{message}</AppText>
      {onAction ? (
        <AppButton title={actionLabel} variant="text" onPress={onAction} />
      ) : null}
    </AppSurface>
  ) : null;
}
export const ScreenTitle = ({ children }) => (
  <AppText variant="hero" accessibilityRole="header" style={styles.bold}>
    {children}
  </AppText>
);
export function Header({ title, left, right }) {
  return (
    <View style={styles.between}>
      {left}
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      {right}
    </View>
  );
}
export const BackButton = ({ onPress }) => (
  <AppButton title="Back" variant="text" onPress={onPress} />
);
export const ModalHeader = ({ title, onClose }) => (
  <Header
    title={title}
    right={<AppButton title="Close" variant="text" onPress={onClose} />}
  />
);
export function StepIndicator({ steps, current = 0 }) {
  return (
    <View style={styles.row}>
      {steps.map((label, i) => (
        <AppText
          key={label}
          accessibilityState={{ selected: i === current }}
          style={i === current ? styles.bold : undefined}
        >
          {i + 1}. {label}
        </AppText>
      ))}
    </View>
  );
}
export function ListItem({ title, subtitle, left, right, onPress }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      style={styles.between}
    >
      {left}
      <View style={styles.fill}>
        <AppText style={styles.bold}>{title}</AppText>
        {subtitle ? <AppText variant="caption">{subtitle}</AppText> : null}
      </View>
      {right}
    </Pressable>
  );
}
export const SectionHeader = ({ children }) => (
  <AppText variant="title" accessibilityRole="header">
    {children}
  </AppText>
);
export const KeyValueRow = ({ label, value }) => (
  <View style={styles.between}>
    <AppText>{label}</AppText>
    <AppText style={styles.flexShrink}>{String(value ?? '—')}</AppText>
  </View>
);
export const DataCard = ({ title, rows }) => (
  <AppCard>
    <SectionHeader>{title}</SectionHeader>
    {rows.map(row => (
      <KeyValueRow key={row.label} {...row} />
    ))}
  </AppCard>
);
export const StatisticCard = ({ label, value }) => (
  <AppCard>
    <AppText variant="caption">{label}</AppText>
    <AppText variant="hero">{value}</AppText>
  </AppCard>
);
export function PaginatedList({
  data,
  keyExtractor,
  renderItem,
  fetchNextPage,
  hasNextPage,
  isFetchingNextPage,
  refreshing = false,
  onRefresh,
  ...props
}) {
  return (
    <FlatList
      {...props}
      data={data}
      keyExtractor={keyExtractor}
      renderItem={renderItem}
      onEndReached={() => {
        if (hasNextPage && !isFetchingNextPage) fetchNextPage();
      }}
      onEndReachedThreshold={0.4}
      refreshControl={
        onRefresh ? (
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        ) : undefined
      }
      ListEmptyComponent={<EmptyState />}
      ListFooterComponent={isFetchingNextPage ? <ActivityLoader /> : null}
    />
  );
}
export const InfiniteScrollList = PaginatedList;
export function SearchableList({
  data,
  getSearchText,
  renderItem,
  keyExtractor,
  ...props
}) {
  const [search, setSearch] = useState('');
  const filtered = data.filter(item =>
    getSearchText(item)
      .toLocaleLowerCase()
      .includes(search.toLocaleLowerCase()),
  );
  return (
    <View style={styles.fill}>
      <SearchInput value={search} onChangeText={setSearch} />
      <FlatList
        data={filtered}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        {...props}
      />
    </View>
  );
}
export const PullToRefreshWrapper = ({ refreshing, onRefresh, children }) => (
  <ScrollView
    refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
    }
  >
    {children}
  </ScrollView>
);
export const FilterBar = ({ options, value, onChange }) => (
  <View style={styles.wrap}>
    {options.map(o => (
      <AppChip
        key={o.value}
        label={o.label}
        selected={o.value === value}
        onPress={() => onChange(o.value)}
      />
    ))}
  </View>
);
export function Dropdown({
  label,
  options,
  value,
  onValueChange,
  multiple = false,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);
  const chosen = multiple ? value || [] : [value];
  return (
    <View>
      <AppButton
        disabled={disabled}
        variant="outline"
        title={`${label}: ${
          options
            .filter(o => chosen.includes(o.value))
            .map(o => o.label)
            .join(', ') || 'Select'
        }`}
        onPress={() => setOpen(true)}
      />
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map(o => (
          <ListItem
            key={o.value}
            title={o.label}
            right={chosen.includes(o.value) ? <AppIcon name="check" /> : null}
            onPress={() => {
              if (multiple)
                onValueChange(
                  chosen.includes(o.value)
                    ? chosen.filter(v => v !== o.value)
                    : [...chosen, o.value],
                );
              else {
                onValueChange(o.value);
                setOpen(false);
              }
            }}
          />
        ))}
      </BottomSheet>
    </View>
  );
}
export const MultiSelect = props => <Dropdown multiple {...props} />;
export const SortSelector = Dropdown;
export function ImagePreview({ uri, ...props }) {
  return <AppImage source={{ uri }} {...props} />;
}
export function ImageViewer({ visible, uri, onClose }) {
  return (
    <Modal visible={visible} onRequestClose={onClose}>
      <SafeAreaScreen scroll={false}>
        <ModalHeader title="Image" onClose={onClose} />
        <AppImage
          source={{ uri }}
          accessibilityLabel="Image preview"
          resizeMode="contain"
          style={styles.fill}
        />
      </SafeAreaScreen>
    </Modal>
  );
}
export const UploadProgress = ProgressBar;
export const DownloadProgress = ProgressBar;
export function FileAttachment({ name, size, onPress }) {
  return <ListItem title={name} subtitle={size} onPress={onPress} />;
}
export function DocumentPreview({ renderer, uri, onError }) {
  if (!renderer)
    return <ErrorState title="Document viewer is not configured" />;
  return React.createElement(renderer, { uri, onError });
}
export const PDFViewer = DocumentPreview;
export const share = Share.share;
const styles = StyleSheet.create({
  fill: { flex: 1 },
  container: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16 },
  screen: { padding: 20, gap: 16, flexGrow: 1 },
  button: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bold: { fontWeight: '600' },
  field: { gap: 6, marginVertical: 6 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  textArea: { minHeight: 120 },
  passwordEye: {
    position: 'absolute',
    right: 2,
    top: 0,
    bottom: 0,
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    flexWrap: 'wrap',
  },
  between: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
  },
  check: {
    width: 24,
    height: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  white: { color: '#FFFFFF' },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 16,
  },
  image: { width: '100%', height: 200 },
  center: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  scrim: {
    flex: 1,
    backgroundColor: '#00000099',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  dialog: { width: '100%', maxWidth: 480, gap: 16 },
  sheetScrim: {
    flex: 1,
    backgroundColor: '#00000099',
    justifyContent: 'flex-end',
  },
  sheet: { maxHeight: '85%', paddingBottom: 32 },
  toast: {
    position: 'absolute',
    bottom: 24,
    left: 20,
    right: 20,
    elevation: 4,
  },
  progress: { height: 8, overflow: 'hidden', borderRadius: 4 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flexShrink: { flexShrink: 1, textAlign: 'right' },
});
