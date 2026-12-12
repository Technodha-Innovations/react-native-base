// created by Lakshit Desai
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { mediaSource } from '../../services/xtensoftApi';
import { session } from '../../services/runtime';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

// Isolate state by URI and session header, including when list cells are reused.
export default function BackendImage({ source, allowLocal = false, ...props }) {
  const uri = typeof source === 'string' ? source : source?.uri;
  const resolved =
    allowLocal && /^(file|content):\/\//i.test(uri || '')
      ? { uri }
      : mediaSource(source);
  return (
    <ImageRequest
      key={`${resolved?.uri}:${resolved?.headers?.Authorization}`}
      source={resolved}
      {...props}
    />
  );
}

function ImageRequest({
  source,
  style,
  resizeMode = 'cover',
  label = 'Image',
  compact = false,
}) {
  const [status, setStatus] = useState('loading');
  const [attempt, setAttempt] = useState(0);
  const [retrySource, setRetrySource] = useState(null);
  const failed = !source || status === 'failed';
  async function retry(event) {
    event.stopPropagation();
    setStatus('retrying');
    try {
      if (source?.headers?.Authorization) {
        await session.getToken();
        setRetrySource(mediaSource(source.uri));
      }
      setAttempt(current => current + 1);
      setStatus('loading');
    } catch {
      setStatus('failed');
    }
  }
  return (
    <View
      style={[
        styles.frame,
        style,
        status === 'loaded' && { backgroundColor: 'transparent' },
      ]}
    >
      {source && !failed && status !== 'retrying' ? (
        <Image
          key={attempt}
          source={retrySource || source}
          resizeMode={resizeMode}
          accessibilityLabel={label}
          style={StyleSheet.absoluteFill}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
        />
      ) : null}
      {source && !failed && ['loading', 'retrying'].includes(status) ? (
        <View pointerEvents="none" style={styles.overlay}>
          <ActivityIndicator
            color={c.primary}
            accessibilityLabel={`Loading ${label}`}
            size="small"
          />
        </View>
      ) : null}
      {failed ? (
        <View style={styles.overlay}>
          {!compact ? (
            <Text style={styles.message}>
              {source ? 'Image could not load' : 'Preview not available'}
            </Text>
          ) : null}
          {source ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Retry ${label}`}
              hitSlop={6}
              onPress={retry}
            >
              <Text style={styles.retry}>{compact ? '↻' : 'Retry'}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { backgroundColor: c.pale, overflow: 'hidden' },
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 4,
  },
  message: {
    color: c.muted,
    fontFamily: f.inter,
    fontSize: 12,
    textAlign: 'center',
  },
  retry: {
    color: c.primary,
    fontFamily: f.inter,
    fontSize: 13,
    fontWeight: '600',
    padding: 4,
  },
});
