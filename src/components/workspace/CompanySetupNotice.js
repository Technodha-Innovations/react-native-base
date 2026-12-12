// created by Lakshit Desai
import React from 'react';
import { StudioCard, SectionHeading } from './WorkspaceComponents';
import { PlanningButton } from './PlanningComponents';
import { xtensoftApi } from '../../services/xtensoftApi';
import { responseData } from '../../services/xtensoftModels';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { openWorkspacePage } from '../../navigation/workspaceNavigation';

export default function CompanySetupNotice({ navigation }) {
  const query = useXtensoftQuery(['company-profile'], async signal =>
    responseData(await xtensoftApi.companyProfile(signal)),
  );
  if (
    !query.isSuccess ||
    query.data?.complete !== false ||
    (query.data.next_step != null && Number(query.data.next_step) !== 1)
  )
    return null;
  return (
    <StudioCard>
      <SectionHeading
        title="Complete company setup"
        description="Review your business details and choose the language for video voiceovers and marketing copy."
      />
      <PlanningButton
        title="Open company setup"
        icon="arrow-right"
        iconPosition="right"
        secondary
        onPress={() =>
          openWorkspacePage(navigation, 'CompanyProfile', { onboarding: true })
        }
      />
    </StudioCard>
  );
}
