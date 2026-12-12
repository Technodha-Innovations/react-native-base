// created by Lakshit Desai
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../components/common/LineIcon';
import { AppTextInput } from '../components/common/CommonComponents';
import {
  DesignAsset,
  HeroCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import {
  workspaceColors as c,
  workspaceFonts as f,
} from '../designSystem/tokens/workspaceTokens';
import WorkspaceDropdown from '../components/workspace/WorkspaceDropdown';
import LibraryDateRangePicker from '../components/workspace/LibraryDateRangePicker';
import {
  libraryAssets,
  libraryTypes,
  libraryStatuses,
  libraryTimes,
  filterLibraryAssets,
  dateRangeFor,
  formatLibraryDate,
} from '../features/library/libraryModel';
import { xtensoftApi } from '../services/xtensoftApi';
import {
  openReviewOutput,
  openWorkspacePage,
  openWorkspaceTab,
} from '../navigation/workspaceNavigation';
import BackendImage from '../components/workspace/BackendImage';
import RunVideo from '../components/workspace/RunVideo';
import { useXtensoftQuery } from '../services/useXtensoftQuery';
import {
  libraryItem,
  responseItems,
  responseTotal,
} from '../services/xtensoftModels';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import StudioGenerationCard from '../components/workspace/StudioGenerationCard';
import { useStudioGeneration } from '../features/productStudio/studioGeneration';

export default function ContentLibraryScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [list, setList] = useState(false);
  const [type, setType] = useState('All Types');
  const [status, setStatus] = useState('All Statuses');
  const [time, setTime] = useState('All Time');
  const [range, setRange] = useState(null);
  const [choosingRange, setChoosingRange] = useState(false);
  const [page, setPage] = useState(1);
  const parameters = {
    page,
    page_size: 8,
    search: search.trim() || undefined,
    type: type === 'All Types' ? undefined : type.toLowerCase(),
    status: status === 'All Statuses' ? undefined : status.toLowerCase(),
    ...(time === 'Custom Range' && range
      ? { range: 'custom', start: range.start, end: range.end }
      : {
          range: {
            'Last 7 Days': 'week',
            'Last 30 Days': 'month',
            'Last 90 Days': 'quarter',
            'Last 12 Months': 'year',
          }[time],
        }),
  };
  const generatingCount = useStudioGeneration(
    state => state.tasks.filter(task => !task.finished).length,
  );
  const contentQuery = useXtensoftQuery(
    ['content', parameters],
    async signal => {
      const response = await xtensoftApi.content(parameters, signal);
      const items = responseItems(response);
      return {
        items: items.map(libraryItem),
        total: responseTotal(response, items),
      };
    },
    {
      // Keep statuses current while posts generate in the background.
      refetchInterval: query =>
        generatingCount > 0 ||
        query.state.data?.items?.some(item =>
          ['Processing', 'Queued', 'Running'].includes(item.status),
        )
          ? 5000
          : false,
    },
  );
  const filtered = filterLibraryAssets(libraryAssets, {
    query: search,
    type,
    status,
    range,
  });
  const pageSize = 8;
  const total = contentQuery.live
    ? (contentQuery.data?.total ?? 0)
    : filtered.length;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, pages);
  useEffect(() => {
    if (contentQuery.isSuccess && page > pages) setPage(pages);
  }, [contentQuery.isSuccess, page, pages]);
  const firstPage = Math.max(1, Math.min(currentPage - 2, pages - 4));
  const visible = contentQuery.live
    ? contentQuery.data?.items || []
    : filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const filtering = Boolean(
    search ||
    type !== 'All Types' ||
    status !== 'All Statuses' ||
    time !== 'All Time',
  );
  const resetFilters = useCallback(() => {
    setSearch('');
    setType('All Types');
    setStatus('All Statuses');
    setTime('All Time');
    setRange(null);
    setPage(1);
  }, []);
  function chooseTime(next) {
    if (next === 'Custom Range') {
      setChoosingRange(true);
      return;
    }
    setTime(next);
    setRange(dateRangeFor(next));
    setPage(1);
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="Account"
      pageTitle="Content Library"
      contentStyle={{ gap: 16 }}
    >
      <HeroCard
        eyebrow="Your Assets"
        style={{ minHeight: 150, paddingVertical: 10, marginBottom: 6 }}
        title="Content Library"
        description="Manage and review generated assets across your workspace."
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => openWorkspaceTab(navigation, 'ProductStudio')}
          style={styles.generate}
        >
          <DesignAsset id="library-new-generation" />
          <StudioText weight="600" style={styles.generateText}>
            New Generation
          </StudioText>
          <View style={{ width: 16.5 }} />
        </Pressable>
      </HeroCard>
      <StudioGenerationCard navigation={navigation} onNewTask={resetFilters} />
      <View style={{ gap: 12, marginBottom: 6 }}>
        <View style={styles.search}>
          <DesignAsset id="library-search" />
          <AppTextInput
            accessibilityLabel="Search library"
            placeholder="Search library..."
            placeholderTextColor={c.faint}
            value={search}
            onChangeText={value => {
              setSearch(value);
              setPage(1);
            }}
            containerStyle={{ flex: 1, marginVertical: 0 }}
            style={styles.searchInput}
          />
        </View>
        <View style={styles.filters}>
          <WorkspaceDropdown
            label="Type"
            value={type}
            options={libraryTypes}
            onChange={next => {
              setType(next);
              setPage(1);
            }}
          />
          <WorkspaceDropdown
            label="Status"
            value={status}
            options={libraryStatuses}
            searchable
            onChange={next => {
              setStatus(next);
              setPage(1);
            }}
          />
          <WorkspaceDropdown
            label="Date"
            value={time}
            options={libraryTimes}
            icon="library-calendar"
            searchable
            onChange={chooseTime}
          />
        </View>
        {range ? (
          <StudioText style={{ fontSize: 11, lineHeight: 18, color: c.muted }}>
            {range.start} – {range.end}
          </StudioText>
        ) : null}
        <View style={ws.between}>
          <StudioText style={{ fontSize: 11, color: c.muted }}>
            {total} generated assets
          </StudioText>
          <View style={styles.viewSwitcher}>
            {[
              ['Grid view', 'library-grid-view', false],
              ['List view', 'library-list-view', true],
            ].map(([label, icon, value]) => (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: list === value }}
                onPress={() => setList(value)}
                style={[
                  styles.viewButton,
                  list === value && {
                    backgroundColor: 'white',
                    borderRadius: 6,
                  },
                ]}
              >
                <DesignAsset id={icon} />
              </Pressable>
            ))}
          </View>
        </View>
      </View>
      {filtering ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Reset library filters"
          onPress={resetFilters}
          style={{ alignSelf: 'flex-start', paddingVertical: 8 }}
        >
          <StudioText weight="600" style={{ color: c.primary, fontSize: 12 }}>
            Reset filters
          </StudioText>
        </Pressable>
      ) : null}
      <WorkspaceRequestState query={contentQuery}>
        {visible.map(
          (
            {
              id,
              title,
              createdAt,
              status: assetStatus,
              preview,
              video,
              isVideo,
              lastError,
              jobId,
            },
            index,
          ) => (
            <View
              key={id ?? `asset:${createdAt}:${index}`}
              style={[styles.asset, list && { flexDirection: 'row' }]}
            >
              <View
                style={[
                  styles.assetPreview,
                  list && { width: 110, height: 120 },
                ]}
              >
                {contentQuery.live && isVideo ? (
                  <RunVideo
                    runId={id}
                    status={assetStatus}
                    lastError={lastError}
                    onOpenDetails={
                      id
                        ? () =>
                            jobId && assetStatus === 'Failed'
                              ? openWorkspacePage(navigation, 'JobFailure', {
                                  jobId,
                                })
                              : openReviewOutput(navigation, { runId: id })
                        : undefined
                    }
                    source={video}
                    poster={preview}
                    label={title}
                    compact={list}
                    fullScreenOnPlay={list}
                    style={{ width: '100%', height: '100%' }}
                  />
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Preview ${title}`}
                    disabled={!id}
                    onPress={() =>
                      openReviewOutput(
                        navigation,
                        contentQuery.live ? { runId: id } : { assetId: id },
                      )
                    }
                    style={{ width: '100%', height: '100%' }}
                  >
                    {contentQuery.live ? (
                      <BackendImage
                        source={preview}
                        label={title}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="cover"
                      />
                    ) : (
                      <DesignAsset
                        id={id}
                        style={{ width: '100%', height: '100%' }}
                      />
                    )}
                  </Pressable>
                )}
                <View
                  pointerEvents="none"
                  accessible
                  accessibilityLabel={isVideo ? 'Video' : 'Image'}
                  style={[styles.mediaType, list && styles.mediaTypeList]}
                >
                  <LineIcon
                    name={isVideo ? 'video' : 'image'}
                    size={list ? 14 : 16}
                    color="white"
                  />
                </View>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Review ${title}`}
                disabled={!id}
                onPress={() =>
                  openReviewOutput(
                    navigation,
                    contentQuery.live ? { runId: id } : { assetId: id },
                  )
                }
                style={[styles.assetInfo, list && { flex: 1 }]}
              >
                <StudioText weight="600" style={styles.assetTitle}>
                  {title}
                </StudioText>
                <StudioText style={styles.assetDate}>
                  Generated {createdAt ? formatLibraryDate(createdAt) : '—'}
                </StudioText>
                <View style={styles.status}>
                  <DesignAsset id="library-completed-dot" />
                  <StudioText weight="600" style={styles.statusText}>
                    {assetStatus}
                  </StudioText>
                </View>
              </Pressable>
            </View>
          ),
        )}
        {!visible.length ? (
          <View style={{ alignItems: 'center', padding: 28, gap: 12 }}>
            <StudioText
              weight="600"
              style={{ textAlign: 'center', color: c.muted }}
            >
              No assets match your filters.
            </StudioText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear library filters"
              onPress={resetFilters}
              style={{ padding: 12 }}
            >
              <StudioText weight="600" style={{ color: c.primary }}>
                Clear filters
              </StudioText>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.pagination}>
          {[
            'Prev',
            ...Array.from({ length: Math.min(5, pages) }, (_, index) =>
              String(firstPage + index),
            ),
            'Next',
          ].map(label => {
            const nextPage =
              label === 'Prev'
                ? currentPage - 1
                : label === 'Next'
                  ? currentPage + 1
                  : Number(label);
            const selected = label === String(currentPage);
            const disabled = nextPage < 1 || nextPage > pages;
            return (
              <Pressable
                key={label}
                accessibilityRole="button"
                accessibilityLabel={`Page ${label}`}
                accessibilityState={{
                  selected,
                  disabled,
                }}
                disabled={disabled}
                onPress={() => setPage(nextPage)}
                style={[
                  styles.page,
                  selected && { backgroundColor: c.primary },
                  disabled && { opacity: 0.45 },
                ]}
              >
                <StudioText
                  style={{ fontSize: 11, color: selected ? 'white' : c.muted }}
                >
                  {label}
                </StudioText>
              </Pressable>
            );
          })}
        </View>
        <StudioText
          style={{ textAlign: 'center', color: c.muted, fontSize: 10 }}
        >
          Showing {visible.length ? (currentPage - 1) * pageSize + 1 : 0}–
          {Math.min(currentPage * pageSize, total)} of {total}
        </StudioText>
      </WorkspaceRequestState>
      {choosingRange ? (
        <LibraryDateRangePicker
          value={range}
          onClose={() => setChoosingRange(false)}
          onApply={next => {
            setRange(next);
            setTime('Custom Range');
            setPage(1);
            setChoosingRange(false);
          }}
        />
      ) : null}
    </WorkspaceScreen>
  );
}

