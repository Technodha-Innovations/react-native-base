// created by Lakshit Desai
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../components/common/LineIcon';
import {
  HeroCard,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import {
  PlanningButton,
  PlanningInput,
  PlanningSelect,
  PlanningNote,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import {
  CalendarBoard,
  CalendarDayAgenda,
  CalendarFilters,
} from '../components/workspace/CalendarBoard';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import { useXtensoftQuery } from '../services/useXtensoftQuery';
import { planningApi } from '../services/planningApi';
import {
  addDays,
  dateKey,
  listData,
  slotDate,
  indiaParts,
} from '../features/planning/planningModel';
import {
  calendarPostStatus,
  calendarStatuses,
  calendarViewDays,
  moveCalendarDate,
} from '../features/planning/calendarViewModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import { openWorkspacePage } from '../navigation/workspaceNavigation';
import { useCalendarFestivals } from '../features/planning/useCalendarFestivals';
import { FestivalSheet } from '../components/workspace/CalendarFestivals';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import LibraryDateRangePicker from '../components/workspace/LibraryDateRangePicker';

const todayDate = () => new Date(indiaParts(new Date()).day + 'T12:00:00');

export default function CalendarScreen({ navigation }) {
  const [date, setDate] = useState(todayDate);
  const [mode, setMode] = useState('Week');
  const [choosingPeriod, setChoosingPeriod] = useState(false);
  const [search, setSearch] = useState('');
  const [queryText, setQueryText] = useState('');
  const [status, setStatus] = useState('all');
  const [pageSize, setPageSize] = useState('10');
  const [expanded, setExpanded] = useState(0);
  const [showFestivals, setShowFestivals] = useState(true);
  const [festivalDay, setFestivalDay] = useState(null);
  // A custom week starts on any chosen day and shows the next 7 days.
  const [weekStart, setWeekStart] = useState(null);
  const days =
    mode === 'Week' && weekStart
      ? Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
      : calendarViewDays(date, mode);
  const festivals = useCalendarFestivals(days, showFestivals);
  const access = usePlanningAccess();
  useEffect(() => {
    const timer = setTimeout(() => setQueryText(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);
  const range = {
    from: `${dateKey(days[0])}T00:00:00+05:30`,
    to: `${dateKey(days[days.length - 1])}T23:59:59.999+05:30`,
  };
  const query = useXtensoftQuery(
    ['calendar', range.from, range.to, queryText],
    async signal =>
      listData(
        await planningApi.slots(
          { ...range, ...(queryText ? { q: queryText } : {}) },
          signal,
        ),
      ),
    {
      enabled: access.provider,
      refetchInterval: result =>
        result.state.data?.some(item =>
          ['generating', 'publishing'].includes(item.status),
        )
          ? 5000
          : false,
    },
  );
  const slots = (query.data || []).filter(
    item => status === 'all' || calendarPostStatus(item).value === status,
  );
  const slotsByDay = {};
  for (const slot of slots) (slotsByDay[slotDate(slot)] ||= []).push(slot);
  const festivalsByDay = showFestivals ? festivals.byDay : {};
  const selectedKey = dateKey(date);
  const selectedPosts = slotsByDay[selectedKey] || [];
  function selectDate(next) {
    setDate(next);
    setExpanded(0);
    setFestivalDay(null);
  }
  function selectMode(next) {
    setMode(next);
    setWeekStart(null);
    setExpanded(0);
    setFestivalDay(null);
  }
  function movePeriod(direction) {
    if (mode === 'Week' && weekStart)
      setWeekStart(current => addDays(current, direction * 7));
    selectDate(moveCalendarDate(date, mode, direction));
  }
  function changeStatus(next) {
    setStatus(next);
    setExpanded(0);
  }
  function clearFilters() {
    setSearch('');
    setQueryText('');
    setStatus('all');
    setPageSize('10');
    setExpanded(0);
    setShowFestivals(true);
    setFestivalDay(null);
  }
  const plan = () =>
    openWorkspacePage(navigation, 'PlanPost', { date: selectedKey });
  const period =
    mode === 'Month'
      ? date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
      : `${days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${days[6].toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`;
  const isToday = selectedKey === dateKey(todayDate());
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Calendar"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Content planning"
        title="Calendar"
        description="Schedule, organize and automate product posts in one place."
        style={s.hero}
      />
      {/* <PlanningTabs navigation={navigation} /> */}
      <View style={ws.row}>
        <PlanningButton
          secondary
          icon="calendar"
          title="Plan this month"
          onPress={() => openWorkspacePage(navigation, 'PlanMonth')}
          style={{ flex: 1 }}
        />
        <PlanningButton
          icon="plus"
          title="Plan a post"
          disabled={!access.provider}
          onPress={plan}
          style={{ flex: 1 }}
        />
      </View>
      <StudioCard style={s.card} testID="calendar-controls">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Choose ${mode.toLowerCase()}. Showing ${period}`}
          accessibilityHint="Opens the date picker"
          onPress={() => setChoosingPeriod(true)}
          style={dateStyles.picker}
          testID="calendar-date-picker"
        >
          <LineIcon name="calendar" size={18} color={c.primary} />
          <StudioText
            weight="600"
            numberOfLines={1}
            style={dateStyles.pickerText}
          >
            {period}
          </StudioText>
          {query.isFetching ? (
            <ActivityIndicator
              size="small"
              color={c.primary}
              accessibilityLabel="Refreshing calendar"
            />
          ) : (
            <LineIcon name="chevron-down" size={18} color={c.primary} />
          )}
        </Pressable>
        <View style={dateStyles.toolbar}>
          <View style={dateStyles.navGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Previous ${mode.toLowerCase()}`}
              onPress={() => movePeriod(-1)}
              hitSlop={4}
              style={({ pressed }) => [
                dateStyles.navButton,
                pressed && dateStyles.pressed,
              ]}
            >
              <LineIcon name="chevron-left" size={20} color={c.primary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go to today"
              accessibilityState={{ selected: isToday }}
              onPress={() => {
                setWeekStart(null);
                selectDate(todayDate());
              }}
              style={({ pressed }) => [
                dateStyles.navButton,
                dateStyles.todayButton,
                isToday && dateStyles.todayActive,
                pressed && dateStyles.pressed,
              ]}
            >
              <StudioText
                weight="600"
                style={[dateStyles.todayText, isToday && { color: 'white' }]}
              >
                Today
              </StudioText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Next ${mode.toLowerCase()}`}
              onPress={() => movePeriod(1)}
              hitSlop={4}
              style={({ pressed }) => [
                dateStyles.navButton,
                pressed && dateStyles.pressed,
              ]}
            >
              <LineIcon name="chevron-right" size={20} color={c.primary} />
            </Pressable>
          </View>
          <View style={dateStyles.toggle} accessibilityRole="tablist">
            {['Week', 'Month'].map(value => (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === value }}
                onPress={() => selectMode(value)}
                style={[
                  dateStyles.toggleItem,
                  mode === value && dateStyles.toggleSelected,
                ]}
              >
                <StudioText
                  weight="600"
                  style={{
                    color: mode === value ? 'white' : c.primary,
                    fontSize: 12,
                  }}
                >
                  {value}
                </StudioText>
              </Pressable>
            ))}
          </View>
        </View>
        <PlanningInput
          label="Search"
          placeholder="Search by SKU or garment name"
          value={search}
          onChangeText={setSearch}
          maxLength={120}
        />
        <View style={ws.row}>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Status"
              value={status}
              onChange={changeStatus}
              options={calendarStatuses.map(item => ({
                value: item.value,
                label: item.value === 'all' ? 'All statuses' : item.label,
              }))}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PlanningSelect
              label="Rows per page"
              value={pageSize}
              onChange={value => {
                setPageSize(value);
                setExpanded(0);
              }}
              options={['10', '20', '50']}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear calendar filters"
          onPress={clearFilters}
        >
          <StudioText
            style={{ color: c.primary, textAlign: 'right', fontSize: 11 }}
          >
            Clear all
          </StudioText>
        </Pressable>
      </StudioCard>
      <CalendarFilters
        status={status}
        onStatus={changeStatus}
        showFestivals={showFestivals}
        onFestivals={value => {
          setShowFestivals(value);
          setFestivalDay(null);
        }}
      />
      {!access.provider ? (
        <PlanningNote title="Provider workspace required">
          Calendar scheduling is available to Provider Admins and workspace
          Members.
        </PlanningNote>
      ) : null}
      {showFestivals && festivals.error ? (
        <View style={{ gap: 10 }}>
          <PlanningNote title="Festivals unavailable">
            {festivals.error.message || 'Unable to load festivals.'}
          </PlanningNote>
          <PlanningButton
            title="Retry festivals"
            icon="refresh"
            secondary
            onPress={festivals.retry}
          />
        </View>
      ) : null}
      <WorkspaceRequestState
        query={{ ...query, live: query.live && access.provider }}
      >
        <CalendarBoard
          date={date}
          days={days}
          mode={mode}
          slotsByDay={slotsByDay}
          festivalsByDay={festivalsByDay}
          onSelect={selectDate}
        />
        <View style={ws.between}>
          <StudioText weight="600" style={{ fontSize: 12 }}>
            {mode === 'Week' ? 'This week' : 'This month'}
          </StudioText>
          <StudioText
            accessibilityLiveRegion="polite"
            style={{ color: c.primary, fontSize: 12 }}
          >
            {slots.length} {slots.length === 1 ? 'post' : 'posts'}
          </StudioText>
        </View>
        <CalendarDayAgenda
          date={date}
          posts={selectedPosts}
          festivals={festivalsByDay[selectedKey] || []}
          limit={expanded || Number(pageSize)}
          onMore={() =>
            setExpanded((expanded || Number(pageSize)) + Number(pageSize))
          }
          onFestival={() => setFestivalDay(selectedKey)}
          onPost={id =>
            openWorkspacePage(navigation, 'CalendarPost', { slotId: id })
          }
          onNew={plan}
          canPlan={access.provider}
          filtered={Boolean(queryText || status !== 'all')}
        />
      </WorkspaceRequestState>
      {/* <PlanningButton
        title="Plan multiple posts"
        secondary
        disabled={!access.provider}
        onPress={() => openWorkspacePage(navigation, 'PlanMonth')}
      /> */}
      <FestivalSheet
        day={festivalDay}
        festivals={festivals.byDay[festivalDay] || []}
        onClose={() => setFestivalDay(null)}
      />
      {choosingPeriod ? (
        <LibraryDateRangePicker
          // The picker follows the view: Week picks a whole Monday–Sunday
          // week, Month picks a whole month.
          value={{
            start: dateKey(
              mode === 'Week'
                ? days[0]
                : new Date(date.getFullYear(), date.getMonth(), 1),
            ),
            end: dateKey(
              mode === 'Week'
                ? days[6]
                : new Date(date.getFullYear(), date.getMonth() + 1, 0),
            ),
          }}
          allowFuture
          selectionModes={mode === 'Week' ? ['days7'] : ['month']}
          initialSelection={mode === 'Week' ? 'days7' : 'month'}
          onClose={() => setChoosingPeriod(false)}
          onApply={range => {
            const start = new Date(range.start + 'T12:00:00');
            if (mode === 'Week') setWeekStart(start);
            selectDate(start);
            setChoosingPeriod(false);
          }}
        />
      ) : null}
    </WorkspaceScreen>
  );
}

const dateStyles = StyleSheet.create({
  picker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DEE3F3',
    backgroundColor: '#F7F8FC',
  },
  pickerText: { flex: 1, fontSize: 13, lineHeight: 18, color: c.text },
  chevron: { color: c.primary, fontSize: 14, lineHeight: 18 },
  toolbar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  navGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  navButton: {
    minWidth: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#DEE3F3',
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayButton: { paddingHorizontal: 14 },
  todayActive: { backgroundColor: '#4D50CC', borderColor: '#4D50CC' },
  todayText: { color: c.primary, fontSize: 12, lineHeight: 16 },
  pressed: { opacity: 0.6 },
  arrow: { color: c.primary, fontSize: 24, lineHeight: 26, marginTop: -2 },
  toggle: {
    flexDirection: 'row',
    flexGrow: 1,
    maxWidth: 180,
    minWidth: 132,
    padding: 3,
    gap: 3,
    borderRadius: 11,
    backgroundColor: '#EEF0FC',
  },
  toggleItem: {
    flex: 1,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleSelected: { backgroundColor: '#4D50CC' },
});
