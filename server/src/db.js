import Database from 'better-sqlite3';

const db = new Database('cbdc_demo.sqlite');

// Enable FK
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDb() {
	// users
	db.exec(`
	CREATE TABLE IF NOT EXISTS users (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		aadhaar_mock TEXT UNIQUE NOT NULL,
		name TEXT NOT NULL,
		phone_mock TEXT,
		address TEXT,
		email TEXT,
		profile_picture TEXT,
		created_at TEXT DEFAULT (datetime('now')),
		updated_at TEXT DEFAULT (datetime('now')),
		wallet_balance REAL DEFAULT 0
	);
	`);
	
	// Add profile_picture column if it doesn't exist (migration)
	try {
		db.exec('ALTER TABLE users ADD COLUMN profile_picture TEXT');
	} catch (e) {
		// Column already exists, ignore
	}

	// schemes
	db.exec(`
	CREATE TABLE IF NOT EXISTS schemes (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		code TEXT UNIQUE NOT NULL,
		title TEXT NOT NULL,
		description TEXT,
		amount REAL,
		frequency TEXT,
		eligibility_rule TEXT,
		enabled INTEGER DEFAULT 1
	);
	`);

	// user_schemes
	db.exec(`
	CREATE TABLE IF NOT EXISTS user_schemes (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		user_id INTEGER NOT NULL,
		scheme_id INTEGER NOT NULL,
		assigned_at TEXT DEFAULT (datetime('now')),
		revoked_at TEXT,
		FOREIGN KEY (user_id) REFERENCES users(id),
		FOREIGN KEY (scheme_id) REFERENCES schemes(id),
		UNIQUE(user_id, scheme_id)
	);
	`);

	// transactions
	db.exec(`
	CREATE TABLE IF NOT EXISTS transactions (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		tx_id TEXT UNIQUE NOT NULL,
		from_user_id INTEGER,
		to_user_id INTEGER,
		amount REAL NOT NULL,
		type TEXT NOT NULL,
		note TEXT,
		created_at TEXT DEFAULT (datetime('now')),
		balance_after REAL,
		FOREIGN KEY (from_user_id) REFERENCES users(id),
		FOREIGN KEY (to_user_id) REFERENCES users(id)
	);
	`);

	// admins
	db.exec(`
	CREATE TABLE IF NOT EXISTS admins (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		username TEXT UNIQUE NOT NULL,
		password_hash TEXT NOT NULL,
		role TEXT DEFAULT 'admin',
		created_at TEXT DEFAULT (datetime('now'))
	);
	`);

	// logs (admin actions / payment batches)
	db.exec(`
	CREATE TABLE IF NOT EXISTS audit_logs (
		id INTEGER PRIMARY KEY AUTOINCREMENT,
		admin_id INTEGER,
		action TEXT NOT NULL,
		details TEXT,
		created_at TEXT DEFAULT (datetime('now')),
		FOREIGN KEY (admin_id) REFERENCES admins(id)
	);
	`);
}

export default db;


