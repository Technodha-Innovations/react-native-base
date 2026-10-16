// created by Lakshit Desai
/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerBackgroundNotifications } from './src/core/notifications/firebase';

registerBackgroundNotifications();
AppRegistry.registerComponent(appName, () => App);
