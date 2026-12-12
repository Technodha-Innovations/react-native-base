// created by Lakshit Desai
import React, { useState } from 'react';
import {
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
} from '../components/workspace/WorkspaceComponents';
import {
  PlanningButton,
  PlanningNote,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import { useXtensoftQuery } from '../services/useXtensoftQuery';
import { xtensoftApi } from '../services/xtensoftApi';
import { responseData } from '../services/xtensoftModels';
import {
  jobCreditLabel,
  jobFinishedAt,
} from '../features/productStudio/jobModel';

export default function JobFailureScreen({ navigation, route }) {
  const id = route.params?.jobId;
  const [technical, setTechnical] = useState(false);
  const query = useXtensoftQuery(
    ['job-failure', id],
    async signal => responseData(await xtensoftApi.job(id, signal)),
    { enabled: Boolean(id), staleTime: 0, refetchOnMount: 'always' },
  );
  const job = query.data || {};
  const credit = jobCreditLabel(job.credit_status);
  const error = job.last_error;
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="ProductStudio"
      backTo="ProductStudio"
      pageTitle="Failure details"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Product Studio"
        title="Job details"
        description="Latest failure information returned by your workspace."
        style={s.hero}
      />
      {!id ? (
        <PlanningNote title="Select a job">
          Open failure details from a failed photoshoot.
        </PlanningNote>
      ) : (
        <WorkspaceRequestState query={query}>
          <StudioCard style={s.card}>
            <SectionHeading
              title={
                job.status === 'failed'
                  ? 'Generation failed'
                  : `Job ${job.status || 'status'}`
              }
            />
            <StudioText>Reason: {error?.code || 'Not provided'}</StudioText>
            {error?.message || typeof error === 'string' ? (
              <StudioText>{error?.message || error}</StudioText>
            ) : null}
            <StudioText>
              Attempt: {job.attempt_count ?? '—'} of {job.max_attempts ?? '—'}
            </StudioText>
            <StudioText>Finished: {jobFinishedAt(job.finished_at)}</StudioText>
            {credit ? (
              <StudioText>
                {credit}
                {job.credit_status === 'released'
                  ? ' — no credits were charged'
                  : ''}
              </StudioText>
            ) : null}
            <PlanningButton
              secondary
              title={technical ? 'Hide technical details' : 'Technical details'}
              onPress={() => setTechnical(value => !value)}
            />
            {technical ? (
              <StudioText selectable style={s.muted}>
                {JSON.stringify(error ?? {}, null, 2)}
              </StudioText>
            ) : null}
            <PlanningButton
              secondary
              title="Refresh job details"
              icon="refresh"
              loading={query.isFetching}
              onPress={() => query.refetch()}
            />
          </StudioCard>
        </WorkspaceRequestState>
      )}
    </WorkspaceScreen>
  );
}
