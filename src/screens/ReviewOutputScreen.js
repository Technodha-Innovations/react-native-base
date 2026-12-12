// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import LineIcon from '../components/common/LineIcon';
import Svg, { Path } from 'react-native-svg';
import { Alert, AppTextInput } from '../components/common/CommonComponents';
import {
  ChoiceGroup,
  DesignAsset,
  StudioButton,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  useImageViewer,
  ws,
} from '../components/workspace/WorkspaceComponents';
import BackendImage from '../components/workspace/BackendImage';
import BackendVideo from '../components/workspace/BackendVideo';
import WorkspaceDropdown from '../components/workspace/WorkspaceDropdown';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import { xtensoftApi } from '../services/xtensoftApi';
import { responseData, responseItems } from '../services/xtensoftModels';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import { reviewMediaSource } from '../services/reviewMedia';
import { saveReviewDownload } from '../services/reviewDownloads';
import {
  creditCost,
  imageAspectRatio,
  imageDownloadTiers,
  previewReview,
  regenerationCostKey,
  regenerationRequest,
  reviewRun,
  videoDownloadTiers,
} from '../features/review/reviewModel';

const actionPaths = {
  Open: 'M12 3h5v5M17 3l-9 9M8 3H3v14h14v-5',
  Download: 'M10 2v11M6 9l4 4 4-4M3 14v4h14v-4',
};
function ActionButton({ title, onPress, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      disabled={disabled}
      onPress={onPress}
      style={[styles.action, disabled && { opacity: 0.45 }]}
    >
      {actionPaths[title] ? (
        <Svg width={17} height={17} viewBox="0 0 20 20" accessible={false}>
          <Path
            d={actionPaths[title]}
            fill="none"
            stroke={c.text}
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      ) : null}
      <StudioText weight="600" style={styles.actionText}>
        {title}
      </StudioText>
    </Pressable>
  );
}
function reviewDate(value) {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime())) return '—';
  const pad = number => String(number).padStart(2, '0');
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function ReviewOutputScreen({ navigation, route }) {
  const runId =
    typeof route?.params?.runId === 'string' ? route.params.runId : '';
  const assetId =
    typeof route?.params?.assetId === 'string' ? route.params.assetId : '';
  return (
    <ReviewOutput
      key={runId || assetId || 'empty'}
      {...{ navigation, runId, assetId }}
    />
  );
}

