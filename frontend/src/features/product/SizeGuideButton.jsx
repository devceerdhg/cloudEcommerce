import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Ruler, X } from 'lucide-react';
import { apiClient } from '../../api/axios';

export function SizeGuideButton({ productId, categoryId }) {
  const [open, setOpen] = useState(false);

  const { data: charts = [] } = useQuery({
    queryKey: ['size-charts-for-product', productId, categoryId],
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (productId) qs.set('productId', productId);
      if (categoryId) qs.set('categoryId', categoryId);
      const { data } = await apiClient.get(`/size-charts/for-product?${qs.toString()}`);
      return data.data?.charts || [];
    },
    enabled: Boolean(productId),
  });

  if (!charts.length) return null;
  const chart = charts[0];

  return (
    <>
      <div className="mx-auto mt-6 flex max-w-6xl justify-center sm:justify-start">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-ink shadow-sm transition hover:border-rose-brand hover:text-rose-brand"
        >
          <Ruler className="h-4 w-4 text-rose-brand" />
          Size Guide — {chart.title}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-line bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-tint text-rose-brand">
                  <Ruler className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-ink">{chart.title}</h3>
                  <p className="text-[11px] text-ink-muted">
                    Unit: <span className="font-semibold uppercase">{chart.unit}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[70vh] space-y-4 overflow-y-auto p-5">
              {chart.description && (
                <p className="text-xs leading-relaxed text-ink-muted">{chart.description}</p>
              )}

              {chart.imageUrl && (
                <img
                  src={chart.imageUrl}
                  alt={chart.title}
                  className="mx-auto max-h-56 rounded-xl border border-line object-contain"
                />
              )}

              <div className="overflow-x-auto rounded-2xl border border-line">
                <table className="w-full text-left text-xs">
                  <thead className="bg-canvas text-[11px] font-bold uppercase text-ink">
                    <tr>
                      {(chart.columns || []).map((col, idx) => (
                        <th key={idx} className="whitespace-nowrap px-4 py-2.5">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {(chart.rows || []).map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-canvas/50">
                        {(chart.columns || []).map((_c, cIdx) => (
                          <td
                            key={cIdx}
                            className={`whitespace-nowrap px-4 py-2.5 ${
                              cIdx === 0 ? 'font-bold text-ink' : 'text-ink-muted'
                            }`}
                          >
                            {row[cIdx] ?? '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {chart.note && (
                <p className="rounded-xl bg-rose-tint/60 px-3.5 py-2.5 text-[11px] text-rose-deep">
                  {chart.note}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
