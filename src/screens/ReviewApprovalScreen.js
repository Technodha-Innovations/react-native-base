// created by Lakshit Desai
import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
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
  PlanningNote,
  PlanningSelect,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import ReviewPostCard from '../components/workspace/ReviewPostCard';
import { useReviewPendingCount } from '../features/review/useReviewPendingCount';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import { responseData } from '../services/xtensoftModels';
import { planningApi } from '../services/planningApi';
import {
  listData,
  reviewSnapshot,
  slotId,
} from '../features/planning/planningModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import { openWorkspacePage } from '../navigation/workspaceNavigation';
import { AppError } from '../core/errors/AppError';

function listTotal(data, items) {
  const value = Number(
    data?.total ?? data?.total_count ?? data?.pagination?.total ?? items.length,
  );
  return Number.isFinite(value) ? value : items.length;
}

export default function ReviewApprovalScreen({ navigation }) {
  const [status, setStatus] = useState('pending');
  const [pageSize, setPageSize] = useState('10');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState([]);
  const access = usePlanningAccess();
  const query = useXtensoftQuery(
    ['calendar-review', status, page, pageSize],
    async signal =>
      responseData(
        await planningApi.reviewQueue(
          { status, page, page_size: Number(pageSize) },
          signal,
        ),
      ),
    {
      enabled: access.provider,
      staleTime: 0,
      refetchOnWindowFocus: 'always',
      refetchInterval: current => (current.state.error ? false : 30000),
    },
  );
  const items = listData(query.data);
  const pendingCount = useReviewPendingCount();
  const { refetch: refetchQueue } = query;
  const queueTotal = query.data ? listTotal(query.data, items) : null;
  // The tab badge and this list come from different endpoints. When the badge
  // reports a different pending count, reload the list so both agree.
  useEffect(() => {
    if (
      status !== 'pending' ||
      page !== 1 ||
      queueTotal === null ||
      !pendingCount.isSuccess ||
      pendingCount.count === queueTotal
    )
      return;
    refetchQueue();
  }, [
    status,
    page,
    queueTotal,
    pendingCount.isSuccess,
    pendingCount.count,
    pendingCount.dataUpdatedAt,
    refetchQueue,
  ]);
  useEffect(() => {
    const unsubscribe = navigation.addListener?.('focus', () => {
      refetchQueue();
      pendingCount.refetch();
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation, refetchQueue]);
  const total = queueTotal ?? items.length;
  const action = usePlanningAction({
    onConflict: async () => {
      setSelected([]);
      await refreshWorkspaceData();
    },
  });
  const eligible = item =>
    status === 'pending' ||
    ['pending', 'pending_approval'].includes(
      item.approval_state || item.approval_status || item.status,
    );
  const selectedItems = items.filter(
    item => eligible(item) && selected.includes(slotId(item)),
  );
  function approve() {
    if (!access.approver || !selectedItems.length) return;
    action.run(async () => {
      const revisions = await Promise.all(
        selectedItems.map(async item => {
          const detail = reviewSnapshot(await planningApi.review(slotId(item)));
          if (
            ['approved', 'published', 'rejected', 'cancelled'].includes(
              detail.approval_state || detail.approval_status || detail.status,
            )
          )
            throw new AppError(
              'CONFLICT',
              'A selected post is no longer awaiting approval. Refresh the queue.',
              { status: 409 },
            );
          if (!detail.revision_id)
            throw new Error(
              'A selected post has no reviewable revision. Open its details first.',
            );
          if (item.revision_id && detail.revision_id !== item.revision_id)
            throw new AppError(
              'CONFLICT',
              'A selected post changed. Review the updated draft before approving.',
              { status: 409 },
            );
          return { slot_id: slotId(item), revision_id: detail.revision_id };
        }),
      );
      Alert.alert(
        'Approve selected posts?',
        `${revisions.length} current drafts will be approved for publishing.`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Approve',
            onPress: () =>
              action.run(async () => {
                for (const item of revisions) {
                  const current = reviewSnapshot(
                    await planningApi.review(item.slot_id),
                  );
                  if (
                    current.revision_id !== item.revision_id ||
                    ['approved', 'published', 'rejected', 'cancelled'].includes(
                      current.approval_state ||
                        current.approval_status ||
                        current.status,
                    )
                  )
                    throw new AppError(
                      'CONFLICT',
                      'A selected draft changed. Please review it again.',
                      { status: 409 },
                    );
                }
                const result = responseData(
                  await planningApi.approveMany(revisions),
                );
                setSelected([]);
                setPage(1);
                await refreshWorkspaceData();
                if (Array.isArray(result?.failed) && result.failed.length)
                  Alert.alert(
                    'Some posts need attention',
                    'Not every selected post was approved. The queue has been refreshed.',
                  );
              }),
          },
        ],
      );
    });
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="ReviewApproval"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Human review"
        title="Review and approval"
        description="Compare every draft, refine its copy and approve it before publishing."
        style={s.hero}
      />
      {/* <PlanningTabs navigation={navigation} review /> */}
      {!access.approver ? (
        <PlanningNote title="Approver access required">
          You can view posts when your workspace permits it. Approval, copy
          changes and automatic-approval settings are restricted to approvers.
        </PlanningNote>
      ) : (
        <StudioCard style={s.card}>
          <SectionHeading
            title="Manual approval"
            description="Require an approver to check drafts before they can be published."
          />
          <PlanningButton
            secondary
            title="Turn on manual approval"
            icon="shield"
            loading={action.busy}
            onPress={() =>
              Alert.alert(
                'Manual approval',
                'Turn off automatic approval for this workspace?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Enable manual approval',
                    onPress: () =>
                      action.run(async () => {
                        await planningApi.manualApproval();
                        await refreshWorkspaceData();
                        Alert.alert(
                          'Manual approval enabled',
                          'Review each draft before its deadline.',
                        );
                      }),
                  },
                ],
              )
            }
          />
        </StudioCard>
      )}
      <StudioCard style={s.card}>
        <View style={[ws.row, { alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Status"
              value={status}
              onChange={value => {
                setStatus(value);
                setPage(1);
                setSelected([]);
              }}
              options={[
                { value: 'pending', label: 'Pending' },
                { value: 'overdue', label: 'Overdue' },
                { value: 'all', label: 'All' },
              ]}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Rows per page"
              value={pageSize}
              onChange={value => {
                setPageSize(value);
                setPage(1);
                setSelected([]);
              }}
              options={['10', '20', '50']}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setStatus('pending');
            setPageSize('10');
            setPage(1);
            setSelected([]);
          }}
        >
          <StudioText
            style={{ color: '#4D50CC', textAlign: 'right', fontSize: 11 }}
          >
            Clear all
          </StudioText>
        </Pressable>
        <PlanningButton
          title="Approve selected"
          icon="check"
          disabled={
            !access.approver ||
            !selectedItems.length ||
            query.isFetching ||
            query.isError
          }
          loading={action.busy}
          onPress={approve}
        />
        <WorkspaceRequestState
          query={{ ...query, live: query.live && access.provider }}
        >
          {items.length ? (
            <View style={{ gap: 10 }}>
              {items.map(item => (
                <ReviewPostCard
                  key={slotId(item)}
                  item={item}
                  selectable={
                    access.approver && status !== 'overdue' && eligible(item)
                  }
                  selected={selected.includes(slotId(item))}
                  onSelect={checked =>
                    setSelected(current =>
                      checked
                        ? [...new Set([...current, slotId(item)])]
                        : current.filter(id => id !== slotId(item)),
                    )
                  }
                  onOpen={() =>
                    openWorkspacePage(navigation, 'SlotReview', {
                      slotId: slotId(item),
                    })
                  }
                />
              ))}
            </View>
          ) : (
            <EmptyPlanning
              title={
                access.provider
                  ? 'No posts in this view'
                  : 'Provider workspace required'
              }
              description="Generated drafts that need attention will appear here."
            />
          )}
        </WorkspaceRequestState>
        <Pagination
          page={page}
          total={Number.isFinite(total) ? total : items.length}
          pageSize={Number(pageSize)}
          onChange={value => {
            setPage(value);
            setSelected([]);
          }}
        />
      </StudioCard>
    </WorkspaceScreen>
  );
}
