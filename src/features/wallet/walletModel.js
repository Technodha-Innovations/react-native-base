// created by Lakshit Desai
import { responseData } from '../../services/xtensoftModels';
import { listData } from '../planning/planningModel';

// Fields and labels used by the deployed Wallet / subscription-view pages.
export const walletTransactionLabels = {
  purchase: 'Purchase',
  usage: 'Usage',
  refund: 'Refund',
  admin_adjustment: 'Adjustment',
  bonus: 'Bonus',
  grant: 'Plan credits',
  welcome_grant: 'Welcome credits',
  expire: 'Expired',
  chargeback_reversal: 'Reversal',
  migration_transfer_in: 'Moved in',
  migration_transfer_out: 'Moved out',
};
export const walletOrderStatuses = {
  created: 'Created',
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};
export const subscriptionStatusLabels = {
  trial: 'Free trial',
  active: 'Active',
  grace: 'Grace period',
  expired: 'Expired',
  suspended: 'Suspended',
  cancelled: 'Cancelled',
};
export const walletPageSizes = ['10', '25', '50'];
export function walletNumber(value) {
  if (
    value === null ||
    value === undefined ||
    (typeof value === 'string' && !value.trim()) ||
    typeof value === 'boolean'
  )
    return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}
export const walletCount = value => {
  const number = walletNumber(value);
  return number === null ? '—' : number.toLocaleString('en-IN');
};
export function walletDate(value, time = false) {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return '—';
  if (time)
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  return date
    .toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' })
    .replaceAll('/', '-');
}
export function walletPage(response, page, pageSize) {
  const data = responseData(response);
  const items = listData(data);
  const pagination = data?.pagination || {};
  return {
    items,
    page: Math.max(1, walletNumber(pagination.page) ?? page),
    pageSize: Math.max(
      1,
      walletNumber(pagination.page_size) ?? Number(pageSize),
    ),
    total: Math.max(
      items.length,
      walletNumber(
        pagination.total_items ?? data?.total ?? data?.total_items,
      ) ?? items.length,
    ),
  };
}
export function walletUsageMetrics(usage = {}) {
  const month = usage.month_label || '';
  const formatQuota =
    Number(usage.carousels?.limit) > 0 || Number(usage.reels?.limit) > 0;
  return [
    ['posts', `Posts${month ? ` in ${month}` : ''}`],
    ...(formatQuota
      ? [['carousels', `Carousels${month ? ` in ${month}` : ''}`]]
      : []),
    ...(formatQuota && Number(usage.reels?.limit) > 0
      ? [['reels', `Reels${month ? ` in ${month}` : ''}`]]
      : []),
    ['seats', 'Team seats'],
  ].map(([key, title]) => {
    const metric = usage[key] || {};
    const used = walletNumber(metric.used);
    const limit = walletNumber(metric.limit);
    const unlimited = metric.limit === null && used !== null;
    const known = used !== null && limit !== null;
    const remaining = known ? Math.max(0, limit - used) : null;
    const percent =
      known && limit > 0
        ? Math.min(100, Math.max(0, Math.round((used / limit) * 100)))
        : 0;
    const tone =
      known && used >= limit ? 'over' : percent >= 85 ? 'warn' : 'normal';
    return {
      key,
      title,
      used,
      limit,
      percent,
      tone,
      unlimited,
      guidance: unlimited
        ? 'No monthly limit'
        : remaining === null
          ? 'No usage data'
          : remaining === 0
            ? 'Limit reached'
            : `${remaining} remaining`,
    };
  });
}
