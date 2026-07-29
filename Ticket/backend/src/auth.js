import jwt from 'jsonwebtoken';
import jwksClient from 'jwks-rsa';
import { getOrCreateUser } from './userProvisioning.js';

const TENANT_ID = process.env.AZURE_TENANT_ID;
const CLIENT_ID = process.env.AZURE_CLIENT_ID;

const client = jwksClient({
  jwksUri: `https://login.microsoftonline.com/${TENANT_ID}/discovery/v2.0/keys`
});

function getSigningKey(header, callback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
}

// Verifies the Entra ID access token sent by the frontend (MSAL), then
// provisions the person's portal account on first sign-in and attaches
// { id, oid, email, role } to req.user. `id`/`role` come from our own
// `users` table, not the token — that's what routes and audit log entries
// use, since it's the value an admin can change without touching Entra.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Missing bearer token' });

  jwt.verify(
    token,
    getSigningKey,
    { audience: CLIENT_ID, issuer: `https://login.microsoftonline.com/${TENANT_ID}/v2.0` },
    async (err, decoded) => {
      if (err) return res.status(401).json({ error: 'Invalid token' });
      try {
        const dbUser = await getOrCreateUser({
          oid: decoded.oid,
          email: decoded.preferred_username || decoded.email,
          name: decoded.name
        });
        req.user = { id: dbUser.id, oid: dbUser.azure_ad_oid, email: dbUser.email, role: dbUser.role };
        next();
      } catch (e) {
        next(e);
      }
    }
  );
}

// Restrict a route to specific roles, e.g. requireRole('manager', 'admin')
export function requireRole(...allowed) {
  return (req, res, next) => {
    if (!req.user || !allowed.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient role' });
    }
    next();
  };
}
