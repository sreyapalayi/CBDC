import express from 'express';
import db from '../db.js';
import { nanoid } from 'nanoid';
import { requireAdminAuth } from '../auth.js';

export const routes = express.Router();

routes.use(requireAdminAuth);

// POST /admin/schemes — Create scheme
routes.post('/schemes', (req, res) => {
	const { code, title, description, amount, frequency, eligibility_rule, enabled } = req.body || {};
	if (!code || !title) return res.status(400).json({ error: 'code and title required' });
	try {
		const stmt = db.prepare(
			`INSERT INTO schemes (code, title, description, amount, frequency, eligibility_rule, enabled)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
		);
		const info = stmt.run(code, title, description || '', amount ?? null, frequency || null, eligibility_rule || null, enabled ? 1 : 1);
		return res.json({ id: info.lastInsertRowid });
	} catch (e) {
		return res.status(400).json({ error: 'Duplicate code or invalid data' });
	}
});

// PUT /admin/schemes/:id — Update scheme
routes.put('/schemes/:id', (req, res) => {
	const { id } = req.params;
	const existing = db.prepare('SELECT * FROM schemes WHERE id = ?').get(id);
	if (!existing) return res.status(404).json({ error: 'Scheme not found' });
	const { title, description, amount, frequency, eligibility_rule, enabled } = req.body || {};
	db.prepare(
		`UPDATE schemes SET 
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      amount = COALESCE(?, amount),
      frequency = COALESCE(?, frequency),
      eligibility_rule = COALESCE(?, eligibility_rule),
      enabled = COALESCE(?, enabled),
      rowid = rowid -- no-op to trigger update
     WHERE id = ?`
	).run(title ?? null, description ?? null, amount ?? null, frequency ?? null, eligibility_rule ?? null, enabled !== undefined ? (enabled ? 1 : 0) : null, id);
	return res.json({ success: true });
});

// POST /admin/schemes/:id/assign — Assign scheme to user(s)
routes.post('/schemes/:id/assign', (req, res) => {
	const { id } = req.params;
	const { aadhaars } = req.body || {};
	if (!Array.isArray(aadhaars) || aadhaars.length === 0) return res.status(400).json({ error: 'aadhaars array required' });
	const scheme = db.prepare('SELECT * FROM schemes WHERE id = ?').get(id);
	if (!scheme) return res.status(404).json({ error: 'Scheme not found' });
	const tx = db.transaction(() => {
		for (const a of aadhaars) {
			const user = db.prepare('SELECT id FROM users WHERE aadhaar_mock = ?').get(a);
			if (!user) continue;
			try {
				db.prepare('INSERT OR IGNORE INTO user_schemes (user_id, scheme_id) VALUES (?, ?)').run(user.id, scheme.id);
			} catch (e) {}
		}
	});
	tx();
	return res.json({ success: true });
});

// POST /admin/payments/run — Trigger distribution (admin)
routes.post('/payments/run', (req, res) => {
	const { schemeId } = req.body || {};
	if (!schemeId) return res.status(400).json({ error: 'schemeId required' });
	const scheme = db.prepare('SELECT * FROM schemes WHERE id = ? AND enabled = 1').get(schemeId);
	if (!scheme) return res.status(404).json({ error: 'Scheme not found or disabled' });
	if (!scheme.amount || scheme.amount <= 0) return res.status(400).json({ error: 'Scheme has no amount set' });

	const eligibleUsers = db
		.prepare(
			`SELECT u.* FROM user_schemes us 
       JOIN users u ON u.id = us.user_id
       WHERE us.scheme_id = ? AND us.revoked_at IS NULL`
		)
		.all(schemeId);

	const txRun = db.transaction(() => {
		const now = new Date().toISOString();
		for (const u of eligibleUsers) {
			const newBal = u.wallet_balance + scheme.amount;
			db.prepare('UPDATE users SET wallet_balance = ?, updated_at = ? WHERE id = ?').run(newBal, now, u.id);
			const txId = nanoid(16);
			db.prepare(
				`INSERT INTO transactions (tx_id, from_user_id, to_user_id, amount, type, note, balance_after)
         VALUES (?, NULL, ?, ?, 'credit', ?, ?)`
			).run(txId, u.id, scheme.amount, `Scheme: ${scheme.title}`, newBal);
		}
		db.prepare('INSERT INTO audit_logs (admin_id, action, details) VALUES (NULL, ?, ?)').run('payments_run', `schemeId=${schemeId}, count=${eligibleUsers.length}`);
		return eligibleUsers.length;
	});

	const count = txRun();
	return res.json({ success: true, credited: count, scheme: { id: scheme.id, title: scheme.title, amount: scheme.amount } });
});

// GET /admin/users/search — Search users by Aadhaar or name
routes.get('/users/search', (req, res) => {
	const { q } = req.query;
	if (!q) return res.status(400).json({ error: 'Query parameter q required' });
	const users = db
		.prepare(
			`SELECT id, aadhaar_mock, name, phone_mock, address, wallet_balance, profile_picture, created_at
       FROM users
       WHERE aadhaar_mock LIKE ? OR name LIKE ?
       ORDER BY name
       LIMIT 50`
		)
		.all(`%${q}%`, `%${q}%`);
	return res.json(users);
});

// GET /admin/users/:aadhaar — Get user profile
routes.get('/users/:aadhaar', (req, res) => {
	const { aadhaar } = req.params;
	const user = db.prepare('SELECT id, aadhaar_mock, name, phone_mock, address, wallet_balance, profile_picture, created_at FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (!user) return res.status(404).json({ error: 'User not found' });
	
	// Eligible schemes for this user
	const eligible = db
		.prepare(
			`SELECT s.id, s.code, s.title, s.description, s.amount, s.frequency, s.enabled
       FROM user_schemes us
       JOIN schemes s ON s.id = us.scheme_id
       WHERE us.user_id = ? AND us.revoked_at IS NULL AND s.enabled = 1`
		)
		.all(user.id);
	
	return res.json({ ...user, eligibleSchemes: eligible });
});

// GET /admin/users/:aadhaar/transactions — view all transactions for a user (admin)
routes.get('/users/:aadhaar/transactions', (req, res) => {
	const { aadhaar } = req.params;
	const page = parseInt(req.query.page || '1', 10);
	const pageSize = Math.min(parseInt(req.query.pageSize || '50', 10), 200);
	
	const user = db.prepare('SELECT id FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (!user) return res.status(404).json({ error: 'User not found' });
	
	const total = db
		.prepare(
			`SELECT COUNT(*) as cnt FROM transactions
       WHERE from_user_id = ? OR to_user_id = ?`
		)
		.get(user.id, user.id).cnt;
	
	const rows = db
		.prepare(
			`SELECT t.*, 
        fu.aadhaar_mock AS from_aadhaar, fu.name AS from_name,
        tu.aadhaar_mock AS to_aadhaar, tu.name AS to_name
       FROM transactions t
       LEFT JOIN users fu ON fu.id = t.from_user_id
       LEFT JOIN users tu ON tu.id = t.to_user_id
       WHERE t.from_user_id = ? OR t.to_user_id = ?
       ORDER BY t.created_at DESC
       LIMIT ? OFFSET ?`
		)
		.all(user.id, user.id, pageSize, (page - 1) * pageSize);
	
	return res.json({
		page,
		pageSize,
		total,
		user: { aadhaar, id: user.id },
		transactions: rows.map(r => ({
			tx_id: r.tx_id,
			date: r.created_at,
			amount: r.amount,
			type: r.type,
			note: r.note,
			from_aadhaar: r.from_aadhaar,
			from_name: r.from_name,
			to_aadhaar: r.to_aadhaar,
			to_name: r.to_name,
			balance_after: r.balance_after
		}))
	});
});

// GET /admin/logs — audit logs
routes.get('/logs', (req, res) => {
	const logs = db.prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 200').all();
	return res.json(logs);
});


