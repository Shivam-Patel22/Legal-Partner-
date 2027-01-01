import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { ComplianceCalendarPanel } from '../../src/components/hubs/ComplianceCalendarPanel';

export default function CustomerComplianceScreen() {
  return (
    <HubScreenShell role="CUSTOMER" title="Compliance Calendar" activeNavId="compliance">
      <ComplianceCalendarPanel />
    </HubScreenShell>
  );
}
