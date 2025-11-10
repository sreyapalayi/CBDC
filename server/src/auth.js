import jwt from 'jsonwebtoken';

const OTP_TTL_MS = 5 * 60 * 1000;
const otpStore = new Map(); // aadhaar -> { otp, expiresAt }

const JWT_SECRET = process.env.JWT_SECRET || 'demo_secret_key_change_me';
const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || 'demo_admin_secret_change_me';

export function createUserToken(payload) {
	return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

export function verifyUserToken(token) {
	return jwt.verify(token, JWT_SECRET);
}

export function createAdminToken(payload) {
	return jwt.sign(payload, ADMIN_JWT_SECRET, { expiresIn: '8h' });
}

export function verifyAdminToken(token) {
	return jwt.verify(token, ADMIN_JWT_SECRET);
}

export function requireUserAuth(req, res, next) {
	try {
		const header = req.headers.authorization || '';
		const token = header.startsWith('Bearer ') ? header.slice(7) : null;
		if (!token) return res.status(401).json({ error: 'Unauthorized' });
		const decoded = verifyUserToken(token);
		req.user = decoded;
		next();
	} catch (e) {
		return res.status(401).json({ error: 'Invalid token' });
	}
}

export function requireAdminAuth(req, res, next) {
	try {
		const header = req.headers.authorization || '';
		const token = header.startsWith('Bearer ') ? header.slice(7) : null;
		if (!token) return res.status(401).json({ error: 'Unauthorized' });
		const decoded = verifyAdminToken(token);
		req.admin = decoded;
		next();
	} catch (e) {
		return res.status(401).json({ error: 'Invalid token' });
	}
}

export function createOtp(aadhaar, otp = null) {
	const code = otp || Math.floor(100000 + Math.random() * 900000).toString();
	const expiresAt = Date.now() + OTP_TTL_MS;
	otpStore.set(aadhaar, { code, expiresAt });
	return code;
}

export function verifyOtp(aadhaar, code) {
	// For demo, accept "000000" always
	if (code === '000000') return true;
	const entry = otpStore.get(aadhaar);
	if (!entry) return false;
	if (Date.now() > entry.expiresAt) {
		otpStore.delete(aadhaar);
		return false;
	}
	const ok = entry.code === code;
	if (ok) otpStore.delete(aadhaar);
	return ok;
}


