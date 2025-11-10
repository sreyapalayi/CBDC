import express from 'express';
import db from '../db.js';
import { requireUserAuth, requireAdminAuth, verifyUserToken } from '../auth.js';

export const routes = express.Router();

// GET /users/:aadhaar — Get user profile (admin or token owner)
routes.get('/users/:aadhaar', async (req, res) => {
	const { aadhaar } = req.params;
	const header = req.headers.authorization || '';
	const isAdminRoute = header.includes('.'); // naive presence; real check comes below in handlers
	// Allow: if admin token OR user token matches same aadhaar
	let isAdmin = false;
	let userIdFromToken = null;
	try {
		// Attempt admin verify first
		requireAdminAuth({ headers: req.headers }, {}, () => { isAdmin = true; });
	} catch (e) {}
	try {
		requireUserAuth({ headers: req.headers }, { status: () => ({ json: () => {} }) }, () => {});
	} catch (e) {}
	const user = db.prepare('SELECT id, aadhaar_mock, name, phone_mock, address, wallet_balance, profile_picture FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (!user) return res.status(404).json({ error: 'User not found' });

	if (!isAdmin) {
		// Validate user token ownership
		try {
			const header2 = req.headers.authorization || '';
			const token = header2.startsWith('Bearer ') ? header2.slice(7) : null;
			if (!token) return res.status(401).json({ error: 'Unauthorized' });
			const decoded = verifyUserToken(token);
			if (decoded.aadhaar !== aadhaar) return res.status(403).json({ error: 'Forbidden' });
		} catch (e) {
			return res.status(401).json({ error: 'Unauthorized' });
		}
	}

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

// GET /users/:aadhaar/transactions — Get transaction history (paginated)
routes.get('/users/:aadhaar/transactions', async (req, res) => {
	const { aadhaar } = req.params;
	const page = parseInt(req.query.page || '1', 10);
	const pageSize = Math.min(parseInt(req.query.pageSize || '10', 10), 50);
	const user = db.prepare('SELECT id FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (!user) return res.status(404).json({ error: 'User not found' });

	// Require auth: either admin or token owner
	let isAdmin = false;
	try {
		requireAdminAuth({ headers: req.headers }, {}, () => { isAdmin = true; });
	} catch (e) {}
	if (!isAdmin) {
		try {
			const header2 = req.headers.authorization || '';
			const token = header2.startsWith('Bearer ') ? header2.slice(7) : null;
			if (!token) return res.status(401).json({ error: 'Unauthorized' });
			const decoded = verifyUserToken(token);
			const owner = db.prepare('SELECT aadhaar_mock FROM users WHERE id = ?').get(user.id);
			if (decoded.aadhaar !== owner.aadhaar_mock) return res.status(403).json({ error: 'Forbidden' });
		} catch (e) {
			return res.status(401).json({ error: 'Unauthorized' });
		}
	}

	const total = db
		.prepare(
			`SELECT COUNT(*) as cnt FROM transactions
       WHERE from_user_id = ? OR to_user_id = ?`
		)
		.get(user.id, user.id).cnt;

	const rows = db
		.prepare(
			`SELECT t.*, 
        fu.aadhaar_mock AS from_aadhaar, 
        tu.aadhaar_mock AS to_aadhaar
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
		transactions: rows.map(r => ({
			tx_id: r.tx_id,
			date: r.created_at,
			amount: r.amount,
			type: r.type,
			note: r.note,
			counterparty_aadhaar: r.type === 'credit' ? r.from_aadhaar : r.to_aadhaar,
			balance_after: r.balance_after
		}))
	});
});


