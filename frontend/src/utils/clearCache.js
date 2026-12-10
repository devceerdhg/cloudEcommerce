export async function clearAppCache(queryClient) {
  if (queryClient) {
    queryClient.removeQueries({ type: 'inactive' });
    await queryClient.invalidateQueries();
  }

  try {
    sessionStorage.removeItem('maison-rose-quick-order');
  } catch {
    // ignore storage errors
  }

  if (typeof window !== 'undefined' && 'caches' in window) {
    try {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((key) => window.caches.delete(key)));
    } catch {
      // ignore CacheStorage errors
    }
  }
}
