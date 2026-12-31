import { useState } from 'react';
import { Plus, Layers, Upload, X, Image as ImageIcon, Images } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { MediaPickerModal } from './MediaPickerModal';

const ATTRIBUTE_PRESETS = ['Color', 'Size', 'RAM', 'Storage', 'Material', 'Edition'];

function cartesianProduct(arrays) {
  return arrays.reduce(
    (acc, curr) => acc.flatMap((a) => curr.map((b) => [...a, b])),
    [[]]
  );
}

export function ProductVariantsBuilder({ form, setForm }) {
  const [matrixStock, setMatrixStock] = useState(10);
  const [matrixPrice, setMatrixPrice] = useState('');
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [galleryPickerIdx, setGalleryPickerIdx] = useState(null);
  const [mediaLibraryIdx, setMediaLibraryIdx] = useState(null);

  const attributes = form.variationAttributes || [];

  const addAttribute = (presetName = '') => {
    setForm((prev) => ({
      ...prev,
      variationAttributes: [
        ...(prev.variationAttributes || []),
        { name: presetName, valuesText: '', values: [] },
      ],
    }));
  };

  const updateAttribute = (idx, field, val) => {
    setForm((prev) => {
      const next = [...(prev.variationAttributes || [])];
      const item = { ...next[idx], [field]: val };
      if (field === 'valuesText') {
        item.values = val
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }
      next[idx] = item;
      return { ...prev, variationAttributes: next };
    });
  };

  const removeAttribute = (idx) => {
    setForm((prev) => ({
      ...prev,
      variationAttributes: (prev.variationAttributes || []).filter((_, i) => i !== idx),
    }));
  };

  const generateFromAttributes = () => {
    const validAttrs = attributes
      .map((a) => ({
        name: (a.name || '').trim(),
        values:
          Array.isArray(a.values) && a.values.length > 0
            ? a.values
            : String(a.valuesText || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
      }))
      .filter((a) => a.name && a.values.length > 0);

    if (validAttrs.length === 0) {
      toast.error('Add at least one attribute with comma-separated values');
      return;
    }

    const pairsPerAttr = validAttrs.map((attr) =>
      attr.values.map((val) => ({ name: attr.name, value: val }))
    );
    const combinations = cartesianProduct(pairsPerAttr);
    const baseSku = (form.sku || 'PROD').trim().toUpperCase();

    const generated = combinations.map((combo, idx) => {
      const colorPair = combo.find((p) => /color|colour/i.test(p.name));
      const sizePair = combo.find((p) => /size/i.test(p.name));
      const matPair = combo.find((p) => /material|fabric/i.test(p.name));
      const codePart = combo
        .map((p) => p.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase())
        .filter(Boolean)
        .join('-');

      return {
        color: colorPair?.value || '',
        colorHex: colorPair ? '#C25972' : '',
        size: sizePair?.value || '',
        material: matPair?.value || '',
        imageUrl: '',
        attributes: combo,
        sku: `${baseSku}-${codePart || `V${form.variants.length + idx + 1}`}`,
        priceOverride: matrixPrice === '' ? '' : Number(matrixPrice),
        stock: Number(matrixStock || 0),
      };
    });

    setForm((prev) => ({
      ...prev,
      productType: 'VARIABLE',
      variants: [...prev.variants, ...generated],
    }));
    toast.success(`Generated ${generated.length} variation(s)`);
  };

  const addSingleVariant = () => {
    const seedAttrs = attributes
      .filter((a) => a.name?.trim())
      .map((a) => ({ name: a.name.trim(), value: '' }));

    setForm((prev) => ({
      ...prev,
      productType: prev.productType === 'SIMPLE' ? 'VARIABLE' : prev.productType,
      variants: [
        ...prev.variants,
        {
          color: '',
          colorHex: '#1F171A',
          size: '',
          material: '',
          imageUrl: '',
          attributes: seedAttrs,
          sku: `${prev.sku || 'SKU'}-V${prev.variants.length + 1}`,
          priceOverride: '',
          stock: 10,
        },
      ],
    }));
  };

  const updateVariant = (idx, field, val) => {
    setForm((prev) => {
      const next = [...prev.variants];
      next[idx] = { ...next[idx], [field]: val };
      return { ...prev, variants: next };
    });
  };

  const updateVariantAttr = (vIdx, attrIdx, field, val) => {
    setForm((prev) => {
      const next = [...prev.variants];
      const attrs = [...(next[vIdx].attributes || [])];
      attrs[attrIdx] = { ...attrs[attrIdx], [field]: val };
      const colorPair = attrs.find((a) => /color|colour/i.test(a.name || ''));
      const sizePair = attrs.find((a) => /size/i.test(a.name || ''));
      next[vIdx] = {
        ...next[vIdx],
        attributes: attrs,
        ...(colorPair ? { color: colorPair.value } : {}),
        ...(sizePair ? { size: sizePair.value } : {}),
      };
      return { ...prev, variants: next };
    });
  };

  const addAttrToVariant = (vIdx) => {
    setForm((prev) => {
      const next = [...prev.variants];
      const attrs = [...(next[vIdx].attributes || []), { name: '', value: '' }];
      next[vIdx] = { ...next[vIdx], attributes: attrs };
      return { ...prev, variants: next };
    });
  };

  const removeAttrFromVariant = (vIdx, attrIdx) => {
    setForm((prev) => {
      const next = [...prev.variants];
      const attrs = (next[vIdx].attributes || []).filter((_, i) => i !== attrIdx);
      next[vIdx] = { ...next[vIdx], attributes: attrs };
      return { ...prev, variants: next };
    });
  };

  const handleVariantImageUpload = async (vIdx, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingIdx(vIdx);
    try {
      const uploaded = await adminApi.uploadImages([file], { preset: 'product', quality: 78 });
      if (uploaded?.[0]?.url) {
        updateVariant(vIdx, 'imageUrl', uploaded[0].url);
        toast.success('Variation image optimized to WebP');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingIdx(null);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      {/* Custom Attributes Builder (WordPress / WooCommerce style) */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-bold text-indigo-950">
            <Layers className="h-4 w-4 text-indigo-600" />
            Custom Variation Attributes (RAM, ROM, Color, Size, etc.)
          </div>
          <button
            type="button"
            onClick={() => addAttribute('')}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-700 shadow-sm hover:bg-indigo-100"
          >
            <Plus className="h-3 w-3" /> Custom Attribute
          </button>
        </div>

        {/* Quick Preset Chips */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {ATTRIBUTE_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => addAttribute(preset)}
              className="rounded-full border border-indigo-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-700"
            >
              + {preset}
            </button>
          ))}
        </div>

        {/* Defined Attributes */}
        {attributes.length > 0 && (
          <div className="mt-3 space-y-2">
            {attributes.map((attr, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1.5fr_auto]">
                <input
                  type="text"
                  value={attr.name}
                  onChange={(e) => updateAttribute(idx, 'name', e.target.value)}
                  placeholder="Attribute (e.g. RAM)"
                  className="min-h-[38px] min-w-0 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  value={
                    attr.valuesText !== undefined
                      ? attr.valuesText
                      : (attr.values || []).join(', ')
                  }
                  onChange={(e) => updateAttribute(idx, 'valuesText', e.target.value)}
                  placeholder="Values comma-separated (e.g. 8GB, 12GB)"
                  className="min-h-[38px] min-w-0 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => removeAttribute(idx)}
                  className="flex h-[38px] w-full shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 sm:w-[38px]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <input
            type="number"
            min="0"
            value={matrixStock}
            onChange={(e) => setMatrixStock(e.target.value)}
            placeholder="Default Stock"
            className="min-h-[38px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none"
          />
          <input
            type="number"
            min="0"
            value={matrixPrice}
            onChange={(e) => setMatrixPrice(e.target.value)}
            placeholder="Default Price Override (৳)"
            className="min-h-[38px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 outline-none"
          />
          <button
            type="button"
            onClick={generateFromAttributes}
            className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 font-semibold text-white hover:bg-indigo-700"
          >
            <Layers className="h-3.5 w-3.5" /> Generate Variations
          </button>
          <button
            type="button"
            onClick={addSingleVariant}
            className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" /> Add Single Row
          </button>
        </div>
      </div>

      {/* Variation Rows */}
      {form.variants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No variations added yet. Define attributes above (e.g. RAM, ROM, Color, Size) and click Generate Variations.
        </div>
      ) : (
        <div className="space-y-3">
          {form.variants.map((v, idx) => {
            const attrs =
              Array.isArray(v.attributes) && v.attributes.length > 0
                ? v.attributes
                : [
                    ...(v.color ? [{ name: 'Color', value: v.color }] : []),
                    ...(v.size ? [{ name: 'Size', value: v.size }] : []),
                    ...(v.material ? [{ name: 'Material', value: v.material }] : []),
                  ];

            const hasColor = attrs.some((a) => /color|colour/i.test(a.name || '')) || Boolean(v.color);

            return (
              <div
                key={idx}
                className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
              >
                {/* Header: Variation Image + Core Pricing/Stock + Remove */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      {v.imageUrl ? (
                        <img loading="lazy" decoding="async"
                          src={v.imageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-300">
                          <ImageIcon className="h-5 w-5" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <label className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100">
                          <Upload className="h-3 w-3" />
                          {uploadingIdx === idx ? 'Uploading...' : 'Upload Photo'}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => handleVariantImageUpload(idx, e)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setMediaLibraryIdx(idx)}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          <Images className="h-3 w-3" />
                          Gallery
                        </button>
                        {form.images?.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setGalleryPickerIdx(galleryPickerIdx === idx ? null : idx)
                            }
                            className="min-h-[32px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50"
                          >
                            Pick from Product Media
                          </button>
                        )}
                      </div>
                      <input
                        type="url"
                        value={v.imageUrl || ''}
                        onChange={(e) => updateVariant(idx, 'imageUrl', e.target.value)}
                        placeholder="Or variation image URL..."
                        className="min-h-[32px] w-full min-w-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        variants: prev.variants.filter((_, i) => i !== idx),
                      }))
                    }
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50"
                    title="Remove variation"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Pick from attached product images */}
                {galleryPickerIdx === idx && form.images?.length > 0 && (
                  <div className="flex flex-wrap gap-2 rounded-xl border border-indigo-200 bg-white p-2.5">
                    {form.images.map((img, gIdx) => (
                      <button
                        key={gIdx}
                        type="button"
                        onClick={() => {
                          updateVariant(idx, 'imageUrl', img.url);
                          setGalleryPickerIdx(null);
                        }}
                        className={`h-12 w-12 overflow-hidden rounded-lg border-2 ${
                          v.imageUrl === img.url ? 'border-indigo-600' : 'border-slate-200'
                        }`}
                      >
                        <img loading="lazy" decoding="async" src={img.url} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Dynamic Attributes for this Variation */}
                <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Variation Attributes
                    </span>
                    <button
                      type="button"
                      onClick={() => addAttrToVariant(idx)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add Attribute
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    {attrs.map((attr, aIdx) => (
                      <div key={aIdx} className="flex items-center gap-1.5">
                        <input
                          placeholder="Name (e.g. RAM)"
                          value={attr.name}
                          onChange={(e) => updateVariantAttr(idx, aIdx, 'name', e.target.value)}
                          className="min-h-[34px] w-24 shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold sm:w-28"
                        />
                        <input
                          placeholder="Value (e.g. 8GB)"
                          value={attr.value}
                          onChange={(e) => updateVariantAttr(idx, aIdx, 'value', e.target.value)}
                          className="min-h-[34px] min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => removeAttrFromVariant(idx, aIdx)}
                          className="shrink-0 rounded p-1 text-slate-400 hover:text-rose-600"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* SKU, Price Override, Stock & Optional Color Hex */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                      Variation SKU *
                    </label>
                    <input
                      placeholder="SKU *"
                      required
                      value={v.sku}
                      onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                      className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                      Price Override (৳)
                    </label>
                    <input
                      type="number"
                      placeholder="Optional"
                      min="0"
                      value={v.priceOverride ?? ''}
                      onChange={(e) => updateVariant(idx, 'priceOverride', e.target.value)}
                      className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                    />
                  </div>
                  <div>
                    <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                      Stock
                    </label>
                    <input
                      type="number"
                      placeholder="Stock"
                      min="0"
                      value={v.stock}
                      onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                      className="min-h-[36px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1"
                    />
                  </div>
                  {hasColor && (
                    <div>
                      <label className="mb-0.5 block text-[10px] font-semibold text-slate-500">
                        Color Swatch
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={v.colorHex || '#1F171A'}
                          onChange={(e) => updateVariant(idx, 'colorHex', e.target.value)}
                          className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                        />
                        <span className="font-mono text-[10px] text-slate-500">
                          {v.colorHex || '#1F171A'}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MediaPickerModal
        open={mediaLibraryIdx !== null}
        onClose={() => setMediaLibraryIdx(null)}
        title="Select Variant Image from Gallery"
        onSelect={(url) => {
          if (mediaLibraryIdx !== null) {
            updateVariant(mediaLibraryIdx, 'imageUrl', url);
          }
          setMediaLibraryIdx(null);
        }}
      />
    </div>
  );
}
