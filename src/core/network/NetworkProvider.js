// created by Lakshit Desai
import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useNetworkStore } from '../../store/stores';
import { onlineManager } from '../api/queryClient';
import { offlineQueue, logger } from '../../services/runtime';
import config from '../../config/runtimeConfig';
export function NetworkProvider({ children }) {
  useEffect(
    () =>
      NetInfo.addEventListener(state => {
        const previous = useNetworkStore.getState().reachable;
        const reachable =
          state.isConnected === false ? false : state.isInternetReachable;
        useNetworkStore.getState().setNetwork({
          connected: state.isConnected,
          reachable,
          type: state.type,
        });
        onlineManager.setOnline(reachable !== false);
        if (
          previous === false &&
          reachable === true &&
          config.offline.queueEnabled
        )
          offlineQueue
            .flush()
            .catch(e => logger.warn('offline.sync', { code: e.code }));
      }),
    [],
  );
  return children;
}
