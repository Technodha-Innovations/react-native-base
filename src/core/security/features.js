// created by Lakshit Desai
import modules from '../../config/firebase.selected';
import config from '../../config/runtimeConfig';
export const featureEnabled = name => config.flags[name] === true;
export async function fetchRemoteFlags() {
  const remote = modules.remoteConfig;
  if (!remote) return { ...config.flags };
  const instance = remote.getRemoteConfig();
  await remote.setDefaults(instance, config.flags);
  await remote.fetchAndActivate(instance);
  return Object.fromEntries(
    Object.keys(config.flags).map(key => [
      key,
      remote.getValue(instance, key).asBoolean(),
    ]),
  );
}
export async function traceOperation(name, operation) {
  const p = modules.performance;
  if (!p) return operation();
  const trace = await p.startTrace(p.getPerformance(), name);
  try {
    return await operation();
  } finally {
    await trace.stop();
  }
}
