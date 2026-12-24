import { create } from 'zustand';
import toast from 'react-hot-toast';
import { adminApi } from '../api/admin.api';

const STORAGE_KEY = 'wp_sync_status_v1';

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    // If browser was hard-reloaded mid-run, mark as interrupted so user sees last progress cleanly
    const cleanJob = (job) => {
      if (!job) return null;
      if (job.status === 'RUNNING') {
        return {
          ...job,
          status: 'INTERRUPTED',
          phase: 'Page was reloaded during import. Last completed batch is saved.',
        };
      }
      return job;
    };
    return {
      catalogJob: cleanJob(parsed.catalogJob),
      ordersJob: cleanJob(parsed.ordersJob),
      lastSiteUrl: String(parsed.lastSiteUrl || ''),
      dismissedPill: Boolean(parsed.dismissedPill),
    };
  } catch {
    return null;
  }
}

function persistState(catalogJob, ordersJob, lastSiteUrl, dismissedPill = false) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        catalogJob,
        ordersJob,
        lastSiteUrl: lastSiteUrl || '',
        dismissedPill: Boolean(dismissedPill),
      })
    );
  } catch {
    // ignore storage quota errors
  }
}

const initial = loadPersisted() || {};

export const useWpSyncStore = create((set, get) => ({
  catalogJob: initial.catalogJob || null,
  ordersJob: initial.ordersJob || null,
  lastSiteUrl: initial.lastSiteUrl || '',
  dismissedPill: Boolean(initial.dismissedPill),

  setDismissedPill: (val) =>
    set((s) => {
      const next = Boolean(val);
      persistState(s.catalogJob, s.ordersJob, s.lastSiteUrl, next);
      return { dismissedPill: next };
    }),

  clearCatalogJob: () => {
    set((s) => {
      persistState(null, s.ordersJob, s.lastSiteUrl, s.dismissedPill);
      return { catalogJob: null };
    });
  },

  clearOrdersJob: () => {
    set((s) => {
      persistState(s.catalogJob, null, s.lastSiteUrl, s.dismissedPill);
      return { ordersJob: null };
    });
  },

  startCatalogImport: async ({
    credentials,
    selectedCategoryIds = [],
    selectedProductIds = [],
    options = {},
  }) => {
    if (get().catalogJob?.status === 'RUNNING') {
      toast.error('Catalog import is already running.');
      return;
    }

    const totalItems = selectedCategoryIds.length + selectedProductIds.length;
    if (totalItems === 0) {
      toast.error('Select at least one category or product to import');
      return;
    }

    const agg = {
      categoriesCreated: 0,
      categoriesUpdated: 0,
      categoriesSkipped: 0,
      categoryHierarchyLinked: 0,
      productsCreated: 0,
      productsUpdated: 0,
      productsSkipped: 0,
      imagesOptimized: 0,
      variationImagesOptimized: 0,
      variationsImported: 0,
      errors: [],
    };

    const merge = (s) => {
      if (!s) return;
      agg.categoriesCreated += s.categoriesCreated || 0;
      agg.categoriesUpdated += s.categoriesUpdated || 0;
      agg.categoriesSkipped += s.categoriesSkipped || 0;
      agg.categoryHierarchyLinked += s.categoryHierarchyLinked || 0;
      agg.productsCreated += s.productsCreated || 0;
      agg.productsUpdated += s.productsUpdated || 0;
      agg.productsSkipped += s.productsSkipped || 0;
      agg.imagesOptimized += s.imagesOptimized || 0;
      agg.variationImagesOptimized += s.variationImagesOptimized || 0;
      agg.variationsImported += s.variationsImported || 0;
      if (Array.isArray(s.errors) && s.errors.length) agg.errors.push(...s.errors);
    };

    const updateJob = (patch) => {
      set((state) => {
        const next = {
          ...(state.catalogJob || {}),
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const siteUrl = credentials?.siteUrl || state.lastSiteUrl;
        persistState(next, state.ordersJob, siteUrl);
        return { catalogJob: next, lastSiteUrl: siteUrl, dismissedPill: false };
      });
    };

    let done = 0;
    updateJob({
      status: 'RUNNING',
      percent: 5,
      phase: 'Starting catalog import...',
      completedItems: 0,
      totalItems,
      summary: { ...agg },
      startedAt: new Date().toISOString(),
      error: null,
    });

    try {
      if (selectedCategoryIds.length > 0) {
        updateJob({
          percent: Math.max(5, Math.round((done / totalItems) * 100)),
          phase: `Importing ${selectedCategoryIds.length} category(ies) with hierarchy...`,
          completedItems: done,
          summary: { ...agg },
        });
        const catRes = await adminApi.importWpSelected({
          ...credentials,
          selectedCategoryIds,
          selectedProductIds: [],
          options,
        });
        merge(catRes?.summary);
        done += selectedCategoryIds.length;
      }

      const BATCH_SIZE = 5;
      for (let i = 0; i < selectedProductIds.length; i += BATCH_SIZE) {
        const batch = selectedProductIds.slice(i, i + BATCH_SIZE);
        updateJob({
          percent: Math.max(8, Math.round((done / totalItems) * 100)),
          phase: `Importing products ${i + 1}–${Math.min(i + batch.length, selectedProductIds.length)} of ${selectedProductIds.length}...`,
          completedItems: done,
          summary: { ...agg },
        });
        const prodRes = await adminApi.importWpSelected({
          ...credentials,
          selectedCategoryIds: [],
          selectedProductIds: batch,
          options,
        });
        merge(prodRes?.summary);
        done += batch.length;
      }

      updateJob({
        status: 'COMPLETED',
        percent: 100,
        phase: 'Catalog import completed!',
        completedItems: totalItems,
        summary: { ...agg },
        finishedAt: new Date().toISOString(),
      });
      toast.success('WordPress catalog import completed!');
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Catalog import failed';
      updateJob({
        status: 'FAILED',
        phase: msg,
        completedItems: done,
        summary: { ...agg },
        error: msg,
        finishedAt: new Date().toISOString(),
      });
      toast.error(msg);
    }
  },

  startOrdersImport: async ({
    credentials,
    selectedOrderIds = null, // null = auto-fetch ALL matching order IDs!
    filters = {},
    overwriteExisting = false,
    onCompleted = null,
  }) => {
    if (get().ordersJob?.status === 'RUNNING') {
      toast.error('Orders import is already running.');
      return;
    }

    const agg = {
      ordersCreated: 0,
      ordersUpdated: 0,
      ordersSkipped: 0,
      totalRevenueImported: 0,
      earliestDate: null,
      latestDate: null,
      errors: [],
    };

    const updateJob = (patch) => {
      set((state) => {
        const next = {
          ...(state.ordersJob || {}),
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const siteUrl = credentials?.siteUrl || state.lastSiteUrl;
        persistState(state.catalogJob, next, siteUrl);
        return { ordersJob: next, lastSiteUrl: siteUrl, dismissedPill: false };
      });
    };

    updateJob({
      status: 'RUNNING',
      percent: 2,
      phase: selectedOrderIds
        ? 'Preparing selected orders...'
        : 'Starting fast page-by-page order import...',
      completedItems: 0,
      totalItems: selectedOrderIds?.length || 0,
      summary: { ...agg },
      startedAt: new Date().toISOString(),
      error: null,
    });

    const mergeSummary = (s = {}) => {
      agg.ordersCreated += s.ordersCreated || 0;
      agg.ordersUpdated += s.ordersUpdated || 0;
      agg.ordersSkipped += s.ordersSkipped || 0;
      agg.totalRevenueImported += s.totalRevenueImported || 0;
      if (s.earliestDate && (!agg.earliestDate || s.earliestDate < agg.earliestDate)) {
        agg.earliestDate = s.earliestDate;
      }
      if (s.latestDate && (!agg.latestDate || s.latestDate > agg.latestDate)) {
        agg.latestDate = s.latestDate;
      }
      if (Array.isArray(s.errors) && s.errors.length) agg.errors.push(...s.errors);
    };

    let done = 0;
    let total = selectedOrderIds?.length || 0;

    try {
      if (Array.isArray(selectedOrderIds)) {
        // Selected order IDs mode
        const BATCH_SIZE = 50;
        for (let i = 0; i < selectedOrderIds.length; i += BATCH_SIZE) {
          const batch = selectedOrderIds.slice(i, i + BATCH_SIZE);
          updateJob({
            percent: Math.max(5, Math.round((done / total) * 100)),
            phase: `Importing orders ${i + 1}–${Math.min(i + batch.length, total)} of ${total}...`,
            completedItems: done,
            totalItems: total,
            summary: { ...agg },
          });
          const res = await adminApi.importWpOrders({
            ...credentials,
            selectedOrderIds: batch,
            options: { overwriteExisting },
          });
          mergeSummary(res?.summary);
          done += batch.length;
        }
      } else {
        // Fast page-by-page streaming mode — supports up to 1,000,000 orders safely!
        let page = 1;
        let totalPages = 1;
        const PER_PAGE = 100;
        const MAX_PAGES = 10000;

        while (page <= totalPages && page <= MAX_PAGES) {
          const res = await adminApi.importWpOrdersPage({
            ...credentials,
            ...filters,
            page,
            perPage: PER_PAGE,
            options: { overwriteExisting },
          });
          totalPages = Number(res?.totalPages || 1);
          total = Number(res?.totalOrders || total || 0);
          const fetchedCount = Number(res?.fetchedCount || 0);
          mergeSummary(res?.summary);
          done += fetchedCount;

          const pct =
            total > 0
              ? Math.min(99, Math.max(2, Math.round((done / total) * 100)))
              : Math.min(99, Math.round((page / Math.max(1, totalPages)) * 100));

          updateJob({
            percent: pct,
            phase: `Imported page ${page}/${totalPages} (${done}${total ? ` / ${total}` : ''} orders)...`,
            completedItems: done,
            totalItems: total,
            summary: { ...agg },
          });

          if (fetchedCount === 0) break;
          page += 1;
        }
      }

      if (done === 0 && agg.ordersCreated === 0 && agg.ordersSkipped === 0) {
        updateJob({
          status: 'COMPLETED',
          percent: 100,
          phase: 'No matching orders found on WordPress.',
          completedItems: 0,
          totalItems: 0,
          summary: { ...agg },
          finishedAt: new Date().toISOString(),
        });
        toast.success('No matching orders found.');
        return;
      }

      updateJob({
        status: 'COMPLETED',
        percent: 100,
        phase: 'Orders & Sales Analytics import completed!',
        completedItems: done,
        totalItems: total || done,
        summary: { ...agg },
        finishedAt: new Date().toISOString(),
      });
      toast.success(
        `Imported ${agg.ordersCreated} new & ${agg.ordersUpdated} updated order(s). Analytics updated!`
      );
      if (typeof onCompleted === 'function') onCompleted(agg);
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Orders import failed';
      updateJob({
        status: 'FAILED',
        phase: msg,
        completedItems: done,
        totalItems: total,
        summary: { ...agg },
        error: msg,
        finishedAt: new Date().toISOString(),
      });
      toast.error(msg);
    }
  },
}));
