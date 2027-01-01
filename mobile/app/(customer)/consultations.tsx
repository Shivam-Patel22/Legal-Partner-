import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { ConsultationsListPanel } from '../../src/components/hubs/ConsultationsListPanel';

export default function CustomerConsultationsScreen() {
  return (
    <HubScreenShell role="CUSTOMER" title="Consultations" activeNavId="consultations">
      <ConsultationsListPanel />
    </HubScreenShell>
  );
}
