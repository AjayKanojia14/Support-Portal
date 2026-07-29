import { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { apiScopes } from './authConfig';
import { api } from './api';

const STATUS_OPTIONS = ['open', 'in_progress', 'on_hold', 'resolved', 'closed'];
const PRIORITY_OPTIONS = ['low', 'medium', 'high', 'critical'];

export default function TicketList() {
  const { instance, accounts } = useMsal();
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);

  async function getToken() {
    const result = await instance.acquireTokenSilent({ scopes: apiScopes, account: accounts[0] });
    return result.accessToken;
  }

  async function load() {
    setLoading(true);
    const token = await getToken();
    const params = statusFilter ? { status: statusFilter } : {};
    setTickets(await api.listTickets(token, params));
    setLoading(false);
  }

  useEffect(() => { load(); }, [statusFilter]);

  async function handleFieldChange(ticketId, field, value) {
    const token = await getToken();
    const updated = await api.updateTicket(token, ticketId, { [field]: value });
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
  }

  return (
    <div className="ticket-list">
      <div className="toolbar">
        <label>
          Status:
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
      </div>

      {loading ? <p>Loading…</p> : (
        <table>
          <thead>
            <tr>
              <th>ID</th><th>Title</th><th>Status</th><th>Priority</th><th>Assigned</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((t) => (
              <tr key={t.id}>
                <td>{t.id}</td>
                <td>{t.title}</td>
                <td>
                  <select value={t.status} onChange={(e) => handleFieldChange(t.id, 'status', e.target.value)}>
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </td>
                <td>
                  <select value={t.priority} onChange={(e) => handleFieldChange(t.id, 'priority', e.target.value)}>
                    {PRIORITY_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </td>
                <td>{t.assigned_to_email || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
