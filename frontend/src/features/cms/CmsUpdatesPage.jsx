import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Eye, Newspaper, Search } from 'lucide-react';
import { adminApi } from '../../api/admin.api';

export function CmsUpdatesPage() {
  const { slug } = useParams();
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');

  const { data: singlePost, isLoading: loadingSingle } = useQuery({
    queryKey: ['cms', 'public', 'post', slug],
    queryFn: () => adminApi.getPublicCmsPost(slug),
    enabled: Boolean(slug),
  });

  const { data: posts = [], isLoading: loadingList } = useQuery({
    queryKey: ['cms', 'public', 'posts', category, q],
    queryFn: () => adminApi.getPublicCmsPosts({ category, q }),
    enabled: !slug,
  });

  if (slug) {
    if (loadingSingle) {
      return (
        <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-ink-muted">
          Loading article...
        </div>
      );
    }
    if (!singlePost) {
      return (
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-ink">Post Not Found</h1>
          <Link to="/updates" className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-rose-brand hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Updates
          </Link>
        </div>
      );
    }
    return (
      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link to="/updates" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-ink-muted hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" /> All Updates &amp; Articles
        </Link>
        <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-2xs">
          {singlePost.coverImage && (
            <img
              src={singlePost.coverImage}
              alt={singlePost.title}
              className="max-h-[420px] w-full object-cover"
            />
          )}
          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-ink-muted">
              <span className="rounded-full bg-rose-tint px-2.5 py-0.5 font-bold text-rose-brand">
                {singlePost.category}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {new Date(singlePost.publishedAt || singlePost.createdAt).toLocaleDateString()}
              </span>
              <span className="inline-flex items-center gap-1">
                <Eye className="h-3 w-3" /> {singlePost.views || 0} views
              </span>
            </div>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-ink sm:text-4xl">
              {singlePost.title}
            </h1>
            {singlePost.excerpt && (
              <p className="mt-2 text-sm font-medium text-ink-muted">{singlePost.excerpt}</p>
            )}
            <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {singlePost.content}
            </div>
            {singlePost.tags?.length > 0 && (
              <div className="mt-8 flex flex-wrap gap-1.5 border-t border-line pt-4">
                {singlePost.tags.map((t) => (
                  <span key={t} className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-medium text-slate-600">
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-rose-brand">
            <Newspaper className="h-3.5 w-3.5" /> Store Journal &amp; Updates
          </span>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink sm:text-4xl">
            News, Guides &amp; Announcements
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search updates..."
              className="min-h-[38px] rounded-full border border-line bg-white pr-4 pl-9 text-xs outline-none focus:border-ink"
            />
          </div>
          {['', 'Updates', 'Style Guide', 'Offers', 'News'].map((cat) => (
            <button
              key={cat || 'all'}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                category === cat
                  ? 'bg-ink text-white'
                  : 'border border-line bg-white text-ink-muted hover:text-ink'
              }`}
            >
              {cat || 'All'}
            </button>
          ))}
        </div>
      </div>

      {loadingList ? (
        <p className="py-12 text-center text-sm text-ink-muted">Loading updates...</p>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl border border-line bg-white py-16 text-center text-sm text-ink-muted">
          No updates or articles published yet.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post._id}
              to={`/updates/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xs transition hover:-translate-y-0.5 hover:shadow-md"
            >
              {post.coverImage ? (
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="h-48 w-full object-cover transition duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-48 items-center justify-center bg-rose-tint/40 text-rose-brand">
                  <Newspaper className="h-10 w-10 opacity-40" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-rose-brand">
                  <span>{post.category}</span>
                  <span className="text-ink-muted">
                    {new Date(post.publishedAt || post.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="mt-2 line-clamp-2 font-serif text-lg font-semibold text-ink group-hover:text-rose-brand">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-ink-muted">{post.excerpt}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
