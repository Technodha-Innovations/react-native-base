// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  Keyboard,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { Alert, AppTextInput } from '../components/common/CommonComponents';
import {
  DesignAsset,
  HeroCard,
  StudioButton,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  unavailableFeature,
  ws,
} from '../components/workspace/WorkspaceComponents';
import {
  ErrorAnchor,
  StepHeading,
  StudioCheckbox,
  StudioField,
  StudioSelect,
  formStyles,
} from '../components/workspace/StudioFormComponents';
import {
  garmentCategories,
  studioDefaults,
  studioOptions,
  studioSummary,
  validateGarmentImages,
  validateStudioForm,
} from '../features/productStudio/studioModel';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import { isXtensoftApiEnabled, xtensoftApi } from '../services/xtensoftApi';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../services/useXtensoftQuery';
import {
  optionValues,
  responseData,
  responseItems,
  studioRequest,
} from '../services/xtensoftModels';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import {
  approvedVideoPlan,
  videoPlanDraft,
} from '../features/productStudio/videoPlan';
import { openWorkspacePage } from '../navigation/workspaceNavigation';

import { useStudioGeneration } from '../features/productStudio/studioGeneration';
import { useAuthStore } from '../store/stores';

const emptySecondary = {
  secondaryType: '',
  secondaryCategory: '',
  secondarySubtype: '',
  secondaryFitting: '',
  secondaryLength: '',
};

function isFullBody(value) {
  return /full[\s_-]*body/i.test(String(value || ''));
}

