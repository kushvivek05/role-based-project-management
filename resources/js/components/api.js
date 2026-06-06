export const api = {
  async request(path, options = {}) {
    const token = localStorage.getItem('pm_token');
    const response = await fetch(`/api${path}`, {
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
      ...options,
    });

    const payload = response.status === 204 ? null : await response.json().catch(() => null);

    if (!response.ok) {
      const message = payload?.message || Object.values(payload?.errors || {})?.[0]?.[0] || 'Something went wrong.';
      const error = new Error(message);
      error.details = payload?.errors || {};
      throw error;
    }

    return payload;
  },

  get(path) {
    return this.request(path);
  },

  post(path, body) {
    return this.request(path, { method: 'POST', body: JSON.stringify(body) });
  },

  patch(path, body) {
    return this.request(path, { method: 'PATCH', body: JSON.stringify(body) });
  },

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  },
};
