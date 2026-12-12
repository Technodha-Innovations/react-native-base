// created by Lakshit Desai
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import LibraryDateRangePicker from '../components/workspace/LibraryDateRangePicker';
import { Alert } from '../components/common/CommonComponents';
import {
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
} from '../components/workspace/WorkspaceComponents';
import CalendarGarmentEditor from '../components/workspace/CalendarGarmentEditor';
import RunVideo from '../components/workspace/RunVideo';
import { videoUri } from '../utils/mediaValues';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import {
  PlanningButton,
  PlanningNote,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import { responseData } from '../services/xtensoftModels';
import { planningApi } from '../services/planningApi';
import {
  actionKey,
  scheduledTimestamp,
  slotTitle,
  slotStatus,
  formatSchedule,
  indiaParts,
} from '../features/planning/planningModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import {
  openWorkspacePage,
  openWorkspaceTab,
} from '../navigation/workspaceNavigation';

export default function CalendarPostScreen({ navigation, route }) {
  const id = route.params?.slotId;
  const access = usePlanningAccess();
  const query = useXtensoftQuery(
    ['calendar-slot', id],
    async signal => {
      const data = responseData(await planningApi.slot(id, signal));
      return data.slot || data;
    },
    {
      enabled: Boolean(id) && access.provider,
      staleTime: 0,
      refetchOnMount: 'always',
      refetchInterval: result =>
        ['generating', 'publishing'].includes(result.state.data?.status)
          ? 5000
          : false,
    },
  );
  const item = query.data || {};
  const slotPhoto = useXtensoftQuery(
    ['calendar-slot-photo', id, item.version, item.updated_at],
    signal => planningApi.slotPhoto(id, item.version, signal),
    { enabled: Boolean(id) && access.provider && query.isSuccess, gcTime: 0 },
  );
  const [schedule, setSchedule] = useState(null);
  const [picker, setPicker] = useState(null);
  const duplicateKey = useRef(null);
  useEffect(() => {
    setSchedule(null);
    setPicker(null);
    duplicateKey.current = null;
  }, [id]);
  const generating = item.status === 'generating';
  const generation = useXtensoftQuery(
    ['slot-generation', id],
    async signal => responseData(await planningApi.generation(id, signal)),
    {
      enabled: generating && access.provider,
      refetchInterval: generating ? 5000 : false,
    },
  );
  const publishing = [
    'scheduled',
    'publishing',
    'published',
    'publish_failed',
  ].includes(item.status);
  const publish = useXtensoftQuery(
    ['slot-publish', id],
    async signal => responseData(await planningApi.publishStatus(id, signal)),
    {
      enabled: publishing && access.provider,
      refetchInterval: item.status === 'publishing' ? 5000 : false,
    },
  );
  const analytics = useXtensoftQuery(
    ['slot-analytics', id],
    async signal => responseData(await planningApi.analytics(id, signal)),
    { enabled: item.status === 'published' && access.provider },
  );
  const action = usePlanningAction({
    onConflict: async () => {
      setSchedule(null);
      await query.refetch();
      await refreshWorkspaceData();
    },
  });
  const version = Number(item.version);
  const hasVersion = Number.isInteger(version) && version > 0;
  const editable =
    access.provider &&
    hasVersion &&
    query.isSuccess &&
    !query.isFetching &&
    !['generating', 'publishing', 'published', 'cancelled'].includes(
      item.status,
    );
  const date =
    schedule || (item.scheduled_at ? new Date(item.scheduled_at) : new Date());
  async function refresh() {
    const result = await query.refetch({ throwOnError: true });
    await refreshWorkspaceData();
    return result.data;
  }
  function confirm(title, message, execute) {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => action.run(execute) },
    ]);
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Calendar"
      backTo="Calendar"
      pageTitle="Calendar post"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Planned post"
        title="Slot details"
        description="View scheduling, generation and publishing progress."
        style={s.hero}
      />
      {!id || !access.provider ? (
        <PlanningNote title="Provider workspace required">
          Open a post from your workspace Calendar.
        </PlanningNote>
      ) : (
        <WorkspaceRequestState query={query}>
          <StudioCard style={s.card}>
            <SectionHeading
              title={slotTitle(item)}
              description={slotStatus(item)}
            />
            <StudioText style={s.muted}>
              Posting time: {formatSchedule(item.scheduled_at)}
            </StudioText>
            <StudioText style={s.muted}>
              Photo analysis: {item.garment_analysis_status || 'Not available'}
            </StudioText>
            <StudioText style={s.muted}>
              {[
                item.post_format,
                item.aspect_ratio,
                item.post_format === 'reel' && item.reel_seconds
                  ? item.reel_seconds + ' seconds'
                  : item.post_format === 'carousel' && item.carousel_slide_count
                    ? item.carousel_slide_count + ' slides'
                    : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </StudioText>
            {['reserved', 'slot_reserved'].includes(item.status) ? (
              <PlanningNote title="Reserved">
                Generated output will appear after generation completes. You can
                edit the source garment details below.
              </PlanningNote>
            ) : null}
            {videoUri(item) ? (
              <RunVideo
                source={videoUri(item)}
                runId={item.run_id}
                status={item.status}
                label="Scheduled post video"
                style={{ width: '100%', aspectRatio: 9 / 16 }}
              />
            ) : null}
            {item.status === 'pending_approval' ? (
              <PlanningButton
                title="Review generated post"
                icon="eye"
                onPress={() =>
                  openWorkspacePage(navigation, 'SlotReview', { slotId: id })
                }
              />
            ) : null}
          </StudioCard>
          <StudioCard style={s.card}>
            <SectionHeading
              title="Schedule"
              description="Choose a new India-time posting date. Availability is checked by the backend."
            />
            <PlanningButton
              secondary
              icon="calendar"
              title={date.toLocaleDateString('en-GB', {
                timeZone: 'Asia/Kolkata',
              })}
              disabled={action.busy}
              onPress={() => setPicker('date')}
            />
            <PlanningButton
              secondary
              icon="clock"
              title={date.toLocaleTimeString('en-US', {
                timeZone: 'Asia/Kolkata',
                hour: '2-digit',
                minute: '2-digit',
              })}
              disabled={action.busy}
              onPress={() => setPicker('time')}
            />
            {picker === 'date' ? (
              <LibraryDateRangePicker
                allowFuture
                selectionModes={['day']}
                value={{
                  start: indiaParts(date).day,
                  end: indiaParts(date).day,
                }}
                onClose={() => setPicker(null)}
                onApply={range => {
                  setSchedule(
                    new Date(
                      range.start + 'T' + indiaParts(date).time + ':00+05:30',
                    ),
                  );
                  setPicker(null);
                }}
              />
            ) : null}
            {picker === 'time' ? (
              <DateTimePicker
                value={date}
                mode="time"
                timeZoneName="Asia/Kolkata"
                onChange={(event, value) => {
                  setPicker(null);
                  if (event.type !== 'dismissed' && value) setSchedule(value);
                }}
              />
            ) : null}
            <PlanningButton
              title="Save new date and time"
              icon="check"
              disabled={!editable || !schedule}
              loading={action.busy}
              onPress={() =>
                confirm(
                  'Reschedule post?',
                  'The backend will check this time and update the current post.',
                  async () => {
                    await planningApi.updateSlot(id, {
                      version,
                      scheduled_at: scheduledTimestamp(schedule),
                    });
                    setSchedule(null);
                    await refresh();
                  },
                )
              }
            />
            <PlanningButton
              secondary
              title="Duplicate at selected time"
              icon="copy"
              disabled={!access.provider || !schedule || query.isError}
              loading={action.busy}
              onPress={() =>
                confirm(
                  'Duplicate this post?',
                  'A new post will reserve plan capacity at the selected time.',
                  async () => {
                    const body = { scheduled_at: scheduledTimestamp(schedule) };
                    await planningApi.duplicateSlot(
                      id,
                      body,
                      actionKey(
                        duplicateKey,
                        { slot_id: id, ...body },
                        'duplicate',
                      ),
                    );
                    await refresh();
                    openWorkspaceTab(navigation, 'Calendar');
                  },
                )
              }
            />
          </StudioCard>
          <CalendarGarmentEditor
            key={id}
            slot={item}
            id={id}
            editable={editable}
            photoQuery={slotPhoto}
            onSaved={refresh}
          />
          {editable && item.post_format === 'reel' && item.audio_enabled ? (
            <PlanningButton
              secondary
              title="Disable Reel audio"
              loading={action.busy}
              onPress={() =>
                action.run(async () => {
                  await planningApi.disableAudio(id, version);
                  await refresh();
                })
              }
            />
          ) : null}
          {generating ? (
            <StudioCard style={s.card}>
              <SectionHeading title="Generation progress" />
              <ActivityIndicator
                color="#4D50CC"
                accessibilityLabel="Generating calendar post"
              />
              <WorkspaceRequestState query={generation}>
                <StudioText>
                  {generation.data?.status || item.status}
                </StudioText>
                <StudioText style={s.muted}>
                  {generation.data?.message || 'Generation is in progress.'}
                </StudioText>
              </WorkspaceRequestState>
            </StudioCard>
          ) : null}
          {['generation_failed', 'failed'].includes(item.status) ? (
            <PlanningButton
              title="Retry failed generation"
              icon="refresh"
              loading={action.busy}
              onPress={() =>
                confirm(
                  'Retry generation?',
                  'Generation follows the current plan quota and credit rules.',
                  async () => {
                    await planningApi.retryGeneration(id);
                    await refresh();
                  },
                )
              }
            />
          ) : null}
          {publishing ? (
            <StudioCard style={s.card}>
              <SectionHeading title="Publishing" />
              {item.status === 'publishing' ? (
                <ActivityIndicator
                  color="#4D50CC"
                  accessibilityLabel="Publishing calendar post"
                />
              ) : null}
              <WorkspaceRequestState query={publish}>
                <StudioText>{publish.data?.status || item.status}</StudioText>
                <StudioText style={s.muted}>
                  {publish.data?.message ||
                    'The backend manages publishing after approval.'}
                </StudioText>
              </WorkspaceRequestState>
              {access.approver &&
              (item.status === 'publish_failed' ||
                publish.data?.status === 'failed') ? (
                <PlanningButton
                  title="Retry failed publish"
                  icon="refresh"
                  loading={action.busy}
                  onPress={() =>
                    confirm(
                      'Retry publishing?',
                      'Confirm that this approved post should be sent to Instagram again.',
                      async () => {
                        await planningApi.retryPublish(id);
                        await refresh();
                      },
                    )
                  }
                />
              ) : null}
            </StudioCard>
          ) : null}
          {item.status === 'published' ? (
            <StudioCard style={s.card}>
              <SectionHeading title="Post insights" />
              <WorkspaceRequestState query={analytics}>
                {[
                  'reach',
                  'impressions',
                  'likes',
                  'comments',
                  'shares',
                  'saved',
                ].map(field => (
                  <StudioText key={field} style={s.muted}>
                    {field}:{' '}
                    {['number', 'string'].includes(
                      typeof analytics.data?.[field],
                    )
                      ? analytics.data[field]
                      : 'Not available'}
                  </StudioText>
                ))}
              </WorkspaceRequestState>
            </StudioCard>
          ) : null}
          {editable ? (
            <>
              <PlanningButton
                secondary
                title="Cancel post"
                icon="close"
                loading={action.busy}
                onPress={() =>
                  confirm(
                    'Cancel post?',
                    'An eligible reservation will be released by the backend.',
                    async () => {
                      await planningApi.cancelSlot(id, version);
                      await refresh();
                      openWorkspaceTab(navigation, 'Calendar');
                    },
                  )
                }
              />
              <PlanningButton
                secondary
                title="Delete post"
                icon="trash"
                loading={action.busy}
                onPress={() =>
                  confirm(
                    'Delete this post?',
                    'This removes the post when its current state permits deletion.',
                    async () => {
                      await planningApi.deleteSlot(id, version);
                      await refreshWorkspaceData();
                      openWorkspaceTab(navigation, 'Calendar');
                    },
                  )
                }
              />
            </>
          ) : null}
        </WorkspaceRequestState>
      )}
    </WorkspaceScreen>
  );
}
