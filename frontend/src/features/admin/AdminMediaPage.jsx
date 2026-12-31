import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Upload,
  Copy,
  Check,
  Search,
  Image as ImageIcon,
  Trash2,
  CheckCircle2,
  Link2,
  HardDrive,
  Sliders,
  X,
  Eye,
  ExternalLink,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin.api';
import { CustomSelect } from '../../components/common/FormControls';
import { useConfirm } from '../../components/common/ConfirmDialog';
import { PaginationBar } from '../../components/common/PaginationBar';

const PRESET_OPTIONS = [
  { id: 'product', label: 'Product Card 4:5 (1000×1250)' },
  { id: 'square', label: 'Square 1:1 (800×800)' },
  { id: 'banner', label: 'Hero Banner 16:9 (1600×720)' },
  { id: 'original', label: 'Max Width 1600px (No Crop)' },
];

function formatBytes(bytes = 0) {
  if (!bytes) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function AdminMediaPage() {
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const [activeTab, setActiveTab] = useState('server');
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState('');
  const [selectedServer, setSelectedServer] = useState([]);
  const [selectedCatalog, setSelectedCatalog] = useState([]);
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [lastServerIdx, setLastServerIdx] = useState(null);
  const [lastCatalogIdx, setLastCatalogIdx] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [serverPage, setServerPage] = useState(1);
  const [serverPageSize, setServerPageSize] = useState(25);
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogPageSize, setCatalogPageSize] = useState(25);

  useEffect(() => {
    setServerPage(1);
    setCatalogPage(1);
  }, [search]);

  useEffect(() => {
    if (!previewItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewItem]);

  // Optimization controls (safe default: keep full image, resize max 1600px & compress to WebP without cropping)
  const [preset, setPreset] = useState('original');
  const [quality, setQuality] = useState(82);
  const [fit, setFit] = useState('inside');
  const [lastSavings, setLastSavings] = useState(null);

  // Google Drive / External CDN helper
  const [externalUrl, setExternalUrl] = useState('');
  const [externalResult, setExternalResult] = useState(null);
  const [externalLoading, setExternalLoading] = useState(false);

  const { data: mediaFiles = [], isLoading: loadingMedia } = useQuery({
    queryKey: ['admin', 'media-files'],
    queryFn: () => adminApi.getMediaFiles(),
  });

  const { data: prodData } = useQuery({
    queryKey: ['admin', 'products', 'media'],
    queryFn: () => adminApi.getProducts({ limit: 500 }),
  });

  const deleteMutation = useMutation({
    mutationFn: (filename) => adminApi.deleteMediaFile(filename),
    onSuccess: (_res, filename) => {
      toast.success('Media file deleted');
      setSelectedServer((prev) => prev.filter((name) => name !== filename));
      queryClient.invalidateQueries({ queryKey: ['admin', 'media-files'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Unable to delete file');
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (filenames) => adminApi.bulkDeleteMediaFiles(filenames),
    onSuccess: (res) => {
      toast.success(`Deleted ${res?.deletedCount || 0} media file(s)`);
      setSelectedServer([]);
      queryClient.invalidateQueries({ queryKey: ['admin', 'media-files'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Bulk delete failed');
    },
  });

  const handleMediaClick = (e, list, idx, keyField, selected, setSelected, lastIdx, setLastIdx) => {
    const key = list[idx][keyField];
    const isMulti = multiSelectMode || e.ctrlKey || e.metaKey;

    if (e.shiftKey && lastIdx !== null && list[lastIdx]) {
      const start = Math.min(lastIdx, idx);
      const end = Math.max(lastIdx, idx);
      const rangeKeys = list.slice(start, end + 1).map((item) => item[keyField]);
      setSelected((prev) => Array.from(new Set([...prev, ...rangeKeys])));
      return;
    }

    if (isMulti) {
      setSelected((prev) =>
        prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
      );
      setLastIdx(idx);
      return;
    }

    if (selected.length === 1 && selected[0] === key) {
      setSelected([]);
      setLastIdx(null);
    } else {
      setSelected([key]);
      setLastIdx(idx);
    }
  };

  const handleConfirmSingleDelete = async (filename) => {
    const ok = await confirm({
      title: 'Delete media file?',
      message: `"${filename}" will be permanently removed from the server.`,
      confirmText: 'Delete',
      cancelText: 'Cancel',
      tone: 'danger',
    });
    if (ok) deleteMutation.mutate(filename);
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedServer.length === 0) return;
    const ok = await confirm({
      title: `Delete ${selectedServer.length} media file(s)?`,
      message: 'Selected files will be permanently removed from the server and cannot be recovered.',
      confirmText: `Delete ${selectedServer.length} File(s)`,
      cancelText: 'Cancel',
      tone: 'danger',
    });
    if (ok) bulkDeleteMutation.mutate(selectedServer);
  };

  const copyMultipleUrls = (urls = []) => {
    if (urls.length === 0) return;
    navigator.clipboard?.writeText(urls.join('\n')).catch(() => {});
    toast.success(`Copied ${urls.length} URL(s)`);
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const oversized = files.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      toast.error(`"${oversized.name}" exceeds the 5MB upload cap`);
      e.target.value = '';
      return;
    }

    setUploading(true);
    try {
      const filesRes = await adminApi.uploadImages(files, { preset, quality, fit });
      const totalOrig = filesRes.reduce((s, f) => s + (f.originalSizeBytes || 0), 0);
      const totalOpt = filesRes.reduce((s, f) => s + (f.sizeBytes || 0), 0);
      const savedPct =
        totalOrig > 0 ? Math.max(0, Math.round(((totalOrig - totalOpt) / totalOrig) * 100)) : 0;

      setLastSavings({
        count: filesRes.length,
        original: totalOrig,
        optimized: totalOpt,
        savedPct,
      });
      toast.success(`${filesRes.length} image(s) optimized to WebP (${savedPct}% smaller)`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'media-files'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleExternalConvert = async (saveLocally = false) => {
    if (!externalUrl.trim()) {
      toast.error('Paste a Google Drive share link or image URL first');
      return;
    }
    setExternalLoading(true);
    try {
      const res = await adminApi.convertExternalImage({
        url: externalUrl.trim(),
        saveLocally,
        preset,
        quality,
      });
      setExternalResult(res);
      if (saveLocally) {
        toast.success('External image imported & optimized to WebP');
        queryClient.invalidateQueries({ queryKey: ['admin', 'media-files'] });
      } else {
        toast.success(
          res.provider === 'google-drive'
            ? 'Google Drive link converted to direct embed URL'
            : 'External image URL ready'
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to process external URL');
    } finally {
      setExternalLoading(false);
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

  const productImages = (prodData?.products || []).flatMap((p) =>
    (p.images || []).map((img, i) => ({
      id: `${p._id}-${i}`,
      title: p.title,
      url: img.url,
      source: 'Catalog',
    }))
  );

  const filteredServerMedia = mediaFiles.filter((f) =>
    f.filename.toLowerCase().includes(search.trim().toLowerCase())
  );

  const filteredCatalogMedia = productImages.filter((m) =>
    m.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  const safeServerTotalPages = Math.max(1, Math.ceil(filteredServerMedia.length / serverPageSize));
  const curServerPage = Math.min(serverPage, safeServerTotalPages);
  const pagedServerMedia = filteredServerMedia.slice(
    (curServerPage - 1) * serverPageSize,
    curServerPage * serverPageSize
  );

  const safeCatalogTotalPages = Math.max(1, Math.ceil(filteredCatalogMedia.length / catalogPageSize));
  const curCatalogPage = Math.min(catalogPage, safeCatalogTotalPages);
  const pagedCatalogMedia = filteredCatalogMedia.slice(
    (curCatalogPage - 1) * catalogPageSize,
    curCatalogPage * catalogPageSize
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Media & WebP Optimizer
          </h1>
          <p className="text-xs text-slate-500">
            Auto-crop, resize & convert uploads to tiny WebP files (5MB max) or host via Google Drive / External CDN
          </p>
        </div>

        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-600">
          <Upload className="h-3.5 w-3.5" />
          {uploading ? 'Optimizing to WebP...' : 'Upload & Optimize'}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      {/* Optimization Settings Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
          <Sliders className="h-3.5 w-3.5 text-indigo-600" />
          Auto-Crop & WebP Compression Settings
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Dimension Preset
            </label>
            <CustomSelect
              value={preset}
              onChange={setPreset}
              options={PRESET_OPTIONS.map((opt) => ({ value: opt.id, label: opt.label }))}
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-slate-600">
              Crop Mode
            </label>
            <CustomSelect
              value={fit}
              onChange={setFit}
              options={[
                { value: 'inside', label: 'No Crop (Resize & Compress Only)' },
                { value: 'cover', label: 'Auto Smart Crop (Fill Frame)' },
              ]}
            />
          </div>

          <div>
            <label className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-600">
              <span>WebP Quality</span>
              <span className="text-indigo-600">{quality}%</span>
            </label>
            <input
              type="range"
              min={45}
              max={92}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
              className="mt-2 w-full accent-indigo-600"
            />
          </div>
        </div>

        {lastSavings && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs text-emerald-800">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>
              Last batch ({lastSavings.count} file{lastSavings.count > 1 ? 's' : ''}):{' '}
              <strong>{formatBytes(lastSavings.original)}</strong> &rarr;{' '}
              <strong>{formatBytes(lastSavings.optimized)}</strong> WebP (
              <strong>{lastSavings.savedPct}% smaller</strong>)
            </span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3">
        <div className="no-scrollbar flex w-full gap-2 overflow-x-auto sm:w-auto">
          {[
            { id: 'server', label: `Server WebP (${mediaFiles.length})`, icon: HardDrive },
            { id: 'catalog', label: `Catalog (${productImages.length})`, icon: ImageIcon },
            { id: 'external', label: 'Google Drive / External CDN', icon: Link2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeTab !== 'external' && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter media..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs outline-none focus:border-indigo-500 focus:bg-white"
            />
          </div>
        )}
      </div>

      {/* Server WebP Library */}
      {activeTab === 'server' && (
        loadingMedia ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="aspect-square animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : filteredServerMedia.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <ImageIcon className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No uploaded media files yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Upload images above to automatically crop and compress them into WebP.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Selection Hint / Active Bulk Action Bar */}
            {selectedServer.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-800">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    {selectedServer.length} selected
                  </span>
                  <span className="text-indigo-700/80">
                    ·{' '}
                    {formatBytes(
                      mediaFiles
                        .filter((f) => selectedServer.includes(f.filename))
                        .reduce((s, f) => s + (f.sizeBytes || 0), 0)
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedServer(filteredServerMedia.map((f) => f.filename))
                    }
                    className="font-semibold text-indigo-700 underline hover:no-underline"
                  >
                    Select all ({filteredServerMedia.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyMultipleUrls(
                        mediaFiles
                          .filter((f) => selectedServer.includes(f.filename))
                          .map((f) => f.url)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-indigo-100 hover:text-indigo-800"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy URLs
                  </button>
                  <button
                    type="button"
                    disabled={bulkDeleteMutation.isPending}
                    onClick={handleConfirmBulkDelete}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {bulkDeleteMutation.isPending
                      ? 'Deleting...'
                      : `Delete (${selectedServer.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedServer([]);
                      setLastServerIdx(null);
                      setMultiSelectMode(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <button
                  type="button"
                  onClick={() => setMultiSelectMode((v) => !v)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    multiSelectMode
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {multiSelectMode ? 'Multi-Select Active' : 'Select Multiple'}
                </button>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  Tip: Hold <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Ctrl</kbd> (or <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Cmd</kbd>) + Click to select multiple images, or <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Shift</kbd> + Click for a range.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {pagedServerMedia.map((file, idx) => {
                const isSelected = selectedServer.includes(file.filename);
                return (
                  <div
                    key={file.filename}
                    className={`group overflow-hidden rounded-2xl border bg-white select-none transition hover:shadow-md ${
                      isSelected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200'
                    }`}
                  >
                    <div
                      onClick={(e) =>
                        handleMediaClick(
                          e,
                          pagedServerMedia,
                          idx,
                          'filename',
                          selectedServer,
                          setSelectedServer,
                          lastServerIdx,
                          setLastServerIdx
                        )
                      }
                      className="relative aspect-square cursor-pointer bg-slate-100"
                    >
                      <img
                        src={file.url}
                        alt={file.filename}
                        draggable={false}
                        className={`h-full w-full object-cover transition ${
                          isSelected ? 'opacity-90' : ''
                        }`}
                        loading="lazy"
                      />
                      {isSelected && (
                        <span className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span className="absolute left-2 top-2 rounded-md bg-slate-900/80 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
                        {file.format} · {formatBytes(file.sizeBytes)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewItem({
                            url: file.url,
                            title: file.filename,
                            meta: `${String(file.format || 'WEBP').toUpperCase()} · ${formatBytes(file.sizeBytes)}`,
                          });
                        }}
                        title="Preview image"
                        aria-label={`Preview ${file.filename}`}
                        className="absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-sm transition hover:bg-indigo-600 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="space-y-2 p-3">
                      <p className="truncate text-xs font-semibold text-slate-800">{file.filename}</p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => copyUrl(file.url)}
                          className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          {copiedUrl === file.url ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" /> Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" /> Copy
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => handleConfirmSingleDelete(file.filename)}
                          className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-rose-600 transition hover:bg-rose-50"
                          title="Delete file"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <PaginationBar
              page={curServerPage}
              pageSize={serverPageSize}
              total={filteredServerMedia.length}
              onPageChange={setServerPage}
              onPageSizeChange={setServerPageSize}
              pageSizeOptions={[25, 50, 100, 200]}
            />
          </div>
        )
      )}

      {/* Catalog Images */}
      {activeTab === 'catalog' && (
        filteredCatalogMedia.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <ImageIcon className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            <p className="text-sm font-medium text-slate-700">No catalog images found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {selectedCatalog.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-indigo-800">
                    <CheckCircle2 className="h-4 w-4 text-indigo-600" />
                    {selectedCatalog.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCatalog(filteredCatalogMedia.map((i) => i.id))
                    }
                    className="font-semibold text-indigo-700 underline hover:no-underline"
                  >
                    Select all ({filteredCatalogMedia.length})
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      copyMultipleUrls(
                        productImages
                          .filter((i) => selectedCatalog.includes(i.id))
                          .map((i) => i.url)
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-indigo-100 hover:text-indigo-800"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy URLs
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCatalog([]);
                      setLastCatalogIdx(null);
                      setMultiSelectMode(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white px-2.5 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    <X className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <button
                  type="button"
                  onClick={() => setMultiSelectMode((v) => !v)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    multiSelectMode
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {multiSelectMode ? 'Multi-Select Active' : 'Select Multiple'}
                </button>
                <p className="hidden text-[11px] text-slate-500 sm:block">
                  Tip: Hold <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Ctrl</kbd> (or <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Cmd</kbd>) + Click to select multiple images, or <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 font-mono text-[10px]">Shift</kbd> + Click for a range.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {pagedCatalogMedia.map((item, idx) => {
                const isSelected = selectedCatalog.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className={`group overflow-hidden rounded-2xl border bg-white select-none transition hover:shadow-md ${
                      isSelected ? 'border-indigo-500 ring-2 ring-indigo-200' : 'border-slate-200'
                    }`}
                  >
                    <div
                      onClick={(e) =>
                        handleMediaClick(
                          e,
                          pagedCatalogMedia,
                          idx,
                          'id',
                          selectedCatalog,
                          setSelectedCatalog,
                          lastCatalogIdx,
                          setLastCatalogIdx
                        )
                      }
                      className="relative aspect-square cursor-pointer bg-slate-100"
                    >
                      <img
                        src={item.url}
                        alt={item.title}
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                      {isSelected && (
                        <span className="absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      )}
                      <span className="absolute left-2 top-2 rounded-md bg-slate-900/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                        {item.source}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewItem({
                            url: item.url,
                            title: item.title,
                            meta: item.source || 'Catalog Image',
                          });
                        }}
                        title="Preview image"
                        aria-label={`Preview ${item.title}`}
                        className="absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-900/80 text-white shadow-sm transition hover:bg-indigo-600 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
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
                );
              })}
            </div>

            <PaginationBar
              page={curCatalogPage}
              pageSize={catalogPageSize}
              total={filteredCatalogMedia.length}
              onPageChange={setCatalogPage}
              onPageSizeChange={setCatalogPageSize}
              pageSizeOptions={[25, 50, 100, 200]}
            />
          </div>
        )
      )}

      {/* Google Drive / External CDN Helper */}
      {activeTab === 'external' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            Google Drive & Third-Party Image Host Helper
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Paste a public Google Drive share link (<code>drive.google.com/file/d/.../view</code>) or any external image URL. You can either use the converted direct CDN link without using server disk space, or import &amp; compress it into a local WebP file.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/1A2B3C.../view?usp=sharing"
              className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
            />
            <button
              type="button"
              disabled={externalLoading}
              onClick={() => handleExternalConvert(false)}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Convert Link
            </button>
            <button
              type="button"
              disabled={externalLoading}
              onClick={() => handleExternalConvert(true)}
              className="min-h-[44px] rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-600 disabled:opacity-60"
            >
              Import &amp; Optimize WebP
            </button>
          </div>

          {externalResult && (
            <div className="mt-5 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <div className="aspect-square overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <img
                    src={externalResult.localFile?.url || externalResult.directUrl}
                    alt="External preview"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
              <div className="space-y-3 sm:col-span-9">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Direct Embed URL ({externalResult.provider})
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={externalResult.directUrl}
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
                    />
                    <button
                      type="button"
                      onClick={() => copyUrl(externalResult.directUrl)}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                </div>

                {externalResult.localFile && (
                  <div className="rounded-xl bg-emerald-50 p-3 text-xs text-emerald-800">
                    Saved locally as WebP: <strong className="break-all">{externalResult.localFile.url}</strong> (
                    {formatBytes(externalResult.localFile.sizeBytes)} ·{' '}
                    {externalResult.localFile.savedPercent}% smaller)
                    <button
                      type="button"
                      onClick={() => copyUrl(externalResult.localFile.url)}
                      className="ml-3 font-bold underline"
                    >
                      Copy Local URL
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Image Preview Lightbox Modal */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4"
          onClick={() => setPreviewItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewItem.title}`}
        >
          <div
            className="relative flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-slate-900">{previewItem.title}</h3>
                {previewItem.meta && (
                  <p className="text-[11px] font-medium text-slate-500">{previewItem.meta}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                title="Close preview"
                aria-label="Close preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex min-h-[240px] flex-1 items-center justify-center overflow-auto bg-slate-100 p-4">
              <img
                src={previewItem.url}
                alt={previewItem.title}
                className="max-h-[65vh] w-auto rounded-lg object-contain shadow-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-white px-4 py-3">
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-500">
                {previewItem.url}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyUrl(previewItem.url)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {copiedUrl === previewItem.url ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy URL
                    </>
                  )}
                </button>
                <a
                  href={previewItem.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-600"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
