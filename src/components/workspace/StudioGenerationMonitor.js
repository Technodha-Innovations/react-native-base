// created by Lakshit Desai
import React, { useEffect, useRef } from 'react';
import { useAuthStore } from '../../store/stores';
import { useStudioGeneration } from '../../features/productStudio/studioGeneration';
import {
  studioJobInterval,
  studioJobState,
} from '../../features/productStudio/jobModel';
import { xtensoftApi } from '../../services/xtensoftApi';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../../services/useXtensoftQuery';
import { responseData } from '../../services/xtensoftModels';

function StudioJobWatcher({ task }) {
  const handled = useRef(false);
  const query = useXtensoftQuery(
    ['job', task.id],
    signal => xtensoftApi.job(task.id, signal),
    {
      staleTime: 0,
      refetchInterval: studioJobInterval,
      refetchOnWindowFocus: 'always',
      refetchOnReconnect: 'always',
    },
  );
  const state = studioJobState(responseData(query.data)?.status);
  useEffect(() => {
    if (!query.data || state === 'running' || handled.current) return;
    handled.current = true;
    useStudioGeneration.getState().finish(task.id, state);
    // Library, Review, Dashboard and wallet data update without a manual refresh.
    refreshWorkspaceData().catch(() => {});
  }, [query.data, state, task.id]);
  return null;
}

export default function StudioGenerationMonitor() {
  const tasks = useStudioGeneration(state => state.tasks);
  const authenticated = useAuthStore(state => state.authenticated);
  const userId = useAuthStore(state => state.user?.id);
  useEffect(() => {
    useStudioGeneration.setState({ monitorMounted: true });
    return () => useStudioGeneration.setState({ monitorMounted: false });
  }, []);
  const owned = tasks.filter(
    task => authenticated && String(userId) === task.ownerId,
  );
  useEffect(() => {
    if (tasks.length && owned.length !== tasks.length)
      useStudioGeneration.setState(state => ({
        tasks: state.tasks.filter(
          task => authenticated && String(userId) === task.ownerId,
        ),
      }));
  }, [tasks, owned.length, authenticated, userId]);
  return owned.map(task => <StudioJobWatcher key={task.id} task={task} />);
}
