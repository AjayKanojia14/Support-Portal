const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(`API error ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

export const api = {
  listTickets: (token, params = {}) =>
    request(`/tickets?${new URLSearchParams(params)}`, { token }),
  getTicket: (token, id) => request(`/tickets/${id}`, { token }),
  createTicket: (token, data) => request('/tickets', { method: 'POST', token, body: data }),
  updateTicket: (token, id, data) => request(`/tickets/${id}`, { method: 'PATCH', token, body: data }),
  addComment: (token, id, body) => request(`/tickets/${id}/comments`, { method: 'POST', token, body: { body } })
};
