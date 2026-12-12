// created by Lakshit Desai
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import LineIcon from '../common/LineIcon';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '../common/CommonComponents';
import { StudioCard, StudioText } from './WorkspaceComponents';
import { PlanningButton } from './PlanningComponents';
import BackendVideo from './BackendVideo';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { planningApi } from '../../services/planningApi';
import { xtensoftApi } from '../../services/xtensoftApi';
import { reviewRun } from '../../features/review/reviewModel';
import { saveReviewDownload } from '../../services/reviewDownloads';
import { mediaUrl } from '../../features/planning/planningModel';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

function useSlideImage(slotId, revision, uri) {
  return useXtensoftQuery(
    ['review-slide', slotId, revision, uri],
    signal => planningApi.apiImage([uri], signal),
    { enabled: Boolean(uri), staleTime: 300000 },
  );
}

function MediaFrame({ query, label, aspectRatio = 1, onPress, empty }) {
  const content = query.data ? (
    <Image
      source={{ uri: query.data }}
      accessibilityLabel={label}
      resizeMode="contain"
      style={StyleSheet.absoluteFill}
    />
  ) : query.isFetching ? (
    <ActivityIndicator
      color={c.primary}
      accessibilityLabel={`Loading ${label}`}
    />
  ) : (
    <View style={{ alignItems: 'center', gap: 8, padding: 16 }}>
      <StudioText style={styles.muted}>{empty}</StudioText>
      {query.isError || query.isSuccess ? (
        <PlanningButton
          secondary
          title="Retry"
          icon="refresh"
          onPress={() => query.refetch()}
          style={{ minHeight: 36, paddingHorizontal: 16 }}
        />
      ) : null}
    </View>
  );
  return onPress && query.data ? (
    <Pressable
      accessibilityRole="imagebutton"
      accessibilityLabel={`Open ${label} full size`}
      onPress={onPress}
      style={[styles.frame, { aspectRatio }]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={[styles.frame, { aspectRatio }]}>{content}</View>
  );
}

function SlideChip({
  slotId,
  revision,
  image,
  index,
  total,
  selected,
  onPress,
}) {
  const query = useSlideImage(slotId, revision, mediaUrl(image));
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={`Slide ${index + 1} of ${total}`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <View style={styles.chipThumb}>
        {query.data ? (
          <Image
            source={{ uri: query.data }}
            accessible={false}
            resizeMode="cover"
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
      <StudioText
        weight={selected ? '600' : '400'}
        style={[styles.chipText, selected && { color: c.primary }]}
      >
        Slide {index + 1} of {total}
      </StudioText>
    </Pressable>
  );
}

export default function ReviewMediaPanel({
  item,
  slotId,
  title,
  onRetryVideo,
}) {
  const ownImages = (item.images || []).filter(mediaUrl);
  // Some revisions only reference their generation run; its detail lists
  // the generated slides.
  const runQuery = useXtensoftQuery(
    ['run', item.run_id],
    async signal => reviewRun(await xtensoftApi.run(item.run_id, signal)),
    {
      enabled: Boolean(item.run_id) && !ownImages.length && !item.video_url,
      staleTime: 60000,
    },
  );
  const images = ownImages.length
    ? ownImages
    : (runQuery.data?.images || []).filter(mediaUrl);
  const revision = item.revision_id || '';
  const [slide, setSlide] = useState(0);
  const [fullSize, setFullSize] = useState(false);
  const [downloading, setDownloading] = useState(false);
  useEffect(() => setSlide(0), [revision]);
  const current = images[Math.min(slide, Math.max(images.length - 1, 0))];
  const original = useXtensoftQuery(
    ['slot-original-photo', slotId, item.version],
    signal => planningApi.slotPhoto(slotId, item.version, signal),
    { enabled: Boolean(slotId), staleTime: 300000 },
  );
  const generated = useSlideImage(slotId, revision, mediaUrl(current));
  const format = String(
    item.post_format || item.format || (item.video_url ? 'reel' : 'carousel'),
  ).toUpperCase();
  async function download(list) {
    if (downloading) return;
    setDownloading(true);
    try {
      for (const [index, image] of list) {
        const result = await saveReviewDownload(mediaUrl(image), {
          title: `${title || 'post'}-slide-${index + 1}`,
          isVideo: false,
        });
        if (result.cancelled) break;
      }
    } catch (failure) {
      Alert.alert('Unable to download', failure.message || 'Please try again.');
    } finally {
      setDownloading(false);
    }
  }
  return (
    <>
      <StudioCard style={styles.card} testID="review-source-photo">
        <StudioText weight="600" style={styles.eyebrow}>
          SOURCE
        </StudioText>
        <StudioText weight="600" style={styles.heading}>
          Original photo
        </StudioText>
        <MediaFrame
          query={original}
          label="Original garment photo"
          empty="Original photo is not available."
        />
      </StudioCard>
      <StudioCard style={styles.card} testID="review-generated-preview">
        <StudioText weight="600" style={styles.eyebrow}>
          GENERATED · {format}
        </StudioText>
        <StudioText weight="600" style={styles.heading}>
          AI preview
        </StudioText>
        {item.video_url ? (
          <BackendVideo
            source={item.video_url}
            label="Generated reel preview"
            onRetrySource={onRetryVideo || (async () => item.video_url)}
            style={{ width: '100%', aspectRatio: 9 / 16 }}
          />
        ) : images.length ? (
          <>
            <View style={styles.toolbar}>
              <StudioText weight="600" style={{ fontSize: 14 }}>
                Slide {Math.min(slide, images.length - 1) + 1} of{' '}
                {images.length}
              </StudioText>
              <View style={styles.actions}>
                <PlanningButton
                  secondary
                  title="Open full size"
                  icon="eye"
                  disabled={!generated.data}
                  onPress={() => setFullSize(true)}
                  style={styles.smallButton}
                />
                <PlanningButton
                  secondary
                  title="Download"
                  icon="download"
                  loading={downloading}
                  onPress={() => download([[slide, current]])}
                  style={styles.smallButton}
                />
                {images.length > 1 ? (
                  <PlanningButton
                    secondary
                    title="Download all"
                    icon="download"
                    disabled={downloading}
                    onPress={() =>
                      download(images.map((image, index) => [index, image]))
                    }
                    style={styles.smallButton}
                  />
                ) : null}
              </View>
            </View>
            <MediaFrame
              query={generated}
              label={`Generated slide ${slide + 1}`}
              aspectRatio={4 / 5}
              onPress={() => setFullSize(true)}
              empty="This slide could not be loaded."
            />
            {images.length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8 }}
                accessibilityRole="tablist"
              >
                {images.map((image, index) => (
                  <SlideChip
                    key={mediaUrl(image)}
                    slotId={slotId}
                    revision={revision}
                    image={image}
                    index={index}
                    total={images.length}
                    selected={index === slide}
                    onPress={() => setSlide(index)}
                  />
                ))}
              </ScrollView>
            ) : null}
          </>
        ) : (
          <View style={[styles.frame, { aspectRatio: 4 / 5 }]}>
            {runQuery.isFetching ? (
              <ActivityIndicator
                color={c.primary}
                accessibilityLabel="Loading generated slides"
              />
            ) : (
              <StudioText style={styles.muted}>
                Generated media is not available for review yet.
              </StudioText>
            )}
          </View>
        )}
      </StudioCard>
      <Modal
        visible={fullSize}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setFullSize(false)}
      >
        <SafeAreaView style={styles.viewer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close full size image"
            onPress={() => setFullSize(false)}
            style={styles.close}
          >
            <LineIcon name="close" size={26} color="white" />
          </Pressable>
          {generated.data ? (
            <Image
              source={{ uri: generated.data }}
              accessibilityLabel={`Generated slide ${slide + 1} full size`}
              resizeMode="contain"
              style={{ flex: 1, width: '100%' }}
            />
          ) : null}
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: 8, borderWidth: 1, borderColor: '#DDE2F1' },
  eyebrow: { color: c.muted, fontSize: 10, letterSpacing: 0.8 },
  heading: { fontSize: 16, lineHeight: 22, color: c.text, marginBottom: 4 },
  muted: { color: c.muted, fontSize: 11, textAlign: 'center' },
  frame: {
    width: '100%',
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F3F4F8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toolbar: { gap: 10 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  smallButton: { minHeight: 38, flexGrow: 1 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 6,
    paddingRight: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DEE3F3',
    backgroundColor: 'white',
  },
  chipSelected: { borderColor: c.primary, backgroundColor: '#F3F4FE' },
  chipThumb: {
    width: 36,
    height: 44,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#EEF0FC',
  },
  chipText: { fontSize: 11, color: c.text },
  viewer: { flex: 1, backgroundColor: 'rgba(0,0,0,0.94)' },
  close: {
    alignSelf: 'flex-end',
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    margin: 8,
  },
});
