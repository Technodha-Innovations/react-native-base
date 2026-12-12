// created by Lakshit Desai
import { useEffect } from 'react';
import { BackHandler, Platform } from 'react-native';
import { navigationRef } from '../navigation/navigationService';
import {
  useWorkspaceAlertStore,
  workspaceAlert,
} from '../components/workspace/workspaceAlerts';

const exitTitle = 'Exit app?';

// Android: when Back has nowhere left to go, ask before closing the app.
export function useExitConfirmation() {
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (navigationRef.isReady() && navigationRef.canGoBack()) return false;
        if (
          useWorkspaceAlertStore
            .getState()
            .queue.some(alert => alert.title === exitTitle)
        )
          return true;
        workspaceAlert.alert(
          exitTitle,
          'Are you sure you want to exit?',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Yes', onPress: () => BackHandler.exitApp() },
          ],
          { cancelable: true },
        );
        return true;
      },
    );
    return () => subscription.remove();
  }, []);
}
