import express from 'express';
import { pool } from '../db.js';

export const router = express.Router();

const UPDATABLE_FIELDS = ['title', 'description', 'status', 'priority', 'category', 'assigned_to', 'due_date'];

// GET /api/tickets?status=open&assigned_to=...
router.get('/', async (req, res) => {
  const { status, assigned_to, priority } = req.query;
  const conditions = [];
  const values = [];

  if (status) { values.push(status); conditions.push(`status = $${values.length}`); }
  if (assigned_to) { values.push(assigned_to); conditions.push(`assigned_to = $${values.length}`); }
  if (priority) { values.push(priority); conditions.push(`priority = $${values.length}`); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT * FROM tickets ${where} ORDER BY updated_at DESC LIMIT 500`,
    values
  );
  res.json(rows);
});

// GET /api/tickets/:id
router.get('/:id', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM tickets WHERE id = $1', [req.params.id]);
  if (!rows.length) return res.status(404).json({ error: 'Not found' });

  const comments = await pool.query(
    'SELECT * FROM ticket_comments WHERE ticket_id = $1 ORDER BY created_at ASC',
    [req.params.id]
  );
  const audit = await pool.query(
    'SELECT * FROM ticket_audit_log WHERE ticket_id = $1 ORDER BY changed_at DESC',
    [req.params.id]
  );
  res.json({ ...rows[0], comments: comments.rows, audit: audit.rows });
});

// POST /api/tickets
router.post('/', async (req, res) => {
  const { title, description, priority, category, requester_email } = req.body;
  const { rows } = await pool.query(
    `INSERT INTO tickets (title, description, priority, category, requester_email, created_by)
     VALUES ($1, $2, COALESCE($3, 'medium'), $4, $5, $6) RETURNING *`,
    [title, description, priority, category, requester_email, req.user.id]
  );
  res.status(201).json(rows[0]);
});

// PATCH /api/tickets/:id  — the main "update a ticket" endpoint the GUI calls.
// Every changed field is written to ticket_audit_log for traceability.
router.patch('/:id', async (req, res) => {
  const { id } = req.params;
  const current = await pool.query('SELECT * FROM tickets WHERE id = $1', [id]);
  if (!current.rows.length) return res.status(404).json({ error: 'Not found' });

  const before = current.rows[0];
  const updates = {};
  for (const field of UPDATABLE_FIELDS) {
    if (field in req.body && req.body[field] !== before[field]) {
      updates[field] = req.body[field];
    }
  }
  if (Object.keys(updates).length === 0) return res.json(before);

  const setClauses = Object.keys(updates).map((f, i) => `${f} = $${i + 2}`);
  const values = [id, ...Object.values(updates)];
  const { rows } = await pool.query(
    `UPDATE tickets SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
    values
  );

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    for (const [field, newVal] of Object.entries(updates)) {
      await client.query(
        `INSERT INTO ticket_audit_log (ticket_id, changed_by, field_name, old_value, new_value)
         VALUES ($1, $2, $3, $4, $5)`,
        [id, req.user.id, field, String(before[field] ?? ''), String(newVal ?? '')]
      );
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }

  res.json(rows[0]);
});

// POST /api/tickets/:id/comments
router.post('/:id/comments', async (req, res) => {
  const { rows } = await pool.query(
    `INSERT INTO ticket_comments (ticket_id, author_id, body) VALUES ($1, $2, $3) RETURNING *`,
    [req.params.id, req.user.id, req.body.body]
  );
  res.status(201).json(rows[0]);
});
