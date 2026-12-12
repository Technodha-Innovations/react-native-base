// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { Alert } from '../components/common/CommonComponents';
import {
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import BackendImage from '../components/workspace/BackendImage';
import MonthPicker from '../components/workspace/MonthPicker';
import LineIcon from '../components/common/LineIcon';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import {
  EmptyPlanning,
  PlanningButton,
  PlanningCheck,
  PlanningNote,
  PlanningRadioGroup,
  Pagination,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import {
  listData,
  monthOptions,
  slotTitle,
  actionKey,
  quotaRemaining,
  formatSchedule,
} from '../features/planning/planningModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import {
  studioSelection,
  studioSources,
} from '../features/planning/studioSources';
import { responseData } from '../services/xtensoftModels';
import { planningApi } from '../services/planningApi';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import {
  goBackInWorkspace,
  openWorkspaceTab,
} from '../navigation/workspaceNavigation';

export default function PlanMonthScreen({ navigation }) {
  const [month, setMonth] = useState(monthOptions()[0].value);
  const [photos, setPhotos] = useState([]);
  const [addingPhoto, setAddingPhoto] = useState(true);
  const [picking, setPicking] = useState(false);
  const pickerLock = useRef(false);
  const [clearImages, setClearImages] = useState(false);
  const [rights, setRights] = useState(false);
  const [sourcePicker, setSourcePicker] = useState(false);
  const [sourcePage, setSourcePage] = useState(1);
  const [picked, setPicked] = useState({});
  const [preview, setPreview] = useState(null);
  const [planBody, setPlanBody] = useState(null);
  const [applyResult, setApplyResult] = useState(null);
  const applyKey = useRef(null);
  const studioPicking = useRef(false);
  const nextPhoto = useRef(0);
  const access = usePlanningAccess();
  const action = usePlanningAction({
    onConflict: async () => {
      setPreview(null);
      setPlanBody(null);
      applyKey.current = null;
      await refreshWorkspaceData();
    },
  });
  const quota = useXtensoftQuery(
    ['calendar-quota', month],
    async signal => responseData(await planningApi.quota(month, signal)),
    { enabled: access.provider },
  );
  const source = useXtensoftQuery(
    ['planning-studio-photos', sourcePage],
    async signal =>
      studioSources(
        await planningApi.studioImages(
          { page: sourcePage, page_size: 20 },
          signal,
        ),
        sourcePage,
        20,
      ),
    { enabled: sourcePicker && access.provider, staleTime: 0 },
  );
  // The monthly allowance decides each new photo's format: carousel until its
  // allowance is used, then reel. A null allowance means the server did not
  // say, so nothing is limited here (the server checks again).
  const allowed = {
    carousel: quotaRemaining(quota.data, 'carousel'),
    reel: quotaRemaining(quota.data, 'reel'),
  };
  function leftFor(kind, list = photos, skipKey) {
    if (allowed[kind] === null || allowed[kind] === undefined) return Infinity;
    const used = list.filter(
      photo => photo.key !== skipKey && [kind, 'both'].includes(photo.format),
    ).length;
    return allowed[kind] - used;
  }
  const capacity =
    Math.max(0, leftFor('carousel')) + Math.max(0, leftFor('reel'));
  function withFormats(additions) {
    const list = [...photos];
    const added = [];
    additions.forEach(photo => {
      const format =
        leftFor('carousel', list) > 0
          ? 'carousel'
          : leftFor('reel', list) > 0
            ? 'reel'
            : null;
      if (!format) return;
      const next = { ...photo, format };
      list.push(next);
      added.push(next);
    });
    if (added.length < additions.length)
      Alert.alert(
        'Monthly allowance reached',
        `${additions.length - added.length} ${additions.length - added.length === 1 ? 'photo was' : 'photos were'} not added because your carousel and reel allowance for this month is used up.`,
      );
    return added;
  }
  function openSourcePicker() {
    if (action.busy || picking) return;
    if (capacity <= 0) return allowanceFull();
    studioPicking.current = false;
    setPicked({});
    setSourcePage(1);
    setSourcePicker(true);
  }
  // Studio photos are picked with checkboxes, across pages, then added at once.
  function togglePicked(item) {
    if (!item.runId || action.busy) return;
    setPicked(current => {
      const next = { ...current };
      if (next[item.runId]) delete next[item.runId];
      else if (Object.keys(next).length < capacity) next[item.runId] = item;
      return next;
    });
  }
  function togglePage(items) {
    const usable = items.filter(item => item.runId);
    const all = usable.length && usable.every(item => picked[item.runId]);
    setPicked(current => {
      const next = { ...current };
      usable.forEach(item => {
        if (all) delete next[item.runId];
        else if (next[item.runId] || Object.keys(next).length < capacity)
          next[item.runId] = item;
      });
      return next;
    });
  }
  function addPicked() {
    const items = Object.values(picked);
    if (
      !access.provider ||
      action.busy ||
      studioPicking.current ||
      !items.length
    )
      return;
    studioPicking.current = true;
    const additions = withFormats(
      items.map(item =>
        studioSelection(item, `studio:${item.runId}:${++nextPhoto.current}`),
      ),
    );
    setPhotos(current => [...current, ...additions]);
    setPicked({});
    setAddingPhoto(false);
    setClearImages(false);
    setRights(false);
    setPreview(null);
    setPlanBody(null);
    setApplyResult(null);
    applyKey.current = null;
    setSourcePicker(false);
  }
  function allowanceFull() {
    Alert.alert(
      'Monthly allowance used up',
      'Your carousel and reel allowance for this month is fully used. Remove a photo or choose another month.',
    );
  }
  async function upload() {
    if (pickerLock.current || action.busy || !access.provider) return;
    if (capacity <= 0) return allowanceFull();
    pickerLock.current = true;
    setPicking(true);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: Math.min(10, capacity),
      });
      if (result.didCancel) return;
      if (result.errorCode)
        throw new Error(result.errorMessage || 'Unable to choose photos.');
      const images = result.assets || [];
      if (!images.length) return;
      if (
        images.some(
          image =>
            !['image/jpeg', 'image/png'].includes(image.type) ||
            image.fileSize > 25 * 1024 * 1024,
        )
      )
        throw new Error('Choose JPEG or PNG photos up to 25 MB each.');
      const additions = withFormats(
        images.map((image, index) => ({
          ...image,
          key: `upload:${++nextPhoto.current}:${index}`,
        })),
      );
      if (!additions.length) return;
      setPhotos(current => [...current, ...additions]);
      setAddingPhoto(false);
      setClearImages(false);
      setRights(false);
    } catch (error) {
      Alert.alert('Unable to add photos', error.message);
    } finally {
      pickerLock.current = false;
      setPicking(false);
    }
  }
  async function reviewSchedule() {
    if (
      action.busy ||
      picking ||
      !access.provider ||
      !photos.length ||
      !clearImages ||
      !rights ||
      quota.isError ||
      quota.isFetching
    )
      return;
    action.run(async () => {
      const selected = [];
      for (const photo of photos) {
        if (photo.pool_photo_id || photo.selection) {
          selected.push(photo);
          continue;
        }
        const result = responseData(await planningApi.uploadMonthPhoto(photo));
        const poolId = result.pool_photo_id || result.photo_id || result.id;
        if (!poolId)
          throw new Error(
            'The uploaded photo could not be confirmed. Please check with your workspace administrator before uploading it again.',
          );
        const uploaded = { ...photo, pool_photo_id: poolId };
        selected.push(uploaded);
        setPhotos(current =>
          current.map(item => (item.key === photo.key ? uploaded : item)),
        );
      }
      const body = {
        month,
        photos: selected.map(photo => ({
          ...(photo.selection || {
            source: 'upload',
            pool_photo_id: photo.pool_photo_id,
          }),
          format: photo.format,
        })),
        replace_conflicts: false,
      };
      const result = responseData(await planningApi.previewMonth(body));
      setPlanBody(body);
      setPreview(result);
      setApplyResult(null);
      applyKey.current = null;
    });
  }
  function apply() {
    if (!schedulable || !planBody || !access.provider || applyResult) return;
    Alert.alert(
      'Confirm monthly schedule',
      'Create the previewed posts using your plan allowance? The backend checks quota and availability again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Create schedule',
          onPress: () =>
            action.run(async () => {
              const result = responseData(
                await planningApi.applyMonth(
                  planBody,
                  actionKey(applyKey, planBody, 'smart-plan'),
                ),
              );
              await refreshWorkspaceData();
              const rows = listData(result?.rows || result?.schedule || result);
              if (
                rows.some(row =>
                  ['blocked', 'unavailable'].includes(row.status),
                )
              ) {
                setPreview(result);
                setApplyResult(result);
                return;
              }
              setPhotos([]);
              setAddingPhoto(true);
              setClearImages(false);
              setRights(false);
              setPreview(null);
              setPlanBody(null);
              setApplyResult(null);
              setSourcePicker(false);
              applyKey.current = null;
              openWorkspaceTab(navigation, 'Calendar');
            }),
        },
      ],
    );
  }
  const schedule = preview
    ? listData(preview.rows || preview.schedule || preview)
    : [];
  const schedulable =
    schedule.length > 0 &&
    schedule.every(row => ['ready', 'moved'].includes(row.status));
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Calendar"
      backTo="Calendar"
      pageTitle="Plan this month"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Bulk planning"
        title="Plan this month"
        description="Add photos, choose a format, then review your posting schedule."
        style={s.hero}
      />
      {!access.provider ? (
        <PlanningNote title="Provider workspace required">
          Sign in to your Provider workspace to plan the month.
        </PlanningNote>
      ) : (
        <WorkspaceRequestState query={quota}>
          <View style={s.note} testID="month-plan-allowance">
            <StudioText weight="600" style={{ color: c.primary, fontSize: 13 }}>
              Monthly plan allowance
            </StudioText>
            <View style={allowance.row}>
              {[
                [
                  'Carousel',
                  allowed.carousel === null
                    ? null
                    : Math.max(0, leftFor('carousel')),
                ],
                [
                  'Reel',
                  allowed.reel === null ? null : Math.max(0, leftFor('reel')),
                ],
              ].map(([kind, left]) => (
                <View
                  key={kind}
                  accessible
                  accessibilityLabel={`${kind}: ${left ?? 'checked by workspace'} remaining`}
                  style={[allowance.chip, left === 0 && allowance.empty]}
                >
                  <StudioText
                    weight="700"
                    style={[
                      allowance.count,
                      left === 0 && { color: c.error },
                      left === null && { fontSize: 12, lineHeight: 18 },
                    ]}
                  >
                    {left ?? 'Checked'}
                  </StudioText>
                  <StudioText style={allowance.label}>
                    {kind} remaining
                  </StudioText>
                </View>
              ))}
            </View>
            <StudioText style={s.muted}>
              The server chooses the final India-time schedule.
            </StudioText>
          </View>
        </WorkspaceRequestState>
      )}
      <View style={[s.note, ws.row]}>
        <StudioText
          weight="600"
          style={{
            flex: 1,
            color: preview ? '#7583A3' : '#4D50CC',
            fontSize: 11,
          }}
        >
          ① Images &amp; formats
        </StudioText>
        <StudioText
          weight="600"
          style={{
            flex: 1,
            color: preview ? '#4D50CC' : '#7583A3',
            fontSize: 11,
          }}
        >
          ② Review schedule
        </StudioText>
      </View>
      {preview ? (
        <>
          <StudioCard style={s.card}>
            <SectionHeading
              title="Review your schedule"
              description="Check every photo, format and posting time before applying your plan."
            />
            {schedule.length ? (
              schedule.map((slot, index) => (
                <View key={slot.id || index} style={s.note}>
                  <StudioText weight="600">
                    {slot.scheduled_at
                      ? formatSchedule(slot.scheduled_at)
                      : slot.scheduled_date || slot.date || 'Date pending'}
                  </StudioText>
                  <StudioText style={s.muted}>
                    {slotTitle(slot)} ·{' '}
                    {slot.post_format || slot.format || 'Post'} ·{' '}
                    {slot.status || 'Unavailable'}
                  </StudioText>
                  {slot.message || slot.msg ? (
                    <StudioText
                      accessibilityRole={
                        ['blocked', 'unavailable'].includes(slot.status)
                          ? 'alert'
                          : undefined
                      }
                      style={s.muted}
                    >
                      {slot.message || slot.msg}
                    </StudioText>
                  ) : null}
                </View>
              ))
            ) : (
              <EmptyPlanning
                title="No posts in this schedule"
                description="The server has not returned any scheduled posts. Go back to check your photos and plan allowance."
              />
            )}
          </StudioCard>
          <PlanningButton
            title="Confirm & create schedule"
            icon="check"
            loading={action.busy}
            disabled={!schedulable || !access.provider || Boolean(applyResult)}
            onPress={apply}
          />
          {applyResult ? (
            <>
              <PlanningNote title="Some posts need attention">
                The backend could not schedule every row. Review the messages
                and check Calendar before planning again.
              </PlanningNote>
              <PlanningButton
                secondary
                title="Open Calendar"
                icon="calendar"
                onPress={() => openWorkspaceTab(navigation, 'Calendar')}
              />
            </>
          ) : null}
          <PlanningButton
            secondary
            title="Back to images & formats"
            icon="chevron-left"
            disabled={action.busy}
            onPress={() => setPreview(null)}
          />
        </>
      ) : (
        <View
          pointerEvents={action.busy || picking ? 'none' : 'auto'}
          style={{ gap: 14 }}
        >
          <StudioCard style={s.card}>
            <SectionHeading
              title="Set up your plan"
              description="Choose a month and confirm your images before continuing."
            />
            <StudioText style={s.label}>
              Month <StudioText style={{ color: c.error }}>*</StudioText>
            </StudioText>
            <MonthPicker
              label="Month"
              value={month}
              min={monthOptions()[0].value}
              max={monthOptions().slice(-1)[0].value}
              onChange={setMonth}
            />
            <StudioText style={s.muted}>
              The backend chooses posting times, spacing and the 72-hour lead
              time. For an exact time, use Plan a post.
            </StudioText>
          </StudioCard>
          <StudioCard style={s.card}>
            <SectionHeading
              title="Choose photos and formats"
              description="Upload photos or choose them from Product Studio."
            />
            <PlanningNote icon="info">
              Make sure the garment is clearly visible in every photo and that
              you have permission to use each image, including any person shown.
            </PlanningNote>
            <View style={summary.box} testID="month-post-summary">
              <View style={ws.between}>
                <StudioText weight="600" style={summary.title}>
                  {photos.reduce(
                    (total, photo) => total + (photo.format === 'both' ? 2 : 1),
                    0,
                  )}{' '}
                  posts selected
                </StudioText>
                <StudioText style={summary.photos}>
                  {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                </StudioText>
              </View>
              <View style={allowance.row}>
                {[
                  ['Carousel', ['carousel', 'both']],
                  ['Reel', ['reel', 'both']],
                ].map(([kind, formats]) => {
                  const count = photos.filter(photo =>
                    formats.includes(photo.format),
                  ).length;
                  return (
                    <View
                      key={kind}
                      accessible
                      accessibilityLabel={`${kind}: ${count} selected`}
                      style={summary.chip}
                    >
                      <StudioText weight="700" style={summary.count}>
                        {count}
                      </StudioText>
                      <StudioText style={summary.kind}>{kind}</StudioText>
                    </View>
                  );
                })}
              </View>
              <StudioText textBreakStrategy="simple" style={s.muted}>
                Your remaining plan quota is checked before scheduling.
              </StudioText>
            </View>
            {photos.map(photo => (
              <View
                key={photo.key}
                style={s.dropzone}
                testID={`month-photo-${photo.key}`}
              >
                {photo.uri ? (
                  <BackendImage
                    source={photo.uri}
                    allowLocal
                    label="Month plan garment photo"
                    style={{ width: '100%', height: 150, borderRadius: 8 }}
                    resizeMode="contain"
                  />
                ) : (
                  <StudioText style={s.muted}>Studio photo selected</StudioText>
                )}
                {photo.title ? (
                  <StudioText weight="600">{photo.title}</StudioText>
                ) : null}
                <PlanningRadioGroup
                  label="Post format"
                  options={(() => {
                    // A format with no allowance left for this photo is off.
                    const carouselOff =
                      leftFor('carousel', photos, photo.key) <= 0;
                    const reelOff = leftFor('reel', photos, photo.key) <= 0;
                    const hint = 'No allowance left this month';
                    return [
                      {
                        value: 'carousel',
                        label: 'Carousel',
                        disabled: carouselOff,
                        disabledHint: hint,
                      },
                      {
                        value: 'reel',
                        label: 'Reel',
                        disabled: reelOff,
                        disabledHint: hint,
                      },
                      {
                        value: 'both',
                        label: 'Both',
                        disabled: carouselOff || reelOff,
                        disabledHint: hint,
                      },
                    ];
                  })()}
                  value={photo.format}
                  onChange={format =>
                    setPhotos(current =>
                      current.map(item =>
                        item.key === photo.key ? { ...item, format } : item,
                      ),
                    )
                  }
                />
                <PlanningButton
                  destructive
                  title="Remove photo"
                  icon="trash"
                  accessibilityHint="Removes this photo from the monthly plan"
                  onPress={() => {
                    setPhotos(current =>
                      current.filter(item => item.key !== photo.key),
                    );
                    if (photos.length === 1) setAddingPhoto(true);
                    setClearImages(false);
                    setRights(false);
                  }}
                />
              </View>
            ))}
            {addingPhoto || !photos.length ? (
              <View style={s.dropzone} testID="month-add-photo-options">
                <View style={ws.between}>
                  <StudioText weight="600" style={{ fontSize: 15, flex: 1 }}>
                    {photos.length
                      ? 'Add another photo'
                      : 'Add a garment photo'}
                  </StudioText>
                  {photos.length ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Cancel adding a photo"
                      onPress={() => setAddingPhoto(false)}
                      hitSlop={8}
                      style={{ minHeight: 32, justifyContent: 'center' }}
                    >
                      <StudioText style={{ color: '#4955C6', fontSize: 12 }}>
                        Cancel
                      </StudioText>
                    </Pressable>
                  ) : null}
                </View>
                <PlanningButton
                  secondary
                  title="Upload photos"
                  icon="upload"
                  loading={picking}
                  disabled={capacity <= 0}
                  onPress={upload}
                />
                <PlanningButton
                  secondary
                  title="From Product Studio"
                  icon="image"
                  disabled={
                    !access.provider || action.busy || picking || capacity <= 0
                  }
                  onPress={openSourcePicker}
                />
                <StudioText
                  style={[s.muted, capacity <= 0 && { color: c.error }]}
                >
                  {capacity <= 0
                    ? 'Your carousel and reel allowance for this month is used up.'
                    : Number.isFinite(capacity)
                      ? `JPEG or PNG · 25 MB each. You can add ${capacity} more ${capacity === 1 ? 'photo' : 'photos'}: carousels first, then reels.`
                      : 'JPEG or PNG · 25 MB each. Photos fill your carousel allowance first, then reels.'}
                </StudioText>
              </View>
            ) : (
              <PlanningButton
                secondary
                title="Add photo"
                icon="plus"
                onPress={() => setAddingPhoto(true)}
                disabled={action.busy || picking}
              />
            )}
          </StudioCard>
          <StudioCard style={s.card}>
            <SectionHeading
              title="Image confirmations"
              description="Confirm these details after adding all photos, before reviewing your schedule."
            />
            <View style={s.checks}>
              <PlanningCheck
                label="Every selected image clearly shows the garment *"
                checked={clearImages}
                onChange={setClearImages}
              />
              <PlanningCheck
                label="I have the right to use every selected image, including any person shown *"
                checked={rights}
                onChange={setRights}
              />
            </View>
          </StudioCard>
          <PlanningButton
            title="Next: review schedule"
            icon="arrow-right"
            iconPosition="right"
            disabled={
              !access.provider ||
              picking ||
              !photos.length ||
              !clearImages ||
              !rights ||
              quota.isError ||
              quota.isFetching
            }
            loading={action.busy}
            onPress={reviewSchedule}
          />
        </View>
      )}
      <PlanningButton
        secondary
        title="Cancel"
        icon="close"
        disabled={action.busy}
        onPress={() => goBackInWorkspace(navigation, 'Calendar')}
      />
      <Modal
        visible={sourcePicker}
        transparent
        animationType="fade"
        onRequestClose={() => setSourcePicker(false)}
      >
        <View
          style={{
            flex: 1,
            padding: 24,
            justifyContent: 'center',
            backgroundColor: 'rgba(17,22,56,0.55)',
          }}
        >
          <StudioCard style={{ maxHeight: '88%' }}>
            <View style={[ws.between, { alignItems: 'flex-start' }]}>
              <View style={{ flex: 1 }}>
                <SectionHeading
                  title="From Product Studio"
                  description="Select one or more generated photos for your monthly plan."
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Refresh photos"
                disabled={source.isFetching}
                onPress={() => source.refetch()}
                hitSlop={8}
                style={picker.iconButton}
              >
                <LineIcon name="refresh" size={18} color={c.primary} />
              </Pressable>
            </View>
            {source.data?.items.some(item => item.runId) ? (
              <View style={ws.between}>
                <StudioText weight="600" style={{ fontSize: 12 }}>
                  {Object.keys(picked).length} selected
                  {Number.isFinite(capacity)
                    ? ` · ${Math.max(0, capacity - Object.keys(picked).length)} left`
                    : ''}
                </StudioText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    source.data.items
                      .filter(item => item.runId)
                      .every(item => picked[item.runId])
                      ? 'Clear this page'
                      : 'Select all on this page'
                  }
                  onPress={() => togglePage(source.data.items)}
                  hitSlop={8}
                  style={{ minHeight: 32, justifyContent: 'center' }}
                >
                  <StudioText
                    weight="600"
                    style={{ color: c.primary, fontSize: 12 }}
                  >
                    {source.data.items
                      .filter(item => item.runId)
                      .every(item => picked[item.runId])
                      ? 'Clear this page'
                      : 'Select all on this page'}
                  </StudioText>
                </Pressable>
              </View>
            ) : null}
            <ScrollView
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ paddingVertical: 4 }}
            >
              <WorkspaceRequestState query={source}>
                {source.data?.items.length ? (
                  <View style={picker.grid}>
                    {source.data.items.map(item => {
                      const checked = Boolean(item.runId && picked[item.runId]);
                      const disabled = !item.runId || action.busy;
                      return (
                        <Pressable
                          key={item.key}
                          accessibilityRole="checkbox"
                          accessibilityLabel={'Select ' + item.title}
                          accessibilityState={{ checked, disabled }}
                          onPress={() => togglePicked(item)}
                          disabled={disabled}
                          style={[
                            picker.tile,
                            checked && picker.tileChecked,
                            disabled && { opacity: 0.55 },
                          ]}
                        >
                          <View style={picker.thumb}>
                            {item.uri ? (
                              <BackendImage
                                source={item.uri}
                                label={item.title}
                                style={StyleSheet.absoluteFill}
                                resizeMode="cover"
                              />
                            ) : (
                              <StudioText style={[s.muted, picker.missing]}>
                                Preview not available
                              </StudioText>
                            )}
                            {item.runId ? (
                              <View
                                style={[
                                  picker.check,
                                  checked && picker.checkOn,
                                ]}
                              >
                                {checked ? (
                                  <LineIcon
                                    name="check"
                                    size={14}
                                    color="white"
                                    strokeWidth={2.6}
                                  />
                                ) : null}
                              </View>
                            ) : null}
                          </View>
                          <StudioText
                            weight="600"
                            numberOfLines={1}
                            style={{ fontSize: 12 }}
                          >
                            {item.title}
                          </StudioText>
                          {!item.runId ? (
                            <StudioText style={s.muted} numberOfLines={2}>
                              Missing its Studio reference.
                            </StudioText>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <EmptyPlanning
                    title="No Studio photos yet"
                    description="Completed Product Studio photos from your Content Library will appear here."
                  />
                )}
              </WorkspaceRequestState>
            </ScrollView>
            {source.data && !source.isError ? (
              source.data.total !== null ? (
                <Pagination
                  page={source.data.page}
                  total={source.data.total}
                  pageSize={source.data.pageSize}
                  onChange={setSourcePage}
                />
              ) : (
                <View style={{ gap: 12 }}>
                  <StudioText style={s.muted}>
                    {source.data.items.length
                      ? 'Showing ' +
                        ((source.data.page - 1) * source.data.pageSize + 1) +
                        '–' +
                        ((source.data.page - 1) * source.data.pageSize +
                          source.data.items.length)
                      : 'No photos on this page'}
                  </StudioText>
                  {source.data.page > 1 || source.data.hasMore ? (
                    <View style={ws.row}>
                      <PlanningButton
                        secondary
                        title="Previous"
                        icon="chevron-left"
                        disabled={source.data.page <= 1 || source.isFetching}
                        onPress={() =>
                          setSourcePage(Math.max(1, source.data.page - 1))
                        }
                        style={{ flex: 1 }}
                      />
                      <StudioText>{'Page ' + source.data.page}</StudioText>
                      <PlanningButton
                        secondary
                        title="Next"
                        icon="chevron-right"
                        iconPosition="right"
                        disabled={!source.data.hasMore || source.isFetching}
                        onPress={() => setSourcePage(source.data.page + 1)}
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : null}
                </View>
              )
            ) : null}
            <View style={ws.row}>
              <PlanningButton
                secondary
                title="Cancel"
                icon="close"
                onPress={() => setSourcePicker(false)}
                style={{ flex: 1 }}
              />
              <PlanningButton
                title={
                  Object.keys(picked).length
                    ? `Add ${Object.keys(picked).length} ${Object.keys(picked).length === 1 ? 'photo' : 'photos'}`
                    : 'Add photos'
                }
                icon="plus"
                disabled={!Object.keys(picked).length || action.busy}
                onPress={addPicked}
                style={{ flex: 1 }}
              />
            </View>
          </StudioCard>
        </View>
      </Modal>
    </WorkspaceScreen>
  );
}

const summary = StyleSheet.create({
  box: {
    backgroundColor: '#EEF0FC',
    borderRadius: 13,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 10,
  },
  title: { fontSize: 13, lineHeight: 18 },
  photos: { fontSize: 11, lineHeight: 16, color: c.muted },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#DDE2FA',
  },
  count: { fontSize: 20, lineHeight: 24, color: c.primary },
  kind: { fontSize: 12, lineHeight: 16, color: c.text },
});

const picker = StyleSheet.create({
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDE2F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  tile: {
    width: '48.5%',
    padding: 6,
    gap: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#DDE2F1',
    backgroundColor: 'white',
  },
  tileChecked: { borderColor: c.primary, backgroundColor: '#F3F4FE' },
  thumb: {
    aspectRatio: 4 / 5,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#EEF0FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  missing: { textAlign: 'center', paddingHorizontal: 8 },
  check: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: 'white',
    backgroundColor: 'rgba(17,22,56,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOn: { backgroundColor: c.primary, borderColor: c.primary },
});

const allowance = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  chip: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#DDE2FA',
    gap: 2,
  },
  empty: { borderColor: '#F5B5AE', backgroundColor: '#FEF3F2' },
  count: { fontSize: 22, lineHeight: 28, color: c.primary },
  label: { fontSize: 11, lineHeight: 15, color: c.muted },
});
