// created by Lakshit Desai
import { usePreventRemove } from '@react-navigation/native';
import { Alert } from '../components/common/CommonComponents';
export function useUnsavedChanges(dirty, navigation) {
  usePreventRemove(dirty, ({ data }) => {
    Alert.alert('Discard changes?', 'Your unsaved changes will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => navigation.dispatch(data.action),
      },
    ]);
  });
}
