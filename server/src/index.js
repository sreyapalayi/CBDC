import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import db, { initDb } from './db.js';
import { routes as authRoutes } from './routes/auth.js';
import { routes as userRoutes } from './routes/users.js';
import { routes as txRoutes } from './routes/tx.js';
import { routes as schemeRoutes } from './routes/schemes.js';
import { routes as adminRoutes } from './routes/admin.js';

const app = express();
const PORT = process.env.PORT || 4000;

initDb();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.json({ ok: true, service: 'CBDC Demo API' }));

app.use('/api/auth', authRoutes);
app.use('/api', userRoutes);
app.use('/api', txRoutes);
app.use('/api', schemeRoutes);
app.use('/api/admin', adminRoutes);

// Basic error handler
app.use((err, req, res, next) => {
	console.error(err);
	res.status(500).json({ error: 'Server error' });
});

app.listen(PORT, () => {
	console.log(`CBDC Demo API running on http://localhost:${PORT}`);
});


