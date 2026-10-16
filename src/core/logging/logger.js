// created by Lakshit Desai
const levels = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40, FATAL: 50 };
const sensitive =
  /password|passwd|secret|token|authorization|cookie|otp|pin|credential|private|medical|health|financial|account|card|ssn|email|phone|address|document/i;
function sanitize(value, depth = 0) {
  if (depth > 5) return '[TRUNCATED]';
  if (value instanceof Error) return { name: value.name, code: value.code };
  if (typeof value === 'string')
    return value.length > 300
      ? '[LONG VALUE]'
      : value
          .replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
          .replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]+/g, '[EMAIL]')
          .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, '[JWT]');
  if (Array.isArray(value))
    return value.slice(0, 20).map(v => sanitize(v, depth + 1));
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value)
        .slice(0, 40)
        .map(([k, v]) => [
          k,
          sensitive.test(k) ? '[REDACTED]' : sanitize(v, depth + 1),
        ]),
    );
  return value;
}
function createLogger({
  development = false,
  level = 'WARN',
  sink = console,
  limit = 100,
} = {}) {
  const entries = [];
  const subscribers = new Set();
  const write = (severity, event, metadata = {}) => {
    if (levels[severity] < levels[level]) return;
    // Payloads and arbitrary error messages are intentionally never recorded.
    const safe = sanitize(metadata);
    delete safe.requestBody;
    delete safe.responseBody;
    delete safe.payload;
    const entry = {
      timestamp: new Date().toISOString(),
      severity,
      event,
      ...safe,
    };
    if (development) {
      entries.push(entry);
      if (entries.length > limit) entries.shift();
      sink[
        severity === 'DEBUG' ? 'debug' : severity === 'INFO' ? 'info' : 'warn'
      ]?.(event, safe);
      subscribers.forEach(fn => fn());
    }
  };
  return {
    debug: (e, m) => write('DEBUG', e, m),
    info: (e, m) => write('INFO', e, m),
    warn: (e, m) => write('WARN', e, m),
    error: (e, m) => write('ERROR', e, m),
    fatal: (e, m) => write('FATAL', e, m),
    entries: () => [...entries],
    clear: () => {
      entries.length = 0;
      subscribers.forEach(fn => fn());
    },
    subscribe: fn => {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },
  };
}
module.exports = { sanitize, createLogger };
