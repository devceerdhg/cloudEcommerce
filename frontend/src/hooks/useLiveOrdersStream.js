import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { adminApi } from '../api/admin.api';
import { apiClient } from '../api/axios';
import { useLiveOrdersStore } from '../store/liveOrdersStore';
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
  const sessionStartRef = useRef(0);
  const baselineIdsRef = useRef(null);
  const lastRefreshTryRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      useLiveOrdersStore.getState().setConnected(false);
      return undefined;
    }

    sessionStartRef.current = Date.now();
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

      setTimeout(() => {
        if (!disposed) {
          useLiveOrdersStore.getState().clearHighlight(order._id);
        }
      }, 12000);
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

    connectSse();

    // Safety fallback poll when SSE is disconnected and tab is visible
    const fallbackInterval = setInterval(async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      if (useLiveOrdersStore.getState().connected && baselineIdsRef.current !== null) return;

      try {
        const res = await adminApi.getOrders({
          page: 1,
          limit: 5,
          sortBy: 'createdAt',
          sortDir: 'desc',
        });
        const latest = res?.orders || [];
        if (baselineIdsRef.current === null) {
          baselineIdsRef.current = new Set(latest.map((o) => o._id));
          return;
        }
        latest.forEach((ord) => {
          if (
            !baselineIdsRef.current.has(ord._id) &&
            new Date(ord.createdAt).getTime() >= sessionStartRef.current - 5000
          ) {
            baselineIdsRef.current.add(ord._id);
            handleIncomingOrder(ord);
          }
        });
      } catch {
        // ignore transient polling failure
      }
    }, 15000);

    return () => {
      disposed = true;
      useLiveOrdersStore.getState().setConnected(false);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      clearInterval(fallbackInterval);
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
    };
  }, [enabled, queryClient]);
}