function ReviewOutput({ navigation, runId, assetId }) {
  const window = useWindowDimensions();
  const wide = window.width >= 850 && window.fontScale < 1.4;
  const [current, setCurrent] = useState(0);
  const [changes, setChanges] = useState('');
  const [scope, setScope] = useState('all');
  const [slides, setSlides] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(null);
  const [showDownload, setShowDownload] = useState(false);
  const [tier, setTier] = useState('original');
  const locked = useRef(false);
  const confirming = useRef(false);
  const { open, viewer } = useImageViewer();
  const videoPlayer = useRef(null);
  const query = useXtensoftQuery(
    ['run', runId],
    async signal => reviewRun(await xtensoftApi.run(runId, signal)),
    {
      enabled: Boolean(runId),
      staleTime: 0,
      refetchInterval: request =>
        request.state.data?.processing ? 3000 : false,
    },
  );
  const costs = useXtensoftQuery(['credit-costs'], async signal =>
    responseItems(await xtensoftApi.creditCosts(signal)),
  );
  const run = query.live ? query.data : previewReview(assetId);
  const count = run?.localAsset ? 1 : run?.images.length || 0;
  useEffect(() => {
    setCurrent(index => Math.min(index, Math.max(0, count - 1)));
    setSlides(selected => selected.filter(index => index <= count));
  }, [count]);
  const image = run?.images[current];
  const imageSource = image ? reviewMediaSource(image, run.revision) : null;
  const hasMedia = run?.isVideo
    ? Boolean(run.video)
    : Boolean(run?.localAsset || count);
  const regenerationCost = run
    ? query.live
      ? creditCost(costs.data, regenerationCostKey(run))
      : 10
    : null;
  const tiers = run?.isVideo ? videoDownloadTiers : imageDownloadTiers;
  const selectedTier = tiers.find(option => option.key === tier) || tiers[0];
  const cached = run?.upscaledTiers.includes(selectedTier.key);
  const downloadCost =
    !selectedTier.costKey || cached
      ? 0
      : creditCost(costs.data, selectedTier.costKey);
  const eligibleForUpscaling = Boolean(run?.isVideo || run?.type === 'Image');
  const availableTiers = eligibleForUpscaling ? tiers : [tiers[0]];
  const costLabel = value =>
    value === null
      ? 'Cost unavailable'
      : value === 0
        ? 'Free'
        : `${value} credits`;
  const missing = query.live ? !runId : !run;

  function previewOnly() {
    Alert.alert(
      'Preview output',
      'Sign in to your connected workspace to use this action.',
    );
  }
  async function openMedia() {
    setError('');
    if (!run?.isVideo) {
      if (run?.localAsset || imageSource)
        open(run.localAsset || imageSource, run.title);
      return;
    }
    // Videos open full screen inside the app, never in an external browser.
    videoPlayer.current?.openFullScreen();
  }
  function confirm(title, message, action) {
    if (locked.current || confirming.current) return;
    confirming.current = true;
    Alert.alert(
      title,
      message,
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            confirming.current = false;
          },
        },
        {
          text: 'Confirm',
          onPress: () => {
            confirming.current = false;
            action();
          },
        },
      ],
      {
        onDismiss: () => {
          confirming.current = false;
        },
      },
    );
  }
  function regenerate() {
    if (!run || locked.current || run.processing) return;
    setError('');
    setNotice('');
    let body;
    try {
      body = regenerationRequest(changes, scope, slides, count);
    } catch (failure) {
      setError(failure.message);
      return;
    }
    if (!query.live) {
      previewOnly();
      return;
    }
    if (regenerationCost === null) {
      setError('Load the credit cost before regenerating.');
      return;
    }
    confirm(
      'Confirm regeneration',
      `This uses ${regenerationCost} credits and creates a new revision.${scope === 'specific' ? ` ${body.slide_numbers.length} selected images will be regenerated.` : ''}`,
      async () => {
        if (locked.current) return;
        locked.current = true;
        setBusy('regeneration');
        try {
          await xtensoftApi.regenerate(runId, body);
          const updated = await query.refetch();
          setChanges('');
          setSlides([]);
          setScope('all');
          setNotice(
            updated.data?.revision > run.revision && !updated.data?.processing
              ? 'New revision generated.'
              : 'Regeneration requested. Your output will update here.',
          );
          await refreshWorkspaceData();
        } catch (failure) {
          setError(
            failure.message ||
              'Unable to regenerate. Your existing output has been kept.',
          );
          await query.refetch();
        } finally {
          locked.current = false;
          setBusy(null);
        }
      },
    );
  }
  async function downloadOriginal() {
    if (!query.live) {
      previewOnly();
      return;
    }
    if (locked.current) return;
    locked.current = true;
    setBusy('download');
    setError('');
    setNotice('');
    try {
      // Refresh signed URLs before downloading the selected file.
      const refreshed = await query.refetch();
      if (refreshed.error) throw refreshed.error;
      const latest = refreshed.data;
      await saveFile(latest?.isVideo ? latest.video : latest?.images[current]);
    } catch (failure) {
      setError(failure.message);
    } finally {
      locked.current = false;
      setBusy(null);
    }
  }
  async function saveFile(value) {
    const result = await saveReviewDownload(value, {
      title: run.title,
      isVideo: run.isVideo,
      tier: selectedTier.key,
    });
    if (result.saved) {
      setShowDownload(false);
      setNotice(`Saved ${result.fileName}`);
    }
  }
  function download() {
    if (locked.current || busy) return;
    if (!query.live) {
      previewOnly();
      return;
    }
    if (selectedTier.key === 'original') {
      downloadOriginal();
      return;
    }
    if (downloadCost === null) return;
    confirm(
      'Confirm download',
      `${selectedTier.label}: ${downloadCost} credits.${cached ? ' Your saved file will be reused.' : ' This creates an upscaled version of your output.'}`,
      async () => {
        if (locked.current) return;
        locked.current = true;
        setBusy('upscale');
        setError('');
        setNotice('');
        try {
          const result = responseData(
            await xtensoftApi.upscale(
              runId,
              selectedTier.key,
              Boolean(run.video),
            ),
          );
          refreshWorkspaceData().catch(() => {});
          await saveFile(result?.file);
        } catch (failure) {
          setError(failure.message || 'Unable to prepare your download.');
        } finally {
          locked.current = false;
          setBusy(null);
        }
      },
    );
  }
  const main = run ? (
    <StudioCard style={[styles.mediaCard, wide && { flex: 2 }]}>
      <View style={styles.panelHeading}>
        <StudioText weight="600" style={[styles.sectionTitle, { flex: 1 }]}>
          {run.isVideo
            ? 'Generated video'
            : count > 1
              ? 'Generated images'
              : 'Generated image'}
        </StudioText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Download"
          accessibilityState={{
            expanded: showDownload,
            disabled: !hasMedia || Boolean(busy),
          }}
          disabled={!hasMedia || Boolean(busy)}
          onPress={() => {
            setShowDownload(value => !value);
            setTier('original');
          }}
          hitSlop={6}
          style={[
            styles.iconAction,
            showDownload && styles.iconActionActive,
            (!hasMedia || busy) && { opacity: 0.45 },
          ]}
        >
          <LineIcon name="download" size={20} color={c.primary} />
        </Pressable>
      </View>
      {showDownload ? (
        <View style={styles.download}>
          <StudioText weight="600">
            {run.isVideo ? 'Download video' : 'Download image'}
          </StudioText>
          <WorkspaceDropdown
            label="Download size"
            triggerLabel="Download size"
            value={tier}
            options={availableTiers.map(option => ({
              value: option.key,
              label: `${option.label} — ${costLabel(!option.costKey || run.upscaledTiers.includes(option.key) ? 0 : creditCost(costs.data, option.costKey))}`,
            }))}
            onChange={setTier}
            disabled={Boolean(busy)}
          />
          <StudioText style={styles.muted}>
            {selectedTier.detail} · {costLabel(downloadCost)}. Choose where to
            save the file on your phone.
          </StudioText>
          <View style={styles.actions}>
            <ActionButton
              title="Cancel download"
              onPress={() => setShowDownload(false)}
              disabled={Boolean(busy)}
            />
            <StudioButton
              title="Download file"
              icon="download"
              onPress={download}
              loading={busy === 'upscale' || busy === 'download'}
              disabled={Boolean(busy) || downloadCost === null}
            />
          </View>
        </View>
      ) : null}
      <View
        style={[
          styles.imageFrame,
          { aspectRatio: imageAspectRatio(run.aspectRatio) },
        ]}
      >
        {run.isVideo ? (
          <BackendVideo
            ref={videoPlayer}
            source={reviewMediaSource(run.video, run.revision)}
            poster={imageSource}
            label="video"
            onRetrySource={async () => {
              const result = reviewRun(await xtensoftApi.run(runId));
              return result.video;
            }}
            style={StyleSheet.absoluteFill}
          />
        ) : run.localAsset ? (
          <DesignAsset
            id={run.localAsset}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
            label="Generated image"
          />
        ) : (
          <BackendImage
            source={imageSource}
            label={`Generated image ${current + 1}`}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
          />
        )}
        {!run.isVideo && hasMedia ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open image full size"
            onPress={openMedia}
            style={StyleSheet.absoluteFill}
          />
        ) : null}
      </View>
      <View style={ws.between}>
        <StudioText style={styles.muted}>
          {run.isVideo
            ? 'Video'
            : `${count} ${count === 1 ? 'image' : 'images'}`}
        </StudioText>
        <StudioText style={styles.muted}>{run.aspectRatio || '—'}</StudioText>
      </View>
      {count > 1 && !run.isVideo ? (
        <View style={styles.thumbnails}>
          {run.images.map((uri, index) => (
            <Pressable
              key={index}
              accessibilityRole="radio"
              accessibilityLabel={`View image ${index + 1}`}
              accessibilityState={{ checked: current === index }}
              onPress={() => setCurrent(index)}
              style={[
                styles.thumbnail,
                current === index && { borderColor: c.primary, borderWidth: 2 },
              ]}
            >
              <BackendImage
                source={reviewMediaSource(uri, run.revision)}
                label={`Thumbnail ${index + 1}`}
                compact
                style={{ width: '100%', height: '100%' }}
              />
            </Pressable>
          ))}
        </View>
      ) : null}
    </StudioCard>
  ) : null;
  const side = run ? (
    <View style={[styles.side, wide && { flex: 1 }]}>
      <StudioCard>
        <StudioText weight="600" style={styles.sectionTitle}>
          Asset Details
        </StudioText>
        <View style={styles.details}>
          {[
            ['Product name', run.title],
            ['Generation type', run.type],
            ['Revision', `v${run.revision}`],
            ['Created at', reviewDate(run.createdAt)],
          ].map(([label, value]) => (
            <View key={label} style={styles.detail}>
              <StudioText weight="600" style={styles.detailLabel}>
                {label.toUpperCase()}
              </StudioText>
              <StudioText weight="600" style={styles.detailValue}>
                {value}
              </StudioText>
            </View>
          ))}
        </View>
      </StudioCard>
      {['caption', 'hashtags', 'cta'].some(key => run.postData[key]?.length) ? (
        <StudioCard>
          <StudioText weight="600" style={styles.sectionTitle}>
            Post data
          </StudioText>
          {['caption', 'hashtags', 'cta']
            .filter(key => run.postData[key]?.length)
            .map(key => (
              <View key={key} style={{ gap: 6 }}>
                <StudioText weight="600" style={styles.detailLabel}>
                  {key.toUpperCase()}
                </StudioText>
                <StudioText selectable>
                  {Array.isArray(run.postData[key])
                    ? run.postData[key].join(' ')
                    : run.postData[key]}
                </StudioText>
              </View>
            ))}
        </StudioCard>
      ) : null}
      <StudioCard>
        {run.lastError ? (
          <StudioText accessibilityRole="alert" style={{ color: c.danger }}>
            {run.lastError} Your existing output has been kept.
          </StudioText>
        ) : null}
        <StudioText weight="600">Changes required</StudioText>
        <AppTextInput
          accessibilityLabel="Changes required"
          value={changes}
          onChangeText={value => {
            setChanges(value);
            setError('');
            setNotice('');
          }}
          placeholder="Example: Change the model pose and keep the product unchanged."
          multiline
          maxLength={3000}
          editable={!busy && !run.processing}
          textAlignVertical="top"
          style={styles.feedback}
          containerStyle={{ marginVertical: 0 }}
        />
        {count > 1 && !run.isVideo ? (
          <>
            <ChoiceGroup
              options={['Entire carousel', 'Selected images']}
              value={scope === 'all' ? 'Entire carousel' : 'Selected images'}
              onChange={value =>
                setScope(value === 'Entire carousel' ? 'all' : 'specific')
              }
            />
            {scope === 'specific' ? (
              <View style={styles.slidePicker}>
                {run.images.map((_, index) => (
                  <Pressable
                    key={index}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`Regenerate image ${index + 1}`}
                    accessibilityState={{ checked: slides.includes(index + 1) }}
                    onPress={() =>
                      setSlides(selected =>
                        selected.includes(index + 1)
                          ? selected.filter(number => number !== index + 1)
                          : [...selected, index + 1],
                      )
                    }
                    style={[
                      styles.action,
                      slides.includes(index + 1) && styles.selectedSlide,
                    ]}
                  >
                    <StudioText>Image {index + 1}</StudioText>
                  </Pressable>
                ))}
              </View>
            ) : null}
          </>
        ) : null}
        {costs.isError && costs.live ? (
          <WorkspaceRequestState query={costs}>{null}</WorkspaceRequestState>
        ) : null}
        <StudioText style={styles.muted}>
          {regenerationCost === null
            ? costs.isPending
              ? 'Loading regeneration credit cost…'
              : 'Regeneration credit cost is unavailable.'
            : `Regeneration uses ${regenerationCost} credits and creates a new revision.`}
        </StudioText>
        {regenerationCost === null && !costs.isPending && !costs.isError ? (
          <ActionButton
            title="Retry credit cost"
            onPress={() => costs.refetch()}
          />
        ) : null}
        <StudioButton
          title={
            run.processing || busy === 'regeneration'
              ? 'Regenerating…'
              : `Regenerate${regenerationCost === null ? '' : ` · ${regenerationCost} credits`}`
          }
          icon={null}
          onPress={regenerate}
          loading={busy === 'regeneration'}
          disabled={
            Boolean(busy) || run.processing || regenerationCost === null
          }
        />
      </StudioCard>
    </View>
  ) : null;
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="ContentLibrary"
      pageTitle="Review Output"
      contentStyle={styles.content}
    >
      <View style={styles.heading}>
        <StudioText
          accessibilityRole="header"
          weight="600"
          style={styles.title}
        >
          Review Output
        </StudioText>
        <StudioText style={styles.subtitle}>
          Approve, refine or regenerate the assets produced by your latest
          batch.
        </StudioText>
      </View>
      {missing ? (
        <StudioCard>
          <StudioText>
            No output selected. Open an item from your Content Library.
          </StudioText>
        </StudioCard>
      ) : (
        <WorkspaceRequestState
          query={{ ...query, isError: query.isError && !query.data }}
        >
          {run ? (
            <>
              <View style={styles.trail}>
                <View style={{ flex: 1, gap: 5 }}>
                  <StudioText style={styles.muted}>{run.source} ›</StudioText>
                  <StudioText weight="600">{run.title}</StudioText>
                </View>
                <View
                  style={[
                    styles.status,
                    run.processing && { backgroundColor: c.pale },
                    run.status === 'Failed' && { backgroundColor: '#FFF0F1' },
                  ]}
                >
                  <StudioText
                    weight="600"
                    style={{
                      color:
                        run.status === 'Failed'
                          ? c.danger
                          : run.processing
                            ? c.primary
                            : '#128763',
                      fontSize: 12,
                    }}
                  >
                    ● {run.status}
                  </StudioText>
                </View>
              </View>
              {query.isError && query.data ? (
                <View>
                  <StudioText
                    accessibilityRole="alert"
                    style={{ color: c.danger }}
                  >
                    Could not refresh this output. Your last loaded revision is
                    shown.
                  </StudioText>
                  <ActionButton
                    title="Retry review"
                    onPress={() => query.refetch()}
                  />
                </View>
              ) : null}
              {error ? (
                <StudioText
                  accessibilityRole="alert"
                  style={{ color: c.danger }}
                >
                  {error}
                </StudioText>
              ) : null}
              {notice ? (
                <StudioText
                  accessibilityRole="alert"
                  style={{ color: c.success }}
                >
                  {notice}
                </StudioText>
              ) : null}
              <View
                style={[
                  styles.layout,
                  wide && { flexDirection: 'row', alignItems: 'flex-start' },
                ]}
              >
                {main}
                {side}
              </View>
            </>
          ) : null}
        </WorkspaceRequestState>
      )}
      {viewer}
    </WorkspaceScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 16 },
  heading: { gap: 10, paddingTop: 10 },
  title: { fontSize: 30, lineHeight: 39 },
  subtitle: { color: c.muted, fontSize: 13, lineHeight: 21 },
  trail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingBottom: 18,
    borderBottomWidth: 1,
    borderColor: c.border,
  },
  status: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#EAFBF5',
    borderRadius: 20,
  },
  layout: { gap: 14 },
  mediaCard: { minWidth: 0 },
  side: { gap: 14, minWidth: 0 },
  panelHeading: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconAction: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionActive: { borderColor: c.primary, backgroundColor: c.pale },
  widePanelHeading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: { fontSize: 18, lineHeight: 25 },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  action: {
    flexDirection: 'row',
    gap: 7,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  actionText: { fontSize: 12, lineHeight: 18 },
  imageFrame: {
    width: '100%',
    maxHeight: 800,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    overflow: 'hidden',
    backgroundColor: c.background,
  },
  muted: { fontSize: 12, lineHeight: 19, color: c.muted },
  thumbnails: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbnail: {
    width: 60,
    height: 76,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    overflow: 'hidden',
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: c.background,
    borderRadius: 14,
    padding: 14,
    gap: 16,
  },
  detail: { width: '45%', gap: 8 },
  detailLabel: { fontSize: 10, lineHeight: 15, color: c.muted },
  detailValue: { fontSize: 13, lineHeight: 21 },
  feedback: {
    minHeight: 135,
    borderColor: c.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    lineHeight: 22,
    color: c.text,
    backgroundColor: c.surface,
  },
  slidePicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  selectedSlide: { borderColor: c.primary, backgroundColor: c.pale },
  download: {
    padding: 14,
    gap: 14,
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 12,
    backgroundColor: c.background,
  },
});
