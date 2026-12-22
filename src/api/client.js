const API_BASE = import.meta.env.VITE_API_URL || '';

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || data.message || `Request failed (${response.status})`);
    error.status = response.status;
    error.payload = data;
    throw error;
  }
  return data;
}

export function fetchHealth() {
  return requestJson('/api/health');
}

export function fetchProducts(params = {}) {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'All') query.set('category', params.category);
  if (params.search) query.set('search', params.search);
  if (params.maxPrice !== undefined) query.set('maxPrice', String(params.maxPrice));
  if (params.sort) query.set('sort', params.sort);
  const qs = query.toString();
  return requestJson(`/api/products${qs ? `?${qs}` : ''}`);
}

export function fetchCatalogMeta() {
  return requestJson('/api/catalog-meta');
}

export function fetchWishlist() {
  return requestJson('/api/wishlist');
}

export function toggleWishlistApi(productId) {
  return requestJson(`/api/wishlist/${encodeURIComponent(productId)}`, {
    method: 'POST',
  });
}

export function validatePromoApi(code, subtotal) {
  return requestJson('/api/promo/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal }),
  });
}

export function createOrderApi(payload) {
  return requestJson('/api/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchOrdersApi() {
  return requestJson('/api/orders');
}
