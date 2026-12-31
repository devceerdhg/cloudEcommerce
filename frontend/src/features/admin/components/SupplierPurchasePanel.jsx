import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  PackagePlus,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomDatePicker, CustomSelect } from '../../../components/common/FormControls';
import { formatPrice } from '../../../utils/formatPrice';

export function SupplierPurchasePanel({ accounts = [] }) {
  const queryClient = useQueryClient();

  const [supModalOpen, setSupModalOpen] = useState(false);
  const [supForm, setSupForm] = useState({ name: '', companyName: '', phone: '', email: '', address: '' });
  const [savingSup, setSavingSup] = useState(false);

  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poForm, setPoForm] = useState(() => ({
    supplierId: '',
    date: new Date().toISOString().slice(0, 10),
    shippingOrOtherCost: 0,
    discount: 0,
    paidAmount: 0,
    accountId: '',
    paymentMethod: 'BANK',
    notes: '',
    items: [{ productId: '', titleSnapshot: '', quantity: 1, unitCost: 0 }],
  }));
  const [savingPo, setSavingPo] = useState(false);

  const [dueModalPo, setDueModalPo] = useState(null);
  const [dueForm, setDueForm] = useState({ amount: '', accountId: '', paymentMethod: 'BANK', notes: '' });
  const [payingDue, setPayingDue] = useState(false);

  const { data: supData } = useQuery({
    queryKey: ['purchases', 'suppliers'],
    queryFn: () => adminApi.getSuppliers(),
  });

  const { data: purchases = [], isLoading: loadingPurchases } = useQuery({
    queryKey: ['purchases', 'list'],
    queryFn: () => adminApi.getPurchases(),
  });

  const { data: productsData } = useQuery({
    queryKey: ['admin', 'products', 'purchase-picker'],
    queryFn: () => adminApi.getProducts({ limit: 200 }),
    enabled: poModalOpen,
  });

  const suppliers = supData?.suppliers || [];
  const totalPayable = supData?.totalPayable || 0;
  const products = productsData?.products || productsData || [];

  const { data: whData } = useQuery({
    queryKey: ['admin', 'warehouses'],
    queryFn: () => adminApi.getWarehouses(),
  });
  const warehouses = whData?.warehouses || [];

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['purchases'] });
    queryClient.invalidateQueries({ queryKey: ['finance'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'products'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'warehouses'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'warehouse-stock'] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'restock-suggestions'] });
  };

  const handleMarkOrdered = async (poId) => {
    try {
      await adminApi.markPurchaseOrdered(poId);
      toast.success('PO marked as Ordered — incoming stock updated!');
      invalidateAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update PO');
    }
  };

  const handleReceiveFull = async (po) => {
    try {
      const res = await adminApi.receivePurchaseGoods(po._id, {
        items: (po.items || []).map((it) => ({
          itemId: it._id,
          goodQty: Math.max(0, Number(it.quantity || 0) - Number(it.receivedQty || 0) - Number(it.damagedQty || 0)),
          damagedQty: 0,
        })),
      });
      toast.success(
        res.pendingAlertCount > 0
          ? `GRN received! ${res.pendingAlertCount} customer(s) waiting for Back-in-Stock alert.`
          : 'GRN received — stock & WAC cost updated!'
      );
      invalidateAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to receive goods');
    }
  };

  const handleCreateSupplier = async (e) => {
    e.preventDefault();
    if (!supForm.name.trim()) {
      toast.error('Supplier name is required');
      return;
    }
    setSavingSup(true);
    try {
      await adminApi.createSupplier(supForm);
      toast.success('Supplier added');
      setSupModalOpen(false);
      setSupForm({ name: '', companyName: '', phone: '', email: '', address: '' });
      invalidateAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add supplier');
    } finally {
      setSavingSup(false);
    }
  };

  const poSubtotal = poForm.items.reduce(
    (s, it) => s + Math.max(1, Number(it.quantity || 1)) * Math.max(0, Number(it.unitCost || 0)),
    0
  );
  const poTotal = Math.max(
    0,
    poSubtotal + Number(poForm.shippingOrOtherCost || 0) - Number(poForm.discount || 0)
  );

  const handleCreatePo = async (e) => {
    e.preventDefault();
    if (!poForm.supplierId) {
      toast.error('Select a supplier');
      return;
    }
    setSavingPo(true);
    try {
      await adminApi.createPurchase({
        ...poForm,
        shippingOrOtherCost: Number(poForm.shippingOrOtherCost || 0),
        discount: Number(poForm.discount || 0),
        paidAmount: Number(poForm.paidAmount || 0),
      });
      toast.success('Stock purchase recorded & inventory/costPrice updated!');
      setPoModalOpen(false);
      invalidateAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record purchase');
    } finally {
      setSavingPo(false);
    }
  };

  const handlePayDue = async (e) => {
    e.preventDefault();
    if (!dueModalPo || !(Number(dueForm.amount) > 0)) return;
    setPayingDue(true);
    try {
      await adminApi.payPurchaseDue(dueModalPo._id, {
        ...dueForm,
        amount: Number(dueForm.amount),
      });
      toast.success('Supplier due payment recorded in Cashbook!');
      setDueModalPo(null);
      invalidateAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to pay due');
    } finally {
      setPayingDue(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 px-5 py-3">
          <span className="text-xs font-medium text-amber-900">Total Supplier Payable (Due): </span>
          <span className="text-lg font-bold text-amber-700 tabular-nums">
            {formatPrice(totalPayable)}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSupModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Building2 className="h-3.5 w-3.5" /> Add Supplier
          </button>
          <button
            type="button"
            onClick={() => {
              setPoForm({
                supplierId: suppliers[0]?._id || '',
                date: new Date().toISOString().slice(0, 10),
                shippingOrOtherCost: 0,
                discount: 0,
                paidAmount: 0,
                accountId: accounts[0]?._id || '',
                paymentMethod: 'BANK',
                notes: '',
                items: [{ productId: '', titleSnapshot: '', quantity: 1, unitCost: 0 }],
              });
              setPoModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
          >
            <PackagePlus className="h-3.5 w-3.5" /> New Stock Purchase
          </button>
        </div>
      </div>

      {/* Suppliers Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {suppliers.map((s) => (
          <div key={s._id} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{s.name}</h3>
                {s.companyName && <p className="text-[11px] text-slate-500">{s.companyName}</p>}
                {s.phone && <p className="font-mono text-[11px] text-slate-400">{s.phone}</p>}
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  s.currentDue > 0 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                Due: {formatPrice(s.currentDue || 0)}
              </span>
            </div>
            <div className="mt-3 flex justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
              <span>Purchased: {formatPrice(s.totalPurchased || 0)}</span>
              <span>Paid: {formatPrice(s.totalPaid || 0)}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Purchase Orders Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-bold text-slate-900">Stock Purchase Invoices</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">PO # / Date</th>
                <th className="px-5 py-3">Supplier</th>
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3">Paid / Due</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loadingPurchases ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-400">
                    Loading purchases...
                  </td>
                </tr>
              ) : purchases.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    No stock purchases recorded yet.
                  </td>
                </tr>
              ) : (
                purchases.map((po) => (
                  <tr key={po._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-mono font-bold text-slate-900">{po.purchaseNumber}</p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(po.date).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {po.supplierId?.name || 'Supplier'}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {po.items?.map((i) => `${i.titleSnapshot} x${i.quantity}`).join(', ')}
                    </td>
                    <td className="px-5 py-3 font-bold text-slate-900 tabular-nums">
                      {formatPrice(po.totalAmount)}
                    </td>
                    <td className="px-5 py-3 tabular-nums">
                      <span className="text-emerald-700">{formatPrice(po.paidAmount)}</span>
                      {po.dueAmount > 0 && (
                        <span className="block text-[10px] font-bold text-rose-600">
                          Due: {formatPrice(po.dueAmount)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`mr-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          po.status === 'RECEIVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : po.status === 'ORDERED'
                              ? 'bg-sky-50 text-sky-700'
                              : po.status === 'PARTIALLY_RECEIVED'
                                ? 'bg-amber-50 text-amber-800'
                                : po.status === 'CANCELLED'
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {po.status || 'RECEIVED'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          po.paymentStatus === 'PAID'
                            ? 'bg-emerald-50 text-emerald-700'
                            : po.paymentStatus === 'PARTIAL'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {po.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {po.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => handleMarkOrdered(po._id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-sky-700"
                          >
                            Mark Ordered
                          </button>
                        )}
                        {['ORDERED', 'PARTIALLY_RECEIVED'].includes(po.status) && (
                          <button
                            type="button"
                            onClick={() => handleReceiveFull(po)}
                            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-indigo-700"
                          >
                            Receive GRN
                          </button>
                        )}
                        {po.dueAmount > 0 && po.status !== 'DRAFT' && po.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => {
                              setDueModalPo(po);
                              setDueForm({
                                amount: String(po.dueAmount),
                                accountId: accounts[0]?._id || '',
                                paymentMethod: 'BANK',
                                notes: '',
                              });
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <Wallet className="h-3 w-3" /> Pay Due
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: ADD SUPPLIER */}
      {supModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSupModalOpen(false)} />
          <form onSubmit={handleCreateSupplier} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">New Supplier</h3>
              <button type="button" onClick={() => setSupModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Supplier Name *</label>
                <input
                  required
                  value={supForm.name}
                  onChange={(e) => setSupForm((p) => ({ ...p, name: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Company</label>
                  <input
                    value={supForm.companyName}
                    onChange={(e) => setSupForm((p) => ({ ...p, companyName: e.target.value }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Phone</label>
                  <input
                    value={supForm.phone}
                    onChange={(e) => setSupForm((p) => ({ ...p, phone: e.target.value }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Address</label>
                <input
                  value={supForm.address}
                  onChange={(e) => setSupForm((p) => ({ ...p, address: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setSupModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingSup} className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white">
                {savingSup ? 'Saving...' : 'Save Supplier'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NEW STOCK PURCHASE */}
      {poModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setPoModalOpen(false)} />
          <form onSubmit={handleCreatePo} className="relative flex max-h-[calc(100dvh-1.5rem)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">Record Stock Purchase Invoice</h3>
              <button type="button" onClick={() => setPoModalOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Supplier *</label>
                  <CustomSelect
                    value={poForm.supplierId}
                    onChange={(v) => setPoForm((p) => ({ ...p, supplierId: v }))}
                    options={suppliers.map((s) => ({ value: s._id, label: s.name }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Purchase Date</label>
                  <CustomDatePicker
                    value={poForm.date}
                    onChange={(v) => setPoForm((p) => ({ ...p, date: v }))}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Target Warehouse</label>
                  <CustomSelect
                    value={poForm.warehouseId || ''}
                    onChange={(v) => setPoForm((p) => ({ ...p, warehouseId: v }))}
                    options={[
                      { value: '', label: 'Default Warehouse' },
                      ...warehouses.map((w) => ({ value: w._id, label: `${w.name} (${w.code})` })),
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">PO Status &amp; Cost Method</label>
                  <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
                    <CustomSelect
                      value={poForm.status || 'RECEIVED'}
                      onChange={(v) => setPoForm((p) => ({ ...p, status: v }))}
                      options={[
                        { value: 'RECEIVED', label: 'Receive Now' },
                        { value: 'ORDERED', label: 'Ordered (Incoming)' },
                        { value: 'DRAFT', label: 'Save Draft' },
                      ]}
                    />
                    <CustomSelect
                      value={poForm.costMethod || 'WAC'}
                      onChange={(v) => setPoForm((p) => ({ ...p, costMethod: v }))}
                      options={[
                        { value: 'WAC', label: 'WAC Avg Cost' },
                        { value: 'REPLACE_LATEST', label: 'Latest Cost' },
                      ]}
                    />
                  </div>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-2 rounded-2xl border border-slate-200 p-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Purchased Products</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPoForm((p) => ({
                        ...p,
                        items: [...p.items, { productId: '', titleSnapshot: '', quantity: 1, unitCost: 0 }],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                  >
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>

                {poForm.items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2 sm:grid-cols-12">
                    <div className="col-span-2 sm:col-span-6">
                      <CustomSelect
                        value={it.productId}
                        onChange={(pid) => {
                          const prod = products.find((x) => x._id === pid);
                          setPoForm((p) => ({
                            ...p,
                            items: p.items.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    productId: pid,
                                    titleSnapshot: prod?.title || row.titleSnapshot,
                                    unitCost: prod?.costPrice || row.unitCost,
                                  }
                                : row
                            ),
                          }));
                        }}
                        options={[
                          { value: '', label: 'Select Product...' },
                          ...products.map((pr) => ({ value: pr._id, label: pr.title })),
                        ]}
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                      <label className="mb-1 block text-[10px] font-semibold text-slate-500 sm:hidden">Qty</label>
                      <input
                        type="number"
                        min="1"
                        placeholder="Qty"
                        value={it.quantity}
                        onChange={(e) =>
                          setPoForm((p) => ({
                            ...p,
                            items: p.items.map((row, i) =>
                              i === idx ? { ...row, quantity: Number(e.target.value) } : row
                            ),
                          }))
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 font-mono"
                      />
                    </div>
                    <div className="col-span-1 sm:col-span-3">
                      <label className="mb-1 block text-[10px] font-semibold text-slate-500 sm:hidden">Unit Cost</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Unit Cost"
                        value={it.unitCost}
                        onChange={(e) =>
                          setPoForm((p) => ({
                            ...p,
                            items: p.items.map((row, i) =>
                              i === idx ? { ...row, unitCost: Number(e.target.value) } : row
                            ),
                          }))
                        }
                        className="min-h-[38px] w-full rounded-xl border border-slate-200 px-2.5 font-mono"
                      />
                    </div>
                    <div className="col-span-2 flex items-center justify-end sm:col-span-1">
                      {poForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setPoForm((p) => ({
                              ...p,
                              items: p.items.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Paid Now (BDT)</label>
                  <input
                    type="number"
                    min="0"
                    value={poForm.paidAmount}
                    onChange={(e) => setPoForm((p) => ({ ...p, paidAmount: Number(e.target.value) }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Pay From Account</label>
                  <CustomSelect
                    value={poForm.accountId}
                    onChange={(v) => setPoForm((p) => ({ ...p, accountId: v }))}
                    options={accounts.map((a) => ({ value: a._id, label: a.name }))}
                  />
                </div>
                <div className="flex flex-col justify-end rounded-xl bg-slate-50 px-3 py-2">
                  <span className="text-[10px] text-slate-500">Total Payable:</span>
                  <span className="text-sm font-bold text-slate-900">{formatPrice(poTotal)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
              <button type="button" onClick={() => setPoModalOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingPo} className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600">
                {savingPo ? 'Saving...' : 'Save Purchase & Update Stock'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PAY DUE */}
      {dueModalPo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setDueModalPo(null)} />
          <form onSubmit={handlePayDue} className="relative max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Pay Supplier Due · {dueModalPo.purchaseNumber}
              </h3>
              <button type="button" onClick={() => setDueModalPo(null)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Amount (Max {formatPrice(dueModalPo.dueAmount)})
                </label>
                <input
                  type="number"
                  min="1"
                  max={dueModalPo.dueAmount}
                  value={dueForm.amount}
                  onChange={(e) => setDueForm((p) => ({ ...p, amount: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Account</label>
                <CustomSelect
                  value={dueForm.accountId}
                  onChange={(v) => setDueForm((p) => ({ ...p, accountId: v }))}
                  options={accounts.map((a) => ({ value: a._id, label: a.name }))}
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setDueModalPo(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={payingDue} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
                {payingDue ? 'Paying...' : 'Confirm Payment'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
