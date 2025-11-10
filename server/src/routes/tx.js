import express from 'express';
import db from '../db.js';
import { nanoid } from 'nanoid';
import { requireUserAuth } from '../auth.js';

export const routes = express.Router();

// Helper to mask Aadhaar for UI
function maskAadhaar(a) {
	if (!a) return '';
	const clean = a.replace(/\s+/g, '');
	return `${clean.slice(0,4)} **** **** ${clean.slice(-4)}`;
}

// Helper to normalize Aadhaar (handle with or without spaces)
function normalizeAadhaar(aadhaar) {
	if (!aadhaar) return '';
	// Remove all spaces and format as "XXXX XXXX XXXX"
	const clean = aadhaar.replace(/\s+/g, '');
	if (clean.length === 12) {
		return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
	}
	return aadhaar.trim();
}

// POST /tx/send
routes.post('/tx/send', requireUserAuth, (req, res) => {
	const { fromAadhaar, toAadhaar, amount, note } = req.body || {};
	if (!fromAadhaar || !toAadhaar || !amount) return res.status(400).json({ error: 'fromAadhaar, toAadhaar, amount required' });
	const amt = Number(amount);
	if (!isFinite(amt) || amt <= 0) return res.status(400).json({ error: 'Invalid amount' });

	// Normalize Aadhaar formats (handle with/without spaces)
	const normalizedFrom = normalizeAadhaar(fromAadhaar);
	const normalizedTo = normalizeAadhaar(toAadhaar);

	const fromUser = db.prepare('SELECT * FROM users WHERE aadhaar_mock = ?').get(normalizedFrom);
	const toUser = db.prepare('SELECT * FROM users WHERE aadhaar_mock = ?').get(normalizedTo);
	if (!fromUser) {
		return res.status(404).json({ error: `Sender not found. Aadhaar: ${normalizedFrom}` });
	}
	if (!toUser) {
		return res.status(404).json({ error: `Recipient not found. Aadhaar: ${normalizedTo}` });
	}

	// Ensure token owner matches fromAadhaar (normalize both for comparison)
	const normalizedTokenAadhaar = normalizeAadhaar(req.user.aadhaar);
	if (normalizedTokenAadhaar !== normalizedFrom) return res.status(403).json({ error: 'Forbidden' });

	// Check balance
	if (fromUser.wallet_balance < amt) return res.status(400).json({ error: 'Insufficient balance' });

	const tx = db.transaction(() => {
		// Get fresh user data within transaction
		const freshFrom = db.prepare('SELECT * FROM users WHERE id = ?').get(fromUser.id);
		const freshTo = db.prepare('SELECT * FROM users WHERE id = ?').get(toUser.id);
		
		// Use JavaScript date string instead of SQL function to avoid caching issues
		const now = new Date().toISOString();
		
		// debit from sender
		const newFromBal = freshFrom.wallet_balance - amt;
		db.prepare('UPDATE users SET wallet_balance = ?, updated_at = ? WHERE id = ?').run(newFromBal, now, freshFrom.id);
		const txId = nanoid(16);
		db.prepare(
			`INSERT INTO transactions (tx_id, from_user_id, to_user_id, amount, type, note, balance_after)
       VALUES (?, ?, ?, ?, 'debit', ?, ?)`
		).run(txId, freshFrom.id, freshTo.id, amt, note || `Transfer to ${maskAadhaar(toUser.aadhaar_mock)}`, newFromBal);

		// credit to receiver
		const newToBal = freshTo.wallet_balance + amt;
		db.prepare('UPDATE users SET wallet_balance = ?, updated_at = ? WHERE id = ?').run(newToBal, now, freshTo.id);
		const txId2 = nanoid(16);
		db.prepare(
			`INSERT INTO transactions (tx_id, from_user_id, to_user_id, amount, type, note, balance_after)
       VALUES (?, ?, ?, ?, 'credit', ?, ?)`
		).run(txId2, freshFrom.id, freshTo.id, amt, note || `Transfer from ${maskAadhaar(fromUser.aadhaar_mock)}`, newToBal);

		return { debitTx: txId, creditTx: txId2, fromBalance: newFromBal, toBalance: newToBal };
	});

	const result = tx();
	return res.json({
		success: true,
		debit_tx_id: result.debitTx,
		credit_tx_id: result.creditTx,
		from_balance_after: result.fromBalance,
		to_balance_after: result.toBalance
	});
});


