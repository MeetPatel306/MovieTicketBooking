const BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/$/, '');

const listeners = new Set();
let slowRequests = 0;
const setSlow = (change) => {
  slowRequests += change;
  listeners.forEach((notify) => notify());
};
export const slow = {
  subscribe: (notify) => {
    listeners.add(notify);
    return () => listeners.delete(notify);
  },
  get: () => slowRequests > 0,
};

// Render's free plan puts the server to sleep when nobody uses it. Waking it takes up to a minute,
// so start as soon as the site opens, before the visitor needs it.
export const wakeServer = () => fetch(`${BASE}/health`).catch(() => {});

// Calls the back end. Throws an Error whose message can be shown to the visitor as it is.
export async function api(path, { method = 'GET', body, token } = {}) {
  let isSlow = false;
  const timer = setTimeout(() => {
    isSlow = true;
    setSlow(1);
  }, 4000);

  try {
    const res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(90_000),
    }).catch(() => {
      throw new Error('Could not reach the server. Check your connection and try again.');
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw Object.assign(new Error(data.message || 'The server had a problem. Please try again.'), {
        status: res.status,
        conflictSeats: data.conflictSeats,
      });
    }
    return data;
  } finally {
    clearTimeout(timer);
    if (isSlow) setSlow(-1);
  }
}
