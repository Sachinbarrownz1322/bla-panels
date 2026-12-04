const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const PANELS_BASE_URL =
  process.env.NEXT_PUBLIC_PANELS_URL || 'http://localhost:3001';

export const WEBSITE_BASE_URL =
  process.env.NEXT_PUBLIC_WEBSITE_URL || 'http://localhost:3000';

export function resolveCmsMediaUrl(url, { fallbackToWebsite = false } = {}) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;

  const hostUploadMatch = trimmed.match(
    /^https?:\/\/(?:localhost(?::\d+)?|127\.0\.0\.1(?::\d+)?|[^/]+\.onrender\.com)(\/uploads\/.*)$/i
  );
  if (hostUploadMatch) {
    return `${BACKEND_ORIGIN}${hostUploadMatch[1]}`;
  }

  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/api/')) {
    return `${BACKEND_ORIGIN}${trimmed}`;
  }
  return fallbackToWebsite
    ? `${WEBSITE_BASE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`
    : trimmed;
}

export async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const headers = { ...(options.headers || {}) };
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (isFormData) {
    delete headers['Content-Type'];
    delete headers['content-type'];
  } else if (!headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(url, {
    ...options,
    credentials: 'include',
    headers,
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const firstErr = data?.errors?.[0]?.message;
    const err = new Error(firstErr || data?.message || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}
