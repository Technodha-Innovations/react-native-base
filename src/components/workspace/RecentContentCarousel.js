// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import LineIcon from '../common/LineIcon';
import { DesignAsset, StudioCard, StudioText, ws } from './WorkspaceComponents';
import BackendImage from './BackendImage';
import RunVideo from './RunVideo';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../../designSystem/tokens/workspaceTokens';

const gap = 12;
export default function RecentContentCarousel({
  items,
  onLibrary,
  onReview,
  onVideoDetails = onReview,
  onRemove,
  removing,
}) {
  const window = useWindowDimensions();
  const [width, setWidth] = useState(Math.max(1, window.width - 32));
  const [active, setActive] = useState(0);
  const selected = useRef(0);
  const list = useRef(null);
  useEffect(() => {
    const index = Math.max(0, Math.min(selected.current, items.length - 1));
    selected.current = index;
    setActive(index);
    list.current?.scrollToOffset({
      offset: index * (width + gap),
      animated: false,
    });
  }, [items.length, width]);
  function select(index, scroll = false) {
    const next = Math.max(0, Math.min(index, items.length - 1));
    selected.current = next;
    setActive(next);
    if (scroll)
      list.current?.scrollToOffset({
        offset: next * (width + gap),
        animated: true,
      });
  }
  return (
    <View style={styles.section}>
      <View style={ws.between}>
        <StudioText weight="600" style={styles.heading}>
          Recent content
        </StudioText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Content Library"
          onPress={onLibrary}
        >
          <StudioText weight="600" style={[ws.link, { fontSize: 12 }]}>
            Content Library
          </StudioText>
        </Pressable>
      </View>
      {items.length ? (
        <>
          <FlatList
            ref={list}
            testID="dashboard-recent-carousel"
            accessibilityLabel="Recent content slides"
            horizontal
            data={items}
            extraData={[active, removing, width]}
            keyExtractor={(item, index) =>
              `${item.id || item.assetId || 'recent'}:${index}`
            }
            showsHorizontalScrollIndicator={false}
            snapToInterval={width + gap}
            decelerationRate="fast"
            disableIntervalMomentum
            onLayout={event => {
              const size = event.nativeEvent.layout.width;
              if (size > 0) setWidth(size);
            }}
            onMomentumScrollEnd={event =>
              select(
                Math.round(event.nativeEvent.contentOffset.x / (width + gap)),
              )
            }
            ItemSeparatorComponent={() => <View style={{ width: gap }} />}
            renderItem={({ item, index }) => {
              const date = new Date(item.createdAt);
              const dateText = Number.isFinite(date.getTime())
                ? date.toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : 'Date unavailable';
              const statusColor = /failed|error/i.test(item.status)
                ? '#FFB9C2'
                : /processing|pending/i.test(item.status)
                  ? '#FFE09A'
                  : '#78F5F9';
              const canReview = Boolean(item.id || item.assetId);
              const dimensions =
                Number(item.width) > 0 && Number(item.height) > 0
                  ? `${item.width} × ${item.height}`
                  : '';
              return (
                <View
                  testID={`recent-content-card-${index}`}
                  style={[styles.card, { width }]}
                >
                  <View style={styles.preview}>
                    {item.isVideo && active === index ? (
                      <RunVideo
                        runId={item.id}
                        source={item.video}
                        poster={item.preview}
                        status={item.status}
                        lastError={item.lastError}
                        label={item.title}
                        compact
                        onOpenDetails={() => onVideoDetails(item)}
                        style={styles.media}
                      />
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${item.assetId ? 'Review' : 'Preview'} ${item.title}`}
                        disabled={!canReview}
                        onPress={() => onReview(item)}
                        style={styles.media}
                      >
                        {item.assetId ? (
                          <DesignAsset
                            id={item.assetId}
                            style={styles.media}
                            resizeMode="cover"
                          />
                        ) : (
                          <BackendImage
                            source={item.preview}
                            label={item.title}
                            style={styles.media}
                            resizeMode="cover"
                          />
                        )}
                      </Pressable>
                    )}
                    {!item.isVideo ? (
                      <View pointerEvents="none" style={styles.shade} />
                    ) : null}
                    <View
                      pointerEvents="none"
                      accessible
                      accessibilityLabel={item.isVideo ? 'Video' : 'Image'}
                      style={styles.typeIcon}
                    >
                      <LineIcon
                        name={item.isVideo ? 'video' : 'image'}
                        size={16}
                        color="white"
                      />
                    </View>
                    <View
                      pointerEvents="none"
                      style={[
                        styles.bottomBadges,
                        item.isVideo && active === index && { display: 'none' },
                      ]}
                    >
                      <View style={styles.status}>
                        <View
                          style={[styles.dot, { backgroundColor: statusColor }]}
                        />
                        <StudioText
                          weight="600"
                          style={[styles.statusText, { color: statusColor }]}
                        >
                          {item.status}
                        </StudioText>
                      </View>
                      {dimensions ? (
                        <View style={styles.resolution}>
                          <StudioText style={styles.resolutionText}>
                            {dimensions}
                          </StudioText>
                        </View>
                      ) : null}
                    </View>
                  </View>
                  <View style={styles.info}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <StudioText
                        weight="600"
                        numberOfLines={2}
                        style={styles.title}
                      >
                        {item.title}
                      </StudioText>
                      <StudioText style={styles.date}>
                        {dateText}
                        {Number.isFinite(item.generationCount)
                          ? ` • ${item.generationCount} ${item.generationCount === 1 ? 'generation' : 'generations'}`
                          : ''}
                      </StudioText>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={
                        item.assetId ? 'View asset' : `Review ${item.title}`
                      }
                      onPress={() => onReview(item)}
                      disabled={!canReview}
                      style={styles.action}
                    >
                      <DesignAsset id="asset-view" />
                    </Pressable>
                    {onRemove ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          item.assetId ? 'Delete asset' : `Delete ${item.title}`
                        }
                        disabled={!canReview || Boolean(removing)}
                        onPress={() => onRemove(item)}
                        style={styles.action}
                      >
                        {removing === item.id ? (
                          <ActivityIndicator size="small" color={c.error} />
                        ) : (
                          <LineIcon name="trash" size={18} color={c.error} />
                        )}
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            }}
          />
          <View
            style={styles.pagination}
            accessibilityLabel={`Recent content ${active + 1} of ${items.length}`}
          >
            {items.map((item, index) => (
              <Pressable
                key={`${item.id || item.assetId}:${index}`}
                accessibilityRole="button"
                accessibilityLabel={`Show recent content ${index + 1} of ${items.length}`}
                accessibilityState={{ selected: index === active }}
                hitSlop={8}
                onPress={() => select(index, true)}
              >
                <View
                  style={[styles.pageDot, index === active && styles.activeDot]}
                />
              </Pressable>
            ))}
          </View>
        </>
      ) : (
        <StudioCard>
          <StudioText style={styles.empty}>No recent content.</StudioText>
        </StudioCard>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  section: { paddingHorizontal: 16, gap: 12 },
  heading: {
    fontFamily: f.semibold,
    fontSize: 18,
    lineHeight: 24,
    color: '#121938',
    letterSpacing: -0.18,
  },
  card: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: c.surface,
    boxShadow: '0px 1px 2px rgba(0,0,0,0.05)',
  },
  preview: { height: 176, overflow: 'hidden', backgroundColor: c.pale },
  media: { width: '100%', height: 176 },
  shade: {
    ...StyleSheet.absoluteFill,
    experimental_backgroundImage:
      'linear-gradient(0deg, rgba(0,0,0,0.6), transparent 50%, transparent)',
  },
  // Same thumbnail language as the Content Library: a small media-type icon
  // in the top-right corner and nothing else over the poster.
  typeIcon: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(25,34,52,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBadges: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(17,22,56,0.8)',
    borderRadius: 99,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, lineHeight: 14, letterSpacing: 0.44 },
  resolution: {
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  resolutionText: { color: 'white', fontSize: 11, lineHeight: 14 },
  info: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    color: '#121938',
    letterSpacing: -0.08,
  },
  date: { fontSize: 12, lineHeight: 18, color: '#474555' },
  action: {
    width: 36,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagination: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    paddingTop: 4,
    paddingBottom: 12,
  },
  pageDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#DDE1FF' },
  activeDot: { width: 24, backgroundColor: c.violet },
  empty: { fontSize: 12, lineHeight: 18, textAlign: 'center', color: c.muted },
});
