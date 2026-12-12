// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../components/common/LineIcon';
import DateTimePicker from '@react-native-community/datetimepicker';
import LibraryDateRangePicker from '../components/workspace/LibraryDateRangePicker';
import { launchImageLibrary } from 'react-native-image-picker';
import { Alert } from '../components/common/CommonComponents';
import {
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  requiredLabel,
  ws,
} from '../components/workspace/WorkspaceComponents';
import BackendImage from '../components/workspace/BackendImage';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import {
  PlanningButton,
  PlanningCheck,
  PlanningInput,
  PlanningNote,
  PlanningSelect,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import {
  actionKey,
  indiaParts,
  quotaRemaining,
  scheduledTimestamp,
} from '../features/planning/planningModel';
import {
  minimumPostDate,
  planPostAnalysis,
  planPostDefaults,
  planPostDetails,
  planPostErrors,
  planPostFraming,
  planPostGenders,
  planPostAges,
  planPostPayload,
} from '../features/planning/planPostModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import { usePlanPostOptions } from '../features/planning/usePlanPostOptions';
import { planningApi } from '../services/planningApi';
import { responseData } from '../services/xtensoftModels';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import {
  goBackInWorkspace,
  openWorkspaceTab,
} from '../navigation/workspaceNavigation';

function FormError({ children }) {
  return children ? (
    <StudioText
      accessibilityRole="alert"
      style={{ color: '#B24554', fontSize: 12 }}
    >
      {children}
    </StudioText>
  ) : null;
}
function photoMeta(asset) {
  const size = Number(asset.fileSize);
  const kind = asset.type === 'image/png' ? 'PNG' : 'JPEG';
  return Number.isFinite(size) && size > 0
    ? `${(size / (1024 * 1024)).toFixed(1)} MB · ${kind}`
    : kind;
}
const photo = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 14,
  },
  thumb: { width: 84, height: 104, borderRadius: 10 },
  body: { flex: 1, minWidth: 0, gap: 4 },
  name: { fontSize: 14, lineHeight: 19, paddingRight: 28 },
  status: { fontSize: 12, lineHeight: 17, color: '#697386' },
  ready: { color: '#067647', fontWeight: '600' },
  review: { marginTop: 6, alignSelf: 'flex-start', minHeight: 40 },
  remove: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDE2F1',
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
function photoType(asset) {
  const type = String(asset.type || '').toLowerCase();
  if (type === 'image/jpg') return 'image/jpeg';
  if (type) return type;
  const name = String(asset.fileName || asset.uri || '').toLowerCase();
  if (/\.(jpe?g)(?:[?#]|$)/.test(name)) return 'image/jpeg';
  if (/\.png(?:[?#]|$)/.test(name)) return 'image/png';
  return '';
}

// Posts need 72 hours' notice, so the schedule starts at the first allowed
// slot. A day chosen in Calendar is used when it is far enough ahead.
function notBeforeMinimum(date) {
  const minimum = minimumPostDate();
  return Number.isFinite(date?.getTime()) && date >= minimum ? date : minimum;
}
function earliestSchedule(day) {
  if (!day) return minimumPostDate();
  return notBeforeMinimum(
    new Date(day + 'T' + indiaParts(minimumPostDate()).time + ':00+05:30'),
  );
}

export default function PlanPostScreen({ navigation, route }) {
  const [schedule, setSchedule] = useState(() =>
    earliestSchedule(route?.params?.date),
  );
  // Opening Plan a post again from another Calendar day picks that day,
  // still no sooner than 72 hours from now.
  const requestedDate = route?.params?.date;
  useEffect(() => {
    if (requestedDate) setSchedule(earliestSchedule(requestedDate));
  }, [requestedDate]);
  const [picker, setPicker] = useState(null);
  const [image, setImage] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [analysisError, setAnalysisError] = useState('');
  const [analysing, setAnalysing] = useState(false);
  const analysisSequence = useRef(0);
  const [format, setFormat] = useState('carousel');
  const [audio, setAudio] = useState(true);
  const [visible, setVisible] = useState(false);
  const [rights, setRights] = useState(false);
  const [form, setForm] = useState(planPostDefaults);
  const [attempted, setAttempted] = useState(false);
  const key = useRef(null);
  const confirmation = useRef(false);
  const access = usePlanningAccess();
  const choices = usePlanPostOptions(form.model_gender, access.provider);
  const month = scheduledTimestamp(schedule).slice(0, 7);
  const quota = useXtensoftQuery(
    ['calendar-quota', month],
    async signal => responseData(await planningApi.quota(month, signal)),
    { enabled: access.provider },
  );
  const cost = useXtensoftQuery(
    ['calendar-cost', format],
    async signal => responseData(await planningApi.cost(format, signal)),
    { enabled: access.provider },
  );
  const action = usePlanningAction({ onConflict: refreshWorkspaceData });
  const remaining = quotaRemaining(quota.data, format);
  const errors = planPostErrors(form, schedule, Date.now(), format);
  const errorFor = field =>
    attempted || (image && !action.busy) ? errors[field] : null;
  const included = cost.data?.plan_included === true;
  useEffect(() => {
    if (quotaRemaining(quota.data, format) === 0) {
      const other = format === 'carousel' ? 'reel' : 'carousel';
      const available = quotaRemaining(quota.data, other);
      if (available !== null && available > 0) setFormat(other);
    }
  }, [quota.data, format]);
  function change(field, value) {
    setForm(current => ({
      ...current,
      [field]: value,
      ...(field === 'product_type' ? { garment_name: value } : {}),
    }));
  }
  async function analyseAsset(asset) {
    const sequence = ++analysisSequence.current;
    setAnalysisError('');
    setAnalysis(null);
    setAnalysing(true);
    try {
      let result;
      try {
        result = await planningApi.analysePhoto(asset);
      } catch (error) {
        // The analysis service can fail transiently on the first call.
        if (!error.retryable) throw error;
        result = await planningApi.analysePhoto(asset);
      }
      if (sequence !== analysisSequence.current) return;
      const data = responseData(result);
      const changes = planPostAnalysis(data);
      if (!Object.keys(changes).length)
        throw new Error('No garment details were found in this photo.');
      setAnalysis(data);
      setForm(current => ({ ...current, ...changes }));
    } catch (error) {
      if (sequence !== analysisSequence.current) return;
      setAnalysisError(
        `${error.message || 'Photo analysis could not finish.'} Tap “Analyse photo again” or enter the details below.`,
      );
    } finally {
      if (sequence === analysisSequence.current) setAnalysing(false);
    }
  }
  function removePhoto() {
    analysisSequence.current++;
    setImage(null);
    setAnalysis(null);
    setAnalysisError('');
    setAnalysing(false);
    setVisible(false);
    setRights(false);
  }
  function pickPhoto() {
    action.run(async () => {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      if (result.errorCode)
        throw new Error(result.errorMessage || 'Unable to choose photo.');
      const picked = result.assets?.[0];
      if (!picked?.uri) return;
      // Some galleries leave out the type; read it from the file name.
      const asset = { ...picked, type: photoType(picked) };
      if (
        !['image/jpeg', 'image/png'].includes(asset.type) ||
        asset.fileSize > 25 * 1024 * 1024
      )
        throw new Error('Choose one JPEG or PNG up to 25 MB.');
      setImage(asset);
      setAnalysis(null);
      setVisible(false);
      setRights(false);
      setForm(current => ({
        ...current,
        sku: image ? '' : current.sku,
        garment_name: '',
        product_category: '',
        product_type: '',
        fabric: '',
        color: '',
      }));
      // Analysis starts only when the user taps "Review image details".
    });
  }
  function submit() {
    setAttempted(true);
    if (
      !access.provider ||
      !image ||
      !visible ||
      !rights ||
      action.busy ||
      confirmation.current ||
      quota.isError ||
      quota.isFetching ||
      remaining === 0
    )
      return;
    let payload;
    try {
      payload = planPostPayload(form, schedule, format, audio, {
        visible,
        rights,
      });
    } catch (error) {
      Alert.alert('Review post details', error.message);
      return;
    }
    const requestKey = actionKey(
      key,
      { ...payload, photo: image.uri },
      'calendar-with-photo',
    );
    confirmation.current = true;
    Alert.alert(
      'Schedule this post?',
      included
        ? 'This reserves one post from your Calendar plan. No wallet credits are required.'
        : 'Your workspace checks monthly allowance and posting-time availability before scheduling.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            confirmation.current = false;
          },
        },
        {
          text: 'Create post',
          onPress: () => {
            confirmation.current = false;
            action.run(async () => {
              // Recheck time after the confirmation dialog, before reserving a slot.
              const fresh = planPostPayload(form, schedule, format, audio, {
                visible,
                rights,
              });
              await planningApi.createWithPhoto(image, fresh, requestKey);
              setImage(null);
              setAnalysis(null);
              setAnalysisError('');
              setForm({ ...planPostDefaults });
              setVisible(false);
              setRights(false);
              setFormat('carousel');
              setAudio(true);
              setAttempted(false);
              setPicker(null);
              setSchedule(minimumPostDate());
              key.current = null;
              await refreshWorkspaceData();
              openWorkspaceTab(navigation, 'Calendar');
            });
          },
        },
      ],
      {
        onDismiss: () => {
          confirmation.current = false;
        },
      },
    );
  }
  const suggestionField = (field, label, maxLength = 200) => (
    <View key={field} style={{ gap: 6 }}>
      <PlanningSelect
        label={label}
        value={form[field]}
        options={choices.options(field, form[field])}
        onChange={value => change(field, value)}
        searchable
        allowCustom
        maxLength={maxLength}
        disabled={!access.provider || action.busy}
      />
      <FormError>{errorFor(field)}</FormError>
    </View>
  );
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Calendar"
      backTo="Calendar"
      pageTitle="Plan a post"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="New calendar slot"
        title="Plan a post"
        description="Add a garment photo, choose when to post, then review the details."
        style={s.hero}
      />
      {!access.provider ? (
        <PlanningNote title="Provider workspace required">
          Sign in to a Provider workspace to schedule posts.
        </PlanningNote>
      ) : null}
      <PlanningNote title="Before you upload">
        Choose one clear JPEG or PNG, up to 25 MB, with the garment clearly
        visible. Make sure you have permission to use the image, including any
        person shown.
      </PlanningNote>
      <View pointerEvents={action.busy ? 'none' : 'auto'} style={{ gap: 14 }}>
        <StudioCard style={s.card}>
          <SectionHeading
            title="Add garment photo"
            description="Choose one clear photo of your garment."
          />
          {image ? (
            <View style={[s.dropzone, photo.card]} testID="plan-post-photo">
              <BackendImage
                source={image.uri}
                allowLocal
                label="Selected garment photo"
                style={photo.thumb}
                resizeMode="cover"
              />
              <View style={photo.body}>
                <StudioText weight="600" numberOfLines={1} style={photo.name}>
                  {image.fileName || 'Garment photo'}
                </StudioText>
                <StudioText style={s.muted}>{photoMeta(image)}</StudioText>
                {analysing ? (
                  <View style={[ws.row, { gap: 8 }]}>
                    <ActivityIndicator
                      size="small"
                      color="#4D50CC"
                      accessibilityLabel="Analysing garment photo"
                    />
                    <StudioText style={photo.status}>
                      Reviewing image details…
                    </StudioText>
                  </View>
                ) : analysis ? (
                  <StudioText style={[photo.status, photo.ready]}>
                    Details filled in. Check them below.
                  </StudioText>
                ) : !analysisError ? (
                  <StudioText style={[photo.status, photo.ready]}>
                    Image ready for detail review
                  </StudioText>
                ) : null}
                <PlanningButton
                  secondary
                  icon="image"
                  title={
                    analysing
                      ? 'Reviewing…'
                      : analysis
                        ? 'Review image details again'
                        : 'Review image details'
                  }
                  disabled={action.busy || analysing}
                  loading={analysing}
                  onPress={() => analyseAsset(image)}
                  style={photo.review}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Remove photo"
                disabled={action.busy || analysing}
                onPress={removePhoto}
                hitSlop={8}
                style={photo.remove}
              >
                <LineIcon name="close" size={16} color="#697386" />
              </Pressable>
            </View>
          ) : (
            <View style={s.dropzone}>
              <StudioText weight="600">Upload a garment photo</StudioText>
              <StudioText style={s.muted}>JPEG or PNG · up to 25 MB</StudioText>
              <PlanningButton
                secondary
                title="Add photo"
                icon="plus"
                disabled={!access.provider || action.busy}
                onPress={pickPhoto}
              />
            </View>
          )}
          <FormError>{analysisError}</FormError>
        </StudioCard>
        <StudioCard style={s.card}>
          <SectionHeading
            title="Schedule and format"
            description="Choose when to publish and how your post will appear."
          />
          <StudioText style={s.label}>Date * · IST (+05:30)</StudioText>
          <PlanningButton
            secondary
            icon="calendar"
            title={schedule.toLocaleDateString('en-GB', {
              timeZone: 'Asia/Kolkata',
            })}
            onPress={() => setPicker('date')}
          />
          <StudioText style={s.label}>Time * · IST (+05:30)</StudioText>
          <PlanningButton
            secondary
            icon="clock"
            title={schedule.toLocaleTimeString('en-US', {
              timeZone: 'Asia/Kolkata',
              hour: '2-digit',
              minute: '2-digit',
            })}
            onPress={() => setPicker('time')}
          />
          {picker === 'date' ? (
            <LibraryDateRangePicker
              allowFuture
              minimumDate={indiaParts(minimumPostDate()).day}
              selectionModes={['day']}
              value={{
                start: indiaParts(schedule).day,
                end: indiaParts(schedule).day,
              }}
              onClose={() => setPicker(null)}
              onApply={range => {
                setSchedule(
                  notBeforeMinimum(
                    new Date(
                      range.start +
                        'T' +
                        indiaParts(schedule).time +
                        ':00+05:30',
                    ),
                  ),
                );
                setPicker(null);
              }}
            />
          ) : null}
          {picker === 'time' ? (
            <DateTimePicker
              value={schedule}
              mode="time"
              timeZoneName="Asia/Kolkata"
              minimumDate={picker === 'date' ? minimumPostDate() : undefined}
              onChange={(event, value) => {
                setPicker(null);
                if (event.type !== 'dismissed' && value) setSchedule(value);
              }}
            />
          ) : null}
          <StudioText style={s.muted}>
            Posts need at least 72 hours notice for generation and review.
          </StudioText>
          <FormError>{errors.schedule}</FormError>
          <StudioText style={s.label}>
            {requiredLabel('Post format *')}
          </StudioText>
          <View style={[ws.row, { alignItems: 'stretch' }]}>
            {[
              ['carousel', 'Carousel', 'Slides made from one photo'],
              ['reel', 'Reel', 'Garment checked at first and last frame'],
            ].map(([value, label, hint]) => (
              <Pressable
                key={value}
                accessibilityRole="radio"
                accessibilityLabel={label}
                accessibilityState={{
                  checked: format === value,
                  disabled: quotaRemaining(quota.data, value) === 0,
                }}
                disabled={quotaRemaining(quota.data, value) === 0}
                onPress={() => setFormat(value)}
                style={[
                  s.note,
                  {
                    flex: 1,
                    borderWidth: 1,
                    borderColor: format === value ? '#4D50CC' : '#DDE2F1',
                    backgroundColor: format === value ? '#EEF0FC' : 'white',
                  },
                ]}
              >
                <StudioText weight="600">{label}</StudioText>
                <StudioText style={s.muted}>{hint}</StudioText>
                {quotaRemaining(quota.data, value) === 0 ? (
                  <StudioText style={{ color: '#B24554', fontSize: 11 }}>
                    No allowance remaining
                  </StudioText>
                ) : null}
              </Pressable>
            ))}
          </View>
          <WorkspaceRequestState query={cost}>
            <PlanningNote
              icon="info"
              plain
              title={
                included
                  ? 'Included in your Calendar plan'
                  : 'Calendar plan allowance'
              }
            >
              {included
                ? 'Creating this post reserves 1 ' +
                  (format === 'reel' ? 'Reel' : 'Carousel') +
                  ' from your monthly allowance. No wallet credits are required.'
                : 'Your selected monthly allowance will be checked when you create this post.'}
            </PlanningNote>
          </WorkspaceRequestState>
          <View style={formatSpec.box} testID="plan-post-format-spec">
            <StudioText weight="600" style={formatSpec.title}>
              {format === 'carousel' ? 'Carousel format' : 'Reel format'}
            </StudioText>
            {/* The Calendar uses one fixed size per format, shown selected. */}
            <View style={formatSpec.row}>
              {(format === 'carousel'
                ? ['1:1 Square']
                : ['9:16 Portrait', '16 seconds']
              ).map(size => (
                <View
                  key={size}
                  accessible
                  accessibilityRole="radio"
                  accessibilityLabel={size}
                  accessibilityState={{ checked: true, disabled: true }}
                  style={formatSpec.chip}
                >
                  <View style={formatSpec.radio}>
                    <View style={formatSpec.dot} />
                  </View>
                  <StudioText style={formatSpec.chipText}>{size}</StudioText>
                </View>
              ))}
            </View>
            <StudioText style={formatSpec.caption}>
              {format === 'carousel'
                ? 'Every Calendar Carousel has exactly 3 square slides.'
                : 'Audio-ready Reels use the fixed 16-second campaign format.'}
            </StudioText>
          </View>
          {format === 'reel' ? (
            <PlanningCheck
              label="Generate original music and an AI voiceover when it helps this Reel"
              checked={audio}
              onChange={setAudio}
            />
          ) : null}
          <WorkspaceRequestState query={quota}>
            <StudioText style={s.muted}>
              {remaining === null
                ? 'Your workspace checks available monthly allowance.'
                : remaining + ' ' + format + ' posts remaining this month'}
            </StudioText>
          </WorkspaceRequestState>
        </StudioCard>
        <StudioCard style={s.card}>
          <SectionHeading
            title="Review product details"
            description="Review the detected category and correct it before scheduling if needed."
          />
          <PlanningInput
            label="SKU (optional)"
            value={form.sku}
            maxLength={60}
            placeholder="Example: PRODUCT-104"
            onChangeText={value => change('sku', value)}
          />
          <FormError>{errorFor('sku')}</FormError>
          <PlanningSelect
            label="Product category *"
            value={form.product_category}
            options={choices.categories}
            searchable
            placeholder="Select product category"
            onChange={value => change('product_category', value)}
          />
          <FormError>{errorFor('product_category')}</FormError>
          <PlanningInput
            label="Product type *"
            value={form.product_type}
            maxLength={120}
            placeholder="Detected after photo analysis"
            onChangeText={value => change('product_type', value)}
          />
          <FormError>{errorFor('product_type')}</FormError>
          <PlanningInput
            label="Material / fabric (optional)"
            value={form.fabric}
            maxLength={120}
            placeholder="Detected when visible"
            onChangeText={value => change('fabric', value)}
          />
          <FormError>{errorFor('fabric')}</FormError>
          <PlanningInput
            label="Colour (optional)"
            value={form.color}
            maxLength={60}
            placeholder="Detected after photo analysis"
            onChangeText={value => change('color', value)}
          />
          <FormError>{errorFor('color')}</FormError>
          <PlanningSelect
            label="Product detail"
            value={form.detail_level}
            options={planPostDetails}
            onChange={value => change('detail_level', value)}
          />
          {suggestionField(
            'creative_direction',
            'Creative direction (optional)',
            500,
          )}
          {suggestionField(
            'preferred_background',
            'Preferred background (optional)',
          )}
        </StudioCard>
        {format === 'carousel' ? (
          <StudioCard style={s.card}>
            <SectionHeading
              title="Model-wearing image direction"
              description="Search a suggestion or type a direction. Optional details guide the visual result without changing the garment."
            />
            {choices.query.isPending && choices.query.live ? (
              <StudioText style={s.muted}>
                Loading model suggestions…
              </StudioText>
            ) : null}
            {choices.query.isError ? (
              <>
                <PlanningNote title="Model suggestions unavailable">
                  {choices.query.error.message}
                </PlanningNote>
                <PlanningButton
                  secondary
                  title="Retry model suggestions"
                  icon="refresh"
                  onPress={() => choices.query.refetch()}
                />
              </>
            ) : null}
            <PlanningSelect
              label="Model gender *"
              value={form.model_gender}
              options={planPostGenders}
              onChange={value => change('model_gender', value)}
              searchable
            />
            <PlanningSelect
              label="Framing *"
              value={form.model_framing}
              options={planPostFraming}
              onChange={value => change('model_framing', value)}
              searchable
            />
            {suggestionField('model_scene_detail', 'Scene *')}
            {suggestionField('model_look', 'Ethnicity / look (optional)')}
            {suggestionField('model_hair', 'Hair (optional)')}
            {suggestionField('model_pose', 'Pose (optional)')}
            <PlanningSelect
              label="Model age range *"
              value={form.model_age_detail}
              options={planPostAges}
              onChange={value => change('model_age_detail', value)}
              searchable
            />
            <StudioText style={s.muted}>
              Under 18 is handled as a child-safe catalogue model; adult styling
              is never applied to minors.
            </StudioText>
          </StudioCard>
        ) : null}
        <StudioCard style={s.card}>
          <SectionHeading
            title="Image confirmations"
            description="Confirm both details after reviewing your photo, before creating your post."
          />
          <PlanningCheck
            label="The selected image clearly shows the garment *"
            checked={visible}
            onChange={setVisible}
          />
          <PlanningCheck
            label="I have the right to use this image, including any person shown *"
            checked={rights}
            onChange={setRights}
          />
        </StudioCard>
      </View>
      <PlanningButton
        title="Create & schedule post"
        icon="calendar"
        disabled={
          !access.provider ||
          !image ||
          !visible ||
          !rights ||
          Object.keys(errors).length > 0 ||
          quota.isPending ||
          quota.isError ||
          quota.isFetching ||
          remaining === 0
        }
        loading={action.busy}
        onPress={submit}
      />
      <PlanningButton
        secondary
        title="Cancel"
        icon="close"
        disabled={action.busy}
        onPress={() => goBackInWorkspace(navigation, 'Calendar')}
      />
    </WorkspaceScreen>
  );
}

const formatSpec = StyleSheet.create({
  box: { gap: 10 },
  title: { fontSize: 15, lineHeight: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#4D50CC',
    backgroundColor: '#F3F4FE',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#4D50CC',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  dot: { width: 9, height: 9, borderRadius: 4.5, backgroundColor: '#4D50CC' },
  chipText: { fontSize: 13, lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 18, color: '#4B5568' },
});
