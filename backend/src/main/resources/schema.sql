CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL COLLATE NOCASE UNIQUE,
 password_hash TEXT NOT NULL, name TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('STUDENT','PROFESSOR','MANAGER')),
 student_number TEXT UNIQUE, department TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS programs (
 id INTEGER PRIMARY KEY AUTOINCREMENT, manager_id INTEGER NOT NULL REFERENCES users(id),
 title TEXT NOT NULL, description TEXT NOT NULL, recruitment_end TEXT NOT NULL, end_date TEXT NOT NULL,
 signature_required INTEGER NOT NULL CHECK(signature_required IN (0,1)),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS program_thumbnails (
 program_id INTEGER PRIMARY KEY REFERENCES programs(id) ON DELETE CASCADE,
 mime TEXT NOT NULL CHECK(mime IN ('image/png','image/jpeg')),
 data BLOB NOT NULL CHECK(length(data) > 0)
);
CREATE TABLE IF NOT EXISTS program_types (
 program_id INTEGER NOT NULL REFERENCES programs(id), type TEXT NOT NULL CHECK(type IN ('MEETING','EXPERT','MATERIAL','SOFTWARE','TRAVEL','OTHER')),
 max_amount INTEGER NOT NULL CHECK(max_amount > 0), PRIMARY KEY(program_id,type)
);
CREATE TABLE IF NOT EXISTS participations (
 id INTEGER PRIMARY KEY AUTOINCREMENT, program_id INTEGER NOT NULL REFERENCES programs(id), student_id INTEGER NOT NULL REFERENCES users(id),
 status TEXT NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','APPROVED','REJECTED')), reason TEXT NOT NULL DEFAULT '',
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), decided_at TEXT, UNIQUE(program_id,student_id)
);
CREATE TABLE IF NOT EXISTS files (
 id TEXT PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id), kind TEXT NOT NULL CHECK(kind IN ('SIGNATURE','EVIDENCE')),
 name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL CHECK(size > 0 AND size <= 10485760), data BLOB NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS professor_profiles (professor_id INTEGER PRIMARY KEY REFERENCES users(id), signature_file_id TEXT NOT NULL REFERENCES files(id));
CREATE TABLE IF NOT EXISTS applications (
 id INTEGER PRIMARY KEY AUTOINCREMENT, program_id INTEGER NOT NULL REFERENCES programs(id), student_id INTEGER NOT NULL REFERENCES users(id),
 type TEXT NOT NULL, title TEXT NOT NULL, purpose TEXT NOT NULL DEFAULT '', used_from TEXT NOT NULL DEFAULT '', used_to TEXT NOT NULL DEFAULT '',
 amount INTEGER NOT NULL CHECK(amount >= 0), details TEXT NOT NULL DEFAULT '{}', professor_id INTEGER REFERENCES users(id),
 status TEXT NOT NULL DEFAULT 'DRAFT' CHECK(status IN ('DRAFT','SIGNATURE_REQUESTED','SIGNATURE_REJECTED','SIGNED','SUBMITTED','REJECTED','APPROVED','PAYMENT_SCHEDULED','PAID')),
 version INTEGER NOT NULL DEFAULT 1, submitted_rules TEXT, submitted_at TEXT,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 FOREIGN KEY(program_id,student_id) REFERENCES participations(program_id,student_id)
);
CREATE TABLE IF NOT EXISTS application_files (application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE, file_id TEXT NOT NULL REFERENCES files(id), PRIMARY KEY(application_id,file_id));
CREATE TABLE IF NOT EXISTS signatures (
 id INTEGER PRIMARY KEY AUTOINCREMENT, application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE, version INTEGER NOT NULL,
 professor_id INTEGER NOT NULL REFERENCES users(id), file_id TEXT NOT NULL REFERENCES files(id), valid INTEGER NOT NULL DEFAULT 1 CHECK(valid IN (0,1)),
 signed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), UNIQUE(application_id,version)
);
CREATE TABLE IF NOT EXISTS application_revisions (
 id INTEGER PRIMARY KEY AUTOINCREMENT, application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE, version INTEGER NOT NULL,
 content TEXT NOT NULL, rules TEXT NOT NULL, submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), UNIQUE(application_id,version)
);
CREATE TABLE IF NOT EXISTS application_history (
 id INTEGER PRIMARY KEY AUTOINCREMENT, application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
 actor_id INTEGER NOT NULL REFERENCES users(id), event TEXT NOT NULL, from_status TEXT, to_status TEXT NOT NULL, version INTEGER NOT NULL,
 reason TEXT NOT NULL DEFAULT '', content TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS payments (
 application_id INTEGER PRIMARY KEY REFERENCES applications(id), scheduled_date TEXT NOT NULL, scheduled_amount INTEGER NOT NULL CHECK(scheduled_amount>0),
 paid_date TEXT, paid_amount INTEGER CHECK(paid_amount>0), updated_by INTEGER NOT NULL REFERENCES users(id),
 CHECK((paid_date IS NULL) = (paid_amount IS NULL))
);
CREATE INDEX IF NOT EXISTS idx_app_student ON applications(student_id,status);
CREATE INDEX IF NOT EXISTS idx_app_professor ON applications(professor_id,status);
CREATE INDEX IF NOT EXISTS idx_app_program ON applications(program_id,status);
CREATE INDEX IF NOT EXISTS idx_history_app ON application_history(application_id,id);

CREATE TABLE IF NOT EXISTS file_grants (application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE, file_id TEXT NOT NULL REFERENCES files(id), PRIMARY KEY(application_id,file_id));