const styles = StyleSheet.create({
  generate: {
    height: 52,
    marginTop: 20,
    paddingHorizontal: 24,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    experimental_backgroundImage:
      'linear-gradient(90deg, #6758F5 0%, #A06BFA 50%, #58D9DD 100%)',
  },
  generateText: { fontSize: 16, lineHeight: 22, color: 'white' },
  search: {
    backgroundColor: 'white',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 48,
  },
  searchInput: {
    fontFamily: f.inter,
    borderWidth: 0,
    paddingHorizontal: 0,
    minHeight: 46,
    fontSize: 12,
    color: c.text,
    backgroundColor: c.surface,
  },
  filters: { flexDirection: 'row', gap: 7 },
  filter: {
    flex: 1,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 8,
    height: 36,
    backgroundColor: 'white',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  filterText: { fontSize: 10, lineHeight: 13 },
  viewSwitcher: {
    flexDirection: 'row',
    padding: 3,
    gap: 2,
    borderRadius: 8,
    backgroundColor: c.border,
  },
  viewButton: {
    width: 32,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  asset: {
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: 'white',
  },
  assetPreview: { height: 262 },
  // Media type sits as a small icon in the top-right corner; the play
  // button alone stays centred on the poster.
  mediaType: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: 'rgba(25,34,52,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Small list thumbnails keep the badge clear of the centred play button.
  mediaTypeList: { right: 6, top: 6, width: 24, height: 24, borderRadius: 6 },
  assetInfo: { padding: 16, gap: 10 },
  assetTitle: { fontSize: 15, lineHeight: 21 },
  assetDate: { fontSize: 10, lineHeight: 15, color: c.muted },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E9FBF3',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  statusText: { fontSize: 9, lineHeight: 11, color: '#00865A' },
  pagination: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  page: {
    minWidth: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 6,
    backgroundColor: 'white',
  },
});
