import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Download, X, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { DEFAULT_PRODUCT_IMAGE } from '../../utils/defaultImages';

const STATUS_TABS = ['', 'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];
const ALLOWED_STATUSES = ['PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [updating, setUpdating] = useState(false);
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStatus, setBulkStatus] = useState('PROCESSING');
  const [bulkApplying, setBulkApplying] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'orders', statusFilter, search, page],
    queryFn: () => adminApi.getOrders({ status: statusFilter, q: search, page, limit: 15 }),
  });

  const orders = data?.orders || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  const openInspector = (order) => {
    setSelectedOrder(order);
    setNextStatus(order.orderStatus);
    setStatusNote('');
  };

  const toggleSelectOrder = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o._id));
    }
  };

  const handleBulkApply = async () => {
    if (selectedIds.length === 0) return;
    setBulkApplying(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          adminApi.updateOrderStatus(id, {
            orderStatus: bulkStatus,
            note: `Bulk updated to ${bulkStatus}`,
          })
        )
      );
      toast.success(`Updated ${selectedIds.length} order(s) to ${bulkStatus}`);
      setSelectedIds([]);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Some orders could not be updated');
    } finally {
      setBulkApplying(false);
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setUpdating(true);
    try {
      const res = await adminApi.updateOrderStatus(selectedOrder._id, {
        orderStatus: nextStatus,
        note: statusNote,
      });
      setSelectedOrder({ ...selectedOrder, ...res.order });
      toast.success(`Order updated to ${nextStatus}`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'analytics'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update status');
    } finally {
      setUpdating(false);
    }
  };

  const handleExportCsv = () => {
    if (orders.length === 0) return;
    const headers = ['OrderNumber', 'Customer', 'Phone', 'City', 'PaymentMethod', 'PaymentStatus', 'OrderStatus', 'TotalAmount', 'Date'];
    const rows = orders.map((o) => [
      o.orderNumber,
      `"${o.shippingAddress?.fullName || ''}"`,
      `"${o.shippingAddress?.phone || ''}"`,
      `"${o.shippingAddress?.city || ''}"`,
      o.paymentMethod,
      o.paymentStatus,
      o.orderStatus,
      o.totalAmount,
      new Date(o.createdAt).toISOString(),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Orders</h1>
          <p className="text-xs text-slate-500">
            {pagination.total} total orders · Click any row to inspect &amp; update fulfillment
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={orders.length === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab || 'ALL'}
              type="button"
              onClick={() => {
                setStatusFilter(tab);
                setPage(1);
              }}
              className={`shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                statusFilter === tab
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab || 'All'}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search MR-2026-..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 outline-none focus:border-slate-400 focus:bg-white"
          />
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-2.5 text-xs">
          <span className="font-semibold text-indigo-900">
            {selectedIds.length} order(s) selected
          </span>
          <div className="flex items-center gap-2">
            <select
              value={bulkStatus}
              onChange={(e) => setBulkStatus(e.target.value)}
              className="rounded-lg border border-indigo-200 bg-white px-2.5 py-1.5 font-medium text-slate-800 outline-none"
            >
              {ALLOWED_STATUSES.map((st) => (
                <option key={st} value={st}>
                  Mark {st}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={bulkApplying}
              onClick={handleBulkApply}
              className="rounded-lg bg-indigo-600 px-3.5 py-1.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {bulkApplying ? 'Applying...' : 'Apply Bulk Action'}
            </button>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={orders.length > 0 && selectedIds.length === orders.length}
                    onChange={toggleSelectAll}
                    className="rounded border-slate-300"
                  />
                </th>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Fulfillment</th>
                <th className="px-5 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No matching orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr
                    key={order._id}
                    onClick={() => openInspector(order)}
                    className="cursor-pointer transition hover:bg-slate-50"
                  >
                    <td
                      className="px-4 py-3.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(order._id)}
                        onChange={() => toggleSelectOrder(order._id)}
                        className="rounded border-slate-300"
                      />
                    </td>
                    <td className="px-5 py-3.5 font-mono font-semibold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{order.shippingAddress?.fullName}</p>
                      <p className="text-[11px] text-slate-400">{order.shippingAddress?.phone}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="mr-1.5 text-slate-600">{order.paymentMethod}</span>
                      <StatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={order.orderStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-slate-900 tabular-nums">
                      {formatPrice(order.totalAmount)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-slate-500">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Slide-Over Order Inspector Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="animate-backdrop-in fixed inset-0 bg-slate-900/40" onClick={() => setSelectedOrder(null)} />
          <aside className="animate-drawer-right relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <p className="font-mono text-sm font-semibold text-slate-900">
                  {selectedOrder.orderNumber}
                </p>
                <p className="text-xs text-slate-500">
                  {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  title="Print Invoice"
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                  <Printer className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6 text-xs">
              {/* Update Fulfillment */}
              <form
                onSubmit={handleStatusUpdate}
                className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-900">Update Fulfillment Status</span>
                  <StatusBadge status={selectedOrder.orderStatus} />
                </div>
                <select
                  value={nextStatus}
                  disabled={selectedOrder.orderStatus === 'CANCELLED'}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none"
                >
                  {ALLOWED_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional tracking note (e.g. Handed over to courier)"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none"
                />
                <button
                  type="submit"
                  disabled={updating || selectedOrder.orderStatus === 'CANCELLED'}
                  className="w-full rounded-lg bg-slate-900 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:opacity-40"
                >
                  {updating ? 'Saving...' : 'Update Order Status'}
                </button>
              </form>

              {/* Shipping Info */}
              <div className="space-y-1 rounded-xl border border-slate-200 p-4">
                <p className="font-semibold text-slate-900">Shipping Destination</p>
                <p className="text-slate-700">{selectedOrder.shippingAddress?.fullName}</p>
                <p className="text-slate-500">{selectedOrder.shippingAddress?.phone}</p>
                <p className="text-slate-500">
                  {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city}
                </p>
                {selectedOrder.notes && (
                  <p className="mt-2 rounded bg-amber-50 p-2 text-amber-800">
                    Note: {selectedOrder.notes}
                  </p>
                )}
              </div>

              {/* Items */}
              <div className="space-y-3">
                <p className="font-semibold text-slate-900">Line Items</p>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3">
                      <img
                        src={item.imageSnapshot || DEFAULT_PRODUCT_IMAGE}
                        alt=""
                        className="h-11 w-11 rounded-md border border-slate-200 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-900">{item.titleSnapshot}</p>
                        <p className="text-slate-500">
                          {item.quantity} × {formatPrice(item.unitPrice)}
                          {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-1.5 rounded-xl border border-slate-200 p-4">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatPrice(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount ({selectedOrder.couponCode})</span>
                    <span className="tabular-nums">-{formatPrice(selectedOrder.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Shipping ({selectedOrder.deliveryMethod})</span>
                  <span className="tabular-nums">{formatPrice(selectedOrder.shippingFee)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-semibold text-slate-900">
                  <span>Total ({selectedOrder.paymentMethod})</span>
                  <span className="tabular-nums">{formatPrice(selectedOrder.totalAmount)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
