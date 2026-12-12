// created by Lakshit Desai
import React from 'react';
import { ActivityIndicator, Pressable, View, StyleSheet } from 'react-native';
import BackendVideo from './BackendVideo';
import BackendImage from './BackendImage';
import { StudioText } from './WorkspaceComponents';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { xtensoftApi } from '../../services/xtensoftApi';
import { libraryItem, responseData } from '../../services/xtensoftModels';
import { mediaUri } from '../../utils/mediaValues';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

export default function RunVideo({
  runId,
  source,
  status,
  lastError,
  onOpenDetails,
  compact = false,
  poster,
  label = 'Video',
  style,
  ...props
}) {
  const supplied = mediaUri(source);
  const failed = /failed|error|cancelled/i.test(status || '');
  const query = useXtensoftQuery(
    ['run-video', runId],
    async signal =>
      libraryItem(responseData(await xtensoftApi.run(runId, signal))),
    {
      // A failed attempt can still have an earlier playable output.
      enabled: Boolean(runId) && !supplied,
      staleTime: 0,
      refetchOnMount: 'always',
    },
  );
  const video = supplied || query.data?.video;
  const error = query.error?.message || query.data?.lastError || lastError;
  if (video)
    return (
      <BackendVideo
        source={video}
        poster={poster || query.data?.preview}
        label={label}
        compact={compact}
        style={style}
        onRetrySource={async () => {
          if (!runId || !query.live) return video;
          // Renew the player source without replacing its mounted query data.
          const result = libraryItem(
            responseData(await xtensoftApi.run(runId)),
          );
          if (!result.video)
            throw new Error('The video file is not available.');
          return result.video;
        }}
        {...props}
      />
    );
  return (
    <View
      style={[
        {
          backgroundColor: c.pale,
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: 150,
          overflow: 'hidden',
        },
        style,
        !compact && {
          height: undefined,
          aspectRatio: undefined,
          minHeight: 176,
        },
      ]}
    >
      {poster ? (
        <BackendImage
          source={poster}
          label={`${label} poster`}
          style={StyleSheet.absoluteFill}
          compact
        />
      ) : null}
      <View
        style={{
          backgroundColor: 'rgba(255,255,255,0.94)',
          margin: compact ? 4 : 12,
          padding: compact ? 6 : 16,
          borderRadius: 12,
          gap: 8,
          alignItems: 'center',
        }}
      >
        {query.isFetching ? <ActivityIndicator color={c.primary} /> : null}
        <StudioText
          weight="600"
          numberOfLines={compact ? 2 : undefined}
          style={{
            textAlign: 'center',
            color: c.text,
            fontSize: compact ? 10 : 12,
          }}
        >
          {query.isFetching
            ? 'Loading video…'
            : /cancelled/i.test(query.data?.status || status || '')
              ? 'Video generation cancelled'
              : /failed|error/i.test(query.data?.status || status || '')
                ? 'Video generation failed'
                : 'Video file is not available'}
        </StudioText>
        {error && !compact ? (
          <StudioText
            numberOfLines={3}
            style={{ textAlign: 'center', color: c.muted }}
          >
            {error}
          </StudioText>
        ) : null}
        {query.live && runId && !query.isFetching ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Reload ${label}`}
            onPress={() => query.refetch()}
            style={{ padding: 8 }}
          >
            <StudioText style={{ color: c.primary }}>Reload video</StudioText>
          </Pressable>
        ) : null}
        {onOpenDetails ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              failed ? 'View video failure details' : 'View video details'
            }
            onPress={onOpenDetails}
            style={{ padding: 8 }}
          >
            <StudioText style={{ color: c.primary }}>
              {failed ? 'View failure details' : 'View details'}
            </StudioText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}
