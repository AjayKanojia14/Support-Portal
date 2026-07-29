import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import 'dotenv/config';
import { router as ticketsRouter } from './routes/tickets.js';
import { router as reportsRouter } from './routes/reports.js';
import { router as usersRouter } from './routes/users.js';
import { requireAuth } from './auth.js';

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || '*' }));
app.use(express.json());

// Liveness/readiness probes for AKS — no auth required
app.get('/healthz', (req, res) => res.status(200).send('ok'));

app.use('/api/tickets', requireAuth, ticketsRouter);
app.use('/api/reports', requireAuth, reportsRouter);
app.use('/api/users', requireAuth, usersRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Ticket API listening on :${PORT}`));
