import { pool } from './db.js';

// Called on every authenticated request. If this is the person's first time
// hitting the API, creates their row in `users` from their Entra ID token
// claims. Default role is 'agent' — an admin promotes people to 'manager'
// via PATCH /api/users/:id (see routes/users.js). This means nobody needs a
// separate app password: their Entra/M365 login is the login, and the first
// sign-in is what creates their portal account.
export async function getOrCreateUser({ oid, email, name }) {
  const existing = await pool.query('SELECT * FROM users WHERE azure_ad_oid = $1', [oid]);
  if (existing.rows.length) return existing.rows[0];

  const { rows } = await pool.query(
    `INSERT INTO users (email, display_name, role, azure_ad_oid)
     VALUES ($1, $2, 'agent', $3)
     ON CONFLICT (azure_ad_oid) DO UPDATE SET email = EXCLUDED.email
     RETURNING *`,
    [email, name || email, oid]
  );
  return rows[0];
}
