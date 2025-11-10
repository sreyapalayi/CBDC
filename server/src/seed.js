import 'dotenv/config';
import db, { initDb } from './db.js';
import bcrypt from 'bcryptjs';

initDb();

function upsertUser(aadhaar, name, phone, address, balance, profilePicture = null) {
	const row = db.prepare('SELECT id FROM users WHERE aadhaar_mock = ?').get(aadhaar);
	if (row) {
		db.prepare('UPDATE users SET name = ?, phone_mock = ?, address = ?, wallet_balance = ?, profile_picture = ? WHERE id = ?').run(
			name,
			phone,
			address,
			balance,
			profilePicture,
			row.id
		);
		return row.id;
	}
	const info = db
		.prepare(
			'INSERT INTO users (aadhaar_mock, name, phone_mock, address, wallet_balance, profile_picture) VALUES (?, ?, ?, ?, ?, ?)'
		)
		.run(aadhaar, name, phone, address, balance, profilePicture);
	return info.lastInsertRowid;
}

function upsertScheme(code, title, description, amount, frequency, eligibility_rule, enabled = 1) {
	const row = db.prepare('SELECT id FROM schemes WHERE code = ?').get(code);
	if (row) {
		db.prepare(
			'UPDATE schemes SET title=?, description=?, amount=?, frequency=?, eligibility_rule=?, enabled=? WHERE id=?'
		).run(title, description, amount, frequency, eligibility_rule, enabled, row.id);
		return row.id;
	}
	const info = db
		.prepare(
			'INSERT INTO schemes (code, title, description, amount, frequency, eligibility_rule, enabled) VALUES (?, ?, ?, ?, ?, ?, ?)'
		)
		.run(code, title, description, amount, frequency, eligibility_rule, enabled);
	return info.lastInsertRowid;
}

function assign(userId, schemeId) {
	db.prepare('INSERT OR IGNORE INTO user_schemes (user_id, scheme_id) VALUES (?, ?)').run(userId, schemeId);
}

// Seed admin
const adminUser = db.prepare('SELECT id FROM admins WHERE username = ?').get('admin_demo');
if (!adminUser) {
	const hash = bcrypt.hashSync('Admin@1234', 10);
	db.prepare('INSERT INTO admins (username, password_hash, role) VALUES (?, ?, ?)').run('admin_demo', hash, 'admin');
}

// Seed users with profile pictures (using placeholder avatars)
const u1 = upsertUser('8000 0000 0001', 'Ramesh Kumar', '+91-90000-00001', 'Village: Kalyanpur, Dist: Pune, MH', 4500.0, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ramesh');
const u2 = upsertUser('8000 0000 0002', 'Sunita Devi', '+91-90000-00002', 'Sector 12, Lucknow, UP', 1200.0, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sunita');
const u3 = upsertUser('8000 0000 0003', 'Manoj Singh', '+91-90000-00003', 'Near Market, Bhopal, MP', 12000.5, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Manoj');
const u4 = upsertUser('8000 0000 0004', 'Asha Rao', '+91-90000-00004', 'MG Road, Bangalore, KA', 2750.25, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Asha');
const u5 = upsertUser('8000 0000 0005', 'Vikram Patel', '+91-90000-00005', 'Surat Industrial Area, Surat, GJ', 0.0, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Vikram');
const u6 = upsertUser('8000 0000 0006', 'Leena Joshi', '+91-90000-00006', 'Residency Rd, Jaipur, RJ', 6350.0, 'https://api.dicebear.com/7.x/avataaars/svg?seed=Leena');

// Seed schemes - Indian Government Schemes
const s1 = upsertScheme('PENSION', 'Old Age Pension', 'Monthly pension support for senior citizens (60+)', 1000, 'monthly', 'senior_citizen', 1);
const s2 = upsertScheme('LPG', 'LPG Subsidy (PMUY)', 'Pradhan Mantri Ujjwala Yojana - Cooking gas subsidy', 200, 'monthly', null, 1);
const s3 = upsertScheme('FARMER', 'PM-KISAN', 'Pradhan Mantri Kisan Samman Nidhi - Direct income support for farmers', 2000, 'monthly', 'farmer', 1);
const s4 = upsertScheme('MGNREGA', 'MGNREGA Wage', 'Mahatma Gandhi National Rural Employment Guarantee Act - Daily wage payment', 250, 'monthly', 'rural_worker', 1);
const s5 = upsertScheme('WIDOW', 'Widow Pension', 'Financial assistance for widows', 500, 'monthly', 'widow', 1);
const s6 = upsertScheme('DISABLED', 'Disability Pension', 'Financial support for persons with disabilities', 1000, 'monthly', 'disabled', 1);
const s7 = upsertScheme('STUDENT', 'Scholarship', 'Educational scholarship for students', 1500, 'monthly', 'student', 1);
const s8 = upsertScheme('MATERNITY', 'Maternity Benefit', 'Pradhan Mantri Matru Vandana Yojana - Maternity benefit', 5000, 'one-time', 'pregnant_woman', 1);
const s9 = upsertScheme('HOUSING', 'Housing Subsidy', 'Pradhan Mantri Awas Yojana - Housing assistance', 150000, 'one-time', 'below_poverty_line', 1);
const s10 = upsertScheme('HEALTH', 'Ayushman Bharat', 'Health insurance coverage for eligible families', 500000, 'yearly', 'below_poverty_line', 1);
const s11 = upsertScheme('RICE', 'Food Security', 'Subsidized rice/wheat under National Food Security Act', 300, 'monthly', 'below_poverty_line', 1);
const s12 = upsertScheme('ELECTRICITY', 'Electricity Subsidy', 'Subsidized electricity for rural households', 100, 'monthly', 'rural_household', 1);

// Assign multiple schemes to users (increasing scheme coverage)
// Ramesh Kumar (u1) - Senior citizen, rural worker
assign(u1, s1); // Old Age Pension
assign(u1, s4); // MGNREGA
assign(u1, s11); // Food Security

// Sunita Devi (u2) - Widow, below poverty line
assign(u2, s2); // LPG Subsidy
assign(u2, s5); // Widow Pension
assign(u2, s11); // Food Security
assign(u2, s12); // Electricity Subsidy

// Manoj Singh (u3) - Farmer, rural
assign(u3, s2); // LPG Subsidy
assign(u3, s3); // PM-KISAN (Farmer Support)
assign(u3, s4); // MGNREGA
assign(u3, s12); // Electricity Subsidy

// Asha Rao (u4) - Senior citizen, student
assign(u4, s1); // Old Age Pension
assign(u4, s7); // Scholarship
assign(u4, s11); // Food Security

// Vikram Patel (u5) - Farmer, disabled
assign(u5, s3); // PM-KISAN (Farmer Support)
assign(u5, s6); // Disability Pension
assign(u5, s4); // MGNREGA

// Leena Joshi (u6) - Below poverty line, rural
assign(u6, s2); // LPG Subsidy
assign(u6, s11); // Food Security
assign(u6, s12); // Electricity Subsidy
assign(u6, s4); // MGNREGA

console.log('Seed complete.');


