// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import { launchImageLibrary } from 'react-native-image-picker';
import { Alert } from '../components/common/CommonComponents';
import {
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
} from '../components/workspace/WorkspaceComponents';
import ReviewMediaPanel from '../components/workspace/ReviewMediaPanel';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import {
  PlanningButton,
  PlanningInput,
  PlanningNote,
  PlanningSelect,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import { planningApi } from '../services/planningApi';
import {
  actionKey,
  copyValues,
  reviewSnapshot,
  slotTitle,
  slotStatus,
  formatSchedule,
} from '../features/planning/planningModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import { openWorkspaceTab } from '../navigation/workspaceNavigation';
import { AppError } from '../core/errors/AppError';

export default function SlotReviewScreen({ navigation, route }) {
  const id = route.params?.slotId;
  const access = usePlanningAccess();
  const query = useXtensoftQuery(
    ['slot-review', id],
    async signal => reviewSnapshot(await planningApi.review(id, signal)),
    { enabled: Boolean(id) && access.provider },
  );
  const item = query.data || {};
  const [draft, setDraft] = useState(null);
  const [reason, setReason] = useState('color_mismatch');
  const [customReason, setCustomReason] = useState('');
  const [aiField, setAiField] = useState('caption');
  const [instruction, setInstruction] = useState('');
  const [slide, setSlide] = useState('0');
  const approveKey = useRef(null);
  const rejectKey = useRef(null);
  const copy = draft || copyValues(item);
  const baseline = copyValues(item);
  const dirtyFields = Object.keys(copy).filter(
    field => copy[field] !== baseline[field],
  );
  const action = usePlanningAction({
    onConflict: async () => {
      await query.refetch();
      await refreshWorkspaceData();
    },
  });
  const decided = [
    'approved',
    'published',
    'rejected',
    'cancelled',
    'generating',
  ].includes(item.approval_state || item.approval_status || item.status);
  const canWrite =
    access.approver &&
    item.revision_id &&
    !decided &&
    query.isSuccess &&
    !query.isFetching;
  async function reload() {
    const result = await query.refetch({ throwOnError: true });
    if (!result.data?.revision_id)
      throw new Error('This post has no current reviewable revision.');
    return result.data;
  }
  async function currentRevision() {
    const expected = item.revision_id;
    const current = await reload();
    if (
      !expected ||
      current.revision_id !== expected ||
      ['approved', 'published', 'rejected', 'cancelled', 'generating'].includes(
        current.approval_state || current.approval_status || current.status,
      )
    )
      throw new AppError(
        'CONFLICT',
        'This draft changed. Review the updated media before trying again.',
        { status: 409 },
      );
    return current;
  }
  async function saveDraft(current) {
    for (const field of dirtyFields) {
      await planningApi.saveCopy(id, current.revision_id, field, copy[field]);
      current = await reload();
    }
    setDraft(null);
    return current;
  }
  function decide(approve) {
    if (!canWrite) return;
    if (!approve && reason === 'other' && !customReason.trim())
      return Alert.alert(
        'Add a reason',
        'Describe the changes needed for this post.',
      );
    Alert.alert(
      approve ? 'Approve this post?' : 'Reject and request changes?',
      approve
        ? 'Saved copy changes will be applied before approving the latest revision for publishing.'
        : 'This draft will be sent back for changes. Regeneration follows your workspace credit rules.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: approve ? 'Approve' : 'Request changes',
          onPress: () =>
            action.run(async () => {
              let current = await currentRevision();
              if (approve) {
                current = await saveDraft(current);
                const body = { slot_id: id, revision_id: current.revision_id };
                await planningApi.approve(
                  id,
                  current.revision_id,
                  actionKey(approveKey, body, 'approve'),
                );
              } else {
                const body = {
                  revision_id: current.revision_id,
                  reason_code: reason,
                  ...(customReason.trim()
                    ? { custom_reason: customReason.trim() }
                    : {}),
                };
                await planningApi.reject(
                  id,
                  body,
                  actionKey(rejectKey, { slot_id: id, ...body }, 'reject'),
                );
              }
              await query.refetch();
              await refreshWorkspaceData();
              openWorkspaceTab(navigation, 'ReviewApproval');
            }),
        },
      ],
    );
  }
  async function replaceImage() {
    if (!canWrite) return;
    action.run(async () => {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      if (result.errorCode)
        throw new Error(result.errorMessage || 'Unable to choose image.');
      const image = result.assets?.[0];
      if (!image?.uri) return;
      if (
        !['image/jpeg', 'image/png'].includes(image.type) ||
        image.fileSize > 25 * 1024 * 1024
      )
        throw new Error('Choose a JPEG or PNG up to 25 MB.');
      const current = await currentRevision();
      if (
        !current.images.some(
          (value, index) =>
            Number(value.slide_index ?? index) === Number(slide),
        )
      )
        throw new Error(
          'Select a slide from the current draft before replacing its image.',
        );
      await planningApi.replaceImage(
        id,
        current.revision_id,
        Number(slide),
        image,
      );
      await reload();
      await refreshWorkspaceData();
    });
  }
  const images = item.images || [];
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="ReviewApproval"
      backTo="ReviewApproval"
      pageTitle="Review post"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Human review"
        title="Review post"
        description="Check the current generated media and copy before publishing."
        style={s.hero}
      />
      {!id || !access.provider ? (
        <PlanningNote title="Select a workspace post">
          Open a post from Calendar or Review in a Provider workspace.
        </PlanningNote>
      ) : (
        <WorkspaceRequestState query={query}>
          <StudioCard style={s.card}>
            <SectionHeading
              title={slotTitle(item)}
              description={`${formatSchedule(item.scheduled_at)} · ${slotStatus(item)}`}
            />
            <StudioText style={s.muted}>
              Revision: {item.revision_id || 'Not available'} · Version:{' '}
              {item.version ?? '—'}
            </StudioText>
          </StudioCard>
          <ReviewMediaPanel
            item={item}
            slotId={id}
            title={slotTitle(item)}
            onRetryVideo={async () =>
              reviewSnapshot(await planningApi.review(id)).video_url
            }
          />
          {!access.approver ? (
            <PlanningNote title="View only">
              An approver is required to edit, approve or request changes.
            </PlanningNote>
          ) : null}
          <StudioCard style={s.card}>
            <SectionHeading
              title="Post copy"
              description="Each changed field is saved against the latest review revision."
            />
            {[
              ['caption', 'Caption'],
              ['hashtags', 'Hashtags'],
              ['cta', 'Call to action'],
            ].map(([field, label]) => (
              <PlanningInput
                key={field}
                label={label}
                placeholder={
                  {
                    caption: 'Write the post caption',
                    hashtags: 'Example: #kurti #ethnicwear',
                    cta: 'Example: DM us to place an order',
                  }[field]
                }
                editable={Boolean(canWrite) && !action.busy}
                multiline={field === 'caption'}
                value={copy[field]}
                onChangeText={value => setDraft({ ...copy, [field]: value })}
              />
            ))}
            <PlanningButton
              secondary
              title="Save copy"
              icon="check"
              disabled={!canWrite || !dirtyFields.length}
              loading={action.busy}
              onPress={() =>
                action.run(async () => {
                  await saveDraft(await currentRevision());
                  await refreshWorkspaceData();
                })
              }
            />
          </StudioCard>
          {access.approver ? (
            <>
              <StudioCard style={s.card}>
                <SectionHeading
                  title="AI copy edit"
                  description="Save manual edits first. Review generated copy before approving."
                />
                <PlanningSelect
                  label="Field"
                  value={aiField}
                  options={[
                    { value: 'caption', label: 'Caption' },
                    { value: 'hashtags', label: 'Hashtags' },
                    { value: 'cta', label: 'Call to action' },
                  ]}
                  onChange={setAiField}
                  disabled={!canWrite || action.busy}
                />
                <PlanningInput
                  label="Instruction · Optional"
                  placeholder="Example: Make it shorter and friendlier"
                  value={instruction}
                  onChangeText={setInstruction}
                  editable={Boolean(canWrite) && !action.busy}
                />
                <PlanningButton
                  secondary
                  title="Generate copy change"
                  icon="sparkle"
                  disabled={!canWrite || dirtyFields.length > 0}
                  loading={action.busy}
                  onPress={() =>
                    action.run(async () => {
                      const current = await currentRevision();
                      await planningApi.aiCopy(
                        id,
                        current.revision_id,
                        aiField,
                        instruction.trim(),
                      );
                      await reload();
                      setDraft(null);
                      await refreshWorkspaceData();
                    })
                  }
                />
              </StudioCard>
              {images.length ? (
                <StudioCard style={s.card}>
                  <SectionHeading
                    title="Replace an image"
                    description="Replace the selected slide in the current draft."
                  />
                  <PlanningSelect
                    label="Slide"
                    value={slide}
                    options={images.map((image, index) => ({
                      value: String(image.slide_index ?? index),
                      label: `Slide ${index + 1}`,
                    }))}
                    onChange={setSlide}
                    disabled={!canWrite || action.busy}
                  />
                  <PlanningButton
                    secondary
                    title="Choose replacement image"
                    icon="upload"
                    disabled={!canWrite}
                    loading={action.busy}
                    onPress={replaceImage}
                  />
                </StudioCard>
              ) : null}
              <PlanningButton
                title="Approve post"
                icon="check"
                disabled={!canWrite}
                loading={action.busy}
                onPress={() => decide(true)}
              />
              <StudioCard style={s.card}>
                <PlanningSelect
                  label="Reason for changes"
                  value={reason}
                  onChange={setReason}
                  options={[
                    ['color_mismatch', 'Colour mismatch'],
                    ['pattern_distorted', 'Distorted pattern'],
                    ['incorrect_copy', 'Incorrect copy'],
                    ['wrong_cta', 'Wrong call to action'],
                    ['other', 'Other'],
                  ].map(([value, label]) => ({ value, label }))}
                  disabled={!canWrite || action.busy}
                />
                <PlanningInput
                  label={
                    reason === 'other'
                      ? 'Describe the changes *'
                      : 'Additional details · Optional'
                  }
                  placeholder="Describe what should change"
                  value={customReason}
                  onChangeText={setCustomReason}
                  editable={Boolean(canWrite) && !action.busy}
                  multiline
                />
                <PlanningButton
                  secondary
                  title="Reject / request regeneration"
                  icon="close"
                  disabled={!canWrite}
                  loading={action.busy}
                  onPress={() => decide(false)}
                />
              </StudioCard>
            </>
          ) : null}
        </WorkspaceRequestState>
      )}
    </WorkspaceScreen>
  );
}
