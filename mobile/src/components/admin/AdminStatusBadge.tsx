import React from 'react';
import { Badge } from '../common/Badge';
import { getStatusTone, mapStatusToneToBadgeTone, normalizeStatus } from '../../utils/adminStatusUtils';

export function AdminStatusBadge({
  status,
  size = 'sm',
}: {
  status?: string | null;
  size?: 'sm' | 'md';
}) {
  const label = normalizeStatus(status).replace(/_/g, ' ');
  const tone = mapStatusToneToBadgeTone(getStatusTone(status));
  return <Badge label={label} tone={tone} size={size} />;
}
