import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Upload, Copy, Check, Search, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';

export function AdminMediaPage() {
  const [search, setSearch] = useState('');
  const [uploadedAssets, setUploadedAssets] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState('');

  const { data: prodData } = useQuery({
    queryKey: ['admin', 'products', 'media'],
    queryFn: () => adminApi.getProducts({ limit: 50 }),
  });

  const productImages = (prodData?.products || []).flatMap((p) =>
    (p.images || []).map((img, i) => ({
      id: `${p._id}-${i}`,
      title: p.title,
      url: img.url,
      source: 'Catalog',
    }))
  );

  const allMedia = [...uploadedAssets, ...productImages].filter((m) =>
    m.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    try {
      const filesRes = await adminApi.uploadImages(files);
      const newItems = filesRes.map((f, idx) => ({
        id: `up-${Date.now()}-${idx}`,
        title: files[idx]?.name || f.publicId,
        url: f.url,
        source: 'Uploaded',
      }));
      setUploadedAssets((prev) => [...newItems, ...prev]);
      toast.success(`${newItems.length} file(s) uploaded to Media Library`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const copyUrl = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      toast.success('Image URL copied');
      setTimeout(() => setCopiedUrl(''), 1800);
    } catch {
      toast.error('Unable to copy');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Media Library</h1>
          <p className="text-xs text-slate-500">
            WordPress-style asset manager · Upload images and copy URLs for products or CMS banners
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Uploading...' : 'Upload Media'}
          <input type="file" multiple accept="image/*" onChange={handleUpload} className="hidden" />
        </label>
      </div>

      <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-3">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter media by product or filename..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
          />
        </div>
        <span className="hidden text-xs font-medium text-slate-500 sm:inline">
          {allMedia.length} assets
        </span>
      </div>

      {allMedia.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <ImageIcon className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-sm font-medium text-slate-700">No media assets found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {allMedia.map((item) => (
            <div
              key={item.id}
              className="group overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-md"
            >
              <div className="relative aspect-square bg-slate-100">
                <img src={item.url} alt={item.title} className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {item.source}
                </span>
              </div>
              <div className="space-y-2 p-3">
                <p className="truncate text-xs font-semibold text-slate-800">{item.title}</p>
                <button
                  type="button"
                  onClick={() => copyUrl(item.url)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {copiedUrl === item.url ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy URL
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
