import { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { apiScopes } from './authConfig';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const ROLES = ['agent', 'manager', 'admin'];

// Manager-only page: every person who has ever signed in shows up here
// automatically (they're provisioned on first login), and a manager can
// change their role. There is no "create account" step — signing in with
// their Microsoft account IS the account creation.
export default function Users() {
  const { instance, accounts } = useMsal();
  const [users, setUsers] = useState([]);

  async function getToken() {
    const { accessToken } = await instance.acquireTokenSilent({ scopes: apiScopes, account: accounts[0] });
    return accessToken;
  }

  async function load() {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/users`, { headers: { Authorization: `Bearer ${token}` } });
    setUsers(await res.json());
  }

  useEffect(() => { load(); }, []);

  async function changeRole(id, role) {
    const token = await getToken();
    const res = await fetch(`${API_BASE}/users/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ role })
    });
    const updated = await res.json();
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
  }

  return (
    <div className="users">
      <h2>Support Team</h2>
      <p>Anyone who signs in with their Microsoft account appears here automatically.</p>
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.display_name}</td>
              <td>{u.email}</td>
              <td>
                <select value={u.role} onChange={(e) => changeRole(u.id, e.target.value)}>
                  {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
