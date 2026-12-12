// created by Lakshit Desai
import React, {
  forwardRef,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Animated,
  AppState,
  Modal,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import Video, { ViewType } from 'react-native-video';
import Slider from '@react-native-community/slider';
import BackendImage from './BackendImage';
import LineIcon from '../common/LineIcon';
import { mediaSource } from '../../services/xtensoftApi';
import { session } from '../../services/runtime';
import { useAuthStore } from '../../store/stores';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';
import { useInlineVideoPlayback } from './inlineVideoPlayback';

const CONTROLS_HIDE_MS = 3000;
export function videoAspectRatio(size) {
  let width = Number(size?.width);
  let height = Number(size?.height);
  if (!(width > 0 && height > 0)) return null;
  // Some devices report the stored size of a rotated clip.
  if (size?.orientation === 'portrait' && width > height)
    [width, height] = [height, width];
  return width / height;
}
export function fitBox(frame, aspect) {
  if (!aspect || !(frame?.width > 0) || !(frame?.height > 0)) return null;
  const width = Math.min(frame.width, frame.height * aspect);
  const height = width / aspect;
  return {
    position: 'absolute',
    width,
    height,
    left: (frame.width - width) / 2,
    top: (frame.height - height) / 2,
  };
}
function time(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const BackendVideo = forwardRef(function BackendVideo(
  { source, ...props },
  ref,
) {
  const userId = useAuthStore(
    state => state.user?.id || state.user?.email || 'preview',
  );
  const resolved = mediaSource(source);
  const valid =
    resolved && /^https?:\/\//i.test(resolved.uri) ? resolved : null;
  return (
    <InlineVideo
      // Token renewal must not unmount a player while its Retry action is awaiting it.
      key={`${valid?.uri}:${userId}`}
      source={valid}
      {...props}
      ref={ref}
    />
  );
});
export default BackendVideo;

const InlineVideo = forwardRef(function InlineVideo(
  {
    source,
    poster,
    label = 'Video',
    style,
    compact = false,
    onRetrySource,
    fullScreenOnPlay = false,
    fullscreen = false,
    autoPlay = false,
    startAt = 0,
    onClose,
  },
  ref,
) {
  const id = useId();
  const navigation = useContext(NavigationContext);
  const native = useRef(null);
  const playing = useInlineVideoPlayback(state => state.activeId === id);
  const [media, setMedia] = useState(source);
  const [started, setStarted] = useState(false);
  const [loaded, setLoaded] = useState(false);
  // The first frame is drawn: until then the poster stays in place so the
  // card never flashes black or shows poster and video at once.
  const [shown, setShown] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [muted, setMuted] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [seeking, setSeeking] = useState(false);
  const [ended, setEnded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [videoAspect, setVideoAspect] = useState(null);
  // Size the video view to the clip's own shape, centred in the frame, so no
  // device texture scaling can crop its sides or top.
  const fitted = fitBox(frame, videoAspect);
  // Controls fade out after a few seconds of playback and come back on tap.
  // They stay visible while paused, loading or finished.
  const [controlsShown, setControlsShown] = useState(true);
  const fade = useRef(new Animated.Value(1)).current;
  const hideTimer = useRef(null);
  const holdControls = !playing || seeking || ended || !loaded || buffering;
  const clearHide = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
  }, []);
  const hideControls = useCallback(() => {
    clearHide();
    setControlsShown(false);
  }, [clearHide]);
  const showControls = useCallback(() => {
    clearHide();
    setControlsShown(true);
    hideTimer.current = setTimeout(() => {
      hideTimer.current = null;
      setControlsShown(false);
    }, CONTROLS_HIDE_MS);
  }, [clearHide]);
  useEffect(() => {
    if (holdControls) {
      clearHide();
      setControlsShown(true);
    } else showControls();
  }, [holdControls, showControls, clearHide]);
  useEffect(() => clearHide, [clearHide]);
  const visible = controlsShown || holdControls;
  useEffect(() => {
    Animated.timing(fade, {
      toValue: visible ? 1 : 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [visible, fade]);
  const mounted = useRef(true);
  const resumeAt = useRef(startAt);
  const pause = useCallback(
    () => useInlineVideoPlayback.getState().pause(id),
    [id],
  );
  const play = useCallback(() => {
    if (
      !media ||
      failed ||
      navigation?.isFocused?.() === false ||
      ['background', 'inactive'].includes(AppState.currentState)
    )
      return;
    if (ended) {
      native.current?.seek(0);
      setPosition(0);
      setEnded(false);
    }
    setStarted(true);
    useInlineVideoPlayback.getState().play(id);
  }, [media, failed, ended, id, navigation]);
  const openFullScreen = useCallback(() => {
    if (!media || failed) return;
    pause();
    setExpanded(true);
  }, [media, failed, pause]);
  useImperativeHandle(ref, () => ({ play, openFullScreen }), [
    play,
    openFullScreen,
  ]);
  useEffect(() => {
    if (autoPlay) play();
    // Start once when a full-screen player opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    mounted.current = true;
    const unsubscribe = navigation?.addListener('blur', pause);
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') pause();
    });
    return () => {
      mounted.current = false;
      unsubscribe?.();
      subscription.remove();
      pause();
    };
  }, [navigation, pause]);
  async function retry(event) {
    event?.stopPropagation?.();
    if (retrying) return;
    setRetrying(true);
    try {
      if (media?.headers?.Authorization) await session.getToken();
      const replacement = onRetrySource ? await onRetrySource() : media.uri;
      if (!mounted.current) return;
      const next = mediaSource(replacement);
      if (!next) throw new Error('The video file is not available.');
      setMedia(next);
      setAttempt(value => value + 1);
      setLoaded(false);
      setShown(false);
      setBuffering(false);
      setPosition(0);
      setDuration(0);
      setEnded(false);
      setFailed(false);
      setStarted(true);
      if (
        navigation?.isFocused?.() !== false &&
        !['background', 'inactive'].includes(AppState.currentState)
      )
        useInlineVideoPlayback.getState().play(id);
    } catch {
      if (mounted.current) setFailed(true);
    } finally {
      if (mounted.current) setRetrying(false);
    }
  }
  function fail() {
    pause();
    setFailed(true);
    setBuffering(false);
  }
  const player = (
    <View
      testID={`video-frame-${label}${fullscreen ? '-fullscreen' : ''}`}
      style={[styles.frame, fullscreen && styles.fullFrame, style]}
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        setFrame(current =>
          current.width === width && current.height === height
            ? current
            : { width, height },
        );
      }}
    >
      {poster && (!shown || failed) ? (
        <BackendImage
          source={poster}
          label={`${label} poster`}
          style={StyleSheet.absoluteFill}
          resizeMode="contain"
          compact
        />
      ) : null}
      {media && started && !failed ? (
        <Video
          key={attempt}
          ref={native}
          testID={`inline-video-${label}`}
          source={media}
          style={[fitted || StyleSheet.absoluteFill, !shown && styles.hidden]}
          viewType={ViewType.TEXTURE}
          resizeMode="contain"
          controls={false}
          paused={!playing || seeking}
          muted={muted}
          playInBackground={false}
          playWhenInactive={false}
          allowsExternalPlayback={false}
          enterPictureInPictureOnLeave={false}
          showNotificationControls={false}
          ignoreSilentSwitch="ignore"
          progressUpdateInterval={250}
          onLoad={({ duration: value, naturalSize }) => {
            setDuration(Number(value) || 0);
            setVideoAspect(videoAspectRatio(naturalSize));
            setLoaded(true);
            setBuffering(false);
            if (resumeAt.current > 0) {
              native.current?.seek(resumeAt.current);
              setPosition(resumeAt.current);
              resumeAt.current = 0;
            }
          }}
          onReadyForDisplay={() => setShown(true)}
          onProgress={({ currentTime }) => {
            if (Number(currentTime) > 0) setShown(true);
            if (!seeking) setPosition(Number(currentTime) || 0);
          }}
          onBuffer={({ isBuffering }) => setBuffering(isBuffering)}
          onEnd={() => {
            pause();
            setEnded(true);
            setPosition(duration);
          }}
          onError={fail}
          onAudioBecomingNoisy={pause}
          onAudioFocusChanged={({ hasAudioFocus }) => {
            if (!hasAudioFocus) pause();
          }}
        />
      ) : null}
      {!media || failed ? (
        <View style={styles.overlay}>
          <Text accessibilityRole="alert" style={styles.message}>
            {failed ? 'Video could not play.' : 'Video is not available yet.'}
          </Text>
          {failed ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Retry ${label}`}
              disabled={retrying}
              onPress={retry}
              style={styles.control}
            >
              <Text style={styles.text}>
                {retrying ? 'Retrying…' : 'Retry video'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ) : !started ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Play ${label}`}
          accessibilityHint={
            fullScreenOnPlay ? 'Opens the video full screen' : undefined
          }
          onPress={fullScreenOnPlay ? openFullScreen : play}
          style={styles.overlay}
        >
          <View style={[styles.play, compact && styles.playCompact]}>
            <LineIcon
              name="play-filled"
              size={compact ? 18 : 24}
              color="white"
              strokeWidth={1.4}
              style={{ marginLeft: 2 }}
            />
          </View>
        </Pressable>
      ) : (
        <>
          {!loaded || (buffering && playing) ? (
            <View pointerEvents="none" style={styles.overlay}>
              <ActivityIndicator
                accessibilityLabel={`Loading ${label}`}
                color="white"
              />
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              visible ? `Hide ${label} controls` : `Show ${label} controls`
            }
            disabled={holdControls}
            onPress={() => (visible ? hideControls() : showControls())}
            style={StyleSheet.absoluteFill}
          />
          <Animated.View
            pointerEvents={visible ? 'box-none' : 'none'}
            accessibilityElementsHidden={!visible}
            importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
            style={[styles.controls, { opacity: fade }]}
            onTouchStart={showControls}
          >
            <View
              testID={`video-control-row-${label}`}
              style={styles.controlRow}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${playing ? 'Pause' : ended ? 'Replay' : 'Play'} ${label}`}
                onPress={event => {
                  event?.stopPropagation?.();
                  if (playing) pause();
                  else play();
                }}
                style={styles.control}
              >
                <LineIcon
                  name={playing ? 'pause' : 'play-filled'}
                  size={18}
                  color="white"
                  strokeWidth={playing ? 2.4 : 1.4}
                />
              </Pressable>
              {/* Play on the left, time in the middle, sound and full screen
                  together on the right, in every size of player. */}
              <Text
                numberOfLines={1}
                style={[styles.time, compact && styles.timeCompact]}
              >
                {time(position)} / {time(duration)}
              </Text>
              <View
                testID={`video-side-controls-${label}`}
                style={styles.sideControls}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${muted ? 'Unmute' : 'Mute'} ${label}`}
                  accessibilityState={{ selected: muted }}
                  onPress={event => {
                    event?.stopPropagation?.();
                    setMuted(value => !value);
                  }}
                  style={styles.control}
                >
                  <LineIcon
                    name={muted ? 'volume-off' : 'volume'}
                    size={19}
                    color="white"
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    fullscreen
                      ? `Exit full screen ${label}`
                      : `Full screen ${label}`
                  }
                  onPress={event => {
                    event?.stopPropagation?.();
                    if (fullscreen) onClose?.(position);
                    else openFullScreen();
                  }}
                  style={styles.control}
                >
                  <LineIcon
                    name={fullscreen ? 'collapse' : 'expand'}
                    size={18}
                    color="white"
                  />
                </Pressable>
              </View>
            </View>
            <Slider
              accessibilityLabel={`Seek ${label}`}
              minimumValue={0}
              maximumValue={duration || 1}
              value={position}
              disabled={!loaded || duration <= 0}
              minimumTrackTintColor={c.primary}
              maximumTrackTintColor="#697386"
              thumbTintColor="white"
              onSlidingStart={() => setSeeking(true)}
              onValueChange={setPosition}
              onSlidingComplete={value => {
                native.current?.seek(value);
                setPosition(value);
                setEnded(false);
                setSeeking(false);
              }}
              style={styles.seek}
            />
          </Animated.View>
        </>
      )}
      {fullscreen && (visible || !started) ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close full screen video"
          onPress={() => onClose?.(position)}
          hitSlop={8}
          style={styles.closeFull}
        >
          <LineIcon name="close" size={22} color="white" />
        </Pressable>
      ) : null}
    </View>
  );
  if (fullscreen) return player;
  return (
    <>
      {player}
      {expanded ? (
        <Modal
          visible
          animationType="fade"
          statusBarTranslucent
          supportedOrientations={['portrait', 'landscape']}
          onRequestClose={() => setExpanded(false)}
        >
          <StatusBar hidden />
          <View style={styles.fullScreen} testID={`fullscreen-video-${label}`}>
            <InlineVideo
              source={media}
              poster={poster}
              label={label}
              onRetrySource={onRetrySource}
              fullscreen
              autoPlay
              startAt={position}
              onClose={at => {
                if (at > 0 && !compact) setPosition(at);
                setExpanded(false);
              }}
              style={{ flex: 1 }}
            />
          </View>
        </Modal>
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  hidden: { opacity: 0 },
  fullScreen: { flex: 1, backgroundColor: '#000000' },
  fullFrame: { backgroundColor: '#000000' },
  closeFull: {
    position: 'absolute',
    top: 44,
    right: 12,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,24,39,0.7)',
  },
  playCompact: { width: 40, height: 40, borderRadius: 20 },
  frame: { backgroundColor: '#111827', overflow: 'hidden' },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    padding: 8,
    backgroundColor: 'rgba(17,24,39,0.18)',
  },
  play: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(17,24,39,0.8)',
  },
  playText: { color: 'white', fontSize: 23, paddingLeft: 3 },
  playCaption: {
    color: 'white',
    fontFamily: f.inter,
    fontSize: 13,
    backgroundColor: 'rgba(17,24,39,0.8)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  // A light see-through strip over the bottom of the frame: the video keeps
  // its full size and aspect ratio underneath, and the strip fades out
  // during playback.
  controls: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.42)',
    paddingHorizontal: 6,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sideControls: { flexDirection: 'row', alignItems: 'center' },
  control: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  text: {
    color: 'white',
    fontFamily: f.inter,
    fontSize: 12,
    fontWeight: '600',
  },
  message: {
    color: 'white',
    fontFamily: f.inter,
    fontSize: 12,
    textAlign: 'center',
    backgroundColor: 'rgba(17,24,39,0.8)',
    padding: 6,
    borderRadius: 6,
  },
  time: {
    color: 'white',
    fontFamily: f.inter,
    fontSize: 11,
    flex: 1,
    fontVariant: ['tabular-nums'],
  },
  timeCompact: { fontSize: 10 },
  seek: { width: '100%', height: 28, marginTop: -6 },
});
