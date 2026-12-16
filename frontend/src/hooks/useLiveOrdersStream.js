import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '../api/admin.api';
import { apiClient } from '../api/axios';
import {
  LIVE_ORDERS_STORAGE_KEY,
  useLiveOrdersStore,
} from '../store/liveOrdersStore';
import { formatPrice } from '../utils/formatPrice';
import { initOrderSoundUnlock, playNewOrderSound } from '../utils/orderSound';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

function matchesOrderQueryKey(queryKey, order) {
  if (!Array.isArray(queryKey) || queryKey[0] !== 'admin' || queryKey[1] !== 'orders') {
    return false;
  }
  const statusFilter = queryKey[2] || '';
  const paymentStatusFilter = queryKey[3] || '';
  const paymentMethodFilter = queryKey[4] || '';
  const sortField = queryKey[5] || 'createdAt';
  const sortDir = queryKey[6] || 'desc';
  const search = queryKey[7] || '';
  const page = Number(queryKey[8] || 1);

  if (page !== 1) return false;
  if (sortField !== 'createdAt' || sortDir !== 'desc') return false;
  if (search) return false;
  if (statusFilter && order.orderStatus !== statusFilter) return false;
  if (paymentStatusFilter && order.paymentStatus !== paymentStatusFilter) return false;
  if (paymentMethodFilter && order.paymentMethod !== paymentMethodFilter) return false;
  return true;
}

export function useLiveOrdersStream(enabled = false) {
  const queryClient = useQueryClient();
  const lastRefreshTryRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      useLiveOrdersStore.getState().setConnected(false);
      return undefined;
    }

    initOrderSoundUnlock();
    let disposed = false;
    let eventSource = null;
    let reconnectTimer = null;

    const handleIncomingOrder = (order) => {
      if (disposed || !order?._id) return;
      const store = useLiveOrdersStore.getState();
      const isNew = store.pushLiveOrder(order);
      if (!isNew) return;

      if (store.soundEnabled) {
        playNewOrderSound();
      }

      // Immediately inject the new order into cached page-1 order lists without waiting for refetch
      const queries = queryClient.getQueriesData({ queryKey: ['admin', 'orders'] });
      queries.forEach(([qKey, cached]) => {
        if (!cached || !Array.isArray(cached.orders)) return;
        if (cached.orders.some((o) => o._id === order._id)) return;

        const nextStats = cached.stats
          ? {
              ...cached.stats,
              totalCount: Number(cached.stats.totalCount || 0) + 1,
              pendingCount:
                Number(cached.stats.pendingCount || 0) + (order.orderStatus === 'PENDING' ? 1 : 0),
              inTransitCount:
                Number(cached.stats.inTransitCount || 0) +
                (['CONFIRMED', 'PROCESSING', 'SHIPPED'].includes(order.orderStatus) ? 1 : 0),
            }
          : cached.stats;

        if (matchesOrderQueryKey(qKey, order)) {
          const limit = Number(cached.pagination?.limit || 15);
          queryClient.setQueryData(qKey, {
            ...cached,
            orders: [order, ...cached.orders].slice(0, limit),
            stats: nextStats,
            pagination: cached.pagination
              ? {
                  ...cached.pagination,
                  total: Number(cached.pagination.total || 0) + 1,
                }
              : cached.pagination,
          });
        } else if (nextStats !== cached.stats) {
          queryClient.setQueryData(qKey, {
            ...cached,
            stats: nextStats,
          });
        }
      });

      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });

      toast.success(
        `New Order ${order.orderNumber} · ${order.shippingAddress?.fullName || 'Customer'} (${formatPrice(order.totalAmount)})`,
        { duration: 6000 }
      );
    };

    const syncMissedOrders = async () => {
      try {
        const res = await adminApi.getOrders({
          page: 1,
          limit: 10,
          sortBy: 'createdAt',
          sortDir: 'desc',
        });
        if (disposed) return;
        const latest = res?.orders || [];
        const { lastWatermarkMs, seenIds, setLastWatermark } = useLiveOrdersStore.getState();

        // Process chronologically (oldest first) so newest order lands at index 0
        const missed = [...latest]
          .reverse()
          .filter(
            (ord) =>
              ord?._id &&
              !seenIds[ord._id] &&
              new Date(ord.createdAt).getTime() > Number(lastWatermarkMs || 0)
          );

        missed.forEach((ord) => handleIncomingOrder(ord));

        if (latest[0]?.createdAt) {
          setLastWatermark(new Date(latest[0].createdAt).getTime());
        }
      } catch {
        // ignore transient sync failure
      }
    };

    const connectSse = () => {
      if (disposed) return;
      try {
        eventSource = new EventSource(`${API_URL}/orders/admin/stream`, {
          withCredentials: true,
        });
      } catch {
        useLiveOrdersStore.getState().setConnected(false);
        return;
      }

      eventSource.addEventListener('connected', () => {
        if (!disposed) {
          useLiveOrdersStore.getState().setConnected(true);
        }
      });

      eventSource.onopen = () => {
        if (!disposed) {
          useLiveOrdersStore.getState().setConnected(true);
        }
      };

      eventSource.addEventListener('order:new', (event) => {
        try {
          const order = JSON.parse(event.data);
          handleIncomingOrder(order);
        } catch {
          // ignore malformed event payload
        }
      });

      eventSource.onerror = () => {
        if (disposed) return;
        useLiveOrdersStore.getState().setConnected(false);
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }

        const now = Date.now();
        if (now - lastRefreshTryRef.current > 15000) {
          lastRefreshTryRef.current = now;
          apiClient.post('/auth/refresh-token').catch(() => {});
        }

        reconnectTimer = setTimeout(connectSse, 4000);
      };
    };

    // Sync cross-tab highlight/read changes from other open admin tabs
    const onStorageSync = (e) => {
      if (e.key === LIVE_ORDERS_STORAGE_KEY) {
        useLiveOrdersStore.getState().syncFromStorage();
      }
    };
    window.addEventListener('storage', onStorageSync);

    connectSse();
    // Catch up on any orders placed while reloading/offline
    syncMissedOrders();

    // Safety fallback poll when SSE is disconnected and tab is visible
    const fallbackInterval = setInterval(() => {
      if (disposed || document.visibilityState !== 'visible') return;
      if (useLiveOrdersStore.getState().connected) return;
      syncMissedOrders();
    }, 15000);

    return () => {
      disposed = true;
      useLiveOrdersStore.getState().setConnected(false);
      window.removeEventListener('storage', onStorageSync);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(fallbackInterval);
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
    };
  }, [enabled, queryClient]);
}
