import express from 'express';
import { pool } from '../db.js';
import { requireRole } from '../auth.js';

export const router = express.Router();

const VALID_ROLES = ['agent', 'manager', 'admin'];

// GET /api/users — list everyone provisioned so far (they show up here
// automatically after their first login). Manager/admin only.
router.get('/', requireRole('manager', 'admin'), async (req, res) => {
  const { rows } = await pool.query(
    'SELECT id, email, display_name, role, created_at FROM users ORDER BY display_name'
  );
  res.json(rows);
});

// PATCH /api/users/:id — change someone's role, e.g. promote an agent to
// manager, or demote someone whose responsibilities changed. Does not touch
// Entra ID at all — it's purely the portal's own role assignment.
router.patch('/:id', requireRole('manager', 'admin'), async (req, res) => {
  const { role } = req.body;
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({ error: `role must be one of ${VALID_ROLES.join(', ')}` });
  }
  const { rows } = await pool.query(
    'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, display_name, role',
    [role, req.params.id]
  );
  if (!rows.length) return res.status(404).json({ error: 'Not found' });
  res.json(rows[0]);
});

// GET /api/users/me — the signed-in person's own portal profile. Useful for
// the frontend to know its own role right after login.
router.get('/me', async (req, res) => {
  res.json(req.user);
});
