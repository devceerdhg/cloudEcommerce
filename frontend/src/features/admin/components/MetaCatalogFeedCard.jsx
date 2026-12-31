import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Copy, Check, ExternalLink, RefreshCw, Rss } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../api/axios';

export function MetaCatalogFeedCard() {
  const [copiedKey, setCopiedKey] = useState('');

  const { data, isFetching, refetch } = useQuery({
    queryKey: ['admin', 'meta-catalog-summary'],
    queryFn: async () => {
      const { data: res } = await apiClient.get('/catalog/summary');
      return res.data;
    },
  });

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const xmlUrl = data?.xmlUrl || `${origin}/api/v1/catalog/meta.xml`;
  const inStockXmlUrl = data?.inStockXmlUrl || `${origin}/api/v1/catalog/meta.xml?inStockOnly=true`;
  const jsonUrl = data?.jsonUrl || `${origin}/api/v1/catalog/meta.json`;

  const copyText = (key, text) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    toast.success('Feed URL copied!');
    setTimeout(() => setCopiedKey(''), 1800);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Rss className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Meta / Facebook Product Catalog Feed (XML &amp; JSON)
            </h3>
            <p className="text-xs text-slate-500">
              Auto-synced product feed for Facebook Commerce Manager, Advantage+ Catalog Ads &amp; Dynamic Retargeting.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh Stats
        </button>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase text-slate-400">Active Products</p>
          <p className="mt-0.5 text-lg font-bold text-slate-900">{data?.productCount ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase text-slate-400">Feed Items (incl. variants)</p>
          <p className="mt-0.5 text-lg font-bold text-indigo-700">{data?.totalItems ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase text-slate-400">In Stock</p>
          <p className="mt-0.5 text-lg font-bold text-emerald-700">{data?.inStockCount ?? '—'}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
          <p className="text-[10px] font-semibold uppercase text-slate-400">Out of Stock</p>
          <p className="mt-0.5 text-lg font-bold text-slate-600">{data?.outOfStockCount ?? '—'}</p>
        </div>
      </div>

      {/* Feed URLs */}
      <div className="space-y-2.5 text-xs">
        {[
          { key: 'xml', label: 'Primary Meta XML Feed (All Active Products & Variants)', url: xmlUrl },
          { key: 'instock', label: 'In-Stock Only XML Feed (Recommended for Ads)', url: inStockXmlUrl },
          { key: 'json', label: 'JSON Feed (For Custom Tools / Debugging)', url: jsonUrl },
        ].map((row) => (
          <div key={row.key} className="space-y-1">
            <p className="font-semibold text-slate-700">{row.label}</p>
            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <input
                type="text"
                readOnly
                value={row.url}
                className="min-w-0 w-full basis-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700 sm:w-auto sm:basis-auto sm:flex-1"
              />
              <button
                type="button"
                onClick={() => copyText(row.key, row.url)}
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 sm:flex-none"
              >
                {copiedKey === row.key ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy
                  </>
                )}
              </button>
              <a
                href={row.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 sm:flex-none"
              >
                <ExternalLink className="h-3.5 w-3.5" /> Open
              </a>
            </div>
          </div>
        ))}
      </div>

      <p className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-3.5 py-2.5 text-[11px] text-indigo-800">
        <strong>How to connect:</strong> Meta Commerce Manager → Data Sources → Add Items → Data Feed → Scheduled Feed → paste the XML URL above and set schedule to Hourly or Daily.
      </p>
    </div>
  );
}
