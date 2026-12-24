import { create } from 'zustand';
import { adminApi } from '../api/admin.api';
import {
  isOrderSoundEnabled,
  playNewOrderSound,
  setOrderSoundEnabled,
} from '../utils/orderSound';

export const LIVE_ORDERS_STORAGE_KEY = 'admin-live-orders-v1';

function toCompactUnreadOrder(order) {
  return {
    _id: order._id,
    orderNumber: order.orderNumber,
    totalAmount: Number(order.totalAmount || 0),
    orderStatus: order.orderStatus || 'PENDING',
    paymentStatus: order.paymentStatus || 'PENDING',
    paymentMethod: order.paymentMethod || 'COD',
    createdAt: order.createdAt || new Date().toISOString(),
    itemsCount: Number(order.itemsCount ?? order.items?.length ?? 1),
    shippingAddress: {
      fullName: order.shippingAddress?.fullName || '',
      city: order.shippingAddress?.city || '',
      phone: order.shippingAddress?.phone || '',
    },
  };
}

function capObjectKeys(obj, maxKeys) {
  if (!obj || typeof obj !== 'object') return {};
  const keys = Object.keys(obj);
  if (keys.length <= maxKeys) return obj;
  const trimmed = {};
  keys.slice(keys.length - maxKeys).forEach((k) => {
    trimmed[k] = obj[k];
  });
  return trimmed;
}

function loadPersistedState() {
  const now = Date.now();
  const fallback = {
    unreadOrders: [],
    highlightedIds: {},
    seenIds: {},
    lastAlertAt: 0,
    lastWatermarkMs: now,
  };
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = localStorage.getItem(LIVE_ORDERS_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LIVE_ORDERS_STORAGE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    return {
      unreadOrders: Array.isArray(parsed.unreadOrders) ? parsed.unreadOrders.slice(0, 30) : [],
      highlightedIds:
        parsed.highlightedIds && typeof parsed.highlightedIds === 'object'
          ? parsed.highlightedIds
          : {},
      seenIds: parsed.seenIds && typeof parsed.seenIds === 'object' ? parsed.seenIds : {},
      lastAlertAt: Number(parsed.lastAlertAt || 0),
      lastWatermarkMs: Number(parsed.lastWatermarkMs || now),
    };
  } catch {
    return fallback;
  }
}

