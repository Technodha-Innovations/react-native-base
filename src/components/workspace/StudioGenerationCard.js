// created by Lakshit Desai
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import {
  StudioButton,
  StudioCard,
  StudioText,
  ws,
} from './WorkspaceComponents';
import BackendImage from './BackendImage';
import RunVideo from './RunVideo';
import { useAuthStore } from '../../store/stores';
import { useStudioGeneration } from '../../features/productStudio/studioGeneration';
import {
  studioJobInterval,
  studioJobState,
} from '../../features/productStudio/jobModel';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { xtensoftApi } from '../../services/xtensoftApi';
import { responseData } from '../../services/xtensoftModels';
import { reviewRun } from '../../features/review/reviewModel';
import {
  openReviewOutput,
  openWorkspaceTab,
} from '../../navigation/workspaceNavigation';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

function StudioGenerationTask({ task, navigation }) {
  const monitorMounted = useStudioGeneration(state => state.monitorMounted);
  const query = useXtensoftQuery(
    ['job', task.id],
    signal => xtensoftApi.job(task.id, signal),
    {
      enabled: !monitorMounted,
      staleTime: 0,
      refetchInterval: monitorMounted ? false : studioJobInterval,
    },
  );
  const job = responseData(query.data);
  const state = studioJobState(job?.status);
  const runId = job?.run_id || job?.result?.run_id;
  const runQuery = useXtensoftQuery(
    ['run', runId],
    async signal => reviewRun(await xtensoftApi.run(runId, signal)),
    { enabled: Boolean(state === 'success' && runId), staleTime: 0 },
  );
  const run = runQuery.data;
  const label = task.kind === 'video' ? 'video' : 'photoshoot';
  return (
    <StudioCard
      testID="library-generation-progress"
      style={[
        styles.card,
        state === 'failed' && styles.failed,
        state === 'success' && styles.success,
      ]}
    >
      <View style={[ws.row, { alignItems: 'center' }]}>
        {state === 'running' ? (
          <ActivityIndicator
            color={c.primary}
            accessibilityLabel={`Generating ${label}`}
          />
        ) : (
          <View
            style={[
              styles.dot,
              { backgroundColor: state === 'success' ? c.success : c.error },
            ]}
          />
        )}
        <StudioText
          weight="600"
          accessibilityLiveRegion="polite"
          style={{ flex: 1 }}
        >
          {state === 'running'
            ? `Creating your ${label}…`
            : state === 'success'
              ? `${label === 'video' ? 'Video' : 'Photoshoot'} completed`
              : `${label === 'video' ? 'Video' : 'Photoshoot'} failed`}
        </StudioText>
      </View>
      <StudioText numberOfLines={1}>{run?.title || task.title}</StudioText>
      {state === 'running' ? (
        <>
          <StudioText style={{ color: c.muted, fontSize: 11 }}>
            {query.isError
              ? 'Connection interrupted. Retrying status automatically…'
              : `${job?.status || 'Queued'} · Generating in the background. You can start another post.`}
          </StudioText>
        </>
      ) : null}
      {state === 'failed' ? (
        <>
          <StudioText style={{ color: c.error, fontSize: 11 }}>
            {job?.last_error?.message ||
              job?.error_message ||
              `Your ${label} could not finish.`}
          </StudioText>
          {task.draft ? (
            <StudioButton
              title="Edit and retry in Studio"
              icon="edit"
              variant="outline"
              onPress={() => {
                useStudioGeneration.getState().requestRestore(task.id);
                openWorkspaceTab(navigation, 'ProductStudio');
              }}
            />
          ) : (
            <StudioButton
              title="Return to Studio"
              icon="edit"
              variant="outline"
              onPress={() => openWorkspaceTab(navigation, 'ProductStudio')}
            />
          )}
        </>
      ) : null}
      {state === 'success' && runId ? (
        <>
          {task.kind === 'video' ? (
            <RunVideo
              runId={String(runId)}
              source={run?.video}
              poster={run?.images[0]}
              label="New photoshoot video"
              compact
              style={{ height: 180 }}
            />
          ) : run?.images[0] ? (
            <BackendImage
              source={run.images[0]}
              label="New photoshoot image"
              style={{ height: 180 }}
              resizeMode="contain"
            />
          ) : null}
          <StudioButton
            title="View generated output"
            icon="eye"
            onPress={() =>
              openReviewOutput(navigation, { runId: String(runId) })
            }
          />
        </>
      ) : null}
      {state !== 'running' ? (
        <StudioButton
          title={`Dismiss ${label} status`}
          variant="outline"
          icon={null}
          onPress={() => useStudioGeneration.getState().dismiss(task.id)}
        />
      ) : null}
    </StudioCard>
  );
}

export default function StudioGenerationCard({ navigation, onNewTask }) {
  const tasks = useStudioGeneration(state => state.tasks);
  const userId = useAuthStore(state => state.user?.id);
  const owned = tasks.filter(task => String(userId) === task.ownerId);
  const latest = owned[0]?.id;
  useEffect(() => {
    // Show a newly submitted job in an unfiltered list.
    if (latest) onNewTask?.();
  }, [latest, onNewTask]);
  if (!owned.length) return null;
  return (
    <View style={{ gap: 10 }}>
      {owned.map(task => (
        <StudioGenerationTask
          key={task.id}
          task={task}
          navigation={navigation}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10, borderWidth: 1, borderColor: c.paleBorder },
  failed: { borderColor: c.error },
  success: { borderColor: c.success },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
