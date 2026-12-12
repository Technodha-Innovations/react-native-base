// created by Lakshit Desai
export function studioJobState(status) {
  const value = String(status || '')
    .trim()
    .toLowerCase();
  if (['completed', 'succeeded', 'success', 'done'].includes(value))
    return 'success';
  if (['failed', 'error', 'cancelled', 'canceled'].includes(value))
    return 'failed';
  return 'running';
}
export function studioJobInterval(query) {
  const job = query.state.data?.data || query.state.data;
  if (studioJobState(job?.status) !== 'running') return false;
  // Keep following long renders; only job completion, failure or sign-out ends polling.
  return query.state.error ? 10000 : 3000;
}
export const jobCreditLabel = status =>
  ({
    pending: 'Credits held',
    settled: 'Credits charged',
    released: 'Credits returned',
  })[status] || '';
export const jobFinishedAt = value => {
  if (!value) return 'Not available';
  // Backend examples omit an offset. Preserve that wall-clock value instead
  // of assigning an undocumented timezone to it.
  const hasOffset = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(value);
  if (!hasOffset) return String(value).replace('T', ' ');
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? date.toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' }) + ' IST'
    : 'Not available';
};
