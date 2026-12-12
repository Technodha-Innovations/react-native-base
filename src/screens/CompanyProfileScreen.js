// created by Lakshit Desai
import React, { useState } from 'react';
import {
  HeroCard,
  StudioCard,
  WorkspaceScreen,
} from '../components/workspace/WorkspaceComponents';
import {
  PlanningButton,
  PlanningInput,
  PlanningNote,
  PlanningSelect,
  usePlanningAction,
  planningStyles as s,
} from '../components/workspace/PlanningComponents';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import { xtensoftApi } from '../services/xtensoftApi';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../services/useXtensoftQuery';
import { responseData } from '../services/xtensoftModels';
import {
  companyFields,
  companyRequest,
  contentLanguages,
  sellerTypes,
} from '../features/company/companyProfileModel';

export default function CompanyProfileScreen({ navigation, route }) {
  const query = useXtensoftQuery(['company-profile'], async signal =>
    responseData(await xtensoftApi.companyProfile(signal)),
  );
  const [draft, setDraft] = useState(null);
  const [saved, setSaved] = useState(null);
  const action = usePlanningAction();
  const fields = draft || companyFields(query.data);
  const onboarding =
    route?.params?.onboarding || Number(query.data?.next_step) === 1;
  const change = (field, value) => {
    setDraft({ ...fields, [field]: value });
    setSaved(null);
  };
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="Account"
      pageTitle="Company Profile"
      contentStyle={s.content}
    >
      <HeroCard
        eyebrow={onboarding ? 'Onboarding · Step 1' : 'Workspace settings'}
        title="Company Profile"
        description="Set your business details and the language used for your content."
        style={s.hero}
      />
      <WorkspaceRequestState query={query}>
        <StudioCard style={s.card}>
          <PlanningInput
            label="Business name"
            placeholder="Example: Aarvya Textiles"
            value={fields.business_name}
            maxLength={200}
            autoCapitalize="words"
            editable={!action.busy}
            onChangeText={value => change('business_name', value)}
          />
          <PlanningSelect
            label="Seller type"
            value={fields.seller_type}
            disabled={action.busy}
            options={sellerTypes.map(value => ({
              value,
              label: value[0].toUpperCase() + value.slice(1),
            }))}
            onChange={value => change('seller_type', value)}
          />
          <PlanningInput
            label="City"
            placeholder="Example: Surat"
            value={fields.city}
            maxLength={120}
            autoCapitalize="words"
            editable={!action.busy}
            onChangeText={value => change('city', value)}
          />
          <PlanningSelect
            label="Content language"
            hint="The language used for voiceover in product videos and marketing copy."
            value={fields.content_language}
            options={contentLanguages}
            disabled={action.busy}
            onChange={value => change('content_language', value)}
          />
          <PlanningButton
            title={onboarding ? 'Save company details' : 'Save changes'}
            loading={action.busy}
            disabled={!query.live || !query.isSuccess || query.isFetching}
            onPress={() =>
              action.run(async () => {
                const body = companyRequest(fields);
                const result = responseData(
                  await xtensoftApi.saveCompanyProfile(body),
                );
                await query.refetch({ throwOnError: true });
                await refreshWorkspaceData();
                setDraft(null);
                setSaved(
                  result?.next_step
                    ? `Company details saved. Next onboarding step: ${result.next_step}.`
                    : 'Company profile saved.',
                );
              })
            }
          />
          {saved ? <PlanningNote title="Saved">{saved}</PlanningNote> : null}
        </StudioCard>
      </WorkspaceRequestState>
    </WorkspaceScreen>
  );
}
