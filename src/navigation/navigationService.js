// created by Lakshit Desai
import { createNavigationContainerRef } from '@react-navigation/native';
import { validateRoute } from './routes';
import { screens } from './screenRegistry';
export const navigationRef = createNavigationContainerRef();
const queue = [];
export const validateAppRoute = (name, params) =>
  validateRoute(name, params, screens);
export function navigate(name, params) {
  validateAppRoute(name, params);
  if (navigationRef.isReady()) {
    const available = navigationRef.getRootState();
    if (
      screens.find(screen => screen.name === name)?.workspaceTab &&
      available?.routeNames?.includes('Workspace')
    ) {
      navigationRef.navigate(
        'Workspace',
        { screen: name, params },
        { pop: true },
      );
      return true;
    }
    const hasRoute = state =>
      state?.routeNames?.includes(name) ||
      state?.routes?.some(r => hasRoute(r.state));
    if (!hasRoute(available)) return false;
    navigationRef.navigate(name, params);
    return true;
  }
  if (queue.length < 10) queue.push({ name, params });
  return false;
}
export function flushNavigation() {
  while (queue.length) {
    const item = queue.shift();
    navigate(item.name, item.params);
  }
}
export function resetNavigation(name) {
  validateAppRoute(name);
  if (navigationRef.isReady())
    navigationRef.resetRoot({
      index: 0,
      routes: [
        screens.find(screen => screen.name === name)?.workspaceTab
          ? { name: 'Workspace', params: { screen: name } }
          : { name },
      ],
    });
}
