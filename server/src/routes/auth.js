import express from 'express';
import db from '../db.js';
import bcrypt from 'bcryptjs';
import { createAdminToken, createOtp, createUserToken, verifyOtp } from '../auth.js';

export const routes = express.Router();

// POST /auth/request-otp
routes.post('/request-otp', (req, res) => {
	const { aadhaar } = req.body || {};
	if (!aadhaar) return res.status(400).json({ error: 'aadhaar required' });
	const user = db.prepare('SELECT * FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (!user) return res.status(404).json({ error: 'User not found for Aadhaar' });
	const code = createOtp(aadhaar);
	// For demo, return otpMocked flag (do not send actual OTP)
	return res.json({ success: true, mockSent: true, note: 'Use 000000 or code generated', generated: process.env.REVEAL_OTP === 'true' ? code : undefined });
});

// POST /auth/verify-otp
routes.post('/verify-otp', (req, res) => {
	const { aadhaar, otp } = req.body || {};
	if (!aadhaar || !otp) return res.status(400).json({ error: 'aadhaar and otp required' });
	const ok = verifyOtp(aadhaar, otp);
	if (!ok) return res.status(401).json({ error: 'Invalid OTP' });
	const user = db.prepare('SELECT id, aadhaar_mock, name, phone_mock, address, wallet_balance FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (!user) return res.status(404).json({ error: 'User not found' });
	const token = createUserToken({ userId: user.id, aadhaar: user.aadhaar_mock, name: user.name });
	return res.json({ token, user });
});

// POST /auth/admin/login
routes.post('/admin/login', (req, res) => {
	const { username, password } = req.body || {};
	if (!username || !password) return res.status(400).json({ error: 'username and password required' });
	const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
	if (!admin) return res.status(401).json({ error: 'Invalid credentials' });
	const ok = bcrypt.compareSync(password, admin.password_hash);
	if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
	const token = createAdminToken({ adminId: admin.id, username: admin.username, role: admin.role });
	return res.json({ token, admin: { id: admin.id, username: admin.username, role: admin.role } });
});


