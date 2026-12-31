import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  ExternalLink,
  Images,
  LayoutTemplate,
  Pencil,
  Plus,
  Save,
  Trash2,
  Upload,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { CustomSelect } from '../../../components/common/FormControls';
import { useConfirm } from '../../../components/common/ConfirmDialog';
import { AiFunnelClonerModal } from './AiFunnelClonerModal';
import { MenuGroupsManager } from './MenuGroupsManager';
import { MediaPickerModal } from './MediaPickerModal';
import { useAdminMockStore } from '../../../store/adminMockStore';
import { useAuthStore } from '../../../store/authStore';
import { hasPermission } from '../../../utils/permissions';
import { buildThemeHomepageBuilderData, getThemeLabel } from '../../cms/builder/themeHomepageBuilder';

const MENU_LOCATIONS = [
  { id: 'HEADER', label: 'Main Header Menu' },
  { id: 'FOOTER_QUICK', label: 'Footer Quick Links' },
  { id: 'FOOTER_POLICY', label: 'Footer Policies' },
  { id: 'MOBILE', label: 'Mobile Drawer Menu' },
];

export function AdminCmsPanel({ mode = 'pages' }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { confirm } = useConfirm();
  const currentUser = useAuthStore((s) => s.user);
  const canManagePages = hasPermission(currentUser, 'pages.manage');
  const canManagePosts = hasPermission(currentUser, 'posts.manage');
  const canManageMenus = hasPermission(currentUser, 'menus.manage');
  const canUploadMedia = hasPermission(currentUser, 'media.upload');

  const siteThemeConfig = useAdminMockStore((s) => s.siteThemeConfig);
  const activeTheme = siteThemeConfig?.activeTheme || 'default';
  const subTab = mode;

  // --- PAGES STATE ---
  const [pageModal, setPageModal] = useState(null);
  const [savingPage, setSavingPage] = useState(false);
  const [showAiPageCloner, setShowAiPageCloner] = useState(false);
  const [postMediaPickerOpen, setPostMediaPickerOpen] = useState(false);

  // --- POSTS STATE ---
  const [postModal, setPostModal] = useState(null);
  const [savingPost, setSavingPost] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);

  // --- MENUS STATE ---
  const [menuLoc, setMenuLoc] = useState('HEADER');
  const [menuDraft, setMenuDraft] = useState(null);
  const [savingMenu, setSavingMenu] = useState(false);
  const [quickLinkType, setQuickLinkType] = useState('PAGE');
  const [quickCustomLabel, setQuickCustomLabel] = useState('');
  const [quickCustomUrl, setQuickCustomUrl] = useState('');

  const { data: pages = [], isLoading: loadingPages } = useQuery({
    queryKey: ['cms', 'admin', 'pages'],
    queryFn: () => adminApi.getAdminCmsPages(),
    enabled: subTab === 'pages' || (subTab === 'menus' && canManageMenus),
  });

  const { data: posts = [], isLoading: loadingPosts } = useQuery({
    queryKey: ['cms', 'admin', 'posts'],
    queryFn: () => adminApi.getAdminCmsPosts(),
    enabled: subTab === 'posts' || (subTab === 'menus' && canManageMenus),
  });

  const { data: menus = [] } = useQuery({
    queryKey: ['cms', 'admin', 'menus'],
    queryFn: () => adminApi.getAdminCmsMenus(),
    enabled: subTab === 'menus' && canManageMenus,
  });

  const invalidateCms = () => {
    queryClient.invalidateQueries({ queryKey: ['cms'] });
  };

  const activeMenuFromServer = menus.find((m) => m.location === menuLoc) || {
    location: menuLoc,
    name: MENU_LOCATIONS.find((l) => l.id === menuLoc)?.label || menuLoc,
    items: [],
  };
  const currentMenu = menuDraft?.location === menuLoc ? menuDraft : activeMenuFromServer;

  const handleImageUpload = async (setter, field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const files = await adminApi.uploadImages([file], { preset: 'banner' });
      const url = files?.[0]?.url;
      if (url) {
        setter((prev) => ({ ...prev, [field]: url }));
        toast.success('Image uploaded');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploadingImg(false);
      e.target.value = '';
    }
  };

  // --- PAGE HANDLERS ---
  const handleSavePage = async (e, openBuilderAfter = false) => {
    e?.preventDefault?.();
    if (!pageModal?.title?.trim()) {
      toast.error('Page title is required');
      return;
    }
    setSavingPage(true);
    try {
      let saved;
      if (pageModal._id) {
        saved = await adminApi.updateAdminCmsPage(pageModal._id, pageModal);
        toast.success('Page settings updated');
      } else {
        const createPayload = { ...pageModal };
        if (createPayload.isHomepage && !createPayload.builderData) {
          createPayload.builderData = buildThemeHomepageBuilderData(
            activeTheme,
            siteThemeConfig
          );
          toast.success(`Page created with ${getThemeLabel(activeTheme)} homepage layout`);
        } else {
          toast.success('Page created');
        }
        saved = await adminApi.createAdminCmsPage(createPayload);
      }
      setPageModal(null);
      invalidateCms();
      if (openBuilderAfter && saved?._id) {
        navigate(`/admin/pages/builder/${saved._id}`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save page');
    } finally {
      setSavingPage(false);
    }
  };

  const handleDeletePage = async (page) => {
    const ok = await confirm({
      title: 'Delete Page?',
      message: `Delete "${page.title}" (/page/${page.slug})?`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteAdminCmsPage(page._id);
      toast.success('Page deleted');
      invalidateCms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete page');
    }
  };

  // --- POST HANDLERS ---
  const handleSavePost = async (e) => {
    e.preventDefault();
    if (!postModal?.title?.trim()) {
      toast.error('Post title is required');
      return;
    }
    setSavingPost(true);
    try {
      if (postModal._id) {
        await adminApi.updateAdminCmsPost(postModal._id, postModal);
        toast.success('Post updated');
      } else {
        await adminApi.createAdminCmsPost(postModal);
        toast.success('Post published / saved');
      }
      setPostModal(null);
      invalidateCms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save post');
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async (post) => {
    const ok = await confirm({
      title: 'Delete Post?',
      message: `Delete "${post.title}"?`,
      confirmLabel: 'Delete',
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteAdminCmsPost(post._id);
      toast.success('Post deleted');
      invalidateCms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete post');
    }
  };

  // --- MENU HANDLERS ---
  const updateMenuItems = (updater) => {
    setMenuDraft((prev) => {
      const base = prev?.location === menuLoc ? prev : activeMenuFromServer;
      return { ...base, items: updater(base.items || []) };
    });
  };

  const addMenuItem = (label, url, type = 'CUSTOM') => {
    if (!label || !url) return;
    updateMenuItems((items) => [
      ...items,
      { id: `mi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, label, url, type, badge: '', openInNewTab: false, children: [] },
    ]);
  };

  const moveMenuItem = (idx, dir) => {
    updateMenuItems((items) => {
      const next = [...items];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return items;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSaveMenu = async () => {
    setSavingMenu(true);
    try {
      await adminApi.saveAdminCmsMenu(menuLoc, currentMenu);
      toast.success('Navigation menu saved & live!');
      setMenuDraft(null);
      invalidateCms();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save menu');
    } finally {
      setSavingMenu(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      {(subTab === 'pages' || subTab === 'posts') && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium text-slate-500">
            {subTab === 'pages'
              ? `Total Pages: ${pages.length}`
              : `Total Posts & Updates: ${posts.length}`}
          </p>
          {subTab === 'pages' && canManagePages && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAiPageCloner(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CBD3] bg-[#F9EEF1] px-3.5 py-2 text-xs font-semibold text-[#1F171A] hover:border-[#C25972]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5 text-[#C25972]" /> AI Clone Page
              </button>
              <button
                type="button"
                onClick={() =>
                  setPageModal({
                    title: '',
                    slug: '',
                    excerpt: '',
                    layoutMode: 'DEFAULT',
                    isHomepage: false,
                    hideAnnouncementBar: false,
                    template: 'DEFAULT',
                    status: 'DRAFT',
                    seoTitle: '',
                    seoDescription: '',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-[#C25972]"
              >
                <Plus className="h-3.5 w-3.5" /> Create Page
              </button>
            </div>
          )}
          {subTab === 'posts' && canManagePosts && (
            <button
              type="button"
              onClick={() =>
                setPostModal({
                  title: '',
                  slug: '',
                  category: 'Updates',
                  tags: '',
                  excerpt: '',
                  content: '',
                  coverImage: '',
                  status: 'PUBLISHED',
                  isFeatured: false,
                  seoTitle: '',
                  seoDescription: '',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" /> Create Post / Update
            </button>
          )}
        </div>
      )}

      {/* TAB 1: PAGES */}
      {subTab === 'pages' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {loadingPages ? (
              <div className="px-4 py-8 text-center text-xs text-slate-400">Loading pages...</div>
            ) : pages.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-slate-400">No pages created yet.</div>
            ) : (
              pages.map((p) => (
                <div key={p._id} className="space-y-2.5 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-900">{p.title}</span>
                        {p.isHomepage && (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                            Home
                          </span>
                        )}
                      </div>
                      <a
                        href={`/page/${p.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 break-all font-mono text-[11px] text-indigo-600 hover:underline"
                      >
                        /page/{p.slug} <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        p.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                      {p.layoutMode || 'DEFAULT'}
                    </span>
                    {canManagePages && (
                      <div className="flex items-center gap-1.5">
                        {p.renderMode === 'raw_html' ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/pages/html-editor/${p._id}`)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#1F171A] px-2.5 text-[11px] font-semibold text-white"
                          >
                            <Code2 className="h-3 w-3" /> HTML
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/pages/builder/${p._id}`)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#1F171A] px-2.5 text-[11px] font-semibold text-white"
                          >
                            <LayoutTemplate className="h-3 w-3" /> Builder
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPageModal({ ...p })}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700"
                        >
                          <Pencil className="h-3 w-3" /> Settings
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePage(p)}
                          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Page Title</th>
                  <th className="px-5 py-3">URL Path</th>
                  <th className="px-5 py-3">Layout Mode</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingPages ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                      Loading pages...
                    </td>
                  </tr>
                ) : pages.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      No pages created yet.
                    </td>
                  </tr>
                ) : (
                  pages.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-semibold text-slate-900">
                        <div className="flex items-center gap-2">
                          <span>{p.title}</span>
                          {p.isHomepage && (
                            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-bold uppercase text-amber-800">
                              Home
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3 font-mono text-[11px] text-indigo-600">
                        <a href={`/page/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:underline">
                          /page/{p.slug} <ExternalLink className="h-3 w-3" />
                        </a>
                      </td>
                      <td className="px-5 py-3">
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {p.layoutMode || 'DEFAULT'}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            p.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {canManagePages && (
                          <div className="inline-flex items-center gap-1.5">
                            {p.renderMode === 'raw_html' ? (
                              <button
                                type="button"
                                onClick={() => navigate(`/admin/pages/html-editor/${p._id}`)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1F171A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B76E79]"
                              >
                                <Code2 className="h-3 w-3" /> HTML Editor
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => navigate(`/admin/pages/builder/${p._id}`)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1F171A] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#B76E79]"
                              >
                                <LayoutTemplate className="h-3 w-3" /> Builder
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setPageModal({ ...p })}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Pencil className="h-3 w-3" /> Settings
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePage(p)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: POSTS & UPDATES */}
      {subTab === 'posts' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* Mobile Cards */}
          <div className="divide-y divide-slate-100 md:hidden">
            {loadingPosts ? (
              <div className="px-4 py-8 text-center text-xs text-slate-400">Loading posts...</div>
            ) : posts.length === 0 ? (
              <div className="px-4 py-10 text-center text-xs text-slate-400">
                No posts or updates published yet.
              </div>
            ) : (
              posts.map((post) => (
                <div key={post._id} className="space-y-2.5 p-4 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{post.title}</p>
                      <a
                        href={`/updates/${post.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 break-all font-mono text-[10px] text-indigo-600 hover:underline"
                      >
                        /updates/{post.slug} <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                      </a>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        post.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {post.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {post.category} · {post.views || 0} views
                    </span>
                    {canManagePosts && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPostModal({
                              ...post,
                              tags: Array.isArray(post.tags) ? post.tags.join(', ') : post.tags || '',
                            })
                          }
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Post / Update Title</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Views</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingPosts ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                      Loading posts...
                    </td>
                  </tr>
                ) : posts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                      No posts or updates published yet. Click &ldquo;Create Post / Update&rdquo; to publish news, offers, or guides.
                    </td>
                  </tr>
                ) : (
                  posts.map((post) => (
                    <tr key={post._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-900">{post.title}</p>
                        <a
                          href={`/updates/${post.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-indigo-600 hover:underline"
                        >
                          /updates/{post.slug} <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </td>
                      <td className="px-5 py-3 text-slate-600">{post.category}</td>
                      <td className="px-5 py-3 tabular-nums text-slate-600">{post.views || 0}</td>
                      <td className="px-5 py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            post.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {post.status}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right">
                        {canManagePosts && (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setPostModal({
                                  ...post,
                                  tags: Array.isArray(post.tags) ? post.tags.join(', ') : post.tags || '',
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePost(post)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MENU GROUPS & DRAG-AND-DROP BUILDER */}
      {subTab === 'menus' &&
        (canManageMenus ? (
          <MenuGroupsManager pages={pages} posts={posts} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
            You do not have permission to manage navigation menus.
          </div>
        ))}

      {/* MODAL: PAGE EDITOR */}
      {pageModal && canManagePages && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setPageModal(null)} />
          <form onSubmit={handleSavePage} className="relative flex max-h-[calc(100dvh-1.25rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[92dvh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">
                {pageModal._id ? `Edit Page: ${pageModal.title}` : 'Create New Page'}
              </h3>
              <button type="button" onClick={() => setPageModal(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Page Title *</label>
                  <input
                    required
                    value={pageModal.title}
                    onChange={(e) => setPageModal((p) => ({ ...p, title: e.target.value }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">URL Slug</label>
                  <input
                    value={pageModal.slug}
                    onChange={(e) => setPageModal((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="auto-generated-from-title"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Status</label>
                  <CustomSelect
                    value={pageModal.status}
                    onChange={(v) => setPageModal((p) => ({ ...p, status: v }))}
                    options={[
                      { value: 'PUBLISHED', label: 'Published (Live)' },
                      { value: 'DRAFT', label: 'Draft (Hidden)' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Template</label>
                  <CustomSelect
                    value={pageModal.template}
                    onChange={(v) => setPageModal((p) => ({ ...p, template: v }))}
                    options={[
                      { value: 'DEFAULT', label: 'Default Page' },
                      { value: 'POLICY', label: 'Policy / Legal Document' },
                      { value: 'FULL_WIDTH', label: 'Full Width Showcase' },
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Short Summary / Subtitle</label>
                <input
                  value={pageModal.excerpt || ''}
                  onChange={(e) => setPageModal((p) => ({ ...p, excerpt: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Layout Mode</label>
                <CustomSelect
                  value={pageModal.layoutMode || 'DEFAULT'}
                  onChange={(v) => setPageModal((p) => ({ ...p, layoutMode: v }))}
                  options={[
                    { value: 'DEFAULT', label: 'Default (Header + Footer)' },
                    { value: 'CANVAS', label: 'Canvas (No Header / Footer)' },
                    { value: 'HEADER_ONLY', label: 'Header Only' },
                    { value: 'FOOTER_ONLY', label: 'Footer Only' },
                  ]}
                />
              </div>

              <div className="flex flex-wrap gap-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(pageModal.isHomepage)}
                    onChange={(e) => setPageModal((p) => ({ ...p, isHomepage: e.target.checked }))}
                  />
                  Set as Store Homepage (/)
                </label>
                <label className="flex items-center gap-2 font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(pageModal.hideAnnouncementBar)}
                    onChange={(e) =>
                      setPageModal((p) => ({ ...p, hideAnnouncementBar: e.target.checked }))
                    }
                  />
                  Hide Announcement Bar
                </label>
              </div>

              <div className="rounded-xl border border-dashed border-[#B76E79]/50 bg-[#FAF7F5] p-3 text-[11px] text-[#4A3F43]">
                Page content is designed visually inside the <strong>Drag &amp; Drop Page Builder</strong> — no plain text box needed.
              </div>

              <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">SEO Title</label>
                  <input
                    value={pageModal.seoTitle || ''}
                    onChange={(e) => setPageModal((p) => ({ ...p, seoTitle: e.target.value }))}
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">SEO Description</label>
                  <input
                    value={pageModal.seoDescription || ''}
                    onChange={(e) => setPageModal((p) => ({ ...p, seoDescription: e.target.value }))}
                    className="min-h-[36px] w-full rounded-xl border border-slate-200 bg-white px-3"
                  />
                </div>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
              <button type="button" onClick={() => setPageModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingPage} className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50">
                {savingPage ? 'Saving...' : 'Save Settings'}
              </button>
              <button
                type="button"
                disabled={savingPage}
                onClick={(e) => handleSavePage(e, true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F171A] px-5 py-2 text-xs font-semibold text-white hover:bg-[#B76E79]"
              >
                <LayoutTemplate className="h-3.5 w-3.5" />
                {pageModal._id ? 'Save & Open Builder' : 'Create & Open Builder'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: POST / UPDATE EDITOR */}
      {postModal && canManagePosts && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-3">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setPostModal(null)} />
          <form onSubmit={handleSavePost} className="relative flex max-h-[calc(100dvh-1.25rem)] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl sm:max-h-[92dvh]">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">
                {postModal._id ? `Edit Post: ${postModal.title}` : 'Create Post / Store Update'}
              </h3>
              <button type="button" onClick={() => setPostModal(null)}>
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 text-xs">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Post Title *</label>
                  <input
                    required
                    value={postModal.title}
                    onChange={(e) => setPostModal((p) => ({ ...p, title: e.target.value }))}
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Category</label>
                  <CustomSelect
                    value={postModal.category || 'Updates'}
                    onChange={(v) => setPostModal((p) => ({ ...p, category: v }))}
                    options={[
                      { value: 'Updates', label: 'Updates & Announcements' },
                      { value: 'Style Guide', label: 'Style & Buying Guide' },
                      { value: 'Offers', label: 'Offers & Deals' },
                      { value: 'News', label: 'Company News' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Status</label>
                  <CustomSelect
                    value={postModal.status}
                    onChange={(v) => setPostModal((p) => ({ ...p, status: v }))}
                    options={[
                      { value: 'PUBLISHED', label: 'Published (Live)' },
                      { value: 'DRAFT', label: 'Draft' },
                    ]}
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Tags (comma-separated)</label>
                  <input
                    value={postModal.tags || ''}
                    onChange={(e) => setPostModal((p) => ({ ...p, tags: e.target.value }))}
                    placeholder="eid, new-arrival, guide"
                    className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Cover Image</label>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <input
                      value={postModal.coverImage || ''}
                      onChange={(e) => setPostModal((p) => ({ ...p, coverImage: e.target.value }))}
                      placeholder="https://..."
                      className="min-h-[38px] min-w-0 w-full rounded-xl border border-slate-200 px-3 sm:w-auto sm:flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setPostMediaPickerOpen(true)}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Images className="h-3.5 w-3.5" />
                      Gallery
                    </button>
                    {canUploadMedia && (
                      <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-xl bg-slate-900 px-3 text-[11px] font-semibold text-white">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingImg ? '...' : 'Upload'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleImageUpload(setPostModal, 'coverImage', e)}
                        />
                      </label>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Short Excerpt</label>
                <input
                  value={postModal.excerpt || ''}
                  onChange={(e) => setPostModal((p) => ({ ...p, excerpt: e.target.value }))}
                  className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                />
              </div>

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Article / Update Content</label>
                <textarea
                  rows={7}
                  value={postModal.content || ''}
                  onChange={(e) => setPostModal((p) => ({ ...p, content: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 p-3 leading-relaxed"
                />
              </div>

              <label className="flex items-center gap-2 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(postModal.isFeatured)}
                  onChange={(e) => setPostModal((p) => ({ ...p, isFeatured: e.target.checked }))}
                />
                Feature this post at the top of Updates &amp; Blog
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3">
              <button type="button" onClick={() => setPostModal(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={savingPost} className="rounded-xl bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-indigo-600">
                {savingPost ? 'Saving...' : 'Save Post'}
              </button>
            </div>
          </form>
        </div>
      )}
      <AiFunnelClonerModal
        open={showAiPageCloner}
        onClose={() => setShowAiPageCloner(false)}
        targetContext="PAGE"
        onCreatePage={(createdPage, warnings) => {
          setShowAiPageCloner(false);
          invalidateCms();
          if (createdPage?.renderMode === 'raw_html' && createdPage?._id) {
            navigate(`/admin/pages/html-editor/${createdPage._id}`);
            return;
          }
          if (createdPage?._id) {
            navigate(`/admin/pages/builder/${createdPage._id}`, {
              state: { aiWarnings: warnings || [] },
            });
          }
        }}
      />
      <MediaPickerModal
        open={postMediaPickerOpen}
        onClose={() => setPostMediaPickerOpen(false)}
        title="Select Cover Image from Gallery"
        onSelect={(url) => {
          setPostModal((p) => (p ? { ...p, coverImage: url } : p));
          setPostMediaPickerOpen(false);
        }}
      />
    </div>
  );
}
