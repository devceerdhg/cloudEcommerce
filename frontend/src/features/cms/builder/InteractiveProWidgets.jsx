import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronRight,
  ListTree,
  MessageCircle,
  PanelRightOpen,
  ShoppingBag,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

// 1. Before / After Image Comparison
export function BeforeAfterWidget({ content = {} }) {
  const [pos, setPos] = useState(50);
  const before = content.beforeImage || 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1000&q=80';
  const after = content.afterImage || 'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=1000&q=80';

  return (
    <div className="space-y-2">
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#EAE2E4] bg-[#FAF7F5] select-none">
        <img src={after} alt="After" className="h-full w-full object-cover" />
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img src={before} alt="Before" className="h-full w-full object-cover" />
        </div>
        <div
          className="absolute inset-y-0 w-0.5 bg-white shadow"
          style={{ left: `${pos}%` }}
        />
        <span className="absolute top-3 left-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-bold text-white">
          Before
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[10px] font-bold text-white">
          After
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="w-full accent-[#B76E79]"
      />
    </div>
  );
}

// 2. Hotspot Image (Shop the Look)
export function HotspotImageWidget({ content = {} }) {
  const [active, setActive] = useState(0);
  const src = content.image || 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1200&q=80';
  const pins = Array.isArray(content.pins) && content.pins.length
    ? content.pins
    : [
        { x: 35, y: 42, title: 'Rose Gold Pin', price: '৳490', url: '/shop' },
        { x: 64, y: 60, title: 'Pearl Earrings', price: '৳890', url: '/shop' },
      ];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#EAE2E4]">
      <img src={src} alt="Shop the Look" className="aspect-[16/10] w-full object-cover" />
      {pins.map((pin, idx) => (
        <div
          key={idx}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
        >
          <button
            type="button"
            onClick={() => setActive(idx)}
            className="flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#B76E79] text-white shadow-lg transition hover:scale-110"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
          </button>
          {active === idx && (
            <div className="mt-2 w-40 -translate-x-1/2 rounded-xl border border-[#EAE2E4] bg-white p-2.5 text-center shadow-xl">
              <p className="text-[11px] font-bold text-[#1F171A]">{pin.title}</p>
              <p className="text-xs font-semibold text-[#B76E79]">{pin.price}</p>
              <Link
                to={pin.url || '/shop'}
                className="mt-1.5 inline-block text-[10px] font-bold underline"
              >
                View Item
              </Link>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// 3. Comparison Table
export function ComparisonTableWidget({ content = {} }) {
  const rows = Array.isArray(content.rows) && content.rows.length
    ? content.rows
    : [
        { feature: 'Delivery Inside Dhaka', a: '24 Hours', b: '48 Hours' },
        { feature: 'Gift Packaging', a: 'Included', b: 'Optional' },
        { feature: 'Return Window', a: '7 Days', b: '3 Days' },
      ];

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#EAE2E4] bg-white">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-[#EAE2E4] bg-[#FAF7F5] font-bold text-[#1F171A]">
          <tr>
            <th className="px-4 py-3">Feature</th>
            <th className="px-4 py-3">{content.colA || 'Premium Pack'}</th>
            <th className="px-4 py-3">{content.colB || 'Standard Pack'}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#EAE2E4]">
          {rows.map((r, i) => (
            <tr key={i}>
              <td className="px-4 py-3 font-semibold text-[#1F171A]">{r.feature}</td>
              <td className="px-4 py-3 text-[#4A3F43]">
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5 text-[#B76E79]" /> {r.a}
                </span>
              </td>
              <td className="px-4 py-3 text-[#6B5E62]">{r.b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// 4. Off-Canvas Drawer Trigger
export function OffCanvasWidget({ content = {} }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-[#EAE2E4] bg-white px-5 py-2.5 text-xs font-semibold text-[#1F171A] hover:border-[#B76E79]"
      >
        <PanelRightOpen className="h-4 w-4 text-[#B76E79]" />
        {content.buttonLabel || 'Open Quick Panel'}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative flex h-full w-full max-w-sm flex-col bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EAE2E4] pb-3">
              <h4 className="text-sm font-bold text-[#1F171A]">
                {content.title || 'Quick Info Drawer'}
              </h4>
              <button type="button" onClick={() => setOpen(false)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 text-xs leading-relaxed text-[#4A3F43]">
              {content.body || 'Use this slide-over drawer for size guides, shipping info, or promo offers.'}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// 5. WhatsApp Direct Chat Button
export function WhatsAppChatWidget({ content = {} }) {
  const phone = String(content.phone || '8801700000000').replace(/[^0-9]/g, '');
  const text = encodeURIComponent(content.message || 'Hello! I want to inquire about a product.');
  return (
    <a
      href={`https://wa.me/${phone}?text=${text}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-full bg-emerald-600 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
    >
      <MessageCircle className="h-4 w-4" />
      {content.label || 'Chat on WhatsApp'}
    </a>
  );
}

// 6. Image Gallery + Lightbox
export function ImageGalleryWidget({ content = {} }) {
  const [zoomUrl, setZoomUrl] = useState(null);
  const images = Array.isArray(content.images) && content.images.length
    ? content.images
    : [
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=600&q=80',
        'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&q=80',
        'https://images.unsplash.com/photo-1573408301185-9146fe634ad0?w=600&q=80',
        'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?w=600&q=80',
      ];
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {images.map((url, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setZoomUrl(url)}
            className="overflow-hidden rounded-2xl border border-[#EAE2E4]"
          >
            <img
              src={url}
              alt=""
              className="aspect-square w-full object-cover transition hover:scale-105"
            />
          </button>
        ))}
      </div>
      {zoomUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setZoomUrl(null)}
        >
          <img src={zoomUrl} alt="" className="max-h-[90vh] max-w-full rounded-2xl object-contain" />
        </div>
      )}
    </>
  );
}

// 7. Breadcrumb Widget
export function BreadcrumbWidget({ content = {} }) {
  const items = Array.isArray(content.items) && content.items.length
    ? content.items
    : [
        { label: 'Home', url: '/' },
        { label: 'Shop', url: '/shop' },
        { label: 'Collection', url: '' },
      ];
  return (
    <nav className="flex flex-wrap items-center gap-1 text-xs text-[#6B5E62]">
      {items.map((it, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3 opacity-60" />}
          {it.url ? (
            <Link to={it.url} className="hover:text-[#B76E79]">
              {it.label}
            </Link>
          ) : (
            <span className="font-semibold text-[#1F171A]">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

// 8. Sticky Sidebar Widget
export function SidebarWidget({ content = {} }) {
  const links = Array.isArray(content.links) && content.links.length
    ? content.links
    : [
        { label: 'All Products', url: '/shop' },
        { label: 'Active Campaigns', url: '/campaigns' },
        { label: 'Shipping Policy', url: '/page/shipping-policy' },
        { label: 'Return Policy', url: '/page/returns' },
      ];
  return (
    <aside className="sticky top-20 rounded-2xl border border-[#EAE2E4] bg-white p-4">
      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#B76E79]">
        {content.title || 'Quick Navigation'}
      </h4>
      <ul className="space-y-1.5 text-xs">
        {links.map((l, i) => (
          <li key={i}>
            <Link
              to={l.url || '/'}
              className="block rounded-lg px-2.5 py-1.5 font-medium text-[#1F171A] hover:bg-[#FAF7F5]"
            >
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

// 9. Table of Contents Widget
export function TocWidget({ content = {} }) {
  const items = Array.isArray(content.items) && content.items.length
    ? content.items
    : ['1. Overview', '2. Key Features', '3. Delivery & Returns', '4. FAQ'];
  return (
    <div className="rounded-2xl border border-[#EAE2E4] bg-[#FAF7F5] p-4">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#1F171A]">
        <ListTree className="h-3.5 w-3.5 text-[#B76E79]" />
        <span>{content.title || 'Table of Contents'}</span>
      </div>
      <ul className="space-y-1 text-xs text-[#4A3F43]">
        {items.map((it, i) => (
          <li key={i} className="truncate">
            • {it}
          </li>
        ))}
      </ul>
    </div>
  );
}

// 10. Quick Order (1-Page Cash on Delivery Box)
export function QuickOrderWidget({ content = {}, pageId, pageSlug, isEditing = false }) {
  const [form, setForm] = useState({ name: '', phone: '', address: '', note: '' });
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isEditing) {
      toast('Quick order submit disabled in editor preview');
      return;
    }
    setBusy(true);
    try {
      await adminApi.submitPublicCmsForm({
        pageId,
        pageSlug,
        formId: 'quick-order',
        formName: content.title || 'Quick Order Request',
        fields: form,
      });
      setForm({ name: '', phone: '', address: '', note: '' });
      toast.success('Order request received! We will call to confirm.');
    } catch {
      toast.error('Could not submit order request');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-3xl border border-[#B76E79]/40 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="border-b border-[#EAE2E4] pb-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-[#B76E79]">
          Cash on Delivery
        </p>
        <h3 className="font-serif text-xl font-bold text-[#1F171A]">
          {content.title || 'Quick Order Now'}
        </h3>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        <input
          required
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Your Full Name *"
          className="min-h-[40px] rounded-xl border border-[#EAE2E4] px-3 text-xs outline-none focus:border-[#B76E79]"
        />
        <input
          required
          value={form.phone}
          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
          placeholder="Mobile Number (01XXXXXXXXX) *"
          className="min-h-[40px] rounded-xl border border-[#EAE2E4] px-3 text-xs outline-none focus:border-[#B76E79]"
        />
      </div>
      <textarea
        required
        rows={2}
        value={form.address}
        onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
        placeholder="Full Delivery Address *"
        className="w-full rounded-xl border border-[#EAE2E4] p-3 text-xs outline-none focus:border-[#B76E79]"
      />
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-full bg-[#1F171A] py-3 text-xs font-bold text-white hover:bg-[#B76E79] disabled:opacity-60"
      >
        {busy ? 'Submitting...' : content.buttonLabel || 'Confirm Cash on Delivery Order'}
      </button>
    </form>
  );
}

// 11. Sticky Mobile Action Bar
export function StickyMobileBarWidget({ content = {}, isEditing = false }) {
  return (
    <div
      className={`flex items-center justify-between gap-3 rounded-2xl border border-[#EAE2E4] bg-[#1F171A] px-4 py-3 text-white shadow-lg ${
        isEditing ? '' : 'sticky bottom-3 z-30'
      }`}
    >
      <div>
        <p className="text-[10px] uppercase tracking-wider text-[#D4A5A5]">
          {content.label || 'Special Offer'}
        </p>
        <p className="text-base font-bold">{content.price || '৳1,290'}</p>
      </div>
      <Link
        to={isEditing ? '#' : content.url || '/shop'}
        className="rounded-full bg-[#B76E79] px-5 py-2 text-xs font-bold text-white hover:opacity-90"
      >
        {content.buttonLabel || 'Order Now'}
      </Link>
    </div>
  );
}
