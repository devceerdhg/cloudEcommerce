import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { campaignApi } from '../api/campaign.api';

export function useCartCampaignEvaluation(items = [], options = {}) {
  const { paymentMethod = null, campaignSlug = null, enabled = true } = options;

  const payloadItems = useMemo(
    () =>
      (items || [])
        .filter((i) => i && (i.productId || i.product))
        .map((i) => ({
          productId: String(i.productId || i.product?._id || i.product),
          variantId: i.variantId ? String(i.variantId) : null,
          quantity: Number(i.quantity || 1),
        })),
    [items]
  );

  const queryKey = useMemo(
    () => ['campaigns', 'evaluate', payloadItems, paymentMethod || '', campaignSlug || ''],
    [payloadItems, paymentMethod, campaignSlug]
  );

  return useQuery({
    queryKey,
    queryFn: () =>
      campaignApi.evaluateCart({
        items: payloadItems,
        paymentMethod,
        campaignSlug,
      }),
    enabled,
    staleTime: 10 * 1000,
  });
}
