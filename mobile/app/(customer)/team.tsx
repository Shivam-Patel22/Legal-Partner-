import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { CollaborationHubPanel } from '../../src/components/hubs/CollaborationHubPanel';

export default function CustomerTeamScreen() {
  return (
    <HubScreenShell role="CUSTOMER" title="Build Legal Team" activeNavId="team">
      <CollaborationHubPanel />
    </HubScreenShell>
  );
}
