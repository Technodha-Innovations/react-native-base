// created by Lakshit Desai
import { Alert } from '../components/common/CommonComponents';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import UsageAreaChart from '../components/charts/UsageAreaChart';
import {
  ChoiceGroup,
  DesignAsset,
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  unavailableFeature,
  ws,
} from '../components/workspace/WorkspaceComponents';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import { isXtensoftApiEnabled, xtensoftApi } from '../services/xtensoftApi';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../services/useXtensoftQuery';
import {
  libraryItem,
  responseData,
  responseItems,
  responseTotal,
} from '../services/xtensoftModels';
import { useWorkspaceProfile } from '../features/account/workspaceProfile';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import RecentContentCarousel from '../components/workspace/RecentContentCarousel';
import LibraryDateRangePicker from '../components/workspace/LibraryDateRangePicker';
import {
  openReviewOutput,
  openWorkspacePage,
} from '../navigation/workspaceNavigation';
import CompanySetupNotice from '../components/workspace/CompanySetupNotice';

const metrics = [
  {
    label: 'Credit balance',
    value: '500',
    note: 'Recharge credits →',
    icon: 'credits-balance',
    accent: true,
  },
  {
    label: 'Credits used',
    value: '0',
    note: 'No prior period data',
    icon: 'metrics-credits-used',
  },
  {
    label: 'Generations',
    value: '1',
    note: '−96.2% from previous period',
    icon: 'metrics-generations',
    negative: true,
  },
  {
    label: 'In progress',
    value: '0',
    note: 'Nothing waiting',
    icon: 'metrics-in-progress',
  },
];

function UsageChart({ period }) {
  const ticks =
    period === 'Week'
      ? ['12–10', '13–10', '14–10', '15–10', '16–10', '17–10', '18–10']
      : ['19–09', '24–09', '29–09', '04–10', '09–10', '14–10', '18–10'];
  return (
    <View
      accessibilityLabel={`Credits consumed, ${period}: zero credits`}
      style={{ gap: 18 }}
    >
      <View style={styles.chart}>
        {[
          ['1', 12],
          ['1', 52],
          ['0', 92],
          ['0', 132],
        ].map(([value, top], index) => (
          <View key={index} style={[styles.gridLine, { top }]}>
            <StudioText style={styles.axis}>{value}</StudioText>
            <View style={styles.gridRule} />
          </View>
        ))}
        <View style={styles.zeroLine} />
        <View style={styles.chartPoints}>
          {ticks.map(tick => (
            <DesignAsset key={tick} id="usage-chart-point" />
          ))}
        </View>
      </View>
      <View style={ws.between}>
        {ticks.map(tick => (
          <StudioText key={tick} style={styles.tick}>
            {tick}
          </StudioText>
        ))}
      </View>
    </View>
  );
}

