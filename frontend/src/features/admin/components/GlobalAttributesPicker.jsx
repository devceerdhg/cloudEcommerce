import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, Tags, ExternalLink } from 'lucide-react';
import { attributeApi } from '../../../api/attribute.api';

export function GlobalAttributesPicker({ value = [], onChange }) {
  const { data: attributes = [], isLoading } = useQuery({
    queryKey: ['attributes', 'public'],
    queryFn: () => attributeApi.getPublicAttributes(),
    staleTime: 30000,
  });

  const currentList = Array.isArray(value) ? value : [];

  const getSelectedValues = (attrSlug) => {
    const found = currentList.find((item) => item.slug === attrSlug);
    return Array.isArray(found?.values) ? found.values : [];
  };

  const toggleTerm = (attr, termSlug) => {
    const existing = currentList.find((item) => item.slug === attr.slug);
    let next;
    if (!existing) {
      next = [
        ...currentList,
        {
          attribute: String(attr._id),
          slug: attr.slug,
          name: attr.name,
          values: [termSlug],
        },
      ];
    } else {
      const hasTerm = existing.values.includes(termSlug);
      const nextValues = hasTerm
        ? existing.values.filter((v) => v !== termSlug)
        : [...existing.values, termSlug];
      if (nextValues.length === 0) {
        next = currentList.filter((item) => item.slug !== attr.slug);
      } else {
        next = currentList.map((item) =>
          item.slug === attr.slug
            ? { ...item, attribute: String(attr._id), name: attr.name, values: nextValues }
            : item
        );
      }
    }
    onChange(next);
  };

  return (
    <div className="rounded-2xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="flex items-center gap-1.5 font-bold text-slate-900">
            <Tags className="h-4 w-4 text-rose-brand" />
            Global Attributes (Shop Filters)
          </h3>
          <p className="text-[11px] text-slate-500">
            Select multiple attributes &amp; values (e.g. Material: Gold, Diamond) to make this
            product filterable on the Shop page.
          </p>
        </div>
        <Link
          to="/admin/attributes"
          target="_blank"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
        >
          Manage Attributes <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      {isLoading ? (
        <div className="mt-3 h-14 animate-pulse rounded-xl bg-slate-100" />
      ) : attributes.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-2.5 text-[11px] text-slate-500">
          No global attributes created yet. Go to <strong>Admin → Attributes</strong> to add
          attributes like Material (Gold, Silver, Diamond).
        </p>
      ) : (
        <div className="mt-3 space-y-3">
          {attributes.map((attr) => {
            const selected = getSelectedValues(attr.slug);
            const terms = Array.isArray(attr.terms) ? attr.terms : [];
            return (
              <div
                key={attr._id}
                className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
              >
                <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-slate-800">
                    {attr.name}
                    {selected.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-rose-tint px-1.5 py-0.5 text-[10px] font-bold text-rose-deep">
                        {selected.length}
                      </span>
                    )}
                  </span>
                  <code className="max-w-full truncate font-mono text-[10px] text-slate-400">
                    ?{attr.slug}=...
                  </code>
                </div>
                {terms.length === 0 ? (
                  <p className="text-[11px] text-slate-400">No values added yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {terms.map((term) => {
                      const active = selected.includes(term.slug);
                      return (
                        <button
                          key={term.slug}
                          type="button"
                          onClick={() => toggleTerm(attr, term.slug)}
                          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition sm:min-h-0 sm:px-2.5 sm:py-1 ${
                            active
                              ? 'border-slate-900 bg-slate-900 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                          }`}
                        >
                          {term.colorHex && (
                            <span
                              className="h-2.5 w-2.5 rounded-full border border-black/15"
                              style={{ backgroundColor: term.colorHex }}
                            />
                          )}
                          <span>{term.label}</span>
                          {active && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
