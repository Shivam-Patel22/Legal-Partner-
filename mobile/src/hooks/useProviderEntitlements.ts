import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../api/client';
import { ENDPOINTS } from '../api/endpoints';
import { ProviderSubscriptionEntitlements } from '../api/marketplaceTypes';
import { useAuth } from '../auth/authContext';
import { hasSubscriptionFeature } from '../utils/subscriptionHelpers';

export interface SubscriptionCatalogItem {
  key: string;
  label: string;
  description: string;
  category: string;
  minimumPlan: string;
}

export interface EntitlementsPayload {
  subscription: ProviderSubscriptionEntitlements | null;
  catalog: SubscriptionCatalogItem[];
}

export function useProviderEntitlements() {
  const { user } = useAuth();

  const query = useQuery<EntitlementsPayload>({
    queryKey: ['provider-entitlements', user?.id],
    enabled: Boolean(user?.id),
    staleTime: 60_000,
    queryFn: async () => {
      const res = await apiClient<{
        subscription: ProviderSubscriptionEntitlements;
        catalog?: SubscriptionCatalogItem[];
      }>(ENDPOINTS.PRACTICE_ENTITLEMENTS);

      if (!res.success || !res.data?.subscription) {
        return { subscription: null, catalog: [] };
      }
      return {
        subscription: res.data.subscription,
        catalog: Array.isArray(res.data.catalog) ? res.data.catalog : [],
      };
    },
  });

  const subscription = query.data?.subscription ?? null;
  const catalog = query.data?.catalog ?? [];

  return {
    ...query,
    subscription,
    catalog,
    hasFeature: (featureKey: string) => hasSubscriptionFeature(subscription, featureKey),
  };
}