function PreviewDashboardScreen({ navigation }) {
  const [period, setPeriod] = useState('Month');
  const [showRecent, setShowRecent] = useState(true);
  function deleteRecent() {
    Alert.alert(
      'Remove this content?',
      'Remove Silk Slip Dress - Autumn Drop from your recent content?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => setShowRecent(false),
        },
      ],
    );
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Dashboard"
      contentStyle={styles.content}
    >
      <View style={styles.main}>
        <HeroCard
          eyebrow="Your workspace"
          ambient
          title="Welcome back, Sarah"
          description="Here is a summary of your workspace activity."
        />
        <CompanySetupNotice navigation={navigation} />
        <ChoiceGroup
          options={['Week', 'Month', 'Quarter', 'Year', 'Custom']}
          value={period}
          onChange={value => {
            if (value === 'Custom') unavailableFeature();
            else setPeriod(value);
          }}
          label="Usage period"
        />
        <View style={styles.metrics}>
          {[0, 2].map(start => (
            <View key={start} style={styles.metricRow}>
              {metrics.slice(start, start + 2).map(metric => (
                <View
                  key={metric.label}
                  style={[styles.metric, metric.accent && styles.accentMetric]}
                >
                  <View style={ws.between}>
                    <StudioText style={styles.metricLabel}>
                      {metric.label}
                    </StudioText>
                    <DesignAsset id={metric.icon} />
                  </View>
                  <StudioText weight="600" style={styles.metricValue}>
                    {metric.value}
                  </StudioText>
                  {metric.accent ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => navigation.navigate('Wallet')}
                    >
                      <StudioText
                        weight="600"
                        style={[styles.metricNote, { color: c.primary }]}
                      >
                        {metric.note}
                      </StudioText>
                    </Pressable>
                  ) : (
                    <StudioText
                      style={[
                        styles.metricNote,
                        metric.negative && { color: c.danger },
                      ]}
                    >
                      {metric.note}
                    </StudioText>
                  )}
                </View>
              ))}
            </View>
          ))}
        </View>
        <StudioCard>
          <SectionHeading
            title="Usage Overview"
            description="Credits consumed across the selected period."
          />
          <View style={ws.between}>
            <View style={ws.badge}>
              <StudioText weight="600" style={ws.badgeText}>
                Credits consumed
              </StudioText>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => navigation.navigate('ContentLibrary')}
            >
              <StudioText weight="600" style={ws.link}>
                View content →
              </StudioText>
            </Pressable>
          </View>
          <UsageChart period={period} />
        </StudioCard>
        <StudioCard>
          <SectionHeading
            title="Usage by use case"
            description="Where your credits are going."
          />
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <DesignAsset id="usage-breakdown" />
            </View>
            <StudioText style={styles.emptyText}>
              No credits consumed yet in this period.
            </StudioText>
          </View>
        </StudioCard>
      </View>
      <RecentContentCarousel
        items={
          showRecent
            ? [
                {
                  assetId: 'dashboard-silk-slip-dress',
                  title: 'Silk Slip Dress - Autumn Drop',
                  createdAt: '2026-10-18T12:00:00',
                  status: 'Completed',
                  generationLabel: '#GEN-8941',
                  generationCount: 1,
                  width: 2048,
                  height: 2560,
                },
              ]
            : []
        }
        onLibrary={() => navigation.navigate('ContentLibrary')}
        onReview={item =>
          openReviewOutput(navigation, { assetId: item.assetId })
        }
        onRemove={deleteRecent}
      />
    </WorkspaceScreen>
  );
}

