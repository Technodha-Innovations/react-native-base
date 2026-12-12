// created by Lakshit Desai
import React, { useRef, useState } from 'react';
import { Linking, Pressable, View, useWindowDimensions } from 'react-native';
import { Alert } from '../components/common/CommonComponents';
import {
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import {
  EmptyPlanning,
  Pagination,
  PlanningButton,
  PlanningSelect,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import { xtensoftApi } from '../services/xtensoftApi';
import { planningApi } from '../services/planningApi';
import { useXtensoftQuery } from '../services/useXtensoftQuery';
import { responseData } from '../services/xtensoftModels';
import config from '../config/runtimeConfig';
import {
  subscriptionStatusLabels,
  walletCount,
  walletDate,
  walletNumber,
  walletOrderStatuses,
  walletPage,
  walletPageSizes,
  walletTransactionLabels,
  walletUsageMetrics,
} from '../features/wallet/walletModel';

function ClearFilters({ label, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={{ paddingVertical: 10 }}
    >
      <StudioText
        style={{ color: '#4D50CC', textAlign: 'right', fontSize: 12 }}
      >
        Clear all
      </StudioText>
    </Pressable>
  );
}

function UsageMeter({ metric, wide }) {
  const color =
    metric.tone === 'over'
      ? '#E32937'
      : metric.tone === 'warn'
        ? '#A36A00'
        : '#4D50CC';
  return (
    <View
      testID={'wallet-usage-' + metric.key}
      style={[
        s.note,
        {
          flexGrow: 1,
          flexBasis: wide ? '40%' : '100%',
          minWidth: wide ? 136 : undefined,
          backgroundColor:
            metric.tone === 'over'
              ? '#FFF3F3'
              : metric.tone === 'warn'
                ? '#FFF8E5'
                : '#F7F8FC',
        },
      ]}
    >
      <StudioText weight="600" style={{ fontSize: 12 }}>
        {metric.title}
      </StudioText>
      <View style={[ws.row, { alignItems: 'baseline', flexWrap: 'wrap' }]}>
        <StudioText weight="600" style={{ fontSize: 25, lineHeight: 32 }}>
          {walletCount(metric.used)}
        </StudioText>
        <StudioText style={s.muted}>
          {metric.limit !== null
            ? 'of ' + walletCount(metric.limit) + ' used'
            : metric.used !== null
              ? 'used'
              : ''}
        </StudioText>
      </View>
      <StudioText style={[s.muted, { color }]}>{metric.guidance}</StudioText>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={metric.title}
        accessibilityValue={
          metric.used === null
            ? { text: 'No usage data' }
            : metric.limit === null
              ? { text: walletCount(metric.used) + ' used, no monthly limit' }
              : {
                  min: 0,
                  max: metric.limit,
                  now: Math.min(metric.used, metric.limit),
                  text:
                    walletCount(metric.used) +
                    ' of ' +
                    walletCount(metric.limit) +
                    ' used',
                }
        }
        style={{
          height: 6,
          borderRadius: 5,
          backgroundColor: '#E3E5EE',
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            height: 6,
            borderRadius: 5,
            width: metric.percent + '%',
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

export default function WalletScreen({ navigation }) {
  const { width, fontScale } = useWindowDimensions();
  const wideMetrics = width >= 380 && fontScale <= 1.3;
  const [type, setType] = useState('all');
  const [transactionSize, setTransactionSize] = useState('10');
  const [transactionPage, setTransactionPage] = useState(1);
  const [orderStatus, setOrderStatus] = useState('all');
  const [orderSize, setOrderSize] = useState('10');
  const [orderPage, setOrderPage] = useState(1);
  const [action, setAction] = useState(null);
  const actionLock = useRef(false);
  const wallet = useXtensoftQuery(
    ['wallet'],
    async signal => responseData(await xtensoftApi.wallet(signal)),
    { staleTime: 0, refetchOnMount: 'always' },
  );
  const billing = useXtensoftQuery(
    ['wallet-subscription'],
    async signal => responseData(await xtensoftApi.subscription(signal)),
    { staleTime: 0, refetchOnMount: 'always' },
  );
  const transactions = useXtensoftQuery(
    ['wallet-history', type, transactionPage, transactionSize],
    async signal =>
      walletPage(
        await xtensoftApi.transactions(
          {
            page: transactionPage,
            page_size: Number(transactionSize),
            ...(type === 'all' ? {} : { transaction_type: type }),
          },
          signal,
        ),
        transactionPage,
        transactionSize,
      ),
    { staleTime: 0 },
  );
  const orders = useXtensoftQuery(
    ['wallet-orders', orderStatus, orderPage, orderSize],
    async signal =>
      walletPage(
        await planningApi.orders(
          {
            page: orderPage,
            page_size: Number(orderSize),
            ...(orderStatus === 'all' ? {} : { status: orderStatus }),
          },
          signal,
        ),
        orderPage,
        orderSize,
      ),
    { staleTime: 0 },
  );
  const view = billing.data || {};
  const subscription = view.subscription;
  const usage = view.usage || {};
  const credits = usage.credits || {};
  const balance = wallet.data?.balance ?? credits.balance;
  const history = transactions.data?.items || [];
  const purchases = orders.data?.items || [];
  const status = subscription?.status;
  const statusColor =
    status === 'active'
      ? '#008A61'
      : ['trial', 'grace'].includes(status)
        ? '#A36A00'
        : '#B24554';
  async function openPlans() {
    if (actionLock.current) return;
    actionLock.current = true;
    setAction('plans');
    try {
      const url = new URL(config.network.apiBaseUrl);
      await Linking.openURL(url.origin + '/app/billing/plans');
    } catch {
      Alert.alert('Could not open plans', 'Please try again.');
    } finally {
      actionLock.current = false;
      setAction(null);
    }
  }
  function notifyOwner() {
    if (actionLock.current) return;
    actionLock.current = true;
    Alert.alert(
      'Notify owner?',
      'Ask your company owner to add credits or change the plan.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
          onPress: () => {
            actionLock.current = false;
          },
        },
        {
          text: 'Notify owner',
          onPress: async () => {
            setAction('owner');
            try {
              const result = responseData(
                await xtensoftApi.notifyWalletOwner(),
              );
              Alert.alert(
                'Request sent',
                result?.message || 'The company owner has been notified.',
              );
            } catch (error) {
              Alert.alert(
                'Could not notify owner',
                error.message || 'Please try again.',
              );
            } finally {
              actionLock.current = false;
              setAction(null);
            }
          },
        },
      ],
      {
        onDismiss: () => {
          actionLock.current = false;
        },
      },
    );
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="Account"
      pageTitle="Wallet"
      contentStyle={[s.content, { paddingTop: 16, paddingBottom: 40 }]}
    >
      <HeroCard
        eyebrow="Credits & billing"
        title="Wallet"
        description="Credits are shared by everyone in your company. Track every purchase and use here."
        style={s.hero}
      />
      {(Array.isArray(view.banners) ? view.banners : []).map(
        (banner, index) => (
          <StudioCard
            key={banner.id || String(banner.kind) + ':' + index}
            style={[
              s.card,
              {
                backgroundColor:
                  banner.kind === 'expired'
                    ? '#FFF3F3'
                    : ['grace', 'renewal'].includes(banner.kind)
                      ? '#FFF8E5'
                      : '#EEF0FC',
              },
            ]}
          >
            <StudioText weight="600">
              {banner.title || 'Plan update'}
            </StudioText>
            <StudioText style={s.muted}>{banner.message}</StudioText>
            {view.can_purchase && banner.action_url === '/app/billing/plans' ? (
              <PlanningButton
                secondary
                title={banner.action_label || 'View plans'}
                onPress={openPlans}
                disabled={Boolean(action)}
              />
            ) : !view.can_purchase ? (
              <StudioText style={s.muted}>
                Ask a workspace owner to renew.
              </StudioText>
            ) : null}
          </StudioCard>
        ),
      )}
      <WorkspaceRequestState query={wallet}>
        <StudioCard style={[s.card, { backgroundColor: '#EEF0FC', gap: 14 }]}>
          <StudioText weight="600" style={s.label}>
            Company credits
          </StudioText>
          <StudioText weight="600" style={{ fontSize: 32, lineHeight: 43 }}>
            {walletCount(balance)} credits
          </StudioText>
          <View style={[ws.between, { flexWrap: 'wrap', gap: 10 }]}>
            <StudioText style={s.muted}>
              Plan credits: {walletCount(credits.plan)}
            </StudioText>
            <StudioText style={s.muted}>
              Pack credits: {walletCount(credits.pack)}
            </StudioText>
          </View>
          <StudioText style={s.muted}>
            Available to everyone in your company
          </StudioText>
        </StudioCard>
      </WorkspaceRequestState>
      <StudioCard style={s.card}>
        <SectionHeading
          title="Your plan"
          description="What your company can use this month."
        />
        <WorkspaceRequestState query={billing}>
          {subscription ? (
            <>
              <View style={[ws.between, { flexWrap: 'wrap', gap: 10 }]}>
                <StudioText
                  weight="600"
                  style={{ fontSize: 21, lineHeight: 28 }}
                >
                  {subscription.plan?.name || 'Plan removed'}
                </StudioText>
                <StudioText
                  style={{
                    color: statusColor,
                    backgroundColor: '#F7F8FC',
                    padding: 8,
                    borderRadius: 12,
                  }}
                >
                  {subscriptionStatusLabels[status] || status || '—'}
                </StudioText>
              </View>
              {[
                ['Started', subscription.period_start],
                [
                  status === 'trial' ? 'Trial ends' : 'Renews or ends',
                  subscription.period_end,
                ],
              ].map(([label, value]) => (
                <View key={label} style={ws.between}>
                  <StudioText style={s.muted}>{label}</StudioText>
                  <StudioText weight="600" style={{ fontSize: 12 }}>
                    {walletDate(value)}
                  </StudioText>
                </View>
              ))}
            </>
          ) : (
            <EmptyPlanning
              title="No plan yet"
              description="A plan will appear here once one is assigned."
            />
          )}
          <View style={[ws.row, { alignItems: 'stretch', flexWrap: 'wrap' }]}>
            {[
              [
                'Plan credits',
                credits.plan,
                'Expire at the end of the plan period',
              ],
              ['Pack credits', credits.pack, 'Never expire'],
            ].map(([label, value, hint]) => (
              <View
                key={label}
                style={[
                  s.note,
                  {
                    flex: wideMetrics ? 1 : undefined,
                    width: wideMetrics ? undefined : '100%',
                    backgroundColor: '#F7F8FC',
                  },
                ]}
              >
                <StudioText style={s.label}>{label}</StudioText>
                <StudioText
                  weight="600"
                  style={{ fontSize: 25, lineHeight: 32 }}
                >
                  {walletCount(value)}
                </StudioText>
                <StudioText style={s.muted}>{hint}</StudioText>
              </View>
            ))}
          </View>
          {billing.live ? (
            view.can_purchase ? (
              <PlanningButton
                title="Add credits or change plan"
                icon="plus"
                onPress={openPlans}
                loading={action === 'plans'}
                disabled={Boolean(action)}
              />
            ) : (
              <>
                <StudioText style={s.muted}>
                  Only the owner can add credits. Notify the owner?
                </StudioText>
                <PlanningButton
                  secondary
                  title="Notify owner"
                  icon="send"
                  onPress={notifyOwner}
                  loading={action === 'owner'}
                  disabled={Boolean(action)}
                />
              </>
            )
          ) : null}
        </WorkspaceRequestState>
      </StudioCard>
      <StudioCard style={s.card}>
        <SectionHeading
          title="Usage"
          description="Posts and team seats against your plan limits."
        />
        <WorkspaceRequestState query={billing}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {walletUsageMetrics(usage).map(metric => (
              <UsageMeter key={metric.key} metric={metric} wide={wideMetrics} />
            ))}
          </View>
          <View style={s.note}>
            <View style={ws.between}>
              <StudioText style={s.muted}>Company credits</StudioText>
              <StudioText style={{ color: '#4D50CC', fontSize: 11 }}>
                Available now
              </StudioText>
            </View>
            <StudioText weight="600" style={{ fontSize: 25, lineHeight: 32 }}>
              {walletCount(credits.balance ?? balance)} credits
            </StudioText>
            <StudioText style={s.muted}>
              {walletCount(credits.plan)} plan · {walletCount(credits.pack)}{' '}
              pack
            </StudioText>
          </View>
        </WorkspaceRequestState>
      </StudioCard>
      <StudioCard testID="wallet-transactions" style={s.card}>
        <SectionHeading
          title="Transaction history"
          description="Purchases, bonuses, and admin adjustments appear here."
        />
        <View style={ws.row}>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Type"
              value={type}
              options={[
                { value: 'all', label: 'All types' },
                ...Object.entries(walletTransactionLabels).map(
                  ([value, label]) => ({ value, label }),
                ),
              ]}
              onChange={value => {
                setType(value);
                setTransactionPage(1);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Rows per page"
              value={transactionSize}
              options={walletPageSizes}
              onChange={value => {
                setTransactionSize(value);
                setTransactionPage(1);
              }}
            />
          </View>
        </View>
        <ClearFilters
          label="Clear transaction filters"
          onPress={() => {
            setType('all');
            setTransactionSize('10');
            setTransactionPage(1);
          }}
        />
        <WorkspaceRequestState query={transactions}>
          {history.length ? (
            history.map((item, index) => {
              const amount = walletNumber(item.amount);
              const rawType = item.type;
              return (
                <View
                  key={item.id ?? item.transaction_id ?? String(index)}
                  style={[s.note, { backgroundColor: '#F7F8FC' }]}
                >
                  <View style={[ws.between, { flexWrap: 'wrap', gap: 10 }]}>
                    <StudioText style={{ fontSize: 12, color: '#4D50CC' }}>
                      {walletTransactionLabels[rawType] ||
                        rawType ||
                        'Adjustment'}
                    </StudioText>
                    <StudioText
                      weight="600"
                      style={{
                        color:
                          amount !== null && amount < 0 ? '#ED3349' : '#008A61',
                        fontSize: 14,
                      }}
                    >
                      {amount !== null && amount >= 0 ? '+' : ''}
                      {walletCount(amount)} credits
                    </StudioText>
                  </View>
                  <StudioText
                    weight="600"
                    style={{ fontSize: 13, lineHeight: 18 }}
                  >
                    {item.description || item.reason || '—'}
                  </StudioText>
                  <StudioText style={s.muted}>
                    Balance after: {walletCount(item.balance_after)}
                  </StudioText>
                  <View style={[ws.between, { flexWrap: 'wrap', gap: 8 }]}>
                    <StudioText style={s.muted}>
                      {walletDate(item.created_at)}
                    </StudioText>
                    <StudioText style={s.muted}>
                      {walletDate(item.created_at, true)} IST
                    </StudioText>
                  </View>
                </View>
              );
            })
          ) : (
            <EmptyPlanning
              title={
                type === 'all'
                  ? 'No transactions yet'
                  : 'No matching transactions'
              }
              description={
                type === 'all'
                  ? 'Credit purchases and adjustments will appear here.'
                  : 'Try another type or reset the filters.'
              }
            />
          )}
          <Pagination
            page={transactions.data?.page ?? transactionPage}
            total={transactions.data?.total ?? 0}
            pageSize={transactions.data?.pageSize ?? Number(transactionSize)}
            onChange={setTransactionPage}
          />
        </WorkspaceRequestState>
      </StudioCard>
      <StudioCard testID="wallet-orders" style={s.card}>
        <SectionHeading
          title="Purchase orders"
          description="Every checkout attempt, whether it completed or not."
        />
        <View style={ws.row}>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Status"
              value={orderStatus}
              options={[
                { value: 'all', label: 'All statuses' },
                ...Object.entries(walletOrderStatuses).map(
                  ([value, label]) => ({ value, label }),
                ),
              ]}
              onChange={value => {
                setOrderStatus(value);
                setOrderPage(1);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Rows per page"
              value={orderSize}
              options={walletPageSizes}
              onChange={value => {
                setOrderSize(value);
                setOrderPage(1);
              }}
            />
          </View>
        </View>
        <ClearFilters
          label="Clear order filters"
          onPress={() => {
            setOrderStatus('all');
            setOrderSize('10');
            setOrderPage(1);
          }}
        />
        <WorkspaceRequestState query={orders}>
          {purchases.length ? (
            purchases.map((order, index) => (
              <View
                key={order.id ?? order.order_id ?? String(index)}
                style={s.note}
              >
                <StudioText weight="600">
                  {order.plan_name_snapshot || 'Purchase order'}
                </StudioText>
                <StudioText style={s.muted}>
                  Amount: ₹{walletCount(order.amount_inr)}
                </StudioText>
                <StudioText style={s.muted}>
                  Credits: {walletCount(order.credits_purchased)}
                </StudioText>
                <StudioText
                  style={{
                    color:
                      order.status === 'paid'
                        ? '#008A61'
                        : ['failed', 'cancelled'].includes(order.status)
                          ? '#B24554'
                          : '#A36A00',
                  }}
                >
                  {walletOrderStatuses[order.status] || order.status || '—'}
                </StudioText>
                <View style={[ws.between, { flexWrap: 'wrap', gap: 8 }]}>
                  <StudioText style={s.muted}>
                    {walletDate(order.created_at)}
                  </StudioText>
                  <StudioText style={s.muted}>
                    {walletDate(order.created_at, true)} IST
                  </StudioText>
                </View>
                <StudioText style={s.muted}>
                  {order.order_id || order.id}
                </StudioText>
              </View>
            ))
          ) : (
            <EmptyPlanning
              title={
                orderStatus === 'all' ? 'No orders yet' : 'No matching orders'
              }
              description={
                orderStatus === 'all'
                  ? 'Purchases from the Recharge page will show up here.'
                  : 'Try another status or reset the filters.'
              }
            />
          )}
          <Pagination
            page={orders.data?.page ?? orderPage}
            total={orders.data?.total ?? 0}
            pageSize={orders.data?.pageSize ?? Number(orderSize)}
            onChange={setOrderPage}
          />
        </WorkspaceRequestState>
      </StudioCard>
    </WorkspaceScreen>
  );
}
