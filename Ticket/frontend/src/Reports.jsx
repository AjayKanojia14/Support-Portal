import { useEffect, useState } from 'react';
import { useMsal } from '@azure/msal-react';
import { apiScopes } from './authConfig';

// Backend exposes GET /api/reports which returns [{ name, url }] —
// url is a short-lived SAS link generated server-side, not a public blob URL.
export default function Reports() {
  const { instance, accounts } = useMsal();
  const [reports, setReports] = useState([]);

  useEffect(() => {
    (async () => {
      const { accessToken } = await instance.acquireTokenSilent({ scopes: apiScopes, account: accounts[0] });
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || '/api'}/reports`, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      setReports(await res.json());
    })();
  }, []);

  return (
    <div className="reports">
      <h2>Daily Reports</h2>
      <ul>
        {reports.map((r) => (
          <li key={r.name}>
            <a href={r.url}>{r.name}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}