function LiveDashboardScreen({ navigation }) {
  const [period, setPeriod] = useState('Month');
  const [range, setRange] = useState(null);
  const [picker, setPicker] = useState(false);
  const [removed, setRemoved] = useState([]);
  const [removing, setRemoving] = useState(null);
  const removal = useRef(false);
  const { profile } = useWorkspaceProfile();
  const params = {
    range: period.toLowerCase(),
    ...(range ? { start: range.start, end: range.end } : {}),
  };
  const overview = useXtensoftQuery(['overview', params], signal =>
    xtensoftApi.overview(params, signal),
  );
  const wallet = useXtensoftQuery(['wallet'], async signal =>
    responseData(await xtensoftApi.wallet(signal)),
  );
  const queue = useXtensoftQuery(['queue-summary'], signal =>
    xtensoftApi.queueSummary(signal),
  );
  const usage = useXtensoftQuery(['usage', params], signal =>
    xtensoftApi.creditUsage(params, signal),
  );
  const recent = useXtensoftQuery(['recent', params], async signal => {
    const response = await xtensoftApi.content(
      { ...params, page: 1, page_size: 3 },
      signal,
    );
    const items = responseItems(response);
    return {
      items: items.map(item => {
        const mapped = libraryItem(item);
        return {
          ...mapped,
          generationLabel:
            item.generation_id || (mapped.id ? '#' + mapped.id : ''),
          generationCount: item.generation_count,
          width: item.width || item.output_width,
          height: item.height || item.output_height,
        };
      }),
      total: responseTotal(response, items),
    };
  });
  function review(item) {
    if (!item.id) return;
    openReviewOutput(navigation, { runId: item.id });
  }
  function removeRecent(item) {
    if (!item.id || removal.current) return;
    Alert.alert(
      'Remove this content?',
      'Remove ' + item.title + ' from your Content Library?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            if (removal.current) return;
            removal.current = true;
            setRemoving(item.id);
            try {
              await xtensoftApi.request(
                '05_content_runs_review_screen.delete_run',
                { path: { run_id: item.id } },
              );
              setRemoved(current => [...current, item.id]);
              refreshWorkspaceData().catch(() => {});
            } catch (error) {
              Alert.alert(
                'Unable to remove content',
                error.message || 'Please try again.',
              );
            } finally {
              removal.current = false;
              setRemoving(null);
            }
          },
        },
      ],
    );
  }
  const data = responseData(overview.data) || {};
  const stats = data.metrics || data.stats || data.summary || data;
  const queueData = responseData(queue.data) || {};
  const values = [
    wallet.data?.balance,
    stats.credits_used ?? stats.credits_consumed,
    stats.generations ?? stats.total_generations ?? recent.data?.total,
    queueData.in_progress ?? queueData.running ?? stats.in_progress,
  ];
  const points = responseData(usage.data);
  const series = Array.isArray(points)
    ? points
    : points?.series || points?.points || points?.buckets || [];
  // Every point of the period (30 days for Month), as on the web dashboard.
  const chart = Array.isArray(series)
    ? series.map(item => ({
        label: item.date || item.label || item.day || '',
        value:
          Number(item.credits ?? item.value ?? item.credits_used ?? 0) || 0,
      }))
    : [];
  const breakdown = Array.isArray(points?.breakdown) ? points.breakdown : [];
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Dashboard"
      contentStyle={styles.content}
    >
      <View style={styles.main}>
        <HeroCard
          eyebrow="Your workspace"
          ambient
          title={`Welcome back${profile.name ? `, ${profile.name.split(' ')[0]}` : ''}`}
          description="Here is a summary of your workspace activity."
        />
        <ChoiceGroup
          label="Usage period"
          options={['Week', 'Month', 'Quarter', 'Year', 'Custom']}
          value={period}
          onChange={next => {
            if (next === 'Custom') setPicker(true);
            else {
              setPeriod(next);
              setRange(null);
            }
          }}
        />
        <WorkspaceRequestState query={overview}>
          <View style={styles.metrics}>
            {[0, 2].map(start => (
              <View key={start} style={styles.metricRow}>
                {metrics.slice(start, start + 2).map((metric, index) => (
                  <View
                    key={metric.label}
                    style={[
                      styles.metric,
                      metric.accent && styles.accentMetric,
                    ]}
                  >
                    <View style={ws.between}>
                      <StudioText style={styles.metricLabel}>
                        {metric.label}
                      </StudioText>
                      <DesignAsset id={metric.icon} />
                    </View>
                    <StudioText weight="600" style={styles.metricValue}>
                      {values[start + index] ?? '—'}
                    </StudioText>
                    {metric.accent ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel="Recharge credits"
                        onPress={() => navigation.navigate('Wallet')}
                      >
                        <StudioText
                          style={[styles.metricNote, { color: c.primary }]}
                        >
                          Recharge credits →
                        </StudioText>
                      </Pressable>
                    ) : (
                      <StudioText style={styles.metricNote}>
                        Selected period
                      </StudioText>
                    )}
                  </View>
                ))}
              </View>
            ))}
          </View>
        </WorkspaceRequestState>
        <StudioCard>
          <SectionHeading
            title="Usage Overview"
            description="Credits consumed across the selected period."
          />
          <WorkspaceRequestState query={usage}>
            {chart.length ? (
              <UsageAreaChart series={chart} />
            ) : (
              <StudioText style={{ color: c.muted }}>
                No usage data for this period.
              </StudioText>
            )}
          </WorkspaceRequestState>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="View content →"
            onPress={() => navigation.navigate('ContentLibrary')}
          >
            <StudioText style={ws.link}>View content →</StudioText>
          </Pressable>
        </StudioCard>
        {usage.isSuccess ? (
          <StudioCard>
            <SectionHeading
              title="Usage by use case"
              description="Where credits went in the selected period."
            />
            {breakdown.length ? (
              breakdown.map(item => (
                <View key={item.label} style={{ gap: 6 }}>
                  <View style={ws.between}>
                    <StudioText style={{ fontSize: 12, flex: 1 }}>
                      {item.label}
                    </StudioText>
                    <StudioText weight="600" style={{ fontSize: 12 }}>
                      {Number(item.credits || 0).toLocaleString('en-IN')}
                    </StudioText>
                  </View>
                  <View style={styles.shareTrack}>
                    <View
                      style={[
                        styles.shareBar,
                        {
                          width: `${Math.min(100, Math.max(2, Number(item.share_pct) || 0))}%`,
                        },
                      ]}
                    />
                  </View>
                  <StudioText style={{ fontSize: 10, color: c.muted }}>
                    {Number(item.share_pct) || 0}% · {item.count ?? 0}{' '}
                    {item.count === 1 ? 'run' : 'runs'}
                  </StudioText>
                </View>
              ))
            ) : (
              <StudioText style={{ color: c.muted, fontSize: 12 }}>
                No credits consumed yet in this period.
              </StudioText>
            )}
          </StudioCard>
        ) : null}
      </View>
      <WorkspaceRequestState query={recent}>
        <RecentContentCarousel
          items={(recent.data?.items || []).filter(
            item => !removed.includes(item.id),
          )}
          onLibrary={() => navigation.navigate('ContentLibrary')}
          onReview={review}
          onVideoDetails={item =>
            item.jobId && item.status === 'Failed'
              ? openWorkspacePage(navigation, 'JobFailure', {
                  jobId: item.jobId,
                })
              : review(item)
          }
          onRemove={removeRecent}
          removing={removing}
        />
      </WorkspaceRequestState>
      {picker ? (
        <LibraryDateRangePicker
          value={range}
          onClose={() => setPicker(false)}
          onApply={next => {
            setRange(next);
            setPeriod('Custom');
            setPicker(false);
          }}
        />
      ) : null}
    </WorkspaceScreen>
  );
}

