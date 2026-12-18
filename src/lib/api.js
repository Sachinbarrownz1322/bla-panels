const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

export const PANELS_BASE_URL =
  process.env.NEXT_PUBLIC_PANELS_URL || 'http://localhost:3001';

export const WEBSITE_BASE_URL =
  process.env.NEXT_PUBLIC_WEBSITE_URL || 'http://localhost:3000';

function getFriendlyError(status, data, endpoint) {
  const candidate = data?.errors?.[0]?.message || data?.message;
  const safeCandidate = typeof candidate === 'string' ? candidate.trim() : '';
  const looksTechnical = /\b(stack trace|uncaught exception|mongo(?:db|server)?error|mongoose|e11000|cast to objectid|syntaxerror|referenceerror|typeerror|rangeerror|\b at [\w.$]+ \(|node_modules|node:internal|\.js:\d+:\d+|internal server error|duplicate key|authorization header|jwt|bearer token|econnrefused|enotfound|enoent|eacces)\b/i.test(safeCandidate)
    || /(?:[A-Z]:\\|\/(?:home|app|var\/www|srv|opt|workspace)\/)/i.test(safeCandidate)
    || /\n\s*at\s/.test(safeCandidate);
  if (status === 401 && /\/auth\/login(?:\?|$)/i.test(endpoint)) return 'Invalid email or password.';
  if (status === 401) return 'Your session has expired. Please sign in again.';
  if (safeCandidate && !looksTechnical && status >= 400 && status < 500) return safeCandidate;

  if (status === 400 || status === 422) return 'Please check the information and try again.';
  if (status === 403) return "You don't have permission to do that.";
  if (status === 404) return "The requested information couldn't be found.";
  if (status === 409) return 'This action conflicts with the current information. Refresh and try again.';
  if (status === 410 && data?.code === 'ASSESSMENT_DISABLED') return 'This assessment is temporarily unavailable.';
  if (status === 410) return 'This item is no longer available.';
  if (status === 429) return 'Too many requests. Please wait a moment and try again.';
  if (status === 502 || status === 503 || status === 504 || status >= 500) return 'The service is temporarily unavailable. Please try again later.';
  return safeCandidate || 'Something went wrong. Please try again.';
}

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
  if (typeof window !== 'undefined' && !headers['Authorization'] && !headers['authorization']) {
    if (window.location.hash && window.location.hash.includes('token=')) {
      const hashParams = new URLSearchParams(window.location.hash.slice(1));
      const hashToken = hashParams.get('token');
      if (hashToken) {
        window.localStorage.setItem('bla_auth_token', hashToken);
        hashParams.delete('token');
        const nextHash = hashParams.toString();
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash ? `#${nextHash}` : ''}`);
      }
    }
    const storedToken = window.localStorage.getItem('bla_auth_token');
    if (storedToken) {
      headers['Authorization'] = `Bearer ${storedToken}`;
    }
  }
  const { timeoutMs = 60000, signal: callerSignal, responseType, ...requestOptions } = options;
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (isFormData) {
    delete headers['Content-Type'];
    delete headers['content-type'];
  } else if (!headers['Content-Type'] && !headers['content-type']) {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = Number.isFinite(timeoutMs) && timeoutMs > 0
    ? setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs)
    : null;
  const abortFromCaller = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) abortFromCaller();
  else callerSignal?.addEventListener('abort', abortFromCaller, { once: true });
  try {
    response = await fetch(url, {
      ...requestOptions,
      credentials: 'include',
      headers,
      signal: controller.signal,
    });
  } catch (cause) {
    const message = timedOut
      ? 'The request took too long. Please try again.'
      : cause?.name === 'AbortError'
        ? 'The request was cancelled. Please try again.'
        : 'Unable to connect to the server. Please check your internet connection.';
    const error = new Error(message);
    error.status = 0;
    error.data = null;
    error.cause = cause;
    throw error;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
    callerSignal?.removeEventListener('abort', abortFromCaller);
  }

  let data = null;
  if (responseType === 'blob') {
    data = await response.blob();
  } else {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && typeof window !== 'undefined') {
      window.localStorage.removeItem('bla_auth_token');
    }
    const err = new Error(getFriendlyError(response.status, data, endpoint));
    err.status = response.status;
    err.data = data;
    err.code = data?.code;
    throw err;
  }

  if (typeof window !== 'undefined') {
    if (/\/auth\/logout(?:\?|$)/i.test(endpoint)) {
      window.localStorage.removeItem('bla_auth_token');
    } else if (data?.token) {
      window.localStorage.setItem('bla_auth_token', data.token);
    }
  }

  return data;
}
