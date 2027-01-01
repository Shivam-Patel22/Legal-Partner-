import React from 'react';
import { HubScreenShell } from '../../src/components/navigation/HubScreenShell';
import { StudioClinicsPanel } from '../../src/components/hubs/StudioClinicsPanel';

export default function ProviderClinicsScreen() {
  return (
    <HubScreenShell role="PROVIDER" title="Studio & Clinics" activeNavId="clinics">
      <StudioClinicsPanel role="PROVIDER" />
    </HubScreenShell>
  );
}
