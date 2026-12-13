PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS customers (
 id TEXT PRIMARY KEY, full_name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE,
 email TEXT, preferred_language TEXT NOT NULL DEFAULT 'sw',
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS loan_products (
 id TEXT PRIMARY KEY, name_en TEXT NOT NULL, name_sw TEXT NOT NULL,
 min_amount_tzs INTEGER NOT NULL, max_amount_tzs INTEGER NOT NULL,
 min_term_days INTEGER NOT NULL, max_term_days INTEGER NOT NULL,
 active INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS loan_applications (
 id TEXT PRIMARY KEY, customer_id TEXT NOT NULL REFERENCES customers(id),
 product_id TEXT NOT NULL REFERENCES loan_products(id),
 amount_tzs INTEGER NOT NULL CHECK(amount_tzs > 0), term_days INTEGER NOT NULL CHECK(term_days > 0),
 purpose TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'submitted'
 CHECK(status IN ('submitted','under_review','approved','rejected','cancelled')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS repayments (
 id TEXT PRIMARY KEY, application_id TEXT NOT NULL REFERENCES loan_applications(id),
 amount_tzs INTEGER NOT NULL CHECK(amount_tzs > 0), due_date TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'scheduled' CHECK(status IN ('scheduled','paid','overdue')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS audit_events (
 id TEXT PRIMARY KEY, actor_type TEXT NOT NULL, actor_id TEXT, event_type TEXT NOT NULL,
 details_json TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO loan_products
(id,name_en,name_sw,min_amount_tzs,max_amount_tzs,min_term_days,max_term_days,active) VALUES
('personal','Personal Finance','Fedha Binafsi',50000,1000000,30,180,0),
('business','Business Finance','Fedha za Biashara',100000,5000000,30,365,0),
('emergency','Emergency Finance','Fedha za Dharura',20000,300000,14,60,0);