export default function DashboardScreen(props) {
  return isXtensoftApiEnabled() ? (
    <LiveDashboardScreen {...props} />
  ) : (
    <PreviewDashboardScreen {...props} />
  );
}

const styles = StyleSheet.create({
  content: {
    padding: 0,
    paddingHorizontal: 0,
    paddingTop: 0,
    paddingBottom: 12,
    gap: 0,
  },
  shareTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E3E5EE',
    overflow: 'hidden',
  },
  shareBar: { height: 6, borderRadius: 3, backgroundColor: c.primary },
  main: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 20, gap: 16 },
  metrics: { gap: 10 },
  metricRow: { flexDirection: 'row', gap: 10 },
  // Cards size to their content: label, value and note with no empty tail.
  metric: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.surface,
    gap: 8,
  },
  accentMetric: { backgroundColor: c.pale, borderColor: c.paleBorder },
  metricLabel: { fontSize: 10, lineHeight: 12, color: c.muted, flexShrink: 1 },
  metricValue: { fontSize: 29, lineHeight: 35 },
  metricNote: { fontSize: 10, lineHeight: 15, color: c.muted },
  chart: { height: 150 },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  axis: { width: 10, fontSize: 9, lineHeight: 11, color: c.faint },
  gridRule: { flex: 1, height: 1, backgroundColor: c.border },
  zeroLine: {
    position: 'absolute',
    top: 132,
    left: 28,
    right: 11,
    height: 2,
    backgroundColor: c.primary,
    zIndex: 1,
  },
  chartPoints: {
    position: 'absolute',
    top: 130,
    left: 25,
    right: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  tick: { fontSize: 8, lineHeight: 10, color: c.muted },
  empty: {
    paddingHorizontal: 20,
    paddingVertical: 22,
    alignItems: 'center',
    gap: 12,
  },
  emptyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: c.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
    color: c.muted,
  },
});
