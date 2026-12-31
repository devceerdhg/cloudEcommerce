import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Image as ImageIcon, Loader2, Search, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { PaginationBar } from '../../../components/common/PaginationBar';

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
  onSelectMultiple,
  multiple = false,
  title = 'Choose Image from Media Library',
}) {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedUrls, setSelectedUrls] = useState([]);
  const [page, setPage] = useState(1);
  const pageSize = 24;

  useEffect(() => {
    setPage(1);
  }, [search, open]);

  useEffect(() => {
    if (!open) {
      setSelectedUrls([]);
      setSearch('');
      setPage(1);
    }
  }, [open]);

  const { data: files = [], isLoading } = useQuery({
    queryKey: ['admin', 'media-files'],
    queryFn: () => adminApi.getMediaFiles(),
    enabled: open,
  });

  if (!open) return null;

  const filtered = files.filter((f) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return String(f.filename || f.name || f.url || '').toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const pagedFiles = filtered.slice((curPage - 1) * pageSize, curPage * pageSize);

  const handleUpload = async (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadImages(picked, {
        preset: 'original',
        fit: 'inside',
        quality: 82,
      });
      const uploadedFiles = Array.isArray(res) ? res : res?.files || res?.images || [];
      const uploadedUrls = uploadedFiles.map((f) => f?.url).filter(Boolean);
      await queryClient.invalidateQueries({ queryKey: ['admin', 'media-files'] });
      toast.success(
        uploadedUrls.length > 1
          ? `${uploadedUrls.length} images uploaded!`
          : 'Image uploaded!'
      );
      if (multiple) {
        setSelectedUrls((prev) => {
          const next = [...prev];
          uploadedUrls.forEach((u) => {
            if (!next.includes(u)) next.push(u);
          });
          return next;
        });
      } else if (uploadedUrls[0]) {
        onSelect?.(uploadedUrls[0]);
        onClose?.();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const toggleUrl = (url) => {
    setSelectedUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url]
    );
  };

  const handleConfirmMultiple = () => {
    if (!selectedUrls.length) return;
    if (onSelectMultiple) {
      onSelectMultiple(selectedUrls);
    } else {
      onSelect?.(selectedUrls);
    }
    setSelectedUrls([]);
    onClose?.();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-4">
      <div className="flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E6DCDF] bg-white shadow-2xl sm:max-h-[88dvh]">
        <div className="flex items-center justify-between gap-2 border-b border-[#E6DCDF] px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <ImageIcon className="h-4 w-4 shrink-0 text-[#C25972]" />
            <h3 className="min-w-0 truncate text-sm font-bold text-[#1F171A]">{title}</h3>
            {multiple && (
              <span className="shrink-0 rounded-full bg-[#FAF7F5] px-2 py-0.5 text-[10px] font-semibold text-[#C25972] ring-1 ring-[#E6DCDF]">
                Multi-select
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close media library"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6B5B61] hover:bg-[#FAF7F5] hover:text-[#1F171A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[#E6DCDF] bg-[#FAF7F5] px-4 py-2.5 sm:px-5 sm:py-3">
          <div className="flex min-w-[130px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <input
              type="text"
              data-bare-input="true"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaded images..."
              className="w-full border-0 bg-transparent text-xs outline-none focus:border-0 focus:shadow-none focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#C25972] px-3.5 text-xs font-bold text-white hover:bg-[#A44259] disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            {multiple ? 'Upload New' : 'Upload New'}
          </button>
          <input
            ref={fileRef}
            type="file"
            multiple={multiple}
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleUpload}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 sm:p-4">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center text-xs text-[#6B5B61]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#C25972]" /> Loading media library...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center text-center text-xs text-[#6B5B61]">
              <ImageIcon className="mb-2 h-8 w-8 text-[#D8CDD0]" />
              <p className="font-semibold text-[#1F171A]">No images found</p>
              <p className="mt-1">Upload an image above to use it in your page.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {pagedFiles.map((file) => {
                const url = file.url || `/uploads/${file.filename}`;
                const selectedIdx = multiple ? selectedUrls.indexOf(url) : -1;
                const isSelected = selectedIdx >= 0;
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => {
                      if (multiple) {
                        toggleUrl(url);
                      } else {
                        onSelect?.(url);
                        onClose?.();
                      }
                    }}
                    className={`group relative overflow-hidden rounded-xl border bg-[#FAF7F5] text-left transition hover:shadow-md ${
                      isSelected
                        ? 'border-[#C25972] ring-2 ring-[#C25972]/35'
                        : 'border-[#E6DCDF] hover:border-[#C25972]'
                    }`}
                  >
                    {multiple && isSelected && (
                      <span className="absolute right-1.5 top-1.5 z-10 inline-flex h-5 min-w-5 items-center justify-center gap-0.5 rounded-full bg-[#C25972] px-1 text-[10px] font-bold text-white shadow">
                        <Check className="h-3 w-3" />
                        {selectedIdx + 1}
                      </span>
                    )}
                    <div className="aspect-square overflow-hidden bg-white">
                      <img
                        src={url}
                        alt={file.filename || 'media'}
                        loading="lazy"
                        className="h-full w-full object-contain p-1 transition group-hover:scale-105"
                      />
                    </div>
                    <p className="truncate px-2 py-1.5 text-[10px] font-medium text-[#4A3F43]">
                      {file.filename || url.split('/').pop()}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {filtered.length > pageSize && (
          <div className="shrink-0 border-t border-[#E6DCDF] bg-white px-3 py-2 sm:px-4">
            <PaginationBar
              page={curPage}
              pageSize={pageSize}
              total={filtered.length}
              onPageChange={setPage}
              compact
              className="border-0 bg-transparent p-0"
            />
          </div>
        )}

        {multiple && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-t border-[#E6DCDF] bg-[#FAF7F5] px-4 py-2.5 sm:px-5">
            <span className="text-xs font-semibold text-[#4A3F43]">
              {selectedUrls.length} image{selectedUrls.length === 1 ? '' : 's'} selected
            </span>
            <div className="flex items-center gap-2">
              {selectedUrls.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUrls([])}
                  className="h-8 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                disabled={selectedUrls.length === 0}
                onClick={handleConfirmMultiple}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#C25972] px-4 text-xs font-bold text-white hover:bg-[#A44259] disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                Insert ({selectedUrls.length})
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
