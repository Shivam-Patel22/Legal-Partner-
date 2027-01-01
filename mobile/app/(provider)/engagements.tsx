import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { EngagementsPanel } from '../../src/components/hubs/EngagementsPanel';

export default function ProviderEngagementsScreen() {
  return (
    <HubScreenShell role="PROVIDER" title="Engagements & Leads" activeNavId="engagements">
      <EngagementsPanel role="PROVIDER" />
    </HubScreenShell>
  );
}
