import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image as ImageIcon, Loader2, Search, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';

export function MediaPickerModal({ open, onClose, onSelect, title = 'Choose Image from Media Library' }) {
  const queryClient = useQueryClient();
  const fileRef = useRef(null);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);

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

  const handleUpload = async (e) => {
    const picked = Array.from(e.target.files || []);
    if (!picked.length) return;
    setUploading(true);
    try {
      const res = await adminApi.uploadImages(picked, { preset: 'original', quality: 82 });
      const uploadedUrl = res?.urls?.[0] || res?.images?.[0]?.url || res?.files?.[0]?.url || '';
      await queryClient.invalidateQueries({ queryKey: ['admin', 'media-files'] });
      toast.success('Image uploaded!');
      if (uploadedUrl) {
        onSelect?.(uploadedUrl);
        onClose?.();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E6DCDF] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DCDF] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#C25972]" />
            <h3 className="text-sm font-bold text-[#1F171A]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6B5B61] hover:bg-[#FAF7F5] hover:text-[#1F171A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-[#E6DCDF] bg-[#FAF7F5] px-5 py-3">
          <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search uploaded images..."
              className="w-full bg-transparent text-xs outline-none"
            />
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#C25972] px-3.5 text-xs font-bold text-white hover:bg-[#A44259] disabled:opacity-60"
          >
            {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
            Upload New
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleUpload}
          />
        </div>

        <div className="flex-1 overflow-y-auto p-4">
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
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {filtered.map((file) => {
                const url = file.url || `/uploads/${file.filename}`;
                return (
                  <button
                    key={url}
                    type="button"
                    onClick={() => {
                      onSelect?.(url);
                      onClose?.();
                    }}
                    className="group overflow-hidden rounded-xl border border-[#E6DCDF] bg-[#FAF7F5] text-left transition hover:border-[#C25972] hover:shadow-md"
                  >
                    <div className="aspect-square overflow-hidden bg-white">
                      <img
                        src={url}
                        alt={file.filename || 'media'}
                        loading="lazy"
                        className="h-full w-full object-cover transition group-hover:scale-105"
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
      </div>
    </div>
  );
}
