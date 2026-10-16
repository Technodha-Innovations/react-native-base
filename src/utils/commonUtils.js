// created by Lakshit Desai
export const formatDate = (value, locale, options) =>
  new Intl.DateTimeFormat(locale, options).format(new Date(value));
export const formatTime = (value, locale) =>
  formatDate(value, locale, { hour: '2-digit', minute: '2-digit' });
export const formatNumber = (value, locale, options) =>
  new Intl.NumberFormat(locale, options).format(value);
export const formatCurrency = (value, currency, locale) =>
  formatNumber(value, locale, { style: 'currency', currency });
export function relativeTime(value, locale = 'en', now = Date.now()) {
  const seconds = (new Date(value).getTime() - now) / 1000;
  const [unit, size] =
    Math.abs(seconds) >= 86400
      ? ['day', 86400]
      : Math.abs(seconds) >= 3600
        ? ['hour', 3600]
        : Math.abs(seconds) >= 60
          ? ['minute', 60]
          : ['second', 1];
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
    Math.round(seconds / size),
    unit,
  );
}
export const normalizeString = value =>
  value.normalize('NFKC').trim().replace(/\s+/g, ' ');
export const isEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
export const isPhone = value =>
  /^\+?[1-9]\d{6,14}$/.test(value.replace(/[\s()-]/g, ''));
export function safeJsonParse(value, fallback = null) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  const i = bytes
    ? Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 4)
    : 0;
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${['B', 'KB', 'MB', 'GB', 'TB'][i]}`;
}
export function debounce(fn, wait = 250) {
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}
export function throttle(fn, wait = 250) {
  let previous = -Infinity;
  return (...args) => {
    const now = Date.now();
    if (now - previous >= wait) {
      previous = now;
      return fn(...args);
    }
  };
}
