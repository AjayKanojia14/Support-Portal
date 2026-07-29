import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { MsalProvider, useIsAuthenticated, useMsal } from '@azure/msal-react';
import TicketList from './TicketList';
import Reports from './Reports';
import Users from './Users';

function LoginGate({ children }) {
  const isAuthenticated = useIsAuthenticated();
  const { instance } = useMsal();

  if (!isAuthenticated) {
    return <button onClick={() => instance.loginRedirect()}>Sign in with Microsoft</button>;
  }
  return children;
}

export default function App({ msalInstance }) {
  return (
    <MsalProvider instance={msalInstance}>
      <LoginGate>
        <BrowserRouter>
          <nav>
            <Link to="/">Tickets</Link> | <Link to="/reports">Reports</Link> | <Link to="/users">Support Team</Link>
          </nav>
          <Routes>
            <Route path="/" element={<TicketList />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/users" element={<Users />} />
          </Routes>
        </BrowserRouter>
      </LoginGate>
    </MsalProvider>
  );
}
