import { create } from 'zustand';
import {
  isOrderSoundEnabled,
  playNewOrderSound,
  setOrderSoundEnabled,
} from '../utils/orderSound';

export const useLiveOrdersStore = create((set, get) => ({
  connected: false,
  soundEnabled: isOrderSoundEnabled(),
  unreadOrders: [],
  highlightedIds: {},
  lastAlertAt: 0,
  seenIds: {},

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
    const { seenIds, unreadOrders, highlightedIds } = get();
    if (seenIds[order._id]) return false;

    const now = Date.now();
    set({
      seenIds: { ...seenIds, [order._id]: true },
      unreadOrders: [order, ...unreadOrders].slice(0, 25),
      highlightedIds: { ...highlightedIds, [order._id]: now + 12000 },
      lastAlertAt: now,
    });
    return true;
  },

  clearHighlight: (orderId) =>
    set((state) => {
      if (!state.highlightedIds[orderId]) return state;
      const next = { ...state.highlightedIds };
      delete next[orderId];
      return { highlightedIds: next };
    }),

  markOrderRead: (orderId) =>
    set((state) => ({
      unreadOrders: state.unreadOrders.filter((o) => o._id !== orderId),
    })),

  markAllRead: () => set({ unreadOrders: [] }),
}));
