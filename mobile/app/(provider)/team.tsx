import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { CollaborationHubPanel } from '../../src/components/hubs/CollaborationHubPanel';

export default function ProviderTeamScreen() {
  return (
    <HubScreenShell role="PROVIDER" title="Collaboration Hub" activeNavId="team">
      <CollaborationHubPanel />
    </HubScreenShell>
  );
}
