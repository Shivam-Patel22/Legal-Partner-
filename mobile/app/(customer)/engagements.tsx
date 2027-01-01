import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { EngagementsPanel } from '../../src/components/hubs/EngagementsPanel';

export default function CustomerEngagementsScreen() {
  return (
    <HubScreenShell role="CUSTOMER" title="Engagements & Req." activeNavId="engagements">
      <EngagementsPanel role="CUSTOMER" />
    </HubScreenShell>
  );
}
