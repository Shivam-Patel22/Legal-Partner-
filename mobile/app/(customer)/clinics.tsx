import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { StudioClinicsPanel } from '../../src/components/hubs/StudioClinicsPanel';

export default function CustomerClinicsScreen() {
  return (
    <HubScreenShell role="CUSTOMER" title="Studio & Clinics" activeNavId="clinics">
      <StudioClinicsPanel role="CUSTOMER" />
    </HubScreenShell>
  );
}
