// created by Lakshit Desai
import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Alert } from '../components/common/CommonComponents';
import {
  DesignAsset,
  HeroCard,
  SectionHeading,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import {
  EmptyPlanning,
  PlanningButton,
  PlanningInput,
  PlanningNote,
  PlanningSelect,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import { planningApi } from '../services/planningApi';
import {
  refreshWorkspaceData,
  useXtensoftQuery,
} from '../services/useXtensoftQuery';
import { responseData } from '../services/xtensoftModels';
import { listData } from '../features/planning/planningModel';
import { usePlanningAccess } from '../features/planning/planningAccess';
import config from '../config/runtimeConfig';

export default function InstagramScreen({ navigation }) {
  const access = usePlanningAccess();
  const [oauthStarted, setOauthStarted] = useState(false);
  const [help, setHelp] = useState({
    kind: 'assisted_instagram_setup',
    note: '',
    preferred_time: '',
    contact_phone: '',
  });
  const query = useXtensoftQuery(
    ['instagram'],
    async signal => {
      try {
        return responseData(await planningApi.instagram(signal));
      } catch (error) {
        if (error.status === 404) return { enabled: false };
        throw error;
      }
    },
    { enabled: access.provider },
  );
  const data = query.data || {};
  const enabled =
    query.isSuccess &&
    data.enabled !== false &&
    data.available !== false &&
    data.feature_enabled !== false &&
    data.status !== 'disabled';
  const connected = Boolean(data.connected || data.status === 'connected');
  const pendingPages =
    oauthStarted ||
    data.needs_page_selection ||
    data.pending_pages?.length > 0 ||
    [
      'select_page',
      'pending_page_selection',
      'pending',
      'awaiting_page_selection',
    ].includes(data.status);
  const pages = useXtensoftQuery(
    ['instagram-pages'],
    signal => planningApi.instagramPages(signal),
    { enabled: access.providerAdmin && enabled && Boolean(pendingPages) },
  );
  const action = usePlanningAction({
    onConflict: async () => {
      await query.refetch();
      if (pages.isEnabled) await pages.refetch();
    },
  });
  const { live, refetch } = query;
  useFocusEffect(
    useCallback(() => {
      if (live && access.provider) refetch();
    }, [live, access.provider, refetch]),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active' && live && access.provider) refetch();
    });
    return () => subscription.remove();
  }, [live, access.provider, refetch]);
  async function refresh() {
    await query.refetch({ throwOnError: true });
    await refreshWorkspaceData();
  }
  function confirmReplace(pageId) {
    Alert.alert(
      'Replace the connected Instagram account?',
      'Future approved posts will publish to the selected account. Confirm this account change.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace account',
          onPress: () =>
            action.run(async () => {
              if (!access.providerAdmin) return;
              await planningApi.confirmInstagramReplacement(pageId);
              setOauthStarted(false);
              await refresh();
            }),
        },
      ],
    );
  }
  function selectPage(pageId) {
    if (!access.providerAdmin) return;
    action.run(async () => {
      let result;
      try {
        result = responseData(await planningApi.selectInstagramPage(pageId));
      } catch (error) {
        if (error.status === 409 && /replace/i.test(error.type || '')) {
          confirmReplace(pageId);
          return;
        }
        throw error;
      }
      if (
        result?.replace_required ||
        result?.requires_confirmation ||
        result?.requires_replace_confirmation ||
        result?.status === 'replacement_required'
      ) {
        confirmReplace(pageId);
        return;
      }
      setOauthStarted(false);
      await refresh();
    });
  }
  function connect() {
    if (!access.providerAdmin) return;
    action.run(async () => {
      const result = responseData(await planningApi.connectInstagram());
      const raw = result.authorize_url;
      if (typeof raw !== 'string')
        throw new Error('The connection URL is unavailable. Please try again.');
      const url = new URL(raw);
      const origin = new URL(config.network.apiBaseUrl).origin;
      if (
        url.username ||
        url.password ||
        (url.protocol !== 'https:' &&
          !(url.protocol === 'http:' && url.origin === origin))
      )
        throw new Error('The connection URL is invalid.');
      setOauthStarted(true);
      // Use the system browser as required by the backend OAuth contract.
      await Linking.openURL(raw);
    });
  }
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="Account"
      pageTitle="Instagram"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow="Company settings"
        title="Instagram"
        description="Connect Instagram so approved workspace posts can be published."
        style={s.hero}
      />
      {!access.provider ? (
        <PlanningNote title="Provider workspace required">
          Sign in as a Provider Admin or Member. Super Admin accounts cannot
          connect a tenant Instagram account.
        </PlanningNote>
      ) : (
        <>
          <StudioCard style={s.card}>
            <View style={ws.row}>
              <View style={[s.note, { padding: 12 }]}>
                <DesignAsset id="account-instagram" />
              </View>
              <SectionHeading
                title="Instagram"
                description="The account your approved posts are published to."
              />
            </View>
            <StudioText style={s.muted}>
              {query.isError
                ? 'Connection unavailable'
                : query.isPending
                  ? 'Checking connection…'
                  : connected
                    ? '● Connected'
                    : enabled
                      ? '● Not connected'
                      : '● Not switched on'}
            </StudioText>
            <WorkspaceRequestState query={query}>
              {!enabled ? (
                <EmptyPlanning
                  title="Not available yet"
                  description="Instagram connection is not switched on. Ask your administrator or request assisted setup below."
                />
              ) : (
                <>
                  <SectionHeading
                    title={
                      data.username ||
                      data.account?.username ||
                      (connected ? 'Connected account' : 'Connect your account')
                    }
                    description={
                      data.page_name ||
                      'Publishing follows the workspace approval workflow.'
                    }
                  />
                  {!access.providerAdmin ? (
                    <PlanningNote title="View only">
                      A Provider Admin is required to connect, replace, retry or
                      disconnect Instagram.
                    </PlanningNote>
                  ) : (
                    <>
                      <PlanningButton
                        icon="link"
                        title={
                          connected
                            ? 'Connect or replace account'
                            : 'Connect Instagram'
                        }
                        loading={action.busy}
                        onPress={connect}
                      />
                      {data.status === 'failed' ||
                      data.status === 'connection_failed' ||
                      data.connection_failed ? (
                        <PlanningButton
                          secondary
                          title="Retry failed connection"
                          icon="refresh"
                          loading={action.busy}
                          onPress={() =>
                            action.run(async () => {
                              await planningApi.retryInstagram();
                              await refresh();
                            })
                          }
                        />
                      ) : null}
                      {connected ? (
                        <PlanningButton
                          secondary
                          title="Disconnect Instagram"
                          icon="close"
                          loading={action.busy}
                          onPress={() =>
                            Alert.alert(
                              'Disconnect Instagram?',
                              'Approved posts cannot publish until an account is connected again.',
                              [
                                { text: 'Cancel', style: 'cancel' },
                                {
                                  text: 'Disconnect',
                                  style: 'destructive',
                                  onPress: () =>
                                    action.run(async () => {
                                      await planningApi.disconnectInstagram();
                                      setOauthStarted(false);
                                      await refresh();
                                    }),
                                },
                              ],
                            )
                          }
                        />
                      ) : null}
                    </>
                  )}
                </>
              )}
            </WorkspaceRequestState>
            <PlanningButton
              secondary
              title="Refresh connection status"
              icon="refresh"
              disabled={action.busy}
              onPress={() => action.run(refresh)}
            />
          </StudioCard>
          {pages.isEnabled ? (
            <StudioCard style={s.card}>
              <SectionHeading
                title="Choose a Meta Page"
                description="Select the Page linked to the Instagram account you want to connect."
              />
              <WorkspaceRequestState query={pages}>
                {listData(pages.data).length ? (
                  listData(pages.data).map(page => (
                    <PlanningButton
                      key={page.page_id || page.id}
                      secondary
                      title={page.name || page.page_name || 'Select page'}
                      loading={action.busy}
                      onPress={() => selectPage(page.page_id || page.id)}
                    />
                  ))
                ) : (
                  <StudioText style={s.muted}>
                    No pending Pages yet. Complete the browser flow and refresh
                    the list.
                  </StudioText>
                )}
              </WorkspaceRequestState>
              <PlanningButton
                secondary
                title="Refresh pending Pages"
                icon="refresh"
                disabled={action.busy}
                onPress={() =>
                  action.run(async () => {
                    await pages.refetch({ throwOnError: true });
                  })
                }
              />
            </StudioCard>
          ) : null}
          <StudioCard style={s.card}>
            <SectionHeading
              title="Request help"
              description="Send a setup or pilot-access request to your provider."
            />
            <PlanningSelect
              label="Request type"
              value={help.kind}
              options={[
                {
                  value: 'assisted_instagram_setup',
                  label: 'Assisted Instagram setup',
                },
                {
                  value: 'pilot_access_request',
                  label: 'Pilot access request',
                },
              ]}
              onChange={value =>
                setHelp(current => ({ ...current, kind: value }))
              }
              disabled={action.busy}
            />
            {[
              ['note', 'Note · Optional'],
              ['preferred_time', 'Preferred time · Optional'],
              ['contact_phone', 'Contact phone · Optional'],
            ].map(([field, label]) => (
              <PlanningInput
                key={field}
                label={label}
                placeholder={
                  {
                    note: 'Tell us what you need help with',
                    preferred_time: 'Example: Weekday afternoon',
                    contact_phone: 'Example: +91 98765 43210',
                  }[field]
                }
                value={help[field]}
                keyboardType={
                  field === 'contact_phone' ? 'phone-pad' : 'default'
                }
                editable={!action.busy}
                onChangeText={value =>
                  setHelp(current => ({ ...current, [field]: value }))
                }
              />
            ))}
            <PlanningButton
              title="Send help request"
              icon="send"
              loading={action.busy}
              onPress={() =>
                action.run(async () => {
                  await planningApi.assistedSetup(
                    Object.fromEntries(
                      Object.entries(help).filter(
                        ([key, value]) => key === 'kind' || value.trim(),
                      ),
                    ),
                  );
                  setHelp(current => ({
                    ...current,
                    note: '',
                    preferred_time: '',
                    contact_phone: '',
                  }));
                  Alert.alert(
                    'Request sent',
                    'Your provider has received the setup request.',
                  );
                })
              }
            />
          </StudioCard>
        </>
      )}
    </WorkspaceScreen>
  );
}