export default function ProductStudioScreen({ navigation }) {
  const userId = useAuthStore(state => state.user?.id);
  const [form, setForm] = useState(studioDefaults);
  const [images, setImages] = useState([]);
  const [errors, setErrors] = useState({});
  const [expanded, setExpanded] = useState(true);
  const [picking, setPicking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [videoPlan, setVideoPlan] = useState(null);
  const video = form.postType === 'video';
  const modeDrafts = useRef({});
  const screenRef = useRef(null);
  const revision = useRef(0);
  const planningLock = useRef(false);
  const planCount = useRef(0);
  const reviewInput = useRef(null);
  const submitLock = useRef(false);
  const confirming = useRef(false);
  const requestKey = useRef(null);
  const optionsQuery = useXtensoftQuery(
    ['studio-options', form.gender],
    signal => xtensoftApi.studioOptions(form.gender || undefined, signal),
  );
  const costsQuery = useXtensoftQuery(['credit-costs'], async signal =>
    responseItems(await xtensoftApi.creditCosts(signal)),
  );
  const themesQuery = useXtensoftQuery(
    ['studio-themes', form.category],
    signal => xtensoftApi.themes(form.category, signal),
    { enabled: !video && Boolean(form.category) },
  );
  const videoBrand = useXtensoftQuery(
    ['video-brand-kit'],
    signal => xtensoftApi.brandKit(signal),
    { enabled: video && form.logo },
  );
  const watermarkSettings = useXtensoftQuery(
    ['brand-kit-watermark'],
    async signal => {
      const data = responseData(await xtensoftApi.watermark(signal));
      return data?.settings || data || {};
    },
    { enabled: !video && form.watermark },
  );
  const themes = themesQuery.live
    ? optionValues(themesQuery.data, true)
    : [
        { value: 'studio', label: 'Studio' },
        { value: 'luxury', label: 'Luxury interior' },
        { value: 'outdoor', label: 'Outdoor garden' },
      ];
  const primary = {
    'Full body outfit': 'full_body',
    'Upper wear': 'upper',
    'Bottom wear': 'bottom',
  }[form.garmentType];
  const categoriesQuery = useXtensoftQuery(
    ['categories', video ? 'video' : primary, form.gender],
    signal =>
      xtensoftApi.taxonomy(
        'garment_type',
        {
          primary: video ? undefined : primary,
          segment: form.gender || undefined,
        },
        signal,
      ),
    { enabled: !video },
  );
  const subtypesQuery = useXtensoftQuery(
    ['subtypes', form.category, form.gender],
    signal =>
      xtensoftApi.taxonomy(
        'garment_type',
        { category: form.category, segment: form.gender || undefined },
        signal,
      ),
    { enabled: !video && Boolean(form.category) },
  );
  const secondarySubtypesQuery = useXtensoftQuery(
    ['secondary-subtypes', form.secondaryCategory, form.gender],
    signal =>
      xtensoftApi.taxonomy(
        'garment_type',
        { category: form.secondaryCategory, segment: form.gender || undefined },
        signal,
      ),
    {
      enabled: !video && form.secondary && Boolean(form.secondaryCategory),
    },
  );
  const secondaryQuery = useXtensoftQuery(
    ['secondary-categories', form.secondaryType, form.gender],
    signal =>
      xtensoftApi.taxonomy(
        'garment_type',
        {
          primary: form.secondaryType === 'Bottom wear' ? 'bottom' : 'upper',
          segment: form.gender || undefined,
        },
        signal,
      ),
    { enabled: !video && form.secondary },
  );
  // Accepted jobs are followed by StudioGenerationMonitor, so the form is
  // free for the next post while earlier posts generate in the background.
  const formLocked = submitting || planning;
  const restore = useStudioGeneration(state => state.restore);
  useEffect(() => {
    if (!restore) return;
    useStudioGeneration.getState().clearRestore();
    modeDrafts.current = {};
    revision.current++;
    planCount.current = 0;
    requestKey.current = null;
    setVideoPlan(null);
    setForm({ ...studioDefaults, ...restore.form });
    setImages(restore.images || []);
    setErrors({});
    setExpanded(true);
  }, [restore]);
  function resetAfterSubmit(postType) {
    modeDrafts.current = {};
    revision.current++;
    planCount.current = 0;
    requestKey.current = null;
    setVideoPlan(null);
    setForm({ ...studioDefaults, accessories: [], postType });
    setImages([]);
    setErrors({});
    setExpanded(true);
  }
  const apiOptions =
    responseData(optionsQuery.data)?.options ||
    responseData(optionsQuery.data) ||
    {};
  const optionMap = {
    gender: 'segment',
    look: 'ethnicity',
    hair: 'hair',
    pose: 'poses',
    fitting: 'fittings',
    length: primary === 'upper' ? 'sleeve_lengths' : 'bottom_lengths',
    shoes: 'shoes',
    background: 'backgrounds',
    accessories: 'accessories',
  };
  const referenceSummary = studioSummary(form, images.length);
  const basicCost = costsQuery.data?.find(
    item => item.key === 'image_generation',
  )?.credits;
  const premiumCost = costsQuery.data?.find(
    item => item.key === 'image_generation_premium',
  )?.credits;
  const videoCost = costsQuery.data?.find(
    item => item.key === 'video_generation',
  )?.credits;
  const videoEditCost = costsQuery.data?.find(
    item => item.key === 'video_regeneration',
  )?.credits;
  const unitCost = video
    ? Number(form.videoDuration) === 30
      ? undefined
      : videoCost
    : form.quality === 'Premium'
      ? premiumCost
      : basicCost;
  const estimatedCost =
    unitCost === undefined
      ? null
      : unitCost * (video ? 1 : Number(form.models));
  const qualityLabel = video ? 'Standard' : form.quality;
  const brand = responseData(videoBrand.data);
  const outroSeconds = form.logo
    ? Number(
        brand?.outro_duration_seconds ||
          brand?.logo_outro?.duration_seconds ||
          3,
      )
    : 0;
  const duration = outroSeconds
    ? `${form.videoDuration} + ${outroSeconds} seconds`
    : `${form.videoDuration} seconds`;
  const summary = optionsQuery.live
    ? {
        ...referenceSummary,
        cost: estimatedCost,
        quality: `${qualityLabel}${estimatedCost === null ? '' : ` – ${estimatedCost} credits`}`,
      }
    : referenceSummary;
  if (video) {
    summary.dimensions = outroSeconds
      ? `${form.videoDuration}+${outroSeconds}s`
      : `${form.videoDuration}s`;
    summary.theme = form.theme || 'Not set';
    summary.garment = 'From reference image';
    if (Number(form.videoDuration) === 30) {
      summary.cost = null;
      summary.quality = 'Standard · provider calculates credits';
    }
  }
  function invalidatePlan() {
    revision.current++;
    setVideoPlan(null);
    planCount.current = 0;
    requestKey.current = null;
  }
  function changeFormat(postType) {
    if (postType === form.postType || submitting || planning || picking) return;
    modeDrafts.current[form.postType] = { form, images };
    const saved = modeDrafts.current[postType];
    setForm(saved?.form || { ...studioDefaults, postType });
    setImages(saved?.images || []);
    setErrors({});
    invalidatePlan();
  }
  function change(key, value) {
    if (formLocked) return;
    if (
      key === 'aspectRatio' &&
      value.includes('3:2') &&
      form.quality !== 'Premium'
    )
      return;
    invalidatePlan();
    setForm(current => ({
      ...current,
      [key]: value,
      ...(key === 'quality' &&
      value !== 'Premium' &&
      current.aspectRatio.includes('3:2')
        ? { aspectRatio: studioOptions.aspectRatio[0] }
        : {}),
      // Only a new garment type clears the category. The Model section (and
      // its segment) comes after Garment on the page, so clearing on a
      // segment change wiped a category the user had already chosen.
      ...(key === 'garmentType'
        ? {
            category: '',
            subtype: '',
            // A full body outfit is already complete, so it has no second
            // garment piece.
            // The secondary piece depends on the primary one, so it is
            // chosen again; a full body outfit has no second piece at all.
            ...emptySecondary,
            ...(isFullBody(value) ? { secondary: false } : {}),
          }
        : key === 'category'
          ? { subtype: '', theme: '' }
          : key === 'secondaryType'
            ? {
                secondaryCategory: '',
                secondarySubtype: '',
                secondaryLength: '',
              }
            : key === 'secondaryCategory'
              ? { secondarySubtype: '' }
              : key === 'models' && value === '1'
                ? { relation: '' }
                : {}),
    }));
    setErrors(current => ({ ...current, [key]: undefined }));
  }
  function select(
    key,
    label,
    placeholder,
    options = studioOptions[key] || [],
    hint = 'Optional',
    style,
    allowCustom = true,
    blocked = false,
  ) {
    let choices = options;
    if (optionsQuery.live) {
      if (key === 'category')
        choices = optionValues(categoriesQuery.data, true);
      else if (key === 'subtype') choices = optionValues(subtypesQuery.data);
      else if (key === 'secondarySubtype')
        choices = optionValues(secondarySubtypesQuery.data);
      else if (key === 'secondaryFitting')
        choices = optionValues(apiOptions.fittings);
      else if (key === 'secondaryLength')
        choices = optionValues(
          apiOptions[
            form.secondaryType === 'Upper wear'
              ? 'sleeve_lengths'
              : 'bottom_lengths'
          ],
        );
      else if (key === 'secondaryCategory')
        choices = optionValues(secondaryQuery.data, true);
      else if (key === 'theme') choices = themes;
      else if (optionMap[key])
        choices = optionValues(
          apiOptions[optionMap[key]] ||
            apiOptions[key] ||
            (key === 'gender' ? apiOptions.segments : null),
          key === 'gender',
        );
      else if (key === 'secondaryType')
        choices = ['Upper wear', 'Bottom wear'].filter(
          type => type !== form.garmentType,
        );
    }
    return (
      <StudioSelect
        label={
          optionsQuery.live && key === 'gender' && !video
            ? 'Segment / gender'
            : label
        }
        placeholder={placeholder}
        options={choices}
        value={form[key]}
        onChange={value => change(key, value)}
        hint={hint}
        error={errors[key]}
        style={style}
        allowCustom={allowCustom}
        disabled={formLocked || blocked}
      />
    );
  }
  async function addImages() {
    if (picking || formLocked) return;
    if (images.length >= (video ? 1 : 5))
      return Alert.alert(
        'Reference images',
        video
          ? 'Only 1 reference image is allowed for video generation. Remove it to choose another.'
          : 'You can add up to 5 garment images.',
      );
    setPicking(true);
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: video ? 1 : 5 - images.length,
        quality: 1,
        includeBase64: isXtensoftApiEnabled(),
      });
      if (result.didCancel) return;
      if (result.errorCode) throw new Error(result.errorCode);
      const selected = result.assets || [];
      if (!selected.length) return;
      const error = validateGarmentImages(
        selected,
        images.length,
        form.postType,
      );
      if (error) return Alert.alert('Reference images', error);
      setImages(current => [...current, ...selected]);
      invalidatePlan();
      setErrors(current => ({ ...current, images: undefined }));
    } catch {
      Alert.alert('Unable to select images', 'Please try again.');
    } finally {
      setPicking(false);
    }
  }
  function generate() {
    if (submitLock.current || confirming.current || planningLock.current)
      return;
    Keyboard.dismiss();
    const next = validateStudioForm(form, images);
    setErrors(next);
    if (Object.keys(next).length)
      return Alert.alert(
        'Complete your photoshoot',
        `Fix the fields highlighted in red:\n\n${Object.values(next)
          .map(message => `• ${message}`)
          .join('\n')}`,
        [
          {
            text: 'OK',
            // Take the user straight to the first field that needs fixing.
            onPress: () =>
              setTimeout(() => screenRef.current?.revealFirstError(), 50),
          },
        ],
      );
    if (!optionsQuery.live) {
      unavailableFeature();
      return;
    }
    if (video && form.logo && !videoBrand.isSuccess) {
      Alert.alert(
        'Logo settings',
        'Load your Brand Kit settings before generating with a logo.',
      );
      return;
    }
    if (video && form.logo && !brand?.configured) {
      Alert.alert(
        'Set up your logo',
        'Upload and save your logo in Brand Kit before adding it to a video.',
      );
      return;
    }
    if (
      !video &&
      form.watermark &&
      watermarkSettings.data?.position === 'tiled'
    ) {
      Alert.alert(
        'Update your watermark',
        'Your Brand Kit watermark is set to repeat across the photo, which covers the product. Choose a single position in Brand Kit, or turn off the watermark.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Open Brand Kit',
            onPress: () =>
              openWorkspacePage(navigation, 'BrandKitConfiguration'),
          },
        ],
      );
      return;
    }
    if (video && !videoPlan) {
      requestVideoPlan();
      return;
    }
    let approvedPlan;
    try {
      if (video) approvedPlan = approvedVideoPlan(videoPlan);
    } catch (failure) {
      Alert.alert('Review your scenario', failure.message);
      return;
    }
    confirming.current = true;
    Alert.alert(
      video ? 'Generate product video?' : 'Generate photoshoot?',
      video
        ? 'Submit this reviewed video using your workspace credits?'
        : 'Submit this photoshoot using your workspace credits?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            confirming.current = false;
          },
        },
        {
          text: 'Generate',
          onPress: () => {
            confirming.current = false;
            submitJob(approvedPlan);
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
  async function requestVideoPlan() {
    if (planningLock.current || submitLock.current) return;
    planningLock.current = true;
    setPlanning(true);
    const currentRevision = revision.current;
    try {
      const payload = studioRequest(form, images);
      const result = await xtensoftApi.planVideo({
        ...payload,
        regenerate_count: planCount.current,
      });
      const draft = videoPlanDraft(responseData(result));
      if (currentRevision === revision.current) {
        setVideoPlan(draft);
        planCount.current++;
        requestKey.current = null;
      }
    } catch (failure) {
      if (currentRevision === revision.current)
        Alert.alert('Unable to plan video', failure.message);
    } finally {
      planningLock.current = false;
      setPlanning(false);
    }
  }
  async function submitJob(approvedPlan) {
    if (submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    const submitted = { form, images };
    requestKey.current ||= `mobile-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      const response = responseData(
        await xtensoftApi.generate(
          studioRequest(form, images, requestKey.current, {
            approvedPlan,
          }),
        ),
      );
      const id = response.job_id || response.id || response.job?.id;
      if (!id)
        throw new Error(
          'The service returned no trackable job. Please try again.',
        );
      useStudioGeneration.getState().start({
        id: String(id),
        ownerId: String(userId),
        title: video ? form.theme : form.category || 'Product photoshoot',
        kind: form.postType,
        draft: submitted,
      });
      resetAfterSubmit(form.postType);
      openWorkspacePage(navigation, 'ContentLibrary');
      // The server accepted this job. Start following it immediately.
      refreshWorkspaceData().catch(() => {});
    } catch (failure) {
      Alert.alert('Unable to generate photoshoot', failure.message);
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="ProductStudio"
      screenRef={screenRef}
    >
      <HeroCard
        eyebrow="Catalog photoshoot"
        title="Product Studio"
        description="Build a print-ready product photoshoot."
        style={{ minHeight: 150 }}
      >
        <StudioText style={styles.intro}>
          Pick the primary garment, then the gender and model details, Search
          any list or type your own value - nothing here is locked.
        </StudioText>
      </HeroCard>
      {optionsQuery.live ? (
        <WorkspaceRequestState query={optionsQuery}>
          {null}
        </WorkspaceRequestState>
      ) : null}
      <StudioCard style={styles.summary}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Photoshoot summary"
          accessibilityState={{ expanded }}
          onPress={() => setExpanded(current => !current)}
          style={styles.summaryHeading}
        >
          <StudioText weight="600" style={styles.summaryCaption}>
            PHOTOSHOOT SUMMARY
          </StudioText>
          <View style={!expanded && { transform: [{ rotate: '180deg' }] }}>
            <DesignAsset id="studio-summary-chevron" />
          </View>
        </Pressable>
        {expanded ? (
          <>
            <View style={ws.between}>
              <View style={{ gap: 4 }}>
                <StudioText weight="600" style={styles.summaryProduct}>
                  {video ? 'Product video' : 'Product image'}
                </StudioText>
                <StudioText style={styles.dimensions}>
                  {summary.dimensions}
                </StudioText>
              </View>
              <StudioText weight="600" style={styles.summaryCost}>
                {summary.cost === null ? '—' : summary.cost} Credits
              </StudioText>
            </View>
            <View style={{ gap: 10 }}>
              {[
                [
                  video ? 'Theme' : 'Gender',
                  video ? summary.theme : summary.gender,
                ],
                ['Garment', summary.garment],
                ['Quality', summary.quality],
                ['Branding', summary.branding],
                ['References', summary.references],
              ].map(([label, value]) => (
                <View key={label} style={ws.between}>
                  <StudioText style={styles.summaryLabel}>{label}</StudioText>
                  <StudioText style={styles.summaryValue}>{value}</StudioText>
                </View>
              ))}
            </View>
            {video ? (
              <StudioButton
                title={videoPlan ? 'Review scenario' : 'Generate'}
                onPress={() =>
                  videoPlan ? reviewInput.current?.focus() : generate()
                }
                loading={planning || submitting}
                disabled={picking}
                icon="studio-generate-plus"
              />
            ) : null}
            <StudioText style={styles.summaryNote}>
              Logo and design number are added after generation so the base
              image stays sharp.
            </StudioText>
          </>
        ) : null}
      </StudioCard>
      <StudioCard>
        <StepHeading
          number="1"
          title="Output & quality"
          description="Choose image or video and the quality tier."
        />
        <View style={styles.columns}>
          <Pressable
            accessibilityRole="radio"
            accessibilityLabel="Product image"
            accessibilityState={{ checked: !video }}
            onPress={() => changeFormat('image')}
            disabled={planning || submitting || picking}
            style={[styles.format, !video && styles.selected]}
          >
            <View style={ws.between}>
              <DesignAsset id="studio-image" />
              {!video ? <DesignAsset id="studio-check" /> : null}
            </View>
            <StudioText weight="600" style={styles.formatTitle}>
              Product image
            </StudioText>
            <StudioText style={styles.panelNote}>
              Print-ready studio image
            </StudioText>
          </Pressable>
          <Pressable
            accessibilityRole="radio"
            accessibilityLabel="Product video"
            accessibilityState={{ checked: video }}
            onPress={() => changeFormat('video')}
            disabled={planning || submitting || picking}
            style={[styles.format, video && styles.selected]}
          >
            <View style={ws.between}>
              <DesignAsset id="studio-video" />
              {video ? <DesignAsset id="studio-check" /> : null}
            </View>
            <StudioText weight="600" style={styles.formatTitle}>
              Product video
            </StudioText>
            <StudioText style={styles.panelNote}>
              15 or 30 second clip
              {(optionsQuery.live ? videoEditCost : 150) !== undefined
                ? ` – Edit ${optionsQuery.live ? videoEditCost : 150}`
                : ''}
            </StudioText>
            <View
              style={[ws.badge, { marginTop: 10, alignSelf: 'flex-start' }]}
            >
              <StudioText weight="600" style={ws.badgeText}>
                {Number(form.videoDuration) === 30
                  ? 'Provider calculates'
                  : optionsQuery.live
                    ? (videoCost ?? '—')
                    : 500}{' '}
                credits
              </StudioText>
            </View>
          </Pressable>
        </View>
        {video ? (
          <View style={styles.columns}>
            <StudioField label="Video duration" style={styles.column}>
              <View style={[styles.columns, { gap: 8 }]}>
                {[15, 30].map(seconds => (
                  <Pressable
                    key={seconds}
                    accessibilityRole="radio"
                    accessibilityLabel={`${seconds} seconds`}
                    accessibilityState={{
                      checked: Number(form.videoDuration) === seconds,
                    }}
                    disabled={planning || submitting}
                    onPress={() => change('videoDuration', seconds)}
                    style={[
                      formStyles.input,
                      {
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor:
                          Number(form.videoDuration) === seconds
                            ? c.primary
                            : c.background,
                      },
                    ]}
                  >
                    <StudioText
                      weight="600"
                      style={{
                        color:
                          Number(form.videoDuration) === seconds
                            ? 'white'
                            : c.text,
                      }}
                    >
                      {seconds}s
                    </StudioText>
                  </Pressable>
                ))}
              </View>
              {outroSeconds ? (
                <StudioText style={styles.panelNote}>
                  With logo outro: {duration}
                </StudioText>
              ) : null}
            </StudioField>
            <StudioField label="With Audio" style={styles.column}>
              <Switch
                accessibilityLabel="With Audio"
                value={form.videoAudio}
                onValueChange={value => change('videoAudio', value)}
                disabled={formLocked}
                trackColor={{ false: c.faint, true: c.primary }}
                thumbColor="white"
              />
            </StudioField>
          </View>
        ) : (
          <>
            <StudioText weight="600" style={formStyles.label}>
              Image quality
            </StudioText>
            <View style={styles.columns}>
              {[
                ['Standard', 40, 'Fast, high quality – unlimited'],
                ['Premium', 60, 'Sharper details & text'],
              ].map(([quality, cost, note]) => (
                <Pressable
                  key={quality}
                  accessibilityRole="radio"
                  accessibilityLabel={`${quality} quality`}
                  accessibilityState={{ checked: form.quality === quality }}
                  disabled={formLocked}
                  onPress={() => change('quality', quality)}
                  style={[
                    styles.quality,
                    form.quality === quality && styles.selected,
                  ]}
                >
                  <StudioText weight="600" style={styles.qualityTitle}>
                    {quality}
                  </StudioText>
                  <StudioText weight="600" style={styles.qualityCost}>
                    {optionsQuery.live
                      ? ((quality === 'Premium' ? premiumCost : basicCost) ??
                        '—')
                      : cost}{' '}
                    credits
                  </StudioText>
                  <StudioText style={styles.panelNote}>{note}</StudioText>
                </Pressable>
              ))}
            </View>
            {select(
              'aspectRatio',
              'Aspect ratio',
              '',
              studioOptions.aspectRatio.filter(
                value => form.quality === 'Premium' || !value.includes('3:2'),
              ),
              '',
              undefined,
              false,
            )}
          </>
        )}
      </StudioCard>
      <StudioCard>
        <StepHeading
          number="2"
          title="Garment Images"
          description={
            video
              ? 'Add exactly 1 garment image. The model must be visible in the frame — AI reads model details automatically.'
              : 'Add up to 5 clear garment images.'
          }
        />
        <ErrorAnchor error={errors.images} style={{ gap: 7 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              video
                ? 'Add one garment reference image'
                : 'Add garment reference images'
            }
            accessibilityState={{
              busy: picking,
              disabled: picking || formLocked,
            }}
            disabled={picking || formLocked}
            onPress={addImages}
            style={[styles.upload, errors.images && styles.uploadInvalid]}
          >
            <View style={styles.uploadIcon}>
              <DesignAsset id="studio-upload" />
            </View>
            <StudioText weight="600" style={styles.uploadTitle}>
              {picking
                ? 'Opening photos…'
                : video
                  ? 'Add one garment reference image'
                  : 'Add garment reference images'}
            </StudioText>
            <StudioText style={styles.uploadNote}>
              {video
                ? 'JPG, PNG or WEBP – 1 image only – larger than 50 KB and smaller than 5 MB'
                : 'JPG, PNG or WEBP – up to 5 images – maximum 10 MB each'}
            </StudioText>
          </Pressable>
          {errors.images ? (
            <StudioText accessibilityRole="alert" style={formStyles.error}>
              {errors.images}
            </StudioText>
          ) : null}
        </ErrorAnchor>
        {images.length ? (
          <View style={styles.references}>
            {images.map((image, index) => (
              <View key={image.uri + index} style={styles.reference}>
                <Image
                  source={{ uri: image.uri }}
                  accessibilityLabel={`Garment reference ${index + 1}`}
                  style={styles.referenceImage}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove reference ${index + 1}`}
                  onPress={() => {
                    if (formLocked) return;
                    invalidatePlan();
                    setImages(current =>
                      current.filter((_, position) => position !== index),
                    );
                  }}
                  style={styles.removeReference}
                  disabled={formLocked}
                >
                  <StudioText
                    style={{ fontSize: 10, lineHeight: 13, color: c.danger }}
                  >
                    Remove
                  </StudioText>
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
      </StudioCard>
      {!video ? (
        <StudioCard>
          <StepHeading
            number="3"
            title="Garment"
            description="Choose Full Body Outfit, Upper Wear or Bottom Wear, then narrow it down."
          />
          <>
            {select(
              'garmentType',
              'Garment Type',
              'Full body outfit, upper wear or bottom...',
              studioOptions.garmentType,
              'Required',
            )}
            {select(
              'category',
              'Category',
              'Search or type a category',
              garmentCategories(form.garmentType),
              'Required',
            )}
            <View style={styles.columns}>
              {select(
                'subtype',
                'Subtype',
                'Select category first',
                [
                  'Casual',
                  'Formal',
                  'Party wear',
                  'Traditional',
                  'Contemporary',
                ],
                'Optional',
                styles.column,
              )}
              {select(
                'fitting',
                'Fitting',
                'Search or type a fit',
                studioOptions.fitting,
                'Optional',
                styles.column,
              )}
            </View>
            {select('length', 'Length', 'Select primary garment first')}
            <StudioCheckbox
              disabled={formLocked || isFullBody(form.garmentType)}
              label="Add secondary garment"
              description={
                isFullBody(form.garmentType)
                  ? 'Not needed for a full body outfit.'
                  : 'Add the other garment piece for a complete top-and-bottom outfit.'
              }
              value={form.secondary && !isFullBody(form.garmentType)}
              onChange={value => change('secondary', value)}
            />
            {form.secondary && !isFullBody(form.garmentType) ? (
              <View testID="studio-secondary-garment" style={{ gap: 14 }}>
                <View style={styles.columns}>
                  {select(
                    'secondaryType',
                    'Secondary garment',
                    form.garmentType
                      ? 'Select secondary garment'
                      : 'Select primary garment first',
                    ['Upper wear', 'Bottom wear'].filter(
                      type => type !== form.garmentType,
                    ),
                    'Required',
                    styles.column,
                    false,
                    !form.garmentType,
                  )}
                  {select(
                    'secondaryCategory',
                    'Category',
                    form.secondaryType
                      ? 'Search or type a category'
                      : 'Select primary garment first',
                    garmentCategories(form.secondaryType),
                    'Required',
                    styles.column,
                    true,
                    !form.secondaryType,
                  )}
                </View>
                <View style={styles.columns}>
                  {select(
                    'secondarySubtype',
                    'Subtype',
                    form.secondaryCategory
                      ? 'Search or type a subtype'
                      : 'Select a category first',
                    [
                      'Casual',
                      'Formal',
                      'Party wear',
                      'Traditional',
                      'Contemporary',
                    ],
                    'Optional',
                    styles.column,
                    true,
                    !form.secondaryCategory,
                  )}
                  {select(
                    'secondaryFitting',
                    'Fitting',
                    'e.g. Regular or relaxed fit',
                    studioOptions.fitting,
                    'Optional',
                    styles.column,
                  )}
                </View>
                <View style={styles.columns}>
                  {select(
                    'secondaryLength',
                    'Length',
                    form.secondaryType
                      ? 'Search or type a length'
                      : 'Select primary garment first',
                    studioOptions.length,
                    'Optional',
                    styles.column,
                    true,
                    !form.secondaryType,
                  )}
                  <View style={styles.column} />
                </View>
              </View>
            ) : null}
          </>
        </StudioCard>
      ) : null}
      {/* Product video reads the model from its reference image, so the
          Model step only appears for photos. */}
      {!video ? (
        <StudioCard>
          <StepHeading
            number="4"
            title="Model"
            description="Define the gender, model look, hair, pose, count and age."
          />
          <View style={styles.columns}>
            {select(
              'gender',
              'Gender',
              'Select a gender',
              studioOptions.gender,
              'Required',
              styles.column,
            )}
            {select(
              'look',
              'Ethnicity / look',
              'Search look',
              studioOptions.look,
              'Opt.',
              styles.column,
            )}
          </View>
          <View style={styles.columns}>
            {select(
              'hair',
              'Hair colour',
              form.gender ? 'Search hair colour' : 'Select gender first',
              studioOptions.hair,
              'Opt.',
              styles.column,
            )}
            {select(
              'pose',
              'Pose',
              form.gender ? 'Search pose' : 'Select gender first',
              studioOptions.pose,
              'Opt.',
              styles.column,
            )}
          </View>
          <View style={styles.columns}>
            {select(
              'models',
              'Total models',
              '1',
              studioOptions.models,
              '',
              styles.column,
              false,
            )}
            <StudioField
              label="Model age"
              hint="Optional"
              error={errors.age}
              style={styles.column}
            >
              <AppTextInput
                accessibilityLabel="Model age"
                placeholder="1–99"
                placeholderTextColor={c.faint}
                value={form.age}
                editable={!formLocked}
                onChangeText={value => change('age', value)}
                keyboardType="number-pad"
                maxLength={2}
                returnKeyType="done"
                onSubmitEditing={Keyboard.dismiss}
                containerStyle={{ marginVertical: 0 }}
                style={[formStyles.input, errors.age && formStyles.invalid]}
              />
            </StudioField>
          </View>
        </StudioCard>
      ) : null}
      <StudioCard>
        <StepHeading
          number={video ? '3' : '5'}
          title={video ? 'Theme description' : 'Styling & scene'}
          description={
            video
              ? 'Describe the scene for your video in your own words.'
              : 'Footwear, accessories and the background environment.'
          }
        />
        {video ? (
          <StudioField
            label="Theme description"
            hint={`${form.theme.length}/500`}
            error={errors.theme}
          >
            <AppTextInput
              accessibilityLabel="Theme description"
              placeholder="Festive outdoor market, warm afternoon light, light breeze"
              value={form.theme}
              onChangeText={value => change('theme', value)}
              maxLength={500}
              multiline
              textAlignVertical="top"
              editable={!formLocked}
              containerStyle={{ marginVertical: 0 }}
              style={[
                formStyles.input,
                { minHeight: 110 },
                errors.theme && formStyles.invalid,
              ]}
            />
          </StudioField>
        ) : (
          <>
            <View style={styles.columns}>
              {select(
                'shoes',
                'Shoes',
                form.gender ? 'Search shoes' : 'Select gender first',
                studioOptions.shoes,
                'Opt.',
                styles.column,
              )}
              {select(
                'background',
                'Background',
                'Search scene',
                studioOptions.background,
                'Required',
                styles.column,
              )}
            </View>
            <StudioSelect
              label="Accessories"
              hint="Optional – add several"
              disabled={formLocked}
              placeholder="Select or type, then Enter to add"
              value=""
              options={(optionsQuery.live
                ? optionValues(apiOptions.accessories)
                : studioOptions.accessories
              ).filter(
                value =>
                  !form.accessories.includes(
                    typeof value === 'object'
                      ? String(
                          value.value ?? value.key ?? value.id ?? value.label,
                        )
                      : value,
                  ),
              )}
              onChange={value => {
                if (value && !form.accessories.includes(value))
                  change('accessories', [...form.accessories, value]);
              }}
            />
            {form.accessories.length ? (
              <View style={styles.tags}>
                {form.accessories.map(value => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${value}`}
                    disabled={formLocked}
                    onPress={() =>
                      change(
                        'accessories',
                        form.accessories.filter(item => item !== value),
                      )
                    }
                    style={styles.tag}
                  >
                    <StudioText style={{ fontSize: 11, color: c.primary }}>
                      {value} ×
                    </StudioText>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <StudioField
              label="Additional Requirements (For Image)"
              hint="Optional"
            >
              <AppTextInput
                accessibilityLabel="Additional Requirements (For Image)"
                placeholder="Add any specific detail that must appear in the image (packaging, label, print, etc.)."
                value={form.requirements}
                editable={!formLocked}
                onChangeText={value => change('requirements', value)}
                multiline
                textAlignVertical="top"
                containerStyle={{ marginVertical: 0 }}
                style={[formStyles.input, { minHeight: 64 }]}
              />
            </StudioField>
          </>
        )}
      </StudioCard>
      <StudioCard>
        <StepHeading
          number={video ? '4' : '6'}
          title="Branding"
          description="Add a company logo, a design number and an optional detail inset."
        />
        <StudioCheckbox
          disabled={formLocked}
          label="Add logo"
          description="Uses your Brand Kit logo. Product video keeps it pinned at the top-right for the full clip."
          value={form.logo}
          onChange={value => change('logo', value)}
        />
        {!video ? (
          <>
            <StudioCheckbox
              disabled={formLocked}
              label="Add design number"
              description="Printed as a small label"
              value={form.designNumber}
              onChange={value => change('designNumber', value)}
            />
            {form.designNumber ? (
              <>
                <StudioField
                  label="Design number"
                  hint="Required"
                  error={errors.designNumberText}
                >
                  <AppTextInput
                    accessibilityLabel="Design number"
                    value={form.designNumberText}
                    onChangeText={value => change('designNumberText', value)}
                    placeholder="Example: DN-104"
                    maxLength={40}
                    editable={!formLocked}
                    placeholderTextColor={c.faint}
                    style={[
                      formStyles.input,
                      errors.designNumberText && formStyles.invalid,
                    ]}
                    containerStyle={{ marginVertical: 0 }}
                  />
                </StudioField>
                <StudioField
                  label="Design number position"
                  hint="Required"
                  error={errors.designNumberPosition}
                >
                  <View accessibilityRole="radiogroup" style={{ gap: 8 }}>
                    {[
                      ['bottom_left', 'Bottom left'],
                      ['bottom_right', 'Bottom right'],
                      ['bottom_center', 'Bottom center'],
                    ].map(([value, label]) => (
                      <Pressable
                        key={value}
                        accessibilityRole="radio"
                        accessibilityLabel={label}
                        accessibilityState={{
                          checked: form.designNumberPosition === value,
                          disabled: formLocked,
                        }}
                        disabled={formLocked}
                        onPress={() => change('designNumberPosition', value)}
                        style={[
                          styles.positionOption,
                          form.designNumberPosition === value &&
                            styles.selected,
                          errors.designNumberPosition && formStyles.invalid,
                        ]}
                      >
                        <View
                          style={[
                            styles.radio,
                            form.designNumberPosition === value &&
                              styles.radioChecked,
                          ]}
                        >
                          {form.designNumberPosition === value ? (
                            <View style={styles.radioDot} />
                          ) : null}
                        </View>
                        <StudioText style={{ fontSize: 12, lineHeight: 16 }}>
                          {label}
                        </StudioText>
                      </Pressable>
                    ))}
                  </View>
                </StudioField>
              </>
            ) : null}
            <StudioCheckbox
              disabled={formLocked}
              label="Add detail inset"
              description="Add one same-model inset inside the final photo, preferring a back or side detail view when references allow it."
              value={form.detailInset}
              onChange={value => change('detailInset', value)}
            />
            <StudioCheckbox
              disabled={formLocked}
              label="Add watermark"
              description="Semi-transparent brand mark stamped once at your Brand Kit position"
              value={form.watermark}
              onChange={value => change('watermark', value)}
            />
          </>
        ) : null}
      </StudioCard>
      {video && videoPlan ? (
        <StudioCard>
          <StudioText weight="600" style={styles.summaryProduct}>
            Review your video scenario
          </StudioText>
          <StudioText style={styles.panelNote}>
            Free to review. Edit the prompts below before confirming generation.
          </StudioText>
          {videoPlan.prompt_mode === 'single' ? (
            <StudioField label="Video prompt">
              <AppTextInput
                accessibilityLabel="Video prompt"
                placeholder="Describe the full video scene"
                ref={reviewInput}
                autoFocus
                value={videoPlan.video_prompt}
                multiline
                maxLength={8000}
                editable={!formLocked}
                onChangeText={value => {
                  requestKey.current = null;
                  setVideoPlan(current => ({
                    ...current,
                    video_prompt: value,
                  }));
                }}
                style={[formStyles.input, { minHeight: 150 }]}
              />
            </StudioField>
          ) : (
            videoPlan.shot_prompts.map((prompt, index) => (
              <StudioField key={index} label={`Shot ${index + 1}`}>
                <AppTextInput
                  accessibilityLabel={`Shot ${index + 1} prompt`}
                  placeholder="Describe this shot"
                  ref={index === 0 ? reviewInput : undefined}
                  autoFocus={index === 0}
                  value={prompt}
                  multiline
                  maxLength={2000}
                  editable={!formLocked}
                  onChangeText={value => {
                    requestKey.current = null;
                    setVideoPlan(current => ({
                      ...current,
                      shot_prompts: current.shot_prompts.map(
                        (text, position) => (position === index ? value : text),
                      ),
                    }));
                  }}
                  style={[formStyles.input, { minHeight: 90 }]}
                />
              </StudioField>
            ))
          )}
          <View style={ws.between}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Cancel video review"
              disabled={formLocked}
              onPress={invalidatePlan}
              style={{ padding: 10 }}
            >
              <StudioText style={ws.link}>Cancel</StudioText>
            </Pressable>
            <StudioButton
              title="Regenerate scenario"
              icon="refresh"
              onPress={requestVideoPlan}
              loading={planning}
              disabled={submitting}
            />
          </View>
        </StudioCard>
      ) : null}
      <View style={styles.generateCard}>
        <View style={ws.between}>
          <View style={[ws.row, { gap: 6 }]}>
            <View style={styles.renderDot} />
            <StudioText style={styles.renderLabel}>
              {qualityLabel} {video ? 'video' : 'render'}
            </StudioText>
          </View>
          <StudioText weight="600" style={styles.estimated}>
            {summary.cost === null
              ? 'Cost is calculated by your provider.'
              : `Est. Cost: ${summary.cost} Credits`}
          </StudioText>
        </View>
        <StudioButton
          title={
            video
              ? videoPlan
                ? 'Confirm & generate video'
                : 'Review video scenario'
              : 'Generate Photoshoot'
          }
          loading={false}
          disabled={submitting || picking || planning}
          icon="studio-generate-plus"
          onPress={generate}
        />
      </View>
    </WorkspaceScreen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginTop: 20,
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(197,192,255,0.9)',
  },
  summary: { backgroundColor: c.pale },
  summaryHeading: {
    flexDirection: 'row',
    height: 14,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryCaption: { color: c.primary, fontSize: 11, lineHeight: 14 },
  summaryProduct: { fontSize: 14, lineHeight: 20 },
  dimensions: { fontSize: 11, lineHeight: 13, color: c.muted },
  summaryCost: { color: c.primary, fontSize: 10, lineHeight: 12 },
  summaryLabel: { fontSize: 11, lineHeight: 13, color: c.muted },
  summaryValue: {
    flexShrink: 1,
    textAlign: 'right',
    fontSize: 11,
    lineHeight: 13,
  },
  summaryNote: { fontSize: 10, lineHeight: 15, color: c.muted },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  column: { flex: 1, minWidth: 0 },
  format: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 10,
    padding: 13,
    backgroundColor: c.background,
  },
  selected: { borderColor: c.primary, backgroundColor: c.pale },
  formatTitle: { fontSize: 13, lineHeight: 16, marginTop: 12, marginBottom: 8 },
  panelNote: { fontSize: 10, lineHeight: 15, color: c.muted },
  quality: {
    flex: 1,
    minHeight: 97,
    padding: 11,
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 10,
    backgroundColor: c.background,
    gap: 6,
  },
  qualityTitle: { fontSize: 12, lineHeight: 16 },
  qualityCost: { fontSize: 11, lineHeight: 14, color: c.primary },
  uploadInvalid: { borderColor: c.error, backgroundColor: c.errorPale },
  positionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 10,
    backgroundColor: c.background,
  },
  radio: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: c.faint,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
  },
  radioChecked: { borderColor: c.primary },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: c.primary,
  },
  upload: {
    padding: 23,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: c.background,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.paleBorder,
    borderRadius: 10,
    minHeight: 145,
  },
  uploadIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.pale,
  },
  uploadTitle: {
    fontSize: 12,
    lineHeight: 15,
    color: c.primary,
    textAlign: 'center',
  },
  uploadNote: {
    fontSize: 10,
    lineHeight: 15,
    color: c.muted,
    textAlign: 'center',
  },
  references: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  reference: {
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 8,
    overflow: 'hidden',
  },
  referenceImage: { width: 66, height: 76 },
  removeReference: {
    padding: 5,
    alignItems: 'center',
    backgroundColor: c.background,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: {
    borderRadius: 6,
    backgroundColor: c.pale,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  generateCard: {
    padding: 15,
    gap: 14,
    borderWidth: 1,
    borderColor: c.paleBorder,
    borderRadius: 14,
    backgroundColor: 'white',
  },
  renderDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: c.primary,
  },
  renderLabel: { fontSize: 10, lineHeight: 12 },
  estimated: { fontSize: 10, lineHeight: 12, color: c.primary },
});
