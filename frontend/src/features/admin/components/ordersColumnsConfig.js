const STORAGE_KEY = 'admin-orders-columns-v1';

export const DEFAULT_ORDER_COLUMNS = [
  { id: 'orderNumber', label: 'Order', sortKey: 'orderNumber', visible: true, align: 'left' },
  { id: 'createdAt', label: 'Date', sortKey: 'createdAt', visible: true, align: 'left' },
  { id: 'customer', label: 'Customer', sortKey: 'customer', visible: true, align: 'left' },
  { id: 'channel', label: 'Channel / Ad', sortKey: null, visible: true, align: 'left' },
  { id: 'courier', label: 'Courier', sortKey: 'courier', visible: true, align: 'left' },
  { id: 'payment', label: 'Payment', sortKey: 'paymentStatus', visible: true, align: 'left' },
  { id: 'orderStatus', label: 'Status', sortKey: 'orderStatus', visible: true, align: 'left' },
  { id: 'totalAmount', label: 'Total', sortKey: 'totalAmount', visible: true, align: 'right' },
  { id: 'phone', label: 'Phone', sortKey: 'phone', visible: false, align: 'left' },
  { id: 'city', label: 'City', sortKey: 'city', visible: false, align: 'left' },
  { id: 'items', label: 'Items', sortKey: 'subtotal', visible: false, align: 'left' },
  { id: 'settlement', label: 'Settlement', sortKey: 'settlement', visible: false, align: 'left' },
  { id: 'notes', label: 'Notes', sortKey: null, visible: false, align: 'left' },
];

export function loadSavedOrderColumns() {
  if (typeof window === 'undefined') return DEFAULT_ORDER_COLUMNS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_ORDER_COLUMNS;
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || saved.length === 0) return DEFAULT_ORDER_COLUMNS;

    const byId = new Map(DEFAULT_ORDER_COLUMNS.map((c) => [c.id, c]));
    const merged = [];
    const seen = new Set();

    saved.forEach((item) => {
      const def = byId.get(item?.id);
      if (def && !seen.has(def.id)) {
        seen.add(def.id);
        merged.push({ ...def, visible: Boolean(item.visible) });
      }
    });

    DEFAULT_ORDER_COLUMNS.forEach((def) => {
      if (!seen.has(def.id)) {
        merged.push(def);
      }
    });

    if (!merged.some((c) => c.visible)) {
      merged[0] = { ...merged[0], visible: true };
    }
    return merged;
  } catch {
    return DEFAULT_ORDER_COLUMNS;
  }
}

export function saveOrderColumns(columns) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(columns.map((c) => ({ id: c.id, visible: Boolean(c.visible) })))
    );
  } catch {
    // ignore quota errors
  }
}