function persistState(state) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      LIVE_ORDERS_STORAGE_KEY,
      JSON.stringify({
        unreadOrders: (state.unreadOrders || []).slice(0, 30),
        highlightedIds: capObjectKeys(state.highlightedIds, 60),
        seenIds: capObjectKeys(state.seenIds, 200),
        lastAlertAt: Number(state.lastAlertAt || 0),
        lastWatermarkMs: Number(state.lastWatermarkMs || Date.now()),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

const initialPersisted = loadPersistedState();

export const useLiveOrdersStore = create((set, get) => ({
  connected: false,
  soundEnabled: isOrderSoundEnabled(),
  unreadOrders: initialPersisted.unreadOrders,
  highlightedIds: initialPersisted.highlightedIds,
  seenIds: initialPersisted.seenIds,
  lastAlertAt: initialPersisted.lastAlertAt,
  lastWatermarkMs: initialPersisted.lastWatermarkMs,

  setConnected: (connected) => set({ connected }),

  toggleSound: () => {
    const next = !get().soundEnabled;
    setOrderSoundEnabled(next);
    set({ soundEnabled: next });
    if (next) {
      playNewOrderSound();
    }
  },

  pushLiveOrder: (order) => {
    if (!order?._id) return false;
    const state = get();
    if (state.seenIds[order._id]) return false;

    const now = Date.now();
    const orderTimeMs = order.createdAt ? new Date(order.createdAt).getTime() : now;
    const nextState = {
      seenIds: capObjectKeys({ ...state.seenIds, [order._id]: true }, 200),
      unreadOrders: [toCompactUnreadOrder(order), ...state.unreadOrders].slice(0, 30),
      highlightedIds: capObjectKeys({ ...state.highlightedIds, [order._id]: true }, 60),
      lastAlertAt: now,
      lastWatermarkMs: Math.max(state.lastWatermarkMs || 0, Number.isFinite(orderTimeMs) ? orderTimeMs : now),
    };
    set(nextState);
    persistState(nextState);
    return true;
  },

  hydrateUnread: (orders = []) => {
    const list = Array.isArray(orders) ? orders.slice(0, 30) : [];
    const nextHighlights = {};
    const nextSeen = { ...get().seenIds };
    let maxMs = get().lastWatermarkMs || 0;
    list.forEach((o) => {
      if (!o?._id) return;
      const id = String(o._id);
      nextHighlights[id] = true;
      nextSeen[id] = true;
      const t = o.createdAt ? new Date(o.createdAt).getTime() : 0;
      if (Number.isFinite(t) && t > maxMs) maxMs = t;
    });
    const nextState = {
      ...get(),
      unreadOrders: list.map(toCompactUnreadOrder),
      highlightedIds: nextHighlights,
      seenIds: capObjectKeys(nextSeen, 200),
      lastWatermarkMs: maxMs,
    };
    set({
      unreadOrders: nextState.unreadOrders,
      highlightedIds: nextState.highlightedIds,
      seenIds: nextState.seenIds,
      lastWatermarkMs: nextState.lastWatermarkMs,
    });
    persistState(nextState);
  },

  applyRemoteRead: (orderId) => {
    const id = String(orderId || '');
    if (!id) return;
    const state = get();
    const hasHighlight = Boolean(state.highlightedIds[id]);
    const hasUnread = state.unreadOrders.some((o) => String(o._id) === id);
    if (!hasHighlight && !hasUnread) return;
    const nextHighlights = { ...state.highlightedIds };
    delete nextHighlights[id];
    const nextUnread = hasUnread
      ? state.unreadOrders.filter((o) => String(o._id) !== id)
      : state.unreadOrders;
    const nextSeen = capObjectKeys({ ...state.seenIds, [id]: true }, 200);
    const nextState = {
      ...state,
      highlightedIds: nextHighlights,
      unreadOrders: nextUnread,
      seenIds: nextSeen,
    };
    set({
      highlightedIds: nextHighlights,
      unreadOrders: nextUnread,
      seenIds: nextSeen,
    });
    persistState(nextState);
  },

  applyRemoteReadAll: () => {
    const state = get();
    if (!state.unreadOrders.length && !Object.keys(state.highlightedIds).length) return;
    const nextState = { ...state, unreadOrders: [], highlightedIds: {} };
    set({ unreadOrders: [], highlightedIds: {} });
    persistState(nextState);
  },

  clearHighlight: (orderId) => {
    const id = String(orderId || '');
    if (!id) return;
    get().applyRemoteRead(id);
    adminApi.markOrderRead(id).catch(() => {});
  },

  markOrderRead: (orderId) => {
    const id = String(orderId || '');
    if (!id) return;
    get().applyRemoteRead(id);
    adminApi.markOrderRead(id).catch(() => {});
  },

  markAllRead: () => {
    get().applyRemoteReadAll();
    adminApi.markAllOrdersRead().catch(() => {});
  },

  setLastWatermark: (ms) => {
    const state = get();
    const nextMs = Math.max(state.lastWatermarkMs || 0, Number(ms || 0));
    if (nextMs === state.lastWatermarkMs) return;
    const nextState = { ...state, lastWatermarkMs: nextMs };
    set({ lastWatermarkMs: nextMs });
    persistState(nextState);
  },

  syncFromStorage: () => {
    const fresh = loadPersistedState();
    set({
      unreadOrders: fresh.unreadOrders,
      highlightedIds: fresh.highlightedIds,
      seenIds: fresh.seenIds,
      lastAlertAt: fresh.lastAlertAt,
      lastWatermarkMs: fresh.lastWatermarkMs,
    });
  },
}));
