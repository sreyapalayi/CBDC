import express from 'express';
import db from '../db.js';

export const routes = express.Router();

// GET /schemes — List schemes
routes.get('/schemes', (req, res) => {
	const rows = db.prepare('SELECT id, code, title, description, amount, frequency, eligibility_rule, enabled FROM schemes').all();
	return res.json(rows);
});


