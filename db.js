const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const {
  SUBJECT_SEEDS,
  TEACHER_SEEDS,
  VIDEO_SEEDS,
  MATERIAL_SEEDS,
  LIVE_SEEDS
} = require('./seed-data');
const { SYLLABUS_SEEDS } = require('./syllabus-seeds');
const { MARATHON_SEEDS } = require('./marathon-seeds');
const {
  BPHARM_SUBJECT,
  BPHARM_TEACHERS,
  BPHARM_VIDEOS,
  BPHARM_SYLLABUS,
  BPHARM_LIVE
} = require('./bpharm-seeds');
const { CHAPTER_MARATHON_SEEDS } = require('./chapter-marathon-seeds');
const {
  MERCHANT_NAVY_SUBJECT,
  MERCHANT_NAVY_TEACHERS,
  MERCHANT_NAVY_VIDEOS,
  MERCHANT_NAVY_MATERIALS,
  MERCHANT_NAVY_LIVE
} = require('./merchant-navy-seeds');
const { SEMESTER_VIDEOS } = require('./semester-seeds');
const DPP_SEEDS = require('./dpp-seeds');
const {
  CODING_SUBJECTS,
  CODING_TEACHERS,
  CODING_VIDEOS,
  CODING_MATERIALS,
  CODING_LIVE,
  CODING_DPP
} = require('./coding-seeds');

const VALID_VIDEO_CATEGORIES = [
  'medical',
  'bpharm',
  'merchant-navy',
  'coding',
  'neet',
  'jee',
  'boards',
  'arts',
  'class1to8',
  'ssc',
  'uppp',
  'railway',
  'general'
];

const VALID_STREAMS = VALID_VIDEO_CATEGORIES.filter((c) => c !== 'general');

const STREAM_SUBJECT_NAME = {
  medical: 'Medical Science',
  bpharm: 'B.Pharm (All 4 Years)',
  'merchant-navy': 'Merchant Navy (IMU CET)',
  coding: 'Python',
  neet: 'NEET UG',
  jee: 'JEE (Mains & Adv)',
  boards: 'Board Classes (9–12)',
  arts: 'Arts & Humanities',
  class1to8: 'Class 1 to 8',
  ssc: 'SSC Exams',
  uppp: 'UP Police (UPPP)',
  railway: 'Railway NTPC'
};

const CODING_SUBJECT_NAMES = CODING_SUBJECTS.map(([name]) => name);

function getStreamSubjectNames(stream) {
  if (!stream) return null;
  if (stream === 'coding') return [...CODING_SUBJECT_NAMES, 'Computer Science'];
  const single = STREAM_SUBJECT_NAME[stream];
  return single ? [single] : null;
}

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'studyvault.db');
const db = new DatabaseSync(DB_PATH);

const DEFAULT_ADMIN_PASSWORD = '@ravisingh8858';
const DEFAULT_ADMIN_KEY = 'Ajaysingh8858';

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL DEFAULT '#4f46e5',
    icon TEXT NOT NULL DEFAULT '📚',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS teachers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    subject TEXT NOT NULL DEFAULT '',
    qualification TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'English',
    bio TEXT NOT NULL DEFAULT '',
    avatar TEXT NOT NULL DEFAULT '👩‍🏫',
    contact_url TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK(type IN ('note', 'file', 'link')),
    title TEXT NOT NULL,
    content TEXT NOT NULL DEFAULT '',
    url TEXT NOT NULL DEFAULT '',
    file_name TEXT NOT NULL DEFAULT '',
    file_path TEXT NOT NULL DEFAULT '',
    file_mime TEXT NOT NULL DEFAULT '',
    file_size INTEGER NOT NULL DEFAULT 0,
    tags TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'to_read' CHECK(status IN ('to_read', 'reading', 'revised')),
    pinned INTEGER NOT NULL DEFAULT 0,
    is_public INTEGER NOT NULL DEFAULT 1,
    read_count INTEGER NOT NULL DEFAULT 0,
    last_read_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS live_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    stream_url TEXT NOT NULL DEFAULT '',
    recording_url TEXT NOT NULL DEFAULT '',
    scheduled_at TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'upcoming' CHECK(status IN ('live', 'upcoming', 'recorded')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS video_courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
    teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
    category TEXT NOT NULL DEFAULT 'medical' CHECK(category IN ('medical', 'bpharm', 'merchant-navy', 'coding', 'neet', 'jee', 'boards', 'arts', 'class1to8', 'ssc', 'uppp', 'railway', 'general')),
    branch TEXT NOT NULL DEFAULT '',
    language TEXT NOT NULL DEFAULT 'English',
    duration_type TEXT NOT NULL DEFAULT 'marathon' CHECK(duration_type IN ('marathon', 'long_class', 'one_shot', 'playlist')),
    duration_label TEXT NOT NULL DEFAULT '',
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    video_url TEXT NOT NULL DEFAULT '',
    tags TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mobile TEXT NOT NULL,
    stream TEXT NOT NULL,
    name TEXT NOT NULL,
    pin_hash TEXT NOT NULL,
    last_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(mobile, stream)
  );

  CREATE TABLE IF NOT EXISTS student_otps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    mobile TEXT NOT NULL,
    stream TEXT NOT NULL,
    otp_hash TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
    mobile TEXT NOT NULL,
    stream TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'yearly',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'active', 'expired', 'revoked')),
    payment_ref TEXT NOT NULL DEFAULT '',
    expires_at INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(mobile, stream)
  );

  CREATE TABLE IF NOT EXISTS activation_keys (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL UNIQUE,
    stream TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'yearly',
    days INTEGER NOT NULL DEFAULT 365,
    max_uses INTEGER NOT NULL DEFAULT 100,
    used_count INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room TEXT NOT NULL DEFAULT 'general',
    student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
    sender_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student', 'admin')),
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS login_confirmations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_token TEXT NOT NULL UNIQUE,
    mobile TEXT NOT NULL,
    stream TEXT NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    pin_hash TEXT NOT NULL DEFAULT 'otp_only',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'rejected', 'expired')),
    confirmed_by TEXT NOT NULL DEFAULT '',
    student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
    expires_at INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_name TEXT NOT NULL,
    section TEXT NOT NULL DEFAULT 'general',
    rating INTEGER NOT NULL DEFAULT 5 CHECK(rating BETWEEN 1 AND 5),
    category TEXT NOT NULL DEFAULT 'General',
    message TEXT NOT NULL,
    admin_reply TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_code TEXT NOT NULL UNIQUE,
    student_name TEXT NOT NULL,
    contact TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Study Doubt',
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open', 'in_progress', 'resolved')),
    admin_reply TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_materials_subject ON materials(subject_id);
  CREATE INDEX IF NOT EXISTS idx_materials_type ON materials(type);
  CREATE INDEX IF NOT EXISTS idx_materials_status ON materials(status);
  CREATE INDEX IF NOT EXISTS idx_materials_pinned ON materials(pinned);
  CREATE INDEX IF NOT EXISTS idx_videos_category ON video_courses(category);
  CREATE INDEX IF NOT EXISTS idx_videos_language ON video_courses(language);
  CREATE INDEX IF NOT EXISTS idx_chat_room ON chat_messages(room, id);
  CREATE INDEX IF NOT EXISTS idx_support_code ON support_tickets(ticket_code);

  CREATE TABLE IF NOT EXISTS rbac_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE COLLATE NOCASE,
    role TEXT NOT NULL DEFAULT 'moderator' CHECK(role IN ('admin', 'moderator', 'teacher')),
    password_hash TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 1,
    last_login_at TEXT DEFAULT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS teacher_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL COLLATE NOCASE,
    name TEXT NOT NULL,
    email TEXT DEFAULT '',
    mobile TEXT DEFAULT '',
    aadhaar TEXT DEFAULT '',
    qualification TEXT DEFAULT '',
    subject TEXT DEFAULT '',
    password_hash TEXT NOT NULL,
    verify_method TEXT NOT NULL DEFAULT 'bot' CHECK(verify_method IN ('bot', 'email')),
    email_verified INTEGER NOT NULL DEFAULT 0,
    bot_verified INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS student_xp_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    delta INTEGER NOT NULL,
    reason TEXT NOT NULL DEFAULT 'study',
    total_after INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dpp_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    stream TEXT NOT NULL DEFAULT 'general',
    subject TEXT NOT NULL DEFAULT 'General',
    chapter TEXT NOT NULL DEFAULT 'Core Practice',
    question TEXT NOT NULL,
    options_json TEXT NOT NULL,
    correct_index INTEGER NOT NULL DEFAULT 0,
    explanation TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS dpp_attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
    stream TEXT NOT NULL DEFAULT 'general',
    total_questions INTEGER NOT NULL DEFAULT 0,
    correct_count INTEGER NOT NULL DEFAULT 0,
    score_pct INTEGER NOT NULL DEFAULT 0,
    duration_sec INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS user_activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    actor_type TEXT NOT NULL DEFAULT 'guest',
    actor_id INTEGER,
    actor_name TEXT NOT NULL DEFAULT 'Guest',
    actor_identifier TEXT NOT NULL DEFAULT '',
    action TEXT NOT NULL,
    target_type TEXT NOT NULL DEFAULT '',
    target_id TEXT NOT NULL DEFAULT '',
    target_title TEXT NOT NULL DEFAULT '',
    details TEXT NOT NULL DEFAULT '',
    ip_address TEXT NOT NULL DEFAULT '',
    user_agent TEXT NOT NULL DEFAULT '',
    path TEXT NOT NULL DEFAULT '',
    method TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_activity_created ON user_activity_logs(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_activity_action ON user_activity_logs(action);
  CREATE INDEX IF NOT EXISTS idx_activity_actor ON user_activity_logs(actor_type, actor_id);
`);

// Auto-seed StudyVolet DPP questions if table is empty
const dppCount = db.prepare('SELECT COUNT(*) AS cnt FROM dpp_questions').get().cnt;
if (dppCount === 0) {
  const insDpp = db.prepare(
    'INSERT INTO dpp_questions (stream, subject, chapter, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const q of DPP_SEEDS) {
    insDpp.run(q.stream, q.subject, q.chapter, q.question, JSON.stringify(q.options), q.correct_index, q.explanation);
  }
}
const codingDppCount = db.prepare("SELECT COUNT(*) AS cnt FROM dpp_questions WHERE stream = 'coding'").get().cnt;
if (codingDppCount === 0) {
  const insDpp = db.prepare(
    'INSERT INTO dpp_questions (stream, subject, chapter, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?, ?)'
  );
  for (const q of CODING_DPP) {
    insDpp.run(q.stream, q.subject, q.chapter, q.question, JSON.stringify(q.options), q.correct_index, q.explanation);
  }
}

// Safe migrations for existing databases
const materialColumns = db.prepare('PRAGMA table_info(materials)').all();
if (!materialColumns.some((c) => c.name === 'is_public')) {
  db.exec('ALTER TABLE materials ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1');
}
if (!materialColumns.some((c) => c.name === 'teacher_id')) {
  db.exec('ALTER TABLE materials ADD COLUMN teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL');
}
db.exec('CREATE INDEX IF NOT EXISTS idx_materials_public ON materials(is_public)');
db.exec('CREATE INDEX IF NOT EXISTS idx_materials_teacher ON materials(teacher_id)');

const teacherColumns = db.prepare('PRAGMA table_info(teachers)').all();
if (!teacherColumns.some((c) => c.name === 'language')) {
  db.exec("ALTER TABLE teachers ADD COLUMN language TEXT NOT NULL DEFAULT 'English'");
}
if (!teacherColumns.some((c) => c.name === 'section')) {
  db.exec("ALTER TABLE teachers ADD COLUMN section TEXT NOT NULL DEFAULT 'general'");
}
if (!teacherColumns.some((c) => c.name === 'telegram_url')) {
  db.exec("ALTER TABLE teachers ADD COLUMN telegram_url TEXT NOT NULL DEFAULT ''");
}
if (!teacherColumns.some((c) => c.name === 'twitter_url')) {
  db.exec("ALTER TABLE teachers ADD COLUMN twitter_url TEXT NOT NULL DEFAULT ''");
}

const chatColumns = db.prepare('PRAGMA table_info(chat_messages)').all();
if (!chatColumns.some((c) => c.name === 'student_id')) {
  db.exec('ALTER TABLE chat_messages ADD COLUMN student_id INTEGER REFERENCES students(id) ON DELETE SET NULL');
}

const liveColumns = db.prepare('PRAGMA table_info(live_sessions)').all();
if (!liveColumns.some((c) => c.name === 'recording_url')) {
  db.exec("ALTER TABLE live_sessions ADD COLUMN recording_url TEXT NOT NULL DEFAULT ''");
}

const teacherReqCols = db.prepare('PRAGMA table_info(teacher_requests)').all();
if (!teacherReqCols.some((c) => c.name === 'mobile')) {
  db.exec("ALTER TABLE teacher_requests ADD COLUMN mobile TEXT DEFAULT ''");
}
if (!teacherReqCols.some((c) => c.name === 'aadhaar')) {
  db.exec("ALTER TABLE teacher_requests ADD COLUMN aadhaar TEXT DEFAULT ''");
}
if (!teacherReqCols.some((c) => c.name === 'qualification')) {
  db.exec("ALTER TABLE teacher_requests ADD COLUMN qualification TEXT DEFAULT ''");
}

const studentCols = db.prepare('PRAGMA table_info(students)').all();
if (!studentCols.some((c) => c.name === 'xp_points')) {
  db.exec('ALTER TABLE students ADD COLUMN xp_points INTEGER NOT NULL DEFAULT 0');
}
if (!studentCols.some((c) => c.name === 'study_minutes')) {
  db.exec('ALTER TABLE students ADD COLUMN study_minutes INTEGER NOT NULL DEFAULT 0');
}
if (!studentCols.some((c) => c.name === 'tier_index')) {
  db.exec('ALTER TABLE students ADD COLUMN tier_index INTEGER NOT NULL DEFAULT 0');
}
if (!studentCols.some((c) => c.name === 'tier_stars')) {
  db.exec('ALTER TABLE students ADD COLUMN tier_stars INTEGER NOT NULL DEFAULT 1');
}
if (!studentCols.some((c) => c.name === 'daily_minutes')) {
  db.exec('ALTER TABLE students ADD COLUMN daily_minutes INTEGER NOT NULL DEFAULT 0');
}
if (!studentCols.some((c) => c.name === 'streak_days')) {
  db.exec('ALTER TABLE students ADD COLUMN streak_days INTEGER NOT NULL DEFAULT 0');
}
if (!studentCols.some((c) => c.name === 'last_study_date')) {
  db.exec("ALTER TABLE students ADD COLUMN last_study_date TEXT DEFAULT ''");
}
if (!studentCols.some((c) => c.name === 'last_star_date')) {
  db.exec("ALTER TABLE students ADD COLUMN last_star_date TEXT DEFAULT ''");
}

// Expand video_courses category CHECK constraint if migrating an older DB
const videoSchemaRow = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'video_courses'").get();
if (videoSchemaRow && videoSchemaRow.sql && (!videoSchemaRow.sql.includes("'railway'") || !videoSchemaRow.sql.includes("'bpharm'") || !videoSchemaRow.sql.includes("'merchant-navy'") || !videoSchemaRow.sql.includes("'coding'"))) {
  db.exec(`
    PRAGMA foreign_keys = OFF;
    BEGIN TRANSACTION;
    CREATE TABLE video_courses_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
      teacher_id INTEGER REFERENCES teachers(id) ON DELETE SET NULL,
      category TEXT NOT NULL DEFAULT 'medical' CHECK(category IN ('medical', 'bpharm', 'merchant-navy', 'coding', 'neet', 'jee', 'boards', 'arts', 'class1to8', 'ssc', 'uppp', 'railway', 'general')),
      branch TEXT NOT NULL DEFAULT '',
      language TEXT NOT NULL DEFAULT 'English',
      duration_type TEXT NOT NULL DEFAULT 'marathon' CHECK(duration_type IN ('marathon', 'long_class', 'one_shot', 'playlist')),
      duration_label TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      tags TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    INSERT INTO video_courses_new SELECT * FROM video_courses;
    DROP TABLE video_courses;
    ALTER TABLE video_courses_new RENAME TO video_courses;
    CREATE INDEX IF NOT EXISTS idx_videos_category ON video_courses(category);
    CREATE INDEX IF NOT EXISTS idx_videos_language ON video_courses(language);
    COMMIT;
    PRAGMA foreign_keys = ON;
  `);
}

function escapeLike(value) {
  return String(value || '').replace(/[\\%_]/g, '\\$&');
}

function getSetting(key) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setSetting(key, value) {
  db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, String(value));
}

const ARGON2_MEMORY_KIB = 19456;
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;

function hashPassword(password) {
  if (typeof crypto.argon2Sync === 'function') {
    const nonce = crypto.randomBytes(16);
    const derived = crypto.argon2Sync('argon2id', {
      message: String(password),
      nonce,
      parallelism: ARGON2_PARALLELISM,
      tagLength: ARGON2_TAG_LENGTH,
      memory: ARGON2_MEMORY_KIB,
      passes: ARGON2_PASSES
    });
    return `$argon2id$v=19$m=${ARGON2_MEMORY_KIB},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${nonce.toString('base64')}$${derived.toString('base64')}`;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function needsRehash(storedHash) {
  return typeof crypto.argon2Sync === 'function' && !String(storedHash || '').startsWith('$argon2id$');
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (storedHash.startsWith('$argon2id$')) {
    if (typeof crypto.argon2Sync !== 'function') return false;
    const parts = storedHash.split('$');
    // ['', 'argon2id', 'v=19', 'm=...,t=...,p=...', '<saltB64>', '<hashB64>']
    if (parts.length !== 6) return false;
    const paramMap = Object.fromEntries(
      parts[3].split(',').map((kv) => {
        const [k, v] = kv.split('=');
        return [k, Number(v)];
      })
    );
    const memory = paramMap.m;
    const passes = paramMap.t;
    const parallelism = paramMap.p;
    if (!Number.isFinite(memory) || !Number.isFinite(passes) || !Number.isFinite(parallelism)) {
      return false;
    }
    const nonce = Buffer.from(parts[4], 'base64');
    const storedBuf = Buffer.from(parts[5], 'base64');
    if (nonce.length === 0 || storedBuf.length === 0) return false;
    const derived = crypto.argon2Sync('argon2id', {
      message: String(password),
      nonce,
      parallelism,
      tagLength: storedBuf.length,
      memory,
      passes
    });
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  }
  if (!storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function generateReadableRecoveryKey() {
  const a = crypto.randomBytes(2).toString('hex').toUpperCase();
  const b = crypto.randomBytes(2).toString('hex').toUpperCase();
  const c = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `SV-REC-${a}-${b}-${c}`;
}

function ensureAuthSettings() {
  const stuCols = db.prepare('PRAGMA table_info(students)').all().map((c) => c.name);
  if (!stuCols.includes('email')) {
    db.exec("ALTER TABLE students ADD COLUMN email TEXT DEFAULT ''");
  }

  if (!getSetting('session_secret')) {
    setSetting('session_secret', crypto.randomBytes(32).toString('hex'));
  }

  const envRecovery = (process.env.RECOVERY_KEY || process.env.ADMIN_KEY || '').trim();
  if (envRecovery) {
    setSetting('recovery_key', envRecovery);
  } else if (!getSetting('recovery_key')) {
    setSetting('recovery_key', DEFAULT_ADMIN_KEY);
  }

  const curSiteTitle = getSetting('site_title');
  if (curSiteTitle === null || curSiteTitle === 'StudyVault' || curSiteTitle === 'Study Vault') {
    setSetting('site_title', 'StudyVolet');
  }
  db.prepare("UPDATE materials SET title = replace(title, 'StudyVault', 'StudyVolet'), content = replace(content, 'StudyVault', 'StudyVolet') WHERE title LIKE '%StudyVault%' OR content LIKE '%StudyVault%'").run();
  if (getSetting('site_tagline') === null) setSetting('site_tagline', 'Free Student Library');
  if (getSetting('announcement') === null) setSetting('announcement', '');
  if (getSetting('allow_downloads') === null) setSetting('allow_downloads', '1');
  if (getSetting('bot_enabled') === null) setSetting('bot_enabled', '1');
  if (getSetting('bot_mode') === null) setSetting('bot_mode', 'auto');
  if (getSetting('bot_auto_approve_sub') === null) setSetting('bot_auto_approve_sub', '1');
  if (getSetting('bot_auto_approve_days') === null) setSetting('bot_auto_approve_days', '365');
  if (getSetting('telegram_bot_token') === null) setSetting('telegram_bot_token', '');
  if (getSetting('telegram_admin_chat_id') === null) setSetting('telegram_admin_chat_id', '');

  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    setSetting('admin_password_hash', hashPassword(envPass));
    return;
  }

  if (!getSetting('admin_password_hash')) {
    setSetting('admin_password_hash', hashPassword(DEFAULT_ADMIN_PASSWORD));
  }
}

function verifyAdminPassword(password) {
  const stored = getSetting('admin_password_hash');
  const ok = verifyPassword(password, stored);
  if (ok && needsRehash(stored)) {
    setSetting('admin_password_hash', hashPassword(password));
  }
  return ok;
}

function updateAdminPassword(newPassword) {
  setSetting('admin_password_hash', hashPassword(newPassword));
}

function getRecoveryKey() {
  return getSetting('recovery_key') || '';
}

function regenerateRecoveryKey() {
  const rk = generateReadableRecoveryKey();
  setSetting('recovery_key', rk);
  return rk;
}

function verifyRecoveryKey(candidate) {
  const stored = getRecoveryKey();
  if (!stored || !candidate) return false;
  const a = Buffer.from(String(candidate).trim(), 'utf8');
  const b = Buffer.from(stored, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function verifyOwnerCredentials(candidate) {
  const input = String(candidate || '');
  if (!input) return false;
  const envOwnerPass = (process.env.OWNER_PASSWORD || '').trim();
  if (envOwnerPass) {
    const a = Buffer.from(input, 'utf8');
    const b = Buffer.from(envOwnerPass, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) return true;
  }
  return verifyAdminPassword(input) || verifyRecoveryKey(input.trim());
}

function getSessionSecret() {
  return process.env.SESSION_SECRET || getSetting('session_secret');
}

function rotateSessionSecret() {
  const next = crypto.randomBytes(32).toString('hex');
  setSetting('session_secret', next);
  return next;
}

function getSiteSettings() {
  return {
    site_title: getSetting('site_title') || 'StudyVolet',
    site_tagline: getSetting('site_tagline') || 'Free Student Library',
    announcement: getSetting('announcement') || '',
    allow_downloads: getSetting('allow_downloads') !== '0',
    bot_enabled: getSetting('bot_enabled') !== '0',
    bot_mode: getSetting('bot_mode') || 'auto'
  };
}

function maskSecret(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  if (s.length <= 6) return '••••••';
  return `${'•'.repeat(8)}${s.slice(-4)}`;
}

function getBotSettings({ includeSecret = false } = {}) {
  const token = (process.env.TELEGRAM_BOT_TOKEN || getSetting('telegram_bot_token') || '').trim();
  const chatId = (process.env.TELEGRAM_ADMIN_CHAT_ID || getSetting('telegram_admin_chat_id') || '').trim();
  const out = {
    bot_enabled: getSetting('bot_enabled') !== '0',
    bot_mode: getSetting('bot_mode') === 'approval' ? 'approval' : 'auto',
    bot_auto_approve_sub: getSetting('bot_auto_approve_sub') !== '0',
    bot_auto_approve_days: Math.max(0, Number(getSetting('bot_auto_approve_days') || 365)),
    telegram_configured: Boolean(token && chatId),
    has_telegram_bot_token: Boolean(token),
    telegram_bot_token_masked: maskSecret(token),
    telegram_admin_chat_id: chatId
  };
  if (includeSecret) {
    out.telegram_bot_token = token;
  }
  return out;
}

function updateBotSettings(data) {
  if (data.bot_enabled !== undefined) {
    setSetting('bot_enabled', data.bot_enabled ? '1' : '0');
  }
  if (data.bot_mode !== undefined) {
    setSetting('bot_mode', data.bot_mode === 'approval' ? 'approval' : 'auto');
  }
  if (data.bot_auto_approve_sub !== undefined) {
    setSetting('bot_auto_approve_sub', data.bot_auto_approve_sub ? '1' : '0');
  }
  if (data.bot_auto_approve_days !== undefined) {
    const days = Math.max(0, Math.min(3650, parseInt(data.bot_auto_approve_days, 10) || 0));
    setSetting('bot_auto_approve_days', String(days));
  }
  if (data.clear_telegram_bot_token === true) {
    setSetting('telegram_bot_token', '');
  } else if (typeof data.telegram_bot_token === 'string' && data.telegram_bot_token.trim()) {
    setSetting('telegram_bot_token', data.telegram_bot_token.trim());
  }
  if (data.telegram_admin_chat_id !== undefined) {
    setSetting('telegram_admin_chat_id', String(data.telegram_admin_chat_id || '').trim());
  }
  return getBotSettings({ includeSecret: false });
}

function updateSiteSettings(data) {
  if (data.site_title !== undefined) {
    const t = String(data.site_title).trim() || 'StudyVolet';
    setSetting('site_title', t.slice(0, 60));
  }
  if (data.site_tagline !== undefined) {
    setSetting('site_tagline', String(data.site_tagline).trim().slice(0, 90));
  }
  if (data.announcement !== undefined) {
    setSetting('announcement', String(data.announcement).trim().slice(0, 300));
  }
  if (data.allow_downloads !== undefined) {
    setSetting('allow_downloads', data.allow_downloads ? '1' : '0');
  }
  return getSiteSettings();
}

function seedInitialData() {
  const ensureSubject = db.prepare(
    'INSERT OR IGNORE INTO subjects (name, color, icon) VALUES (?, ?, ?)'
  );
  for (const [name, color, icon] of [...SUBJECT_SEEDS, BPHARM_SUBJECT, MERCHANT_NAVY_SUBJECT, ...CODING_SUBJECTS]) {
    ensureSubject.run(name, color, icon);
  }

  const subjectIdByName = new Map(
    db.prepare('SELECT id, name FROM subjects').all().map((s) => [s.name, s.id])
  );
  const getSubId = (name) => subjectIdByName.get(name) ?? null;
  const csId = getSubId('Computer Science');
  const mathId = getSubId('Mathematics');
  const sciId = getSubId('Science');
  const medId = getSubId('Medical Science');
  const boardId = getSubId('Board Classes (9–12)');

  // Idempotently seed all Indian & multilingual teachers
  const teacherRows = db.prepare('SELECT id, name, section, language FROM teachers ORDER BY id ASC').all();
  const existingTeachers = new Map(teacherRows.map((t) => [t.name.toLowerCase(), t]));
  const teacherIdByLang = new Map();
  for (const t of teacherRows) {
    if (t.language && !teacherIdByLang.has(t.language)) {
      teacherIdByLang.set(t.language, t.id);
    }
  }

  const insTeacher = db.prepare(`
    INSERT INTO teachers (name, subject, section, qualification, language, bio, avatar, contact_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updTeacherSection = db.prepare('UPDATE teachers SET section = ? WHERE id = ?');

  for (const [name, subject, section, qualification, language, bio, avatar, contactUrl] of [...TEACHER_SEEDS, ...BPHARM_TEACHERS, ...MERCHANT_NAVY_TEACHERS, ...CODING_TEACHERS]) {
    const key = name.toLowerCase();
    const existing = existingTeachers.get(key);
    if (!existing) {
      const info = insTeacher.run(name, subject, section, qualification, language, bio, avatar, contactUrl);
      const id = Number(info.lastInsertRowid);
      existingTeachers.set(key, { id, name, section, language });
      if (language && !teacherIdByLang.has(language)) {
        teacherIdByLang.set(language, id);
      }
    } else if ((!existing.section || existing.section === 'general') && section !== 'general') {
      updTeacherSection.run(section, existing.id);
      existing.section = section;
    }
  }

  const getTeacherByName = (name) => {
    if (!name) return null;
    const row = existingTeachers.get(String(name).toLowerCase());
    return row ? row.id : null;
  };
  const getTeacherId = (lang) => teacherIdByLang.get(lang) ?? null;
  const enTeacher = getTeacherId('English');
  const hiTeacher = getTeacherId('Hindi');
  const taTeacher = getTeacherId('Tamil');
  const mlTeacher = getTeacherId('Malayalam');
  const guTeacher = getTeacherId('Gujarati');
  const mrTeacher = getTeacherId('Marathi');

  // Seed starter notes/links if materials table is empty
  const { matCount } = db.prepare('SELECT COUNT(*) AS matCount FROM materials').get();
  const insertMaterial = db.prepare(`
    INSERT INTO materials (subject_id, teacher_id, type, title, content, url, tags, status, pinned, is_public)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  if (matCount === 0) {
    insertMaterial.run(
      csId,
      hiTeacher,
      'note',
      'Welcome to StudyVolet — Free Study Notes, Marathons & Learning Hub',
      `# Welcome to StudyVolet

Your single place to **read, watch marathons, and revise** study materials across Medical, NEET, JEE, Boards (9–12), Arts, Class 1–8, SSC, UP Police & Railway NTPC.

## What You Can Explore
- **Library**: Browse Notes, PDFs, and Exam Roadmaps by Subject or Teacher.
- **🎬 Sections & Marathons**: Dedicated icons & playlists for **Medical**, **NEET**, **JEE**, **Boards**, **Arts**, **Class 1–8**, **SSC**, **UP Police**, and **Railway NTPC**.
- **👩‍🏫 Indian Teachers**: 40+ verified free Indian teachers on YouTube & local languages.
- **🔴 Live Classes**: Join live doubt sessions or watch upcoming/recorded streams.`,
      '',
      'guide, study-tips',
      'reading',
      1
    );

    insertMaterial.run(
      mathId,
      enTeacher,
      'note',
      'Quick Calculus & Algebra Revision Sheet',
      `# Calculus & Algebra Essentials

## Common Derivatives
- \`d/dx (x^n) = n * x^(n-1)\`
- \`d/dx (e^x) = e^x\`
- \`d/dx (ln x) = 1/x\`
- \`d/dx (sin x) = cos x\`
- \`d/dx (cos x) = -sin x\`

## Integration Rules
1. Power rule: \`∫ x^n dx = x^(n+1)/(n+1) + C\` (for \`n ≠ -1\`)
2. Integration by parts: \`∫ u dv = uv - ∫ v du\``,
      '',
      'calculus, formulas, exam',
      'to_read',
      0
    );

    insertMaterial.run(
      sciId,
      taTeacher,
      'link',
      'Khan Academy — Free Video Lectures & Practice',
      'Free concept videos and practice exercises for Class 9–12 Boards and Medical foundations.',
      'https://www.khanacademy.org/',
      'lectures, practice',
      'to_read',
      0
    );
  }

  // Idempotently add section roadmap notes & complete chapter-wise syllabi
  const existingMatTitles = new Set(
    db.prepare('SELECT title FROM materials').all().map((m) => m.title.toLowerCase())
  );
  for (const [subName, tName, type, title, content, url, tags, status, pinned] of MATERIAL_SEEDS) {
    if (!existingMatTitles.has(title.toLowerCase())) {
      insertMaterial.run(getSubId(subName), getTeacherByName(tName), type, title, content, url, tags, status, pinned);
      existingMatTitles.add(title.toLowerCase());
    }
  }
  for (const [subName, tName, title, content, tags, pinned] of [...SYLLABUS_SEEDS, ...BPHARM_SYLLABUS]) {
    if (!existingMatTitles.has(title.toLowerCase())) {
      insertMaterial.run(getSubId(subName), getTeacherByName(tName), 'note', title, content, '', tags, 'to_read', pinned);
      existingMatTitles.add(title.toLowerCase());
    }
  }
  for (const [subName, tName, type, title, content, url, tags, status, pinned] of [...MERCHANT_NAVY_MATERIALS, ...CODING_MATERIALS.map(([s, t, tp, ttl, cnt, u, tg, pin]) => [s, t, tp, ttl, cnt, u, tg, 'to_read', pin])]) {
    if (!existingMatTitles.has(title.toLowerCase())) {
      insertMaterial.run(getSubId(subName), getTeacherByName(tName), type, title, content, url, tags, status, pinned);
      existingMatTitles.add(title.toLowerCase());
    }
  }

  // Idempotently seed Live Sessions
  const existingLiveTitles = new Set(
    db.prepare('SELECT title FROM live_sessions').all().map((l) => l.title.toLowerCase())
  );
  const insLive = db.prepare(`
    INSERT INTO live_sessions (subject_id, teacher_id, title, description, stream_url, scheduled_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  if (existingLiveTitles.size === 0) {
    insLive.run(
      medId || csId,
      hiTeacher,
      'Exam Doubt Solving & Quick Revision Session',
      'Live Q&A and important topic revision. Admin can edit this session or add a YouTube Live / Google Meet link anytime.',
      'https://www.youtube.com/results?search_query=live+study+doubt+session',
      'Daily • 7:00 PM IST',
      'upcoming'
    );
  }
  for (const [subName, tName, title, desc, streamUrl, sched, status] of [...LIVE_SEEDS, ...BPHARM_LIVE, ...MERCHANT_NAVY_LIVE, ...CODING_LIVE]) {
    if (!existingLiveTitles.has(title.toLowerCase())) {
      insLive.run(getSubId(subName), getTeacherByName(tName), title, desc, streamUrl, sched, status);
    }
  }

  // Idempotently seed Video Courses & Marathons across all sections
  const existingVideoKeys = new Set(
    db.prepare('SELECT category, title FROM video_courses').all().map((v) => `${v.category}::${v.title.toLowerCase()}`)
  );
  const insVideo = db.prepare(`
    INSERT INTO video_courses (
      subject_id, teacher_id, category, branch, language,
      duration_type, duration_label, title, description, video_url, tags
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const legacyVideos = [
    [medId, enTeacher, 'medical', 'Anatomy', 'English', 'marathon', '8h 30m Marathon',
      'Complete Human Anatomy Marathon (Upper/Lower Limb, Thorax, Abdomen & Neuroanatomy)',
      'High-yield osteology, brachial plexus, cranial nerves, blood supply, and clinical correlations across all regions.',
      'https://www.youtube.com/results?search_query=complete+human+anatomy+marathon+mbbs',
      'anatomy, medical, pre-clinical'],
    [medId, enTeacher, 'medical', 'Physiology', 'English', 'marathon', '7h 15m Marathon',
      'Complete Medical Physiology Marathon (CVS, Respiratory, Renal, Endocrine & CNS)',
      'Full conceptual coverage of action potentials, ECG, respiratory mechanics, GFR, and neurophysiology.',
      'https://www.youtube.com/results?search_query=complete+medical+physiology+marathon+mbbs',
      'physiology, medical, pre-clinical'],
    [medId, mlTeacher, 'medical', 'Biochemistry', 'Malayalam', 'marathon', '6h 00m Marathon',
      'Biochemistry Full Marathon (Metabolism, Enzymes, Genetics & Clinical Correlations)',
      'Glycolysis, TCA cycle, urea cycle, lipid metabolism, and metabolic disorders explained clearly in Malayalam.',
      'https://www.youtube.com/results?search_query=biochemistry+mbbs+marathon+lecture',
      'biochemistry, medical, malayalam'],
    [medId, enTeacher, 'medical', 'Pathology', 'English', 'marathon', '9h 00m Marathon',
      'General & Systemic Pathology Mega Marathon (Cell Injury, Inflammation, Neoplasia & Hematology)',
      'Complete pathology slides, Robbins high-yield mechanisms, anemias, leukemias, and organ pathology.',
      'https://www.youtube.com/results?search_query=complete+pathology+marathon+mbbs',
      'pathology, medical, para-clinical'],
    [medId, hiTeacher, 'medical', 'Pharmacology', 'Hindi', 'marathon', '7h 45m Marathon',
      'Complete Pharmacology Marathon (ANS, CVS, Antimicrobials, CNS & Chemotherapy)',
      'Drug classifications, mechanisms of action, side effects, and clinical uses explained in Hindi.',
      'https://www.youtube.com/results?search_query=complete+pharmacology+marathon+hindi',
      'pharmacology, medical, hindi'],
    [medId, mlTeacher, 'medical', 'Microbiology', 'Malayalam', 'marathon', '6h 30m Marathon',
      'Microbiology Full Marathon (Bacteriology, Virology, Mycology, Parasitology & Immunology)',
      'Lab diagnosis, staining, culture media, and infectious disease syndromes covered in one marathon.',
      'https://www.youtube.com/results?search_query=microbiology+complete+marathon+mbbs',
      'microbiology, medical, malayalam'],
    [medId, hiTeacher, 'medical', 'Forensic Medicine (FMT)', 'Hindi', 'long_class', '4h 20m Long Class',
      'Forensic Medicine & Toxicology (FMT) Complete Revision Marathon',
      'IPC/BNS sections, autopsy, asphyxia, firearm injuries, and clinical toxicology in Hindi.',
      'https://www.youtube.com/results?search_query=forensic+medicine+fmt+marathon+hindi',
      'fmt, forensic, medical, hindi'],
    [medId, hiTeacher, 'medical', 'Community Medicine (PSM)', 'Hindi', 'marathon', '6h 15m Marathon',
      'Community Medicine (PSM) Full Marathon (Epidemiology, Biostatistics & Health Programs)',
      'Study designs, screening tests, immunization schedules, and national health programs in Hindi.',
      'https://www.youtube.com/results?search_query=community+medicine+psm+marathon+hindi',
      'psm, community-medicine, medical, hindi'],
    [medId, hiTeacher, 'medical', 'General Medicine', 'Hindi', 'marathon', '10h 00m Marathon',
      'General Medicine Clinical Marathon (Cardiology, Pulmonology, Nephrology, GI & Neurology)',
      'Bedside clinical signs, ECG/ABG interpretation, and management protocols in Hindi.',
      'https://www.youtube.com/results?search_query=general+medicine+marathon+mbbs+hindi',
      'medicine, clinical, medical, hindi'],
    [medId, enTeacher, 'medical', 'General Surgery', 'English', 'marathon', '8h 00m Marathon',
      'General Surgery Complete Marathon (Trauma, GI, Hepatobiliary, Thyroid & Urology)',
      'Surgical emergencies, TNM staging, shock management, and operative principles.',
      'https://www.youtube.com/results?search_query=general+surgery+marathon+mbbs',
      'surgery, clinical, medical'],
    [medId, enTeacher, 'medical', 'Obstetrics & Gynaecology (OBG)', 'English', 'marathon', '7h 30m Marathon',
      'Obstetrics & Gynaecology (OBG) Complete Marathon',
      'Antenatal care, labor stages, high-risk pregnancy, PCOS, and gynecologic oncology.',
      'https://www.youtube.com/results?search_query=obg+obstetrics+gynaecology+marathon+mbbs',
      'obg, clinical, medical'],
    [medId, taTeacher, 'medical', 'Pediatrics', 'Tamil', 'long_class', '4h 50m Long Class',
      'Pediatrics Complete Revision Class (Neonatology, Growth Milestones & Immunization)',
      'Neonatal resuscitation, congenital heart diseases, and pediatric emergencies explained in Tamil.',
      'https://www.youtube.com/results?search_query=pediatrics+mbbs+revision+lecture',
      'pediatrics, medical, tamil'],
    [medId, enTeacher, 'medical', 'Orthopaedics', 'English', 'long_class', '3h 40m Long Class',
      'Orthopaedics High-Yield Long Class (Fractures, Nerve Injuries, Bone Tumors & Spine)',
      'Named fractures, splints, osteomyelitis, and trauma management.',
      'https://www.youtube.com/results?search_query=orthopaedics+mbbs+marathon+lecture',
      'orthopaedics, medical'],
    [medId, guTeacher, 'medical', 'Ophthalmology & ENT', 'Gujarati', 'long_class', '4h 10m Long Class',
      'Ophthalmology & ENT Combined Long Revision Class',
      'Glaucoma, cataract, retinal disorders, ear anatomy, audiometry, and sinusitis explained in Gujarati.',
      'https://www.youtube.com/results?search_query=ophthalmology+ent+mbbs+marathon',
      'ophthalmology, ent, medical, gujarati'],
    [medId, mrTeacher, 'medical', 'Dermatology & Psychiatry', 'Marathi', 'long_class', '3h 30m Long Class',
      'Dermatology & Psychiatry Complete Revision Class',
      'Skin lesions, leprosy, fungal infections, mood disorders, and psychopharmacology in Marathi.',
      'https://www.youtube.com/results?search_query=dermatology+psychiatry+mbbs+marathon',
      'dermatology, psychiatry, medical, marathi'],
    [medId, enTeacher, 'medical', 'Radiology & Anaesthesia', 'English', 'long_class', '3h 15m Long Class',
      'Radiology & Anaesthesia High-Yield Long Class',
      'Chest X-ray signs, CT/MRI basics, airway management, spinal anaesthesia, and inhalational agents.',
      'https://www.youtube.com/results?search_query=radiology+anaesthesia+mbbs+marathon',
      'radiology, anaesthesia, medical'],
    [boardId, enTeacher, 'boards', 'Class 12 Physics', 'English', 'marathon', '6h 30m Marathon',
      'Class 12 Physics Full Syllabus Board Exam Marathon',
      'Electrostatics, Current Electricity, Magnetism, Optics, and Modern Physics complete derivations and numericals.',
      'https://www.youtube.com/results?search_query=class+12+physics+full+syllabus+marathon',
      'class-12, boards, physics, english'],
    [boardId, hiTeacher, 'boards', 'Class 12 Chemistry', 'Hindi', 'marathon', '6h 00m Marathon',
      'Class 12 Chemistry Complete NCERT Long Class (Physical, Organic & Inorganic)',
      'Named organic reactions, coordination compounds, electrochemistry, and board numericals in Hindi.',
      'https://www.youtube.com/results?search_query=class+12+chemistry+full+syllabus+marathon+hindi',
      'class-12, boards, chemistry, hindi'],
    [boardId, taTeacher, 'boards', 'Class 12 Biology', 'Tamil', 'long_class', '5h 15m Long Class',
      'Class 12 Biology Full Board Marathon (Genetics, Biotechnology & Human Health)',
      'Complete Tamil-medium long class covering diagrams, Mendelian genetics, and board exam questions.',
      'https://www.youtube.com/results?search_query=class+12+biology+one+shot+tamil',
      'class-12, boards, biology, tamil'],
    [boardId, mlTeacher, 'boards', 'Class 11 Biology', 'Malayalam', 'long_class', '4h 40m Long Class',
      'Class 11 Biology & Pre-Med Foundation Long Class (Cell Biology & Human Physiology)',
      'Detailed Malayalam explanation of cell cycle, biomolecules, digestion, circulation, and neural control.',
      'https://www.youtube.com/results?search_query=plus+one+biology+full+chapter+malayalam',
      'class-11, boards, biology, malayalam'],
    [boardId, guTeacher, 'boards', 'Class 10 Mathematics', 'Gujarati', 'marathon', '5h 30m Marathon',
      'Class 10 Maths Complete Board Exam Marathon (Algebra, Geometry & Trigonometry)',
      'Full Gujarati-medium board revision covering theorems, quadratic equations, triangles, and statistics.',
      'https://www.youtube.com/results?search_query=std+10+maths+full+revision+gujarati',
      'class-10, boards, maths, gujarati'],
    [boardId, mrTeacher, 'boards', 'Class 10 Science', 'Marathi', 'long_class', '4h 50m Long Class',
      'Class 10 Science Part 1 & 2 Complete Board Long Class',
      'Full Marathi-medium marathon covering chemical reactions, electricity, heredity, and environmental management.',
      'https://www.youtube.com/results?search_query=10th+science+full+revision+marathi',
      'class-10, boards, science, marathi'],
    [boardId, enTeacher, 'boards', 'Class 9–12 English', 'English', 'one_shot', '3h 20m Long Class',
      'Class 9–12 Board English Grammar, Comprehension & Writing Skills Long Class',
      'Complete letter/article writing formats, tenses, modals, active-passive, and reported speech.',
      'https://www.youtube.com/results?search_query=class+10+12+english+grammar+marathon',
      'class-9, class-10, class-12, boards, english']
  ];

  if (existingVideoKeys.size === 0) {
    for (const v of legacyVideos) {
      insVideo.run(...v);
      existingVideoKeys.add(`${v[2]}::${v[7].toLowerCase()}`);
    }
  }

  for (const [subName, tName, category, branch, language, durType, durLabel, title, desc, url, tags] of [...VIDEO_SEEDS, ...MARATHON_SEEDS, ...BPHARM_VIDEOS, ...CHAPTER_MARATHON_SEEDS, ...MERCHANT_NAVY_VIDEOS, ...SEMESTER_VIDEOS, ...CODING_VIDEOS]) {
    const key = `${category}::${title.toLowerCase()}`;
    if (!existingVideoKeys.has(key)) {
      insVideo.run(getSubId(subName), getTeacherByName(tName), category, branch, language, durType, durLabel, title, desc, url, tags);
      existingVideoKeys.add(key);
    }
  }
}

ensureAuthSettings();
seedInitialData();

// Subjects
function listSubjects({ publicOnly = false, stream } = {}) {
  const joinCond = publicOnly
    ? 'm.subject_id = s.id AND m.is_public = 1'
    : 'm.subject_id = s.id';
  const subNames = getStreamSubjectNames(stream);
  const where = subNames ? `WHERE s.name IN (${subNames.map(() => '?').join(', ')})` : '';
  const params = subNames ? [...subNames] : [];
  return db.prepare(`
    SELECT
      s.*,
      COUNT(m.id) AS material_count
    FROM subjects s
    LEFT JOIN materials m ON ${joinCond}
    ${where}
    GROUP BY s.id
    ORDER BY s.name COLLATE NOCASE ASC
  `).all(...params);
}

function getSubjectById(id) {
  return db.prepare('SELECT * FROM subjects WHERE id = ?').get(id);
}

function createSubject({ name, color, icon }) {
  const result = db.prepare(
    'INSERT INTO subjects (name, color, icon) VALUES (?, ?, ?)'
  ).run(name, color || '#4f46e5', icon || '📚');
  return getSubjectById(result.lastInsertRowid);
}

function updateSubject(id, { name, color, icon }) {
  const existing = getSubjectById(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE subjects
    SET name = ?, color = ?, icon = ?
    WHERE id = ?
  `).run(
    name !== undefined ? name : existing.name,
    color !== undefined ? color : existing.color,
    icon !== undefined ? icon : existing.icon,
    id
  );
  return getSubjectById(id);
}

function deleteSubject(id) {
  const result = db.prepare('DELETE FROM subjects WHERE id = ?').run(id);
  return result.changes > 0;
}

// Teachers
function listTeachers({ publicOnly = false, language, section } = {}) {
  const joinCond = publicOnly
    ? 'm.teacher_id = t.id AND m.is_public = 1'
    : 'm.teacher_id = t.id';
  const clauses = [];
  const params = [];
  if (language && language !== 'all') {
    clauses.push('LOWER(t.language) = LOWER(?)');
    params.push(language);
  }
  if (section && section !== 'all') {
    clauses.push('LOWER(t.section) = LOWER(?)');
    params.push(section);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT
      t.*,
      COUNT(DISTINCT m.id) AS material_count,
      COUNT(DISTINCT v.id) AS video_count
    FROM teachers t
    LEFT JOIN materials m ON ${joinCond}
    LEFT JOIN video_courses v ON v.teacher_id = t.id
    ${where}
    GROUP BY t.id
    ORDER BY t.name COLLATE NOCASE ASC
  `).all(...params);
}

function getTeacherById(id) {
  return db.prepare('SELECT * FROM teachers WHERE id = ?').get(id);
}

function createTeacher(data) {
  const result = db.prepare(`
    INSERT INTO teachers (name, subject, section, qualification, language, bio, avatar, contact_url, telegram_url, twitter_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.name,
    data.subject || '',
    data.section || 'general',
    data.qualification || '',
    data.language || 'English',
    data.bio || '',
    data.avatar || '👩‍🏫',
    data.contact_url || '',
    data.telegram_url || '',
    data.twitter_url || ''
  );
  return getTeacherById(result.lastInsertRowid);
}

function updateTeacher(id, data) {
  const existing = getTeacherById(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE teachers
    SET name = ?, subject = ?, section = ?, qualification = ?, language = ?, bio = ?, avatar = ?, contact_url = ?, telegram_url = ?, twitter_url = ?
    WHERE id = ?
  `).run(
    data.name !== undefined ? data.name : existing.name,
    data.subject !== undefined ? data.subject : existing.subject,
    data.section !== undefined ? data.section : (existing.section || 'general'),
    data.qualification !== undefined ? data.qualification : existing.qualification,
    data.language !== undefined ? data.language : existing.language,
    data.bio !== undefined ? data.bio : existing.bio,
    data.avatar !== undefined ? data.avatar : existing.avatar,
    data.contact_url !== undefined ? data.contact_url : existing.contact_url,
    data.telegram_url !== undefined ? data.telegram_url : (existing.telegram_url || ''),
    data.twitter_url !== undefined ? data.twitter_url : (existing.twitter_url || ''),
    id
  );
  return getTeacherById(id);
}

function deleteTeacher(id) {
  const result = db.prepare('DELETE FROM teachers WHERE id = ?').run(id);
  return result.changes > 0;
}

// Live Sessions
function listLiveSessions({ stream } = {}) {
  const clauses = [];
  const params = [];
  const subNames = getStreamSubjectNames(stream);
  if (subNames) {
    clauses.push(`((l.subject_id IS NULL AND l.teacher_id IS NULL) OR s.name IN (${subNames.map(() => '?').join(', ')}) OR LOWER(t.section) = LOWER(?))`);
    params.push(...subNames, stream);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT
      l.*,
      s.name AS subject_name,
      s.color AS subject_color,
      s.icon AS subject_icon,
      t.name AS teacher_name,
      t.avatar AS teacher_avatar
    FROM live_sessions l
    LEFT JOIN subjects s ON s.id = l.subject_id
    LEFT JOIN teachers t ON t.id = l.teacher_id
    ${where}
    ORDER BY
      CASE l.status WHEN 'live' THEN 0 WHEN 'upcoming' THEN 1 ELSE 2 END,
      l.id DESC
  `).all(...params);
}

function getLiveSessionById(id) {
  return db.prepare(`
    SELECT
      l.*,
      s.name AS subject_name,
      s.color AS subject_color,
      s.icon AS subject_icon,
      t.name AS teacher_name,
      t.avatar AS teacher_avatar,
      t.section AS teacher_section
    FROM live_sessions l
    LEFT JOIN subjects s ON s.id = l.subject_id
    LEFT JOIN teachers t ON t.id = l.teacher_id
    WHERE l.id = ?
  `).get(id);
}

function createLiveSession(data) {
  const res = db.prepare(`
    INSERT INTO live_sessions (subject_id, teacher_id, title, description, stream_url, recording_url, scheduled_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.subject_id ? Number(data.subject_id) : null,
    data.teacher_id ? Number(data.teacher_id) : null,
    data.title,
    data.description || '',
    data.stream_url || '',
    data.recording_url || '',
    data.scheduled_at || '',
    ['live', 'upcoming', 'recorded'].includes(data.status) ? data.status : 'upcoming'
  );
  return getLiveSessionById(res.lastInsertRowid);
}

function updateLiveSession(id, data) {
  const existing = getLiveSessionById(id);
  if (!existing) return null;
  const nextSub = data.subject_id !== undefined
    ? (data.subject_id === null || data.subject_id === '' ? null : Number(data.subject_id))
    : existing.subject_id;
  const nextTeacher = data.teacher_id !== undefined
    ? (data.teacher_id === null || data.teacher_id === '' ? null : Number(data.teacher_id))
    : existing.teacher_id;
  const nextStatus = data.status !== undefined && ['live', 'upcoming', 'recorded'].includes(data.status)
    ? data.status
    : existing.status;

  db.prepare(`
    UPDATE live_sessions
    SET subject_id = ?, teacher_id = ?, title = ?, description = ?, stream_url = ?, recording_url = ?, scheduled_at = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    nextSub,
    nextTeacher,
    data.title !== undefined ? data.title : existing.title,
    data.description !== undefined ? data.description : existing.description,
    data.stream_url !== undefined ? data.stream_url : existing.stream_url,
    data.recording_url !== undefined ? data.recording_url : (existing.recording_url || ''),
    data.scheduled_at !== undefined ? data.scheduled_at : existing.scheduled_at,
    nextStatus,
    id
  );
  return getLiveSessionById(id);
}

function deleteLiveSession(id) {
  const res = db.prepare('DELETE FROM live_sessions WHERE id = ?').run(id);
  return res.changes > 0;
}

// Video Courses / Marathons
function listVideos(filters = {}) {
  const clauses = [];
  const params = [];

  if (filters.category && filters.category !== 'all') {
    clauses.push('v.category = ?');
    params.push(filters.category);
  }
  if (filters.language && filters.language !== 'all') {
    clauses.push('LOWER(v.language) = LOWER(?)');
    params.push(filters.language);
  }
  if (filters.branch && filters.branch !== 'all') {
    clauses.push('v.branch = ?');
    params.push(filters.branch);
  }
  if (filters.teacher_id && filters.teacher_id !== 'all') {
    clauses.push('v.teacher_id = ?');
    params.push(Number(filters.teacher_id));
  }
  if (filters.q && filters.q.trim() !== '') {
    const q = `%${escapeLike(filters.q.trim().slice(0, 200))}%`;
    clauses.push(`(
      v.title LIKE ? ESCAPE '\\' OR
      v.description LIKE ? ESCAPE '\\' OR
      v.branch LIKE ? ESCAPE '\\' OR
      v.language LIKE ? ESCAPE '\\' OR
      v.tags LIKE ? ESCAPE '\\' OR
      t.name LIKE ? ESCAPE '\\'
    )`);
    params.push(q, q, q, q, q, q);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  return db.prepare(`
    SELECT
      v.*,
      s.name AS subject_name,
      s.color AS subject_color,
      s.icon AS subject_icon,
      t.name AS teacher_name,
      t.avatar AS teacher_avatar
    FROM video_courses v
    LEFT JOIN subjects s ON s.id = v.subject_id
    LEFT JOIN teachers t ON t.id = v.teacher_id
    ${where}
    ORDER BY
      CASE v.category
        WHEN 'medical' THEN 0
        WHEN 'bpharm' THEN 1
        WHEN 'merchant-navy' THEN 2
        WHEN 'coding' THEN 3
        WHEN 'neet' THEN 4
        WHEN 'jee' THEN 5
        WHEN 'boards' THEN 6
        WHEN 'arts' THEN 7
        WHEN 'class1to8' THEN 8
        WHEN 'ssc' THEN 9
        WHEN 'uppp' THEN 10
        WHEN 'railway' THEN 11
        ELSE 12
      END,
      v.id ASC
  `).all(...params);
}

function getVideoById(id) {
  return db.prepare(`
    SELECT
      v.*,
      s.name AS subject_name,
      s.color AS subject_color,
      s.icon AS subject_icon,
      t.name AS teacher_name,
      t.avatar AS teacher_avatar
    FROM video_courses v
    LEFT JOIN subjects s ON s.id = v.subject_id
    LEFT JOIN teachers t ON t.id = v.teacher_id
    WHERE v.id = ?
  `).get(id);
}

function createVideo(data) {
  const category = VALID_VIDEO_CATEGORIES.includes(data.category) ? data.category : 'medical';
  const durationType = ['marathon', 'long_class', 'one_shot', 'playlist'].includes(data.duration_type)
    ? data.duration_type
    : 'marathon';
  const res = db.prepare(`
    INSERT INTO video_courses (
      subject_id, teacher_id, category, branch, language,
      duration_type, duration_label, title, description, video_url, tags
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.subject_id ? Number(data.subject_id) : null,
    data.teacher_id ? Number(data.teacher_id) : null,
    category,
    data.branch || '',
    data.language || 'English',
    durationType,
    data.duration_label || '',
    data.title,
    data.description || '',
    data.video_url || '',
    data.tags || ''
  );
  return getVideoById(res.lastInsertRowid);
}

function updateVideo(id, data) {
  const existing = getVideoById(id);
  if (!existing) return null;

  const nextSub = data.subject_id !== undefined
    ? (data.subject_id === null || data.subject_id === '' ? null : Number(data.subject_id))
    : existing.subject_id;
  const nextTeacher = data.teacher_id !== undefined
    ? (data.teacher_id === null || data.teacher_id === '' ? null : Number(data.teacher_id))
    : existing.teacher_id;
  const nextCategory = data.category && VALID_VIDEO_CATEGORIES.includes(data.category)
    ? data.category
    : existing.category;
  const nextDurationType = data.duration_type && ['marathon', 'long_class', 'one_shot', 'playlist'].includes(data.duration_type)
    ? data.duration_type
    : existing.duration_type;

  db.prepare(`
    UPDATE video_courses
    SET subject_id = ?, teacher_id = ?, category = ?, branch = ?, language = ?,
        duration_type = ?, duration_label = ?, title = ?, description = ?,
        video_url = ?, tags = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    nextSub,
    nextTeacher,
    nextCategory,
    data.branch !== undefined ? data.branch : existing.branch,
    data.language !== undefined ? data.language : existing.language,
    nextDurationType,
    data.duration_label !== undefined ? data.duration_label : existing.duration_label,
    data.title !== undefined ? data.title : existing.title,
    data.description !== undefined ? data.description : existing.description,
    data.video_url !== undefined ? data.video_url : existing.video_url,
    data.tags !== undefined ? data.tags : existing.tags,
    id
  );
  return getVideoById(id);
}

function deleteVideo(id) {
  const res = db.prepare('DELETE FROM video_courses WHERE id = ?').run(id);
  return res.changes > 0;
}

// Materials
function listMaterials(filters = {}) {
  const clauses = [];
  const params = [];

  if (filters.publicOnly) {
    clauses.push('m.is_public = 1');
  }
  const filterSubNames = getStreamSubjectNames(filters.stream);
  if (filterSubNames) {
    clauses.push(`(s.name IN (${filterSubNames.map(() => '?').join(', ')}) OR LOWER(t.section) = LOWER(?))`);
    params.push(...filterSubNames, filters.stream);
  }

  if (filters.subject_id !== undefined && filters.subject_id !== '' && filters.subject_id !== 'all') {
    if (filters.subject_id === 'uncategorized') {
      clauses.push('m.subject_id IS NULL');
    } else {
      clauses.push('m.subject_id = ?');
      params.push(Number(filters.subject_id));
    }
  }
  if (filters.teacher_id !== undefined && filters.teacher_id !== '' && filters.teacher_id !== 'all') {
    clauses.push('m.teacher_id = ?');
    params.push(Number(filters.teacher_id));
  }
  if (filters.type && filters.type !== 'all') {
    clauses.push('m.type = ?');
    params.push(filters.type);
  }
  if (filters.status && filters.status !== 'all') {
    clauses.push('m.status = ?');
    params.push(filters.status);
  }
  if (filters.pinned === '1' || filters.pinned === 'true') {
    clauses.push('m.pinned = 1');
  }
  if (filters.q && filters.q.trim() !== '') {
    const q = `%${escapeLike(filters.q.trim().slice(0, 200))}%`;
    clauses.push(`(
      m.title LIKE ? ESCAPE '\\' OR
      m.content LIKE ? ESCAPE '\\' OR
      m.tags LIKE ? ESCAPE '\\' OR
      m.file_name LIKE ? ESCAPE '\\' OR
      m.url LIKE ? ESCAPE '\\' OR
      t.name LIKE ? ESCAPE '\\'
    )`);
    params.push(q, q, q, q, q, q);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const orderBy = filters.sort === 'recent_read'
    ? 'ORDER BY COALESCE(m.last_read_at, m.updated_at) DESC, m.id DESC'
    : 'ORDER BY m.pinned DESC, m.updated_at DESC, m.id DESC';

  return db.prepare(`
    SELECT
      m.*,
      s.name AS subject_name,
      s.color AS subject_color,
      s.icon AS subject_icon,
      t.name AS teacher_name,
      t.avatar AS teacher_avatar
    FROM materials m
    LEFT JOIN subjects s ON s.id = m.subject_id
    LEFT JOIN teachers t ON t.id = m.teacher_id
    ${where}
    ${orderBy}
  `).all(...params);
}

function getMaterialById(id) {
  return db.prepare(`
    SELECT
      m.*,
      s.name AS subject_name,
      s.color AS subject_color,
      s.icon AS subject_icon,
      t.name AS teacher_name,
      t.avatar AS teacher_avatar
    FROM materials m
    LEFT JOIN subjects s ON s.id = m.subject_id
    LEFT JOIN teachers t ON t.id = m.teacher_id
    WHERE m.id = ?
  `).get(id);
}

function getMaterialByFilePath(filePath) {
  return db.prepare('SELECT * FROM materials WHERE file_path = ?').get(filePath);
}

function createMaterial(data) {
  const result = db.prepare(`
    INSERT INTO materials (
      subject_id, teacher_id, type, title, content, url,
      file_name, file_path, file_mime, file_size,
      tags, status, pinned, is_public
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.subject_id ? Number(data.subject_id) : null,
    data.teacher_id ? Number(data.teacher_id) : null,
    data.type,
    data.title,
    data.content || '',
    data.url || '',
    data.file_name || '',
    data.file_path || '',
    data.file_mime || '',
    Number(data.file_size || 0),
    data.tags || '',
    data.status || 'to_read',
    data.pinned ? 1 : 0,
    data.is_public === false || data.is_public === 0 ? 0 : 1
  );
  return getMaterialById(result.lastInsertRowid);
}

function updateMaterial(id, data) {
  const existing = getMaterialById(id);
  if (!existing) return null;

  if (data.mark_read) {
    db.prepare(`
      UPDATE materials
      SET read_count = read_count + 1,
          last_read_at = datetime('now')
      WHERE id = ?
    `).run(id);
    return getMaterialById(id);
  }

  const nextSubjectId = data.subject_id !== undefined
    ? (data.subject_id === null || data.subject_id === '' ? null : Number(data.subject_id))
    : existing.subject_id;

  const nextTeacherId = data.teacher_id !== undefined
    ? (data.teacher_id === null || data.teacher_id === '' ? null : Number(data.teacher_id))
    : existing.teacher_id;

  const nextPublic = data.is_public !== undefined
    ? (data.is_public ? 1 : 0)
    : existing.is_public;

  db.prepare(`
    UPDATE materials
    SET subject_id = ?,
        teacher_id = ?,
        title = ?,
        content = ?,
        url = ?,
        tags = ?,
        status = ?,
        pinned = ?,
        is_public = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `).run(
    nextSubjectId,
    nextTeacherId,
    data.title !== undefined ? data.title : existing.title,
    data.content !== undefined ? data.content : existing.content,
    data.url !== undefined ? data.url : existing.url,
    data.tags !== undefined ? data.tags : existing.tags,
    data.status !== undefined ? data.status : existing.status,
    data.pinned !== undefined ? (data.pinned ? 1 : 0) : existing.pinned,
    nextPublic,
    id
  );
  return getMaterialById(id);
}

function deleteMaterial(id) {
  const existing = getMaterialById(id);
  if (!existing) return null;
  db.prepare('DELETE FROM materials WHERE id = ?').run(id);
  return existing;
}

function withTransaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const res = fn();
    db.exec('COMMIT');
    return res;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch {}
    throw err;
  }
}

function bulkActionMaterials(ids, action) {
  const cleanIds = Array.from(
    new Set((Array.isArray(ids) ? ids : []).map(Number).filter((n) => Number.isSafeInteger(n) && n > 0))
  ).slice(0, 500);
  if (cleanIds.length === 0) return { affected: 0, deletedFiles: [] };

  const placeholders = cleanIds.map(() => '?').join(',');
  if (action === 'delete') {
    return withTransaction(() => {
      const rows = db.prepare(
        `SELECT file_path FROM materials WHERE id IN (${placeholders}) AND file_path != ''`
      ).all(...cleanIds);
      const res = db.prepare(`DELETE FROM materials WHERE id IN (${placeholders})`).run(...cleanIds);
      return { affected: res.changes, deletedFiles: rows.map((r) => r.file_path) };
    });
  }

  let sql;
  if (action === 'make_public') {
    sql = `UPDATE materials SET is_public = 1, updated_at = datetime('now') WHERE id IN (${placeholders})`;
  } else if (action === 'make_private') {
    sql = `UPDATE materials SET is_public = 0, updated_at = datetime('now') WHERE id IN (${placeholders})`;
  } else if (action === 'mark_revised') {
    sql = `UPDATE materials SET status = 'revised', updated_at = datetime('now') WHERE id IN (${placeholders})`;
  } else if (action === 'pin') {
    sql = `UPDATE materials SET pinned = 1, updated_at = datetime('now') WHERE id IN (${placeholders})`;
  } else if (action === 'unpin') {
    sql = `UPDATE materials SET pinned = 0, updated_at = datetime('now') WHERE id IN (${placeholders})`;
  } else {
    throw new Error('Unsupported bulk action');
  }

  const res = db.prepare(sql).run(...cleanIds);
  return { affected: res.changes, deletedFiles: [] };
}

function importBackup(backup) {
  const subjects = Array.isArray(backup.subjects) ? backup.subjects : [];
  const teachers = Array.isArray(backup.teachers) ? backup.teachers : [];
  const materials = Array.isArray(backup.materials) ? backup.materials : [];
  const liveSessions = Array.isArray(backup.live_sessions) ? backup.live_sessions : [];
  const videoCourses = Array.isArray(backup.video_courses) ? backup.video_courses : [];

  let addedSubjects = 0;
  let addedTeachers = 0;
  let addedMaterials = 0;
  let addedLive = 0;
  let addedVideos = 0;

  const subjectMap = new Map();
  for (const existing of listSubjects()) {
    subjectMap.set(existing.name.toLowerCase(), existing.id);
  }
  const teacherMap = new Map();
  for (const existing of listTeachers()) {
    teacherMap.set(existing.name.toLowerCase(), existing.id);
  }

  db.exec('BEGIN');
  try {
    const insSub = db.prepare('INSERT INTO subjects (name, color, icon) VALUES (?, ?, ?)');
    for (const s of subjects) {
      const name = String(s.name || '').trim();
      if (!name) continue;
      if (!subjectMap.has(name.toLowerCase())) {
        const res = insSub.run(name, String(s.color || '#4f46e5'), String(s.icon || '📚'));
        subjectMap.set(name.toLowerCase(), res.lastInsertRowid);
        addedSubjects++;
      }
    }

    const insTeacher = db.prepare(
      'INSERT INTO teachers (name, subject, qualification, language, bio, avatar, contact_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    for (const t of teachers) {
      const name = String(t.name || '').trim();
      if (!name) continue;
      if (!teacherMap.has(name.toLowerCase())) {
        const res = insTeacher.run(
          name,
          String(t.subject || ''),
          String(t.qualification || ''),
          String(t.language || 'English'),
          String(t.bio || ''),
          String(t.avatar || '👩‍🏫'),
          String(t.contact_url || '')
        );
        teacherMap.set(name.toLowerCase(), res.lastInsertRowid);
        addedTeachers++;
      }
    }

    const existingTitles = new Set(
      db.prepare('SELECT title, type FROM materials').all().map((m) => `${m.type}::${m.title}`)
    );
    const insMat = db.prepare(`
      INSERT INTO materials (subject_id, teacher_id, type, title, content, url, tags, status, pinned, is_public)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const m of materials) {
      const title = String(m.title || '').trim();
      const type = ['note', 'link'].includes(m.type) ? m.type : (m.url ? 'link' : 'note');
      if (!title) continue;
      const key = `${type}::${title}`;
      if (existingTitles.has(key)) continue;

      const subId = m.subject_name ? (subjectMap.get(String(m.subject_name).toLowerCase()) || null) : null;
      const tId = m.teacher_name ? (teacherMap.get(String(m.teacher_name).toLowerCase()) || null) : null;
      const status = ['to_read', 'reading', 'revised'].includes(m.status) ? m.status : 'to_read';
      insMat.run(
        subId,
        tId,
        type,
        title,
        String(m.content || ''),
        type === 'link' ? String(m.url || '') : '',
        String(m.tags || ''),
        status,
        m.pinned ? 1 : 0,
        m.is_public === 0 || m.is_public === false ? 0 : 1
      );
      existingTitles.add(key);
      addedMaterials++;
    }

    const existingLive = new Set(
      db.prepare('SELECT title FROM live_sessions').all().map((l) => l.title)
    );
    const insLive = db.prepare(`
      INSERT INTO live_sessions (subject_id, teacher_id, title, description, stream_url, recording_url, scheduled_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const l of liveSessions) {
      const title = String(l.title || '').trim();
      if (!title || existingLive.has(title)) continue;
      const subId = l.subject_name ? (subjectMap.get(String(l.subject_name).toLowerCase()) || null) : null;
      const tId = l.teacher_name ? (teacherMap.get(String(l.teacher_name).toLowerCase()) || null) : null;
      const status = ['live', 'upcoming', 'recorded'].includes(l.status) ? l.status : 'upcoming';
      insLive.run(subId, tId, title, String(l.description || ''), String(l.stream_url || ''), String(l.recording_url || ''), String(l.scheduled_at || ''), status);
      existingLive.add(title);
      addedLive++;
    }

    const existingVideos = new Set(
      db.prepare('SELECT title FROM video_courses').all().map((v) => v.title)
    );
    const insVid = db.prepare(`
      INSERT INTO video_courses (subject_id, teacher_id, category, branch, language, duration_type, duration_label, title, description, video_url, tags)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const v of videoCourses) {
      const title = String(v.title || '').trim();
      if (!title || existingVideos.has(title)) continue;
      const subId = v.subject_name ? (subjectMap.get(String(v.subject_name).toLowerCase()) || null) : null;
      const tId = v.teacher_name ? (teacherMap.get(String(v.teacher_name).toLowerCase()) || null) : null;
      insVid.run(
        subId,
        tId,
        ['medical', 'boards', 'general'].includes(v.category) ? v.category : 'medical',
        String(v.branch || ''),
        String(v.language || 'English'),
        ['marathon', 'long_class', 'one_shot', 'playlist'].includes(v.duration_type) ? v.duration_type : 'marathon',
        String(v.duration_label || ''),
        title,
        String(v.description || ''),
        String(v.video_url || ''),
        String(v.tags || '')
      );
      existingVideos.add(title);
      addedVideos++;
    }

    if (backup.settings && typeof backup.settings === 'object') {
      updateSiteSettings(backup.settings);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { addedSubjects, addedTeachers, addedMaterials, addedLive, addedVideos };
}

function getStats({ publicOnly = false, stream } = {}) {
  const clauses = [];
  const params = [];
  if (publicOnly) clauses.push('m.is_public = 1');
  const subNames = getStreamSubjectNames(stream);
  if (subNames) {
    clauses.push(`(s.name IN (${subNames.map(() => '?').join(', ')}) OR LOWER(t.section) = LOWER(?))`);
    params.push(...subNames, stream);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const matStats = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN m.type = 'note' THEN 1 ELSE 0 END) AS notes,
      SUM(CASE WHEN m.type = 'file' THEN 1 ELSE 0 END) AS files,
      SUM(CASE WHEN m.type = 'link' THEN 1 ELSE 0 END) AS links,
      SUM(CASE WHEN m.status = 'to_read' THEN 1 ELSE 0 END) AS to_read,
      SUM(CASE WHEN m.status = 'reading' THEN 1 ELSE 0 END) AS reading,
      SUM(CASE WHEN m.status = 'revised' THEN 1 ELSE 0 END) AS revised,
      SUM(CASE WHEN m.pinned = 1 THEN 1 ELSE 0 END) AS pinned,
      SUM(CASE WHEN m.is_public = 1 THEN 1 ELSE 0 END) AS public_count,
      SUM(CASE WHEN m.is_public = 0 THEN 1 ELSE 0 END) AS private_count,
      COALESCE(SUM(m.read_count), 0) AS total_views,
      COALESCE(SUM(m.file_size), 0) AS total_storage_bytes
    FROM materials m
    LEFT JOIN subjects s ON s.id = m.subject_id
    LEFT JOIN teachers t ON t.id = m.teacher_id
    ${where}
  `).get(...params);

  const streamFilter = stream && VALID_STREAMS.includes(stream) ? stream : null;
  const subPlaceholders = subNames ? subNames.map(() => '?').join(', ') : '';

  const counts = db.prepare(`
    SELECT
      ${subNames ? `(SELECT COUNT(*) FROM subjects WHERE name IN (${subPlaceholders}))` : '(SELECT COUNT(*) FROM subjects)'} AS subject_count,
      ${streamFilter ? '(SELECT COUNT(*) FROM teachers WHERE LOWER(section) = LOWER(?))' : '(SELECT COUNT(*) FROM teachers)'} AS teacher_count,
      ${subNames
        ? `(SELECT COUNT(*) FROM live_sessions l LEFT JOIN subjects s ON s.id = l.subject_id LEFT JOIN teachers t ON t.id = l.teacher_id WHERE l.status = 'live' AND ((l.subject_id IS NULL AND l.teacher_id IS NULL) OR s.name IN (${subPlaceholders}) OR LOWER(t.section) = LOWER(?)))`
        : "(SELECT COUNT(*) FROM live_sessions WHERE status = 'live')"} AS live_now_count,
      ${streamFilter ? '(SELECT COUNT(*) FROM video_courses WHERE LOWER(category) = LOWER(?))' : '(SELECT COUNT(*) FROM video_courses)'} AS video_count
  `).get(
    ...[
      ...(subNames || []),
      ...(streamFilter ? [streamFilter] : []),
      ...(subNames ? [...subNames, stream] : []),
      ...(streamFilter ? [streamFilter] : [])
    ]
  );

  return {
    ...matStats,
    subject_count: counts.subject_count,
    teacher_count: counts.teacher_count,
    live_now_count: counts.live_now_count,
    video_count: counts.video_count
  };
}

function listPublicForSitemap() {
  return db.prepare(
    'SELECT id, updated_at FROM materials WHERE is_public = 1 ORDER BY updated_at DESC'
  ).all();
}

// Student Stream Auth (Mobile Number + Stream/Branch)
function normalizeMobile(raw) {
  const str = String(raw || '').trim();
  if (str.startsWith('em:') || str.startsWith('fb:')) {
    return str.toLowerCase();
  }
  let digits = str.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits;
}

function maskMobile(mobile) {
  const s = String(mobile || '');
  if (s.startsWith('em:')) {
    const email = s.slice(3);
    const at = email.indexOf('@');
    if (at > 2) return `${email.slice(0, 2)}***${email.slice(at)}`;
    return email;
  }
  if (s.length <= 4) return s;
  return `${'•'.repeat(Math.max(4, s.length - 4))}${s.slice(-4)}`;
}

function sanitizeStudent(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    stream: row.stream,
    email: row.email || '',
    mobile_masked: maskMobile(row.mobile),
    last_seen_at: row.last_seen_at
  };
}

function getStudentById(id) {
  const row = db.prepare('SELECT id, mobile, email, stream, name, last_seen_at, created_at FROM students WHERE id = ?').get(Number(id));
  if (!row) return null;
  const sub = getSubscriptionForStudent(row.mobile, row.stream);
  const active = Boolean(sub && sub.status === 'active' && (!sub.expires_at || Date.now() <= sub.expires_at));
  return {
    ...sanitizeStudent(row),
    subscription: sub,
    hasActiveSubscription: active
  };
}

// Branch Subscriptions & Activation Keys
function getSubscriptionForStudent(mobile, stream) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  const row = db.prepare('SELECT * FROM subscriptions WHERE mobile = ? AND stream = ?').get(normMobile, safeStream);
  if (!row) return null;
  if (row.status === 'active' && row.expires_at && Date.now() > row.expires_at) {
    db.prepare("UPDATE subscriptions SET status = 'expired', updated_at = datetime('now') WHERE id = ?").run(row.id);
    return { ...row, status: 'expired' };
  }
  return row;
}

function requestSubscription({ studentId, mobile, stream, plan = 'yearly', paymentRef = '' }) {
  let rawMobile = mobile;
  if (!rawMobile && studentId) {
    const sRow = db.prepare('SELECT mobile FROM students WHERE id = ?').get(Number(studentId));
    if (sRow) rawMobile = sRow.mobile;
  }
  const normMobile = normalizeMobile(rawMobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  const isValidIdentifier = /^\d{10,13}$/.test(normMobile) || normMobile.startsWith('em:') || normMobile.startsWith('fb:');
  if (!isValidIdentifier) throw new Error('Invalid mobile number or email identifier.');
  if (!VALID_STREAMS.includes(safeStream)) throw new Error('Invalid branch / stream.');
  const cleanPlan = ['monthly', 'yearly', 'lifetime'].includes(plan) ? plan : 'yearly';
  const cleanRef = String(paymentRef || '').trim().slice(0, 120);

  const existing = getSubscriptionForStudent(normMobile, safeStream);
  if (existing && existing.status === 'active') {
    return existing;
  }

  if (existing) {
    db.prepare(`
      UPDATE subscriptions
      SET student_id = COALESCE(?, student_id), plan = ?, status = 'pending', payment_ref = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(studentId || null, cleanPlan, cleanRef, existing.id);
  } else {
    db.prepare(`
      INSERT INTO subscriptions (student_id, mobile, stream, plan, status, payment_ref)
      VALUES (?, ?, ?, ?, 'pending', ?)
    `).run(studentId || null, normMobile, safeStream, cleanPlan, cleanRef);
  }
  return getSubscriptionForStudent(normMobile, safeStream);
}

function redeemActivationKey({ studentId, mobile, stream, code }) {
  let rawMobile = mobile;
  if (!rawMobile && studentId) {
    const sRow = db.prepare('SELECT mobile FROM students WHERE id = ?').get(Number(studentId));
    if (sRow) rawMobile = sRow.mobile;
  }
  const normMobile = normalizeMobile(rawMobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) throw new Error('Please enter an activation code.');

  const keyRow = db.prepare('SELECT * FROM activation_keys WHERE UPPER(code) = ? AND is_active = 1').get(cleanCode);
  if (!keyRow) {
    const err = new Error('Invalid or inactive activation code.');
    err.status = 400;
    throw err;
  }
  if (keyRow.used_count >= keyRow.max_uses) {
    const err = new Error('This activation code has reached its usage limit.');
    err.status = 400;
    throw err;
  }
  if (keyRow.stream !== 'all' && keyRow.stream !== safeStream) {
    const err = new Error(`This activation code is only valid for the "${keyRow.stream}" branch.`);
    err.status = 403;
    throw err;
  }

  const expiresAt = keyRow.days > 0 ? Date.now() + keyRow.days * 24 * 60 * 60 * 1000 : null;
  db.exec('BEGIN TRANSACTION');
  try {
    db.prepare('UPDATE activation_keys SET used_count = used_count + 1 WHERE id = ?').run(keyRow.id);
    db.prepare(`
      INSERT INTO subscriptions (student_id, mobile, stream, plan, status, payment_ref, expires_at)
      VALUES (?, ?, ?, ?, 'active', ?, ?)
      ON CONFLICT(mobile, stream) DO UPDATE SET
        student_id = COALESCE(excluded.student_id, subscriptions.student_id),
        plan = excluded.plan,
        status = 'active',
        payment_ref = excluded.payment_ref,
        expires_at = excluded.expires_at,
        updated_at = datetime('now')
    `).run(studentId || null, normMobile, safeStream, keyRow.plan, `KEY:${cleanCode}`, expiresAt);
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return getSubscriptionForStudent(normMobile, safeStream);
}

function grantSubscriptionAdmin({ mobile, stream, plan = 'yearly', days = 365, status = 'active', payment_ref = 'ADMIN_GRANT' }) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  if (!/^\d{10,13}$/.test(normMobile)) throw new Error('Please enter a valid 10-digit mobile number.');
  if (!VALID_STREAMS.includes(safeStream)) throw new Error('Please choose a valid branch / stream.');
  const validStatus = ['pending', 'active', 'expired', 'revoked'].includes(status) ? status : 'active';
  const numDays = Number(days);
  const expiresAt = validStatus === 'active' && Number.isFinite(numDays) && numDays > 0
    ? Date.now() + numDays * 24 * 60 * 60 * 1000
    : null;
  const studentRow = db.prepare('SELECT id FROM students WHERE mobile = ? AND stream = ?').get(normMobile, safeStream);

  db.prepare(`
    INSERT INTO subscriptions (student_id, mobile, stream, plan, status, payment_ref, expires_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(mobile, stream) DO UPDATE SET
      student_id = COALESCE(excluded.student_id, subscriptions.student_id),
      plan = excluded.plan,
      status = excluded.status,
      payment_ref = excluded.payment_ref,
      expires_at = excluded.expires_at,
      updated_at = datetime('now')
  `).run(studentRow ? studentRow.id : null, normMobile, safeStream, plan || 'yearly', validStatus, String(payment_ref || 'ADMIN_GRANT'), expiresAt);

  return getSubscriptionForStudent(normMobile, safeStream);
}

function listSubscriptionsAdmin() {
  return db.prepare(`
    SELECT sub.*, st.name AS student_name
    FROM subscriptions sub
    LEFT JOIN students st ON st.mobile = sub.mobile AND st.stream = sub.stream
    ORDER BY
      CASE sub.status WHEN 'pending' THEN 0 WHEN 'active' THEN 1 WHEN 'expired' THEN 2 ELSE 3 END,
      sub.id DESC
    LIMIT 200
  `).all();
}

function updateSubscriptionAdmin(id, { status, days }) {
  const existing = db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(Number(id));
  if (!existing) return null;
  const nextStatus = ['pending', 'active', 'expired', 'revoked'].includes(status) ? status : existing.status;
  let nextExpires = existing.expires_at;
  if (nextStatus === 'active') {
    const numDays = Number(days);
    nextExpires = Number.isFinite(numDays) && numDays > 0
      ? Date.now() + numDays * 24 * 60 * 60 * 1000
      : (existing.expires_at && existing.expires_at > Date.now() ? existing.expires_at : Date.now() + 365 * 24 * 60 * 60 * 1000);
  }
  db.prepare("UPDATE subscriptions SET status = ?, expires_at = ?, updated_at = datetime('now') WHERE id = ?")
    .run(nextStatus, nextExpires, Number(id));
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(Number(id));
}

function deleteSubscriptionAdmin(id) {
  return db.prepare('DELETE FROM subscriptions WHERE id = ?').run(Number(id)).changes > 0;
}

function listActivationKeysAdmin() {
  return db.prepare('SELECT * FROM activation_keys ORDER BY id DESC LIMIT 100').all();
}

function createActivationKeyAdmin({ code, stream = 'all', plan = 'yearly', days = 365, max_uses = 100 }) {
  const cleanCode = String(code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (!cleanCode || cleanCode.length < 4) throw new Error('Activation code must be 4+ alphanumeric characters.');
  const safeStream = stream === 'all' || VALID_STREAMS.includes(stream) ? stream : 'all';
  const numDays = Math.max(1, Number(days) || 365);
  const maxUses = Math.max(1, Number(max_uses) || 100);
  const res = db.prepare(`
    INSERT INTO activation_keys (code, stream, plan, days, max_uses)
    VALUES (?, ?, ?, ?, ?)
  `).run(cleanCode, safeStream, plan || 'yearly', numDays, maxUses);
  return db.prepare('SELECT * FROM activation_keys WHERE id = ?').get(res.lastInsertRowid);
}

function deleteActivationKeyAdmin(id) {
  return db.prepare('DELETE FROM activation_keys WHERE id = ?').run(Number(id)).changes > 0;
}

function createStudentOtp({ mobile, stream }) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  if (!/^\d{10,13}$/.test(normMobile)) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  if (!VALID_STREAMS.includes(safeStream)) {
    throw new Error('Please choose a valid branch / stream.');
  }
  const otp = String(crypto.randomInt(100000, 1000000));
  const otpHash = hashPassword(otp);
  const expiresAt = Date.now() + 5 * 60 * 1000;
  db.prepare('DELETE FROM student_otps WHERE mobile = ? AND stream = ?').run(normMobile, safeStream);
  db.prepare(`
    INSERT INTO student_otps (mobile, stream, otp_hash, expires_at)
    VALUES (?, ?, ?, ?)
  `).run(normMobile, safeStream, otpHash, expiresAt);
  return { otp, mobile: normMobile, stream: safeStream, expiresInSec: 300 };
}

function maybeAutoApproveSubscription(mobile, stream) {
  const botCfg = getBotSettings();
  if (!botCfg.bot_auto_approve_sub) return;
  const curSub = getSubscriptionForStudent(mobile, stream);
  const isActive = curSub && curSub.status === 'active' && (!curSub.expires_at || curSub.expires_at > Date.now());
  if (!isActive) {
    grantSubscriptionAdmin({
      mobile,
      stream,
      plan: botCfg.bot_auto_approve_days === 0 ? 'lifetime' : 'yearly',
      days: botCfg.bot_auto_approve_days
    });
  }
}

function findExistingStudentByIdentifier(identifier, email = '') {
  const cleanId = String(identifier || '').trim();
  let existing = cleanId
    ? db.prepare('SELECT * FROM students WHERE mobile = ? ORDER BY id ASC LIMIT 1').get(cleanId)
    : null;
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!existing && cleanEmail) {
    existing = db.prepare('SELECT * FROM students WHERE lower(email) = ? ORDER BY id ASC LIMIT 1').get(cleanEmail);
  }
  return existing || null;
}

function verifyStudentOtpAndLogin({ mobile, stream, otp, name, password }) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  const cleanOtp = String(otp || '').trim();
  if (!/^\d{10,13}$/.test(normMobile)) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  if (!VALID_STREAMS.includes(safeStream)) {
    throw new Error('Please choose a valid branch / stream.');
  }
  if (!/^\d{6}$/.test(cleanOtp)) {
    throw new Error('Please enter the 6-digit OTP.');
  }

  const otpRow = db.prepare(
    'SELECT * FROM student_otps WHERE mobile = ? AND stream = ? ORDER BY id DESC LIMIT 1'
  ).get(normMobile, safeStream);

  if (!otpRow) {
    const err = new Error('No active OTP found. Please click Send OTP first.');
    err.status = 400;
    throw err;
  }
  if (Date.now() > otpRow.expires_at) {
    db.prepare('DELETE FROM student_otps WHERE id = ?').run(otpRow.id);
    const err = new Error('OTP expired. Please request a new OTP.');
    err.status = 401;
    throw err;
  }
  if (otpRow.attempts >= 5) {
    db.prepare('DELETE FROM student_otps WHERE id = ?').run(otpRow.id);
    const err = new Error('Too many wrong OTP attempts. Request a new OTP.');
    err.status = 429;
    throw err;
  }
  if (!verifyPassword(cleanOtp, otpRow.otp_hash)) {
    db.prepare('UPDATE student_otps SET attempts = attempts + 1 WHERE id = ?').run(otpRow.id);
    const err = new Error('Invalid OTP. Please check and try again.');
    err.status = 401;
    throw err;
  }

  db.prepare('DELETE FROM student_otps WHERE mobile = ? AND stream = ?').run(normMobile, safeStream);

  const existing = findExistingStudentByIdentifier(normMobile);
  const cleanPass = String(password || '').trim();
  if (cleanPass && cleanPass.length < 4) {
    throw new Error('Password must be at least 4 characters if provided.');
  }

  if (existing) {
    const nextName = String(name || '').trim() || existing.name;
    if (cleanPass) {
      db.prepare("UPDATE students SET stream = ?, name = ?, pin_hash = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(safeStream, nextName.slice(0, 50), hashPassword(cleanPass), existing.id);
    } else {
      db.prepare("UPDATE students SET stream = ?, name = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(safeStream, nextName.slice(0, 50), existing.id);
    }
    maybeAutoApproveSubscription(normMobile, safeStream);
    return { student: getStudentById(existing.id), isNew: false };
  }

  const cleanName = String(name || '').trim() || `Student ${normMobile.slice(-4)}`;
  const initialHash = cleanPass ? hashPassword(cleanPass) : 'otp_only';
  const res = db.prepare(`
    INSERT INTO students (mobile, stream, name, pin_hash)
    VALUES (?, ?, ?, ?)
  `).run(normMobile, safeStream, cleanName.slice(0, 50), initialHash);
  maybeAutoApproveSubscription(normMobile, safeStream);
  return { student: getStudentById(res.lastInsertRowid), isNew: true };
}

function verifyFirebaseStudentLogin({ mobile, email, uid, stream, name, password }) {
  const safeStream = String(stream || '').toLowerCase().trim();
  if (!VALID_STREAMS.includes(safeStream)) {
    throw new Error('Please choose a valid branch / stream.');
  }

  const cleanEmail = String(email || '').trim().toLowerCase();
  const normMobile = mobile ? normalizeMobile(mobile) : '';
  const hasValidMobile = /^\d{10,13}$/.test(normMobile);
  if (!hasValidMobile && !cleanEmail) {
    throw new Error('Verified phone number or email is required.');
  }

  const identifier = hasValidMobile ? normMobile : `em:${cleanEmail}`;
  const existing = findExistingStudentByIdentifier(identifier, cleanEmail);

  const cleanPass = String(password || '').trim();
  if (cleanPass && cleanPass.length < 4) {
    throw new Error('Password must be at least 4 characters if provided.');
  }

  if (existing) {
    const nextName = String(name || '').trim() || existing.name;
    const nextEmail = cleanEmail || existing.email || '';
    if (cleanPass) {
      db.prepare("UPDATE students SET stream = ?, name = ?, email = ?, pin_hash = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(safeStream, nextName.slice(0, 50), nextEmail, hashPassword(cleanPass), existing.id);
    } else {
      db.prepare("UPDATE students SET stream = ?, name = ?, email = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(safeStream, nextName.slice(0, 50), nextEmail, existing.id);
    }
    maybeAutoApproveSubscription(existing.mobile, safeStream);
    return { student: getStudentById(existing.id), isNew: false };
  }

  const fallbackName = cleanEmail ? cleanEmail.split('@')[0] : `Student ${normMobile.slice(-4)}`;
  const cleanName = String(name || '').trim() || fallbackName;
  const initialHash = cleanPass ? hashPassword(cleanPass) : 'firebase_auth';
  const res = db.prepare(`
    INSERT INTO students (mobile, email, stream, name, pin_hash)
    VALUES (?, ?, ?, ?, ?)
  `).run(identifier, cleanEmail, safeStream, cleanName.slice(0, 50), initialHash);
  maybeAutoApproveSubscription(identifier, safeStream);
  return { student: getStudentById(res.lastInsertRowid), isNew: true };
}

function upsertStudentFromBot({ mobile, stream, name, pinHash }) {
  const existing = findExistingStudentByIdentifier(mobile);
  let studentId;
  let isNew = false;
  if (existing) {
    const nextName = String(name || '').trim() || existing.name;
    if (pinHash && pinHash !== 'otp_only') {
      db.prepare("UPDATE students SET stream = ?, name = ?, pin_hash = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(stream, nextName.slice(0, 50), pinHash, existing.id);
    } else {
      db.prepare("UPDATE students SET stream = ?, name = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(stream, nextName.slice(0, 50), existing.id);
    }
    studentId = existing.id;
  } else {
    const cleanName = String(name || '').trim() || `Student ${mobile.slice(-4)}`;
    const res = db.prepare(`
      INSERT INTO students (mobile, stream, name, pin_hash)
      VALUES (?, ?, ?, ?)
    `).run(mobile, stream, cleanName.slice(0, 50), pinHash || 'otp_only');
    studentId = res.lastInsertRowid;
    isNew = true;
  }

  maybeAutoApproveSubscription(mobile, stream);
  return { student: getStudentById(studentId), isNew };
}

function requestBotLoginConfirmation({ mobile, stream, name, password }) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  if (!/^\d{10,13}$/.test(normMobile)) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  if (!VALID_STREAMS.includes(safeStream)) {
    throw new Error('Please choose a valid branch / stream.');
  }
  const cleanName = String(name || '').trim().slice(0, 50);
  const cleanPass = String(password || '').trim();
  if (cleanPass && cleanPass.length < 4) {
    throw new Error('Password must be at least 4 characters if provided.');
  }
  const pinHash = cleanPass ? hashPassword(cleanPass) : 'otp_only';
  const requestToken = crypto.randomBytes(16).toString('hex');
  const expiresAt = Date.now() + 10 * 60 * 1000;
  const botCfg = getBotSettings();

  if (!botCfg.bot_enabled) {
    throw new Error('Login Confirmation Bot is currently disabled by Admin.');
  }

  db.prepare(`
    UPDATE login_confirmations SET status = 'expired', updated_at = datetime('now')
    WHERE mobile = ? AND stream = ? AND status = 'pending'
  `).run(normMobile, safeStream);

  if (botCfg.bot_mode === 'auto') {
    const { student, isNew } = upsertStudentFromBot({
      mobile: normMobile,
      stream: safeStream,
      name: cleanName,
      pinHash
    });
    const ins = db.prepare(`
      INSERT INTO login_confirmations (request_token, mobile, stream, name, pin_hash, status, confirmed_by, student_id, expires_at)
      VALUES (?, ?, ?, ?, ?, 'confirmed', 'auto_bot', ?, ?)
    `).run(requestToken, normMobile, safeStream, student.name, pinHash, student.id, expiresAt);
    const confirmation = db.prepare('SELECT id, request_token, mobile, stream, name, status, confirmed_by, student_id, created_at FROM login_confirmations WHERE id = ?').get(ins.lastInsertRowid);
    return { status: 'confirmed', requestToken, confirmation, student, isNew };
  }

  const ins = db.prepare(`
    INSERT INTO login_confirmations (request_token, mobile, stream, name, pin_hash, status, expires_at)
    VALUES (?, ?, ?, ?, ?, 'pending', ?)
  `).run(requestToken, normMobile, safeStream, cleanName || `Student ${normMobile.slice(-4)}`, pinHash, expiresAt);
  const confirmation = db.prepare('SELECT id, request_token, mobile, stream, name, status, confirmed_by, student_id, expires_at, created_at FROM login_confirmations WHERE id = ?').get(ins.lastInsertRowid);
  return { status: 'pending', requestToken, confirmation };
}

function confirmBotLoginRequest(idOrToken, confirmedBy = 'admin_bot') {
  const isNum = /^\d+$/.test(String(idOrToken));
  const row = db.prepare(
    isNum
      ? 'SELECT * FROM login_confirmations WHERE id = ?'
      : 'SELECT * FROM login_confirmations WHERE request_token = ?'
  ).get(isNum ? Number(idOrToken) : String(idOrToken));

  if (!row) {
    const err = new Error('Confirmation request not found.');
    err.status = 404;
    throw err;
  }
  if (row.status === 'rejected') {
    const err = new Error('This login request was already rejected.');
    err.status = 400;
    throw err;
  }
  if (row.status === 'confirmed' && row.student_id) {
    return { confirmation: row, student: getStudentById(row.student_id), isNew: false };
  }
  if (Date.now() > row.expires_at) {
    db.prepare("UPDATE login_confirmations SET status = 'expired', updated_at = datetime('now') WHERE id = ?").run(row.id);
    const err = new Error('Login confirmation request expired.');
    err.status = 410;
    throw err;
  }

  const { student, isNew } = upsertStudentFromBot({
    mobile: row.mobile,
    stream: row.stream,
    name: row.name,
    pinHash: row.pin_hash
  });
  db.prepare(`
    UPDATE login_confirmations
    SET status = 'confirmed', confirmed_by = ?, student_id = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(String(confirmedBy || 'bot').slice(0, 40), student.id, row.id);

  const updated = db.prepare('SELECT id, request_token, mobile, stream, name, status, confirmed_by, student_id, created_at FROM login_confirmations WHERE id = ?').get(row.id);
  return { confirmation: updated, student, isNew };
}

function rejectBotLoginRequest(idOrToken, rejectedBy = 'admin_bot') {
  const isNum = /^\d+$/.test(String(idOrToken));
  const row = db.prepare(
    isNum
      ? 'SELECT * FROM login_confirmations WHERE id = ?'
      : 'SELECT * FROM login_confirmations WHERE request_token = ?'
  ).get(isNum ? Number(idOrToken) : String(idOrToken));
  if (!row) {
    const err = new Error('Confirmation request not found.');
    err.status = 404;
    throw err;
  }
  db.prepare(`
    UPDATE login_confirmations
    SET status = 'rejected', confirmed_by = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(String(rejectedBy || 'bot').slice(0, 40), row.id);
  return db.prepare('SELECT id, request_token, mobile, stream, name, status, confirmed_by, student_id, created_at FROM login_confirmations WHERE id = ?').get(row.id);
}

function getBotLoginStatus(requestToken) {
  const row = db.prepare('SELECT * FROM login_confirmations WHERE request_token = ?').get(String(requestToken || ''));
  if (!row) {
    const err = new Error('Confirmation request not found.');
    err.status = 404;
    throw err;
  }
  if (row.status === 'pending' && Date.now() > row.expires_at) {
    db.prepare("UPDATE login_confirmations SET status = 'expired', updated_at = datetime('now') WHERE id = ?").run(row.id);
    return { status: 'expired', confirmed_by: '' };
  }
  if (row.status === 'confirmed' && row.student_id) {
    return { status: 'confirmed', confirmed_by: row.confirmed_by, student: getStudentById(row.student_id) };
  }
  return { status: row.status, confirmed_by: row.confirmed_by };
}

function listBotConfirmationsAdmin(limit = 40) {
  return db.prepare(`
    SELECT id, request_token, mobile, stream, name, status, confirmed_by, student_id, expires_at, created_at, updated_at
    FROM login_confirmations
    ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, id DESC
    LIMIT ?
  `).all(limit);
}

function confirmPendingByMobile(mobile, confirmedBy = 'telegram_bot') {
  const normMobile = normalizeMobile(mobile);
  const rows = db.prepare("SELECT id FROM login_confirmations WHERE mobile = ? AND status = 'pending' ORDER BY id DESC").all(normMobile);
  if (rows.length === 0) return null;
  return confirmBotLoginRequest(rows[0].id, confirmedBy);
}

function loginOrRegisterStudent({ mobile, stream, name, pin }) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  if (!/^\d{10,13}$/.test(normMobile)) {
    throw new Error('Please enter a valid 10-digit mobile number.');
  }
  if (!VALID_STREAMS.includes(safeStream)) {
    throw new Error('Please choose a valid branch / stream.');
  }
  const cleanPin = String(pin || '').trim();
  if (cleanPin.length < 4 || cleanPin.length > 32) {
    throw new Error('Please enter a 4+ character password / PIN.');
  }

  const existing = findExistingStudentByIdentifier(normMobile);
  if (existing) {
    if (existing.pin_hash === 'otp_only') {
      const err = new Error('Is mobile number se pehle se OTP account bana hai. OTP se login karein.');
      err.status = 401;
      throw err;
    }
    if (!verifyPassword(cleanPin, existing.pin_hash)) {
      const err = new Error('Is mobile number se pehle se ek account bana hua hai. Sahi password dalein ya OTP se login karein.');
      err.status = 401;
      throw err;
    }
    const nextName = String(name || '').trim() || existing.name;
    if (needsRehash(existing.pin_hash)) {
      db.prepare("UPDATE students SET stream = ?, name = ?, pin_hash = ?, last_seen_at = datetime('now') WHERE id = ?")
        .run(safeStream, nextName, hashPassword(cleanPin), existing.id);
    } else {
      db.prepare("UPDATE students SET stream = ?, name = ?, last_seen_at = datetime('now') WHERE id = ?").run(safeStream, nextName, existing.id);
    }
    return { student: getStudentById(existing.id), isNew: false };
  }

  const cleanName = String(name || '').trim();
  if (!cleanName) {
    throw new Error('Please enter your name to create your branch account.');
  }
  const pinHash = hashPassword(cleanPin);
  const res = db.prepare(`
    INSERT INTO students (mobile, stream, name, pin_hash)
    VALUES (?, ?, ?, ?)
  `).run(normMobile, safeStream, cleanName.slice(0, 50), pinHash);
  return { student: getStudentById(res.lastInsertRowid), isNew: true };
}

function touchStudentActivity(id) {
  db.prepare("UPDATE students SET last_seen_at = datetime('now') WHERE id = ?").run(Number(id));
}

function listStreamMembers(stream, limit = 30) {
  const safeStream = String(stream || '').toLowerCase().trim();
  const rows = db.prepare(`
    SELECT id, name, mobile, stream, last_seen_at
    FROM students
    WHERE LOWER(stream) = ?
    ORDER BY last_seen_at DESC, id DESC
    LIMIT ?
  `).all(safeStream, limit);
  return rows.map(sanitizeStudent);
}

// Student Chat
function listChatMessages(room = 'general', limit = 80) {
  const safeRoom = String(room || 'general').toLowerCase();
  const rows = db.prepare(`
    SELECT id, room, student_id, sender_name, role, message, created_at
    FROM chat_messages
    WHERE LOWER(room) = ?
    ORDER BY id DESC
    LIMIT ?
  `).all(safeRoom, Math.min(Math.max(Number(limit) || 80, 1), 200));
  return rows.reverse();
}

function createChatMessage({ room = 'general', student_id = null, sender_name, role = 'student', message }) {
  const safeRole = role === 'admin' ? 'admin' : 'student';
  const safeRoom = String(room || 'general').toLowerCase().slice(0, 32) || 'general';
  const res = db.prepare(`
    INSERT INTO chat_messages (room, student_id, sender_name, role, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(safeRoom, student_id ? Number(student_id) : null, sender_name, safeRole, message);
  return db.prepare('SELECT id, room, student_id, sender_name, role, message, created_at FROM chat_messages WHERE id = ?').get(res.lastInsertRowid);
}

function deleteChatMessage(id) {
  return db.prepare('DELETE FROM chat_messages WHERE id = ?').run(id).changes > 0;
}

// Feedback
function listFeedback() {
  const items = db.prepare('SELECT * FROM feedback ORDER BY id DESC LIMIT 100').all();
  const summary = db.prepare('SELECT COUNT(*) AS count, COALESCE(AVG(rating), 0) AS avg_rating FROM feedback').get();
  return { items, summary };
}

function createFeedback({ student_name, section = 'general', rating = 5, category = 'General', message }) {
  const safeRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
  const res = db.prepare(`
    INSERT INTO feedback (student_name, section, rating, category, message)
    VALUES (?, ?, ?, ?, ?)
  `).run(student_name, section || 'general', safeRating, category || 'General', message);
  return db.prepare('SELECT * FROM feedback WHERE id = ?').get(res.lastInsertRowid);
}

function replyFeedback(id, admin_reply) {
  const res = db.prepare('UPDATE feedback SET admin_reply = ? WHERE id = ?').run(admin_reply || '', id);
  if (res.changes === 0) return null;
  return db.prepare('SELECT * FROM feedback WHERE id = ?').get(id);
}

function deleteFeedback(id) {
  return db.prepare('DELETE FROM feedback WHERE id = ?').run(id).changes > 0;
}

// Student Support Tickets
function generateTicketCode() {
  const rand = crypto.randomInt(1000, 9999);
  return `SV-${rand}`;
}

function listSupportTickets({ code } = {}) {
  if (code) {
    return db.prepare('SELECT * FROM support_tickets WHERE UPPER(ticket_code) = UPPER(?) ORDER BY id DESC').all(String(code).trim());
  }
  return db.prepare('SELECT * FROM support_tickets ORDER BY CASE status WHEN \'open\' THEN 0 WHEN \'in_progress\' THEN 1 ELSE 2 END, id DESC LIMIT 100').all();
}

function createSupportTicket({ student_name, contact = '', category = 'Study Doubt', subject, message }) {
  let code = generateTicketCode();
  for (let i = 0; i < 5; i++) {
    const exists = db.prepare('SELECT id FROM support_tickets WHERE ticket_code = ?').get(code);
    if (!exists) break;
    code = generateTicketCode();
  }
  const res = db.prepare(`
    INSERT INTO support_tickets (ticket_code, student_name, contact, category, subject, message)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(code, student_name, contact, category, subject, message);
  return db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(res.lastInsertRowid);
}

function updateSupportTicket(id, { status, admin_reply }) {
  const existing = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id);
  if (!existing) return null;
  const nextStatus = ['open', 'in_progress', 'resolved'].includes(status) ? status : existing.status;
  const nextReply = admin_reply !== undefined ? admin_reply : existing.admin_reply;
  db.prepare(`
    UPDATE support_tickets
    SET status = ?, admin_reply = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextStatus, nextReply, id);
  return db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(id);
}

function deleteSupportTicket(id) {
  return db.prepare('DELETE FROM support_tickets WHERE id = ?').run(id).changes > 0;
}

const AI_STOP_WORDS = new Set([
  'what', 'how', 'why', 'when', 'who', 'where', 'which', 'the', 'and', 'for', 'with',
  'from', 'that', 'this', 'your', 'about', 'into', 'give', 'tell', 'show', 'best',
  'free', 'please', 'solve', 'explain', 'help', 'make', 'need', 'want', 'can', 'you',
  'hai', 'hain', 'kya', 'kaise', 'kaun', 'kahan', 'kab', 'kyu', 'kyun', 'mein', 'me',
  'ka', 'ki', 'ke', 'ko', 'se', 'par', 'pe', 'bhi', 'aur', 'ya', 'ek', 'kar', 'karo',
  'batao', 'bata', 'do', 'de', 'di', 'mera', 'meri', 'mere', 'apna', 'apni', 'mujhe',
  'hum', 'nahi', 'nahin', 'sir', 'bhai', 'guru', 'ai', 'study', 'padhai', 'padhe',
  'padhna', 'plan', 'tips', 'suggest', 'suggestion', 'mentor', 'guide', 'quiz', 'test'
]);

const STREAM_LABEL_MAP = {
  medical: 'Medical / MBBS',
  bpharm: 'B.Pharm',
  'merchant-navy': 'Merchant Navy (IMU CET)',
  neet: 'NEET UG',
  jee: 'JEE (Mains & Adv)',
  boards: 'Board Classes (9–12)',
  arts: 'Arts & Humanities',
  class1to8: 'Class 1 to 8',
  ssc: 'SSC Exams',
  uppp: 'UP Police (UPPP)',
  railway: 'Railway NTPC',
  general: 'All Exams'
};

function searchCatalogForAi(query, section = 'general') {
  const sec = VALID_STREAMS.includes(section) ? section : 'general';
  const tokens = String(query || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !AI_STOP_WORDS.has(w))
    .slice(0, 8);

  const allTeachers = db
    .prepare('SELECT id, name, subject, section, language, qualification, contact_url FROM teachers')
    .all();
  const allVideos = db
    .prepare('SELECT id, title, category, branch, language, duration_label, video_url, tags FROM video_courses')
    .all();
  const allMats = db
    .prepare('SELECT id, title, type, url, tags, content FROM materials WHERE is_public = 1')
    .all();
  const allLive = db
    .prepare('SELECT id, title, description, stream_url, scheduled_at, status FROM live_sessions ORDER BY CASE status WHEN \'live\' THEN 0 WHEN \'upcoming\' THEN 1 ELSE 2 END, id DESC')
    .all();

  const scoreItem = (text, itemStream = '') => {
    const lower = String(text || '').toLowerCase();
    let score = 0;
    for (const tok of tokens) {
      if (lower.includes(tok)) score += 2;
    }
    if (sec !== 'general' && String(itemStream || '').toLowerCase() === sec) {
      score += tokens.length ? 3 : 1;
    }
    return score;
  };

  if (tokens.length === 0 && sec === 'general') {
    return {
      teachers: allTeachers.slice(0, 4),
      videos: allVideos.slice(0, 3),
      materials: allMats.slice(0, 3).map(({ content, ...rest }) => rest),
      liveSessions: allLive.filter((l) => l.status === 'live' || l.status === 'upcoming').slice(0, 2)
    };
  }

  const teachers = allTeachers
    .map((t) => ({ ...t, _s: scoreItem(`${t.name} ${t.subject} ${t.section} ${t.language} ${t.qualification}`, t.section) }))
    .filter((t) => t._s > 0)
    .sort((a, b) => b._s - a._s)
    .slice(0, 4)
    .map(({ _s, ...rest }) => rest);

  const videos = allVideos
    .map((v) => ({ ...v, _s: scoreItem(`${v.title} ${v.category} ${v.branch} ${v.language} ${v.tags}`, v.category) }))
    .filter((v) => v._s > 0)
    .sort((a, b) => b._s - a._s)
    .slice(0, 4)
    .map(({ _s, ...rest }) => rest);

  const materials = allMats
    .map((m) => ({
      id: m.id,
      title: m.title,
      type: m.type,
      url: m.url,
      tags: m.tags,
      _s: scoreItem(`${m.title} ${m.tags} ${String(m.content || '').slice(0, 300)}`)
    }))
    .filter((m) => m._s > 0)
    .sort((a, b) => b._s - a._s)
    .slice(0, 3)
    .map(({ _s, ...rest }) => rest);

  const liveSessions = allLive
    .map((l) => ({ ...l, _s: scoreItem(`${l.title} ${l.description}`) }))
    .filter((l) => l._s > 0 || (tokens.length === 0 && (l.status === 'live' || l.status === 'upcoming')))
    .sort((a, b) => b._s - a._s)
    .slice(0, 2)
    .map(({ _s, ...rest }) => rest);

  return { teachers, videos, materials, liveSessions };
}

function getAiMentorContext(studentId = null, section = 'general') {
  const sec = VALID_STREAMS.includes(section) ? section : 'general';
  const dppStats = getDppStats(studentId);
  const isStream = sec !== 'general';
  const countsRow = db.prepare(`
    SELECT
      ${isStream ? '(SELECT COUNT(*) FROM teachers WHERE section = ?)' : '(SELECT COUNT(*) FROM teachers)'} AS teacherCount,
      ${isStream ? '(SELECT COUNT(*) FROM video_courses WHERE category = ?)' : '(SELECT COUNT(*) FROM video_courses)'} AS videoCount,
      ${isStream ? '(SELECT COUNT(*) FROM dpp_questions WHERE stream = ?)' : '(SELECT COUNT(*) FROM dpp_questions)'} AS dppCount,
      (SELECT COUNT(*) FROM materials WHERE is_public = 1) AS materialCount,
      (SELECT COUNT(*) FROM live_sessions WHERE status = 'live') AS liveNowCount
  `).get(...(isStream ? [sec, sec, sec] : []));
  const { teacherCount, videoCount, dppCount, materialCount, liveNowCount } = countsRow;

  let student = null;
  if (studentId) {
    const row = db.prepare('SELECT id, name, stream FROM students WHERE id = ?').get(studentId);
    if (row) student = row;
  }

  return {
    stream: sec,
    streamLabel: STREAM_LABEL_MAP[sec] || 'All Exams',
    student,
    dppStats: {
      totalAttempts: dppStats.totalAttempts,
      totalSolved: dppStats.totalSolved,
      totalCorrect: dppStats.totalCorrect,
      avgAccuracy: dppStats.avgAccuracy
    },
    counts: {
      teachers: teacherCount,
      videos: videoCount,
      materials: materialCount,
      dpp: dppCount,
      liveNow: liveNowCount
    }
  };
}

function listDppQuestions({ stream = 'all' } = {}) {
  const rows =
    stream && stream !== 'all'
      ? db.prepare('SELECT * FROM dpp_questions WHERE stream = ? ORDER BY id ASC').all(stream)
      : db.prepare('SELECT * FROM dpp_questions ORDER BY id ASC').all();
  return rows.map((r) => ({
    ...r,
    options: JSON.parse(r.options_json || '[]')
  }));
}

function createDppQuestion({ stream, subject, chapter, question, options, correct_index, explanation }) {
  const info = db
    .prepare(
      'INSERT INTO dpp_questions (stream, subject, chapter, question, options_json, correct_index, explanation) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      stream || 'general',
      subject || 'General',
      chapter || 'Practice',
      question,
      JSON.stringify(options || []),
      Number(correct_index) || 0,
      explanation || ''
    );
  return db.prepare('SELECT * FROM dpp_questions WHERE id = ?').get(info.lastInsertRowid);
}

function submitDppAttempt({ student_id = null, stream = 'general', answers = [], duration_sec = 0 }) {
  const all = listDppQuestions({ stream: stream === 'all' ? 'all' : stream });
  const byId = new Map(all.map((q) => [q.id, q]));
  let correct = 0;
  const results = [];
  for (const a of answers) {
    const q = byId.get(Number(a.question_id));
    if (!q) continue;
    const isCorrect = Number(a.selected_index) === q.correct_index;
    if (isCorrect) correct++;
    results.push({
      question_id: q.id,
      selected_index: Number(a.selected_index),
      correct_index: q.correct_index,
      is_correct: isCorrect,
      explanation: q.explanation
    });
  }
  const total = results.length;
  const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
  db.prepare(
    'INSERT INTO dpp_attempts (student_id, stream, total_questions, correct_count, score_pct, duration_sec) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(student_id, stream || 'general', total, correct, scorePct, Number(duration_sec) || 0);
  let xpDelta = 0;
  if (student_id && total > 0) {
    xpDelta = scorePct < 30 ? -10 : (25 + correct * 5 + (scorePct >= 80 ? 20 : 0));
    awardStudentXp(student_id, xpDelta, scorePct < 30 ? 'dpp_low_score' : 'dpp_solve', Math.ceil((Number(duration_sec) || 0) / 60));
  }
  return { total, correct, score_pct: scorePct, results, xpDelta };
}

const BGMI_TIERS = [
  { name: 'Beginner', icon: '🌱', minHours: 4, maxHours: 6 },
  { name: 'Rising', icon: '⚡', minHours: 7, maxHours: 10 },
  { name: 'Pro', icon: '🔥', minHours: 10, maxHours: 13 },
  { name: 'Master Mind', icon: '💎', minHours: 13, maxHours: 15 },
  { name: 'Legend', icon: '👑', minHours: 15, maxHours: 18 }
];

function formatStarsDisplay(stars) {
  const s = Math.max(1, Math.min(5, Number(stars) || 1));
  return '★'.repeat(s) + '☆'.repeat(5 - s);
}

function computeLevelInfo(rawXp, tierIndex = 0, tierStars = 1) {
  const xp = Math.max(0, Number(rawXp) || 0);
  const idx = Math.max(0, Math.min(BGMI_TIERS.length - 1, Number(tierIndex) || 0));
  const stars = Math.max(1, Math.min(5, Number(tierStars) || 1));
  const tier = BGMI_TIERS[idx];
  const level = idx * 5 + stars;
  const progressPct = Math.round((stars / 5) * 100);
  return {
    xp,
    level,
    tierIndex: idx,
    tierName: tier.name,
    tierIcon: tier.icon,
    stars,
    starsDisplay: formatStarsDisplay(stars),
    badge: `${tier.icon} ${tier.name}`,
    nextLevelXp: (idx + 1) * 300,
    progressPct
  };
}

function syncStudentBgmiStreak(row, addMinutes = 0) {
  const today = new Date().toISOString().slice(0, 10);
  const lastDate = String(row.last_study_date || '');
  let tierIdx = Math.max(0, Math.min(4, Number(row.tier_index || 0)));
  let stars = Math.max(1, Math.min(5, Number(row.tier_stars || 1)));
  let dailyMins = Number(row.daily_minutes || 0);
  let streak = Number(row.streak_days || 0);
  let lastStarDate = String(row.last_star_date || '');

  if (lastDate && lastDate !== today) {
    const diffDays = Math.round((Date.parse(today) - Date.parse(lastDate)) / (24 * 60 * 60 * 1000));
    if (diffDays > 1) {
      // Streak broken: deduct 1 star per missed day (demote tier if stars < 1, like BGMI)
      let penalty = diffDays - 1;
      while (penalty > 0) {
        if (stars > 1) {
          stars -= 1;
        } else if (tierIdx > 0) {
          tierIdx -= 1;
          stars = 5;
        }
        penalty -= 1;
      }
      streak = 1;
    } else if (diffDays === 1) {
      streak += 1;
    }
    dailyMins = 0;
  } else if (!lastDate) {
    streak = 1;
  }

  dailyMins += Math.max(0, Number(addMinutes || 0));
  const dailyHours = dailyMins / 60;
  let earnedTier = -1;
  if (dailyHours >= 15) earnedTier = 4;
  else if (dailyHours >= 13) earnedTier = 3;
  else if (dailyHours >= 10) earnedTier = 2;
  else if (dailyHours >= 7) earnedTier = 1;
  else if (dailyHours >= 4) earnedTier = 0;

  if (earnedTier >= 0 && lastStarDate !== today) {
    lastStarDate = today;
    if (earnedTier > tierIdx) {
      tierIdx = earnedTier;
      stars = 1;
    } else if (stars < 5) {
      stars += 1;
    } else if (tierIdx < 4) {
      tierIdx += 1;
      stars = 1;
    }
  }

  return { tierIdx, stars, dailyMins, streak, today, lastStarDate };
}

function awardStudentXp(studentId, delta, reason = 'study', addMinutes = 0) {
  const id = Number(studentId);
  if (!id) return null;
  const row = db.prepare(`
    SELECT id, xp_points, study_minutes, tier_index, tier_stars, daily_minutes, streak_days, last_study_date, last_star_date
    FROM students WHERE id = ?
  `).get(id);
  if (!row) return null;

  const currentXp = Number(row.xp_points || 0);
  const nextXp = Math.max(0, currentXp + Number(delta || 0));
  const nextMinutes = Math.max(0, Number(row.study_minutes || 0) + Math.max(0, Number(addMinutes || 0)));
  const bgmi = syncStudentBgmiStreak(row, addMinutes);

  db.prepare(`
    UPDATE students
    SET xp_points = ?, study_minutes = ?, tier_index = ?, tier_stars = ?, daily_minutes = ?, streak_days = ?, last_study_date = ?, last_star_date = ?, last_seen_at = datetime('now')
    WHERE id = ?
  `).run(nextXp, nextMinutes, bgmi.tierIdx, bgmi.stars, bgmi.dailyMins, bgmi.streak, bgmi.today, bgmi.lastStarDate, id);

  if (delta !== 0) {
    db.prepare('INSERT INTO student_xp_logs (student_id, delta, reason, total_after) VALUES (?, ?, ?, ?)')
      .run(id, Number(delta), String(reason || 'study').slice(0, 40), nextXp);
  }
  return computeLevelInfo(nextXp, bgmi.tierIdx, bgmi.stars);
}

function getStudentGamification(studentId = null) {
  const topRow = db.prepare(`
    SELECT id, name, stream, xp_points, tier_index, tier_stars
    FROM students
    ORDER BY tier_index DESC, tier_stars DESC, xp_points DESC, id ASC
    LIMIT 1
  `).get();

  const topInfo = topRow
    ? computeLevelInfo(topRow.xp_points, topRow.tier_index, topRow.tier_stars)
    : computeLevelInfo(0, 0, 1);
  const topStudent = topRow
    ? {
        name: topRow.name,
        stream: topRow.stream,
        ...topInfo
      }
    : null;

  let me = { ...computeLevelInfo(0, 0, 1), studyMinutes: 0, dailyMinutes: 0, streakDays: 0, curve: [0, 10, 25, 40, 55, 75, 100] };
  if (studentId) {
    const row = db.prepare(`
      SELECT id, xp_points, study_minutes, tier_index, tier_stars, daily_minutes, streak_days
      FROM students WHERE id = ?
    `).get(Number(studentId));
    if (row) {
      const info = computeLevelInfo(row.xp_points, row.tier_index, row.tier_stars);
      const logs = db.prepare(`
        SELECT total_after
        FROM student_xp_logs
        WHERE student_id = ?
        ORDER BY id DESC
        LIMIT 7
      `).all(Number(studentId)).reverse().map((r) => Number(r.total_after || 0));
      const curve = logs.length >= 2
        ? logs
        : [0, Math.round(info.xp * 0.25), Math.round(info.xp * 0.5), Math.round(info.xp * 0.75), info.xp];
      me = {
        ...info,
        studyMinutes: Number(row.study_minutes || 0),
        dailyMinutes: Number(row.daily_minutes || 0),
        streakDays: Number(row.streak_days || 0),
        curve
      };
    }
  }
  return { me, topStudent };
}

function getDppStats(studentId = null) {
  const rows = studentId
    ? db.prepare('SELECT * FROM dpp_attempts WHERE student_id = ? ORDER BY id DESC LIMIT 20').all(studentId)
    : db.prepare('SELECT * FROM dpp_attempts ORDER BY id DESC LIMIT 20').all();
  const totalAttempts = rows.length;
  const totalSolved = rows.reduce((s, r) => s + r.total_questions, 0);
  const totalCorrect = rows.reduce((s, r) => s + r.correct_count, 0);
  const avgAccuracy = totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0;
  return { totalAttempts, totalSolved, totalCorrect, avgAccuracy, recent: rows };
}

const VALID_RBAC_ROLES = ['admin', 'moderator', 'teacher'];

const ROLE_PERMISSIONS = {
  guest: ['catalog:read'],
  student: [
    'catalog:read',
    'dpp:submit',
    'ai:ask',
    'chat:write',
    'feedback:write',
    'support:write',
    'subscription:self'
  ],
  teacher: [
    'catalog:read',
    'content:write',
    'dpp:write',
    'dpp:submit',
    'ai:ask',
    'chat:write',
    'chat:moderate',
    'feedback:write',
    'feedback:reply',
    'support:write',
    'support:manage',
    'admin:overview',
    'live:broadcast'
  ],
  moderator: [
    'catalog:read',
    'content:write',
    'dpp:write',
    'dpp:submit',
    'ai:ask',
    'chat:write',
    'chat:moderate',
    'feedback:write',
    'feedback:reply',
    'support:write',
    'support:manage',
    'admin:overview',
    'live:broadcast'
  ],
  admin: ['*']
};

function hasPermission(role, permission) {
  const perms = ROLE_PERMISSIONS[role];
  if (!perms) return false;
  return perms.includes('*') || perms.includes(permission);
}

function listRbacAccounts() {
  return db.prepare(`
    SELECT id, username, role, is_active, last_login_at, created_at, updated_at
    FROM rbac_accounts
    ORDER BY id DESC
  `).all().map((row) => ({ ...row, is_active: Boolean(row.is_active) }));
}

function createRbacAccount({ username, role, password }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.@-]{3,64}$/.test(cleanUser)) {
    throw new Error('Username/Email must be 3-64 chars (letters, numbers, _, ., @, -).');
  }
  const cleanRole = String(role || 'moderator').trim().toLowerCase();
  if (!VALID_RBAC_ROLES.includes(cleanRole)) {
    throw new Error(`Role must be one of: ${VALID_RBAC_ROLES.join(', ')}`);
  }
  const cleanPass = String(password || '');
  if (cleanPass.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }
  const info = db.prepare(`
    INSERT INTO rbac_accounts (username, role, password_hash)
    VALUES (?, ?, ?)
  `).run(cleanUser, cleanRole, hashPassword(cleanPass));
  return db.prepare('SELECT id, username, role, is_active, last_login_at, created_at, updated_at FROM rbac_accounts WHERE id = ?').get(info.lastInsertRowid);
}

function updateRbacAccount(id, data) {
  const existing = db.prepare('SELECT * FROM rbac_accounts WHERE id = ?').get(Number(id));
  if (!existing) return null;

  const nextRole = data.role !== undefined ? String(data.role).trim().toLowerCase() : existing.role;
  if (!VALID_RBAC_ROLES.includes(nextRole)) {
    throw new Error(`Role must be one of: ${VALID_RBAC_ROLES.join(', ')}`);
  }
  const nextActive = data.is_active !== undefined ? (data.is_active ? 1 : 0) : existing.is_active;
  let nextHash = existing.password_hash;
  if (data.password !== undefined && String(data.password) !== '') {
    if (String(data.password).length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    nextHash = hashPassword(String(data.password));
  }

  db.prepare(`
    UPDATE rbac_accounts
    SET role = ?, is_active = ?, password_hash = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(nextRole, nextActive, nextHash, existing.id);

  const updated = db.prepare('SELECT id, username, role, is_active, last_login_at, created_at, updated_at FROM rbac_accounts WHERE id = ?').get(existing.id);
  return { ...updated, is_active: Boolean(updated.is_active) };
}

function deleteRbacAccount(id) {
  return db.prepare('DELETE FROM rbac_accounts WHERE id = ?').run(Number(id)).changes > 0;
}

function verifyRbacLogin(username, password) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser || !password) return null;
  const row = db.prepare('SELECT * FROM rbac_accounts WHERE username = ?').get(cleanUser);
  if (!row || !row.is_active) return null;
  if (!verifyPassword(String(password), row.password_hash)) return null;
  if (needsRehash(row.password_hash)) {
    db.prepare("UPDATE rbac_accounts SET password_hash = ?, last_login_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
      .run(hashPassword(String(password)), row.id);
  } else {
    db.prepare("UPDATE rbac_accounts SET last_login_at = datetime('now') WHERE id = ?").run(row.id);
  }
  return { id: row.id, username: row.username, role: row.role };
}

function maskAadhaar(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 4) return digits;
  return `XXXX-XXXX-${digits.slice(-4)}`;
}

function createTeacherAccessRequest({ username, name, email = '', mobile = '', aadhaar = '', qualification = '', subject = '', password, verifyMethod = 'bot', emailVerified = false, botVerified = false }) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.@-]{3,64}$/.test(cleanUser)) {
    throw new Error('Teacher ID / Email must be 3-64 chars (letters, numbers, _, ., @, -).');
  }
  const cleanName = String(name || '').trim().slice(0, 60);
  if (!cleanName) throw new Error('Teacher full name is required.');
  const cleanEmail = String(email || '').trim().toLowerCase().slice(0, 120);
  if (!cleanEmail || !cleanEmail.includes('@')) throw new Error('Valid Gmail / Email address is required.');
  const cleanMobile = normalizeMobile(mobile);
  if (!/^\d{10,13}$/.test(cleanMobile)) throw new Error('Valid 10-digit Mobile Number is required.');
  const cleanAadhaar = String(aadhaar || '').replace(/\D/g, '');
  if (!/^\d{12}$/.test(cleanAadhaar)) throw new Error('Valid 12-digit Aadhaar Number is required.');
  const cleanQual = String(qualification || '').trim().slice(0, 80);
  if (!cleanQual) throw new Error('Qualification is required.');

  const cleanPass = String(password || '');
  if (cleanPass.length < 6) throw new Error('Password must be at least 6 characters.');

  const existingAccount = db.prepare('SELECT id, role FROM rbac_accounts WHERE username = ?').get(cleanUser);
  if (existingAccount) {
    throw new Error('This Teacher ID is already approved. Please sign in directly.');
  }

  const method = verifyMethod === 'email' ? 'email' : 'bot';
  const cleanSubject = String(subject || '').trim().slice(0, 80);
  const passHash = hashPassword(cleanPass);
  const maskedAadhaar = maskAadhaar(cleanAadhaar);

  const pendingRow = db.prepare("SELECT id FROM teacher_requests WHERE username = ? AND status = 'pending'").get(cleanUser);
  if (pendingRow) {
    db.prepare(`
      UPDATE teacher_requests
      SET name = ?, email = ?, mobile = ?, aadhaar = ?, qualification = ?, subject = ?, password_hash = ?, verify_method = ?, email_verified = ?, bot_verified = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(cleanName, cleanEmail, cleanMobile, maskedAadhaar, cleanQual, cleanSubject, passHash, method, emailVerified ? 1 : 0, botVerified ? 1 : 0, pendingRow.id);
    return db.prepare('SELECT id, username, name, email, mobile, aadhaar, qualification, subject, verify_method, email_verified, bot_verified, status, created_at, updated_at FROM teacher_requests WHERE id = ?').get(pendingRow.id);
  }

  const info = db.prepare(`
    INSERT INTO teacher_requests (username, name, email, mobile, aadhaar, qualification, subject, password_hash, verify_method, email_verified, bot_verified, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(cleanUser, cleanName, cleanEmail, cleanMobile, maskedAadhaar, cleanQual, cleanSubject, passHash, method, emailVerified ? 1 : 0, botVerified ? 1 : 0);
  return db.prepare('SELECT id, username, name, email, mobile, aadhaar, qualification, subject, verify_method, email_verified, bot_verified, status, created_at, updated_at FROM teacher_requests WHERE id = ?').get(info.lastInsertRowid);
}

function listTeacherAccessRequests() {
  return db.prepare(`
    SELECT id, username, name, email, mobile, aadhaar, qualification, subject, verify_method, email_verified, bot_verified, status, created_at, updated_at
    FROM teacher_requests
    ORDER BY CASE WHEN status = 'pending' THEN 0 ELSE 1 END, id DESC
    LIMIT 100
  `).all().map((r) => ({
    ...r,
    email_verified: Boolean(r.email_verified),
    bot_verified: Boolean(r.bot_verified)
  }));
}

function getTeacherRequestStatus(username) {
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser) return null;
  return db.prepare(`
    SELECT id, username, status, verify_method, email_verified, bot_verified
    FROM teacher_requests
    WHERE username = ?
    ORDER BY id DESC
    LIMIT 1
  `).get(cleanUser) || null;
}

function approveTeacherAccessRequest(id) {
  const reqRow = db.prepare('SELECT * FROM teacher_requests WHERE id = ?').get(Number(id));
  if (!reqRow) return null;

  const existing = db.prepare('SELECT id FROM rbac_accounts WHERE username = ?').get(reqRow.username);
  if (existing) {
    db.prepare(`
      UPDATE rbac_accounts
      SET role = 'teacher', password_hash = ?, is_active = 1, updated_at = datetime('now')
      WHERE id = ?
    `).run(reqRow.password_hash, existing.id);
  } else {
    db.prepare(`
      INSERT INTO rbac_accounts (username, role, password_hash, is_active)
      VALUES (?, 'teacher', ?, 1)
    `).run(reqRow.username, reqRow.password_hash);
  }

  db.prepare("UPDATE teacher_requests SET status = 'approved', updated_at = datetime('now') WHERE id = ?").run(reqRow.id);
  return db.prepare('SELECT id, username, name, email, subject, verify_method, email_verified, bot_verified, status, created_at, updated_at FROM teacher_requests WHERE id = ?').get(reqRow.id);
}

function rejectTeacherAccessRequest(id) {
  const reqRow = db.prepare('SELECT id FROM teacher_requests WHERE id = ?').get(Number(id));
  if (!reqRow) return null;
  db.prepare("UPDATE teacher_requests SET status = 'rejected', updated_at = datetime('now') WHERE id = ?").run(reqRow.id);
  return db.prepare('SELECT id, username, name, email, subject, verify_method, email_verified, bot_verified, status, created_at, updated_at FROM teacher_requests WHERE id = ?').get(reqRow.id);
}

const BACKUPS_DIR = process.env.BACKUPS_DIR
  ? path.resolve(process.env.BACKUPS_DIR)
  : path.join(DATA_DIR, 'backups');
const BACKUP_MAX_KEEP = Math.max(2, Number(process.env.BACKUP_MAX_KEEP || 14));
const BACKUP_INTERVAL_MS = Math.max(60 * 1000, Number(process.env.BACKUP_INTERVAL_MS || 6 * 60 * 60 * 1000));

function logUserActivity({
  actorType = 'guest',
  actorId = null,
  actorName = 'Guest',
  actorIdentifier = '',
  action = 'page_visit',
  targetType = '',
  targetId = '',
  targetTitle = '',
  details = '',
  ipAddress = '',
  userAgent = '',
  path = '',
  method = ''
} = {}) {
  try {
    const clip = (val, max = 300) => String(val == null ? '' : val).slice(0, max);
    const detailsStr = typeof details === 'string' ? details : JSON.stringify(details || '');
    db.prepare(
      `INSERT INTO user_activity_logs (
        actor_type, actor_id, actor_name, actor_identifier,
        action, target_type, target_id, target_title,
        details, ip_address, user_agent, path, method
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      clip(actorType || 'guest', 32),
      Number.isInteger(Number(actorId)) && actorId !== null ? Number(actorId) : null,
      clip(actorName || 'Guest', 120),
      clip(actorIdentifier, 120),
      clip(action || 'unknown', 64),
      clip(targetType, 48),
      clip(targetId, 64),
      clip(targetTitle, 200),
      clip(detailsStr, 1000),
      clip(ipAddress, 64),
      clip(userAgent, 250),
      clip(path, 250),
      clip(method, 16)
    );
  } catch {
    // Activity logging should never break primary request flow
  }
}

function listUserActivityLogs({
  limit = 100,
  offset = 0,
  action = '',
  actorType = '',
  search = ''
} = {}) {
  const safeLimit = Math.max(1, Math.min(500, Number(limit) || 100));
  const safeOffset = Math.max(0, Number(offset) || 0);
  const where = [];
  const params = [];

  if (action && action !== 'all') {
    where.push('action = ?');
    params.push(String(action).trim());
  }
  if (actorType && actorType !== 'all') {
    where.push('actor_type = ?');
    params.push(String(actorType).trim());
  }
  if (search && String(search).trim()) {
    const q = `%${escapeLike(String(search).trim())}%`;
    where.push("(actor_name LIKE ? ESCAPE '\\' OR actor_identifier LIKE ? ESCAPE '\\' OR action LIKE ? ESCAPE '\\' OR target_title LIKE ? ESCAPE '\\' OR details LIKE ? ESCAPE '\\' OR ip_address LIKE ? ESCAPE '\\' OR path LIKE ? ESCAPE '\\')");
    params.push(q, q, q, q, q, q, q);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const total = db.prepare(`SELECT COUNT(*) AS cnt FROM user_activity_logs ${whereSql}`).get(...params).cnt;
  const items = db
    .prepare(
      `SELECT id, actor_type, actor_id, actor_name, actor_identifier,
              action, target_type, target_id, target_title,
              details, ip_address, user_agent, path, method, created_at
       FROM user_activity_logs
       ${whereSql}
       ORDER BY id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, safeLimit, safeOffset);

  return { total, items };
}

function getUserActivitySummary() {
  const totalEvents = db.prepare('SELECT COUNT(*) AS cnt FROM user_activity_logs').get().cnt;
  const eventsLast24h = db
    .prepare("SELECT COUNT(*) AS cnt FROM user_activity_logs WHERE created_at >= datetime('now', '-24 hours')")
    .get().cnt;
  const eventsLast1h = db
    .prepare("SELECT COUNT(*) AS cnt FROM user_activity_logs WHERE created_at >= datetime('now', '-1 hour')")
    .get().cnt;
  const activeStudents24h = db
    .prepare("SELECT COUNT(*) AS cnt FROM students WHERE last_seen_at >= datetime('now', '-24 hours')")
    .get().cnt;
  const totalStudents = db.prepare('SELECT COUNT(*) AS cnt FROM students').get().cnt;

  const topActions = db
    .prepare(
      `SELECT action, COUNT(*) AS count
       FROM user_activity_logs
       GROUP BY action
       ORDER BY count DESC
       LIMIT 10`
    )
    .all();

  const actorBreakdown = db
    .prepare(
      `SELECT actor_type, COUNT(*) AS count
       FROM user_activity_logs
       GROUP BY actor_type
       ORDER BY count DESC`
    )
    .all();

  const recentStudents = db
    .prepare(
      `SELECT id, name, mobile, stream, created_at, last_seen_at
       FROM students
       ORDER BY last_seen_at DESC, id DESC
       LIMIT 25`
    )
    .all()
    .map((s) => ({
      id: s.id,
      name: s.name,
      mobile_masked: maskMobile(s.mobile),
      stream: s.stream,
      created_at: s.created_at,
      last_seen_at: s.last_seen_at
    }));

  return {
    totalEvents,
    eventsLast24h,
    eventsLast1h,
    activeStudents24h,
    totalStudents,
    topActions,
    actorBreakdown,
    recentStudents
  };
}

function clearUserActivityLogs(olderThanDays = null) {
  if (olderThanDays !== null && Number.isFinite(Number(olderThanDays)) && Number(olderThanDays) > 0) {
    const days = Math.floor(Number(olderThanDays));
    return db
      .prepare(`DELETE FROM user_activity_logs WHERE created_at < datetime('now', '-' || ? || ' days')`)
      .run(days).changes;
  }
  return db.prepare('DELETE FROM user_activity_logs').run().changes;
}

function restoreAllOldUsersAccess() {
  let restoredStudents = 0;
  let activatedSubscriptions = 0;

  try {
    const confirmations = db.prepare(
      "SELECT mobile, stream, name, pin_hash FROM login_confirmations WHERE mobile != '' AND stream != '' ORDER BY id DESC"
    ).all();
    for (const conf of confirmations) {
      const normMobile = normalizeMobile(conf.mobile);
      const safeStream = String(conf.stream || '').toLowerCase().trim();
      if (!/^\d{10,13}$/.test(normMobile) || !VALID_STREAMS.includes(safeStream)) continue;
      const existing = db.prepare('SELECT id FROM students WHERE mobile = ? AND stream = ?').get(normMobile, safeStream);
      if (!existing) {
        const cleanName = String(conf.name || '').trim() || `Student ${normMobile.slice(-4)}`;
        db.prepare('INSERT INTO students (mobile, stream, name, pin_hash) VALUES (?, ?, ?, ?)')
          .run(normMobile, safeStream, cleanName.slice(0, 50), conf.pin_hash || 'otp_only');
        restoredStudents += 1;
      }
    }

    const students = db.prepare('SELECT id, mobile, stream FROM students').all();
    for (const stu of students) {
      if (!VALID_STREAMS.includes(stu.stream)) continue;
      const curSub = getSubscriptionForStudent(stu.mobile, stu.stream);
      const isActive = curSub && curSub.status === 'active' && (!curSub.expires_at || curSub.expires_at > Date.now());
      if (!isActive) {
        grantSubscriptionAdmin({
          mobile: stu.mobile,
          stream: stu.stream,
          plan: 'yearly',
          days: 365,
          payment_ref: 'OLD_USER_RESTORE'
        });
        activatedSubscriptions += 1;
      }
    }
  } catch {
    // Never crash startup on migration
  }

  const totalStudents = db.prepare('SELECT COUNT(*) AS cnt FROM students').get().cnt;
  return { totalStudents, restoredStudents, activatedSubscriptions };
}

function grantUserAccessOwner({ name, mobile, stream, days = 365 }) {
  const normMobile = normalizeMobile(mobile);
  const safeStream = String(stream || '').toLowerCase().trim();
  if (!/^\d{10,13}$/.test(normMobile)) {
    throw new Error('Valid 10-digit mobile number required.');
  }
  if (!VALID_STREAMS.includes(safeStream)) {
    throw new Error('Valid section/stream required.');
  }
  const cleanName = String(name || '').trim() || `Student ${normMobile.slice(-4)}`;
  let existing = db.prepare('SELECT id FROM students WHERE mobile = ? AND stream = ?').get(normMobile, safeStream);
  if (!existing) {
    const res = db.prepare('INSERT INTO students (mobile, stream, name, pin_hash) VALUES (?, ?, ?, ?)')
      .run(normMobile, safeStream, cleanName.slice(0, 50), 'otp_only');
    existing = { id: res.lastInsertRowid };
  } else if (name && String(name).trim()) {
    db.prepare('UPDATE students SET name = ? WHERE id = ?').run(cleanName.slice(0, 50), existing.id);
  }
  const sub = grantSubscriptionAdmin({
    mobile: normMobile,
    stream: safeStream,
    plan: Number(days) === 0 ? 'lifetime' : 'yearly',
    days: Number(days) || 365,
    payment_ref: 'OWNER_MANUAL_ACCESS'
  });
  return { student: getStudentById(existing.id), subscription: sub };
}

function checkpointWal() {
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    return true;
  } catch {
    return false;
  }
}

function listAutoBackups() {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  return fs.readdirSync(BACKUPS_DIR)
    .filter((name) => /^studyvault-[\w.-]+\.db$/.test(name))
    .map((name) => {
      const fullPath = path.join(BACKUPS_DIR, name);
      const stat = fs.statSync(fullPath);
      return {
        filename: name,
        sizeBytes: stat.size,
        createdAt: stat.mtime.toISOString()
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function createAutoBackup(tag = 'auto') {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  try {
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  } catch {
    // Ignore if journal mode is not WAL
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const safeTag = String(tag || 'auto').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16) || 'auto';
  const filename = `studyvault-${stamp}-${safeTag}.db`;
  const destPath = path.join(BACKUPS_DIR, filename);
  fs.copyFileSync(DB_PATH, destPath);

  const all = listAutoBackups();
  if (all.length > BACKUP_MAX_KEEP) {
    for (const old of all.slice(BACKUP_MAX_KEEP)) {
      try {
        fs.unlinkSync(path.join(BACKUPS_DIR, old.filename));
      } catch {}
    }
  }

  const stat = fs.statSync(destPath);
  return {
    filename,
    sizeBytes: stat.size,
    createdAt: stat.mtime.toISOString()
  };
}

function restoreAutoBackup(filename) {
  const cleanName = path.basename(String(filename || ''));
  if (!/^studyvault-[\w.-]+\.db$/.test(cleanName)) {
    throw new Error('Invalid backup filename.');
  }
  const srcPath = path.join(BACKUPS_DIR, cleanName);
  if (!fs.existsSync(srcPath)) {
    throw new Error('Backup file not found.');
  }
  createAutoBackup('pre-restore');
  fs.copyFileSync(srcPath, DB_PATH);
  for (const suffix of ['-wal', '-shm']) {
    const f = `${DB_PATH}${suffix}`;
    if (fs.existsSync(f)) {
      try { fs.unlinkSync(f); } catch {}
    }
  }
  return { restoredFrom: cleanName };
}

function startBackupScheduler() {
  const existing = listAutoBackups();
  const latestMs = existing.length > 0 ? Date.parse(existing[0].createdAt) : 0;
  if (!latestMs || Date.now() - latestMs >= BACKUP_INTERVAL_MS) {
    try {
      const created = createAutoBackup('auto');
      console.log(`[backup] Created automatic backup: ${created.filename} (${created.sizeBytes} bytes)`);
    } catch (err) {
      console.error('[backup] Initial backup failed:', err.message);
    }
  }
  const timer = setInterval(() => {
    try {
      const created = createAutoBackup('auto');
      console.log(`[backup] Created scheduled backup: ${created.filename} (${created.sizeBytes} bytes)`);
    } catch (err) {
      console.error('[backup] Scheduled backup failed:', err.message);
    }
  }, BACKUP_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}

module.exports = {
  DATA_DIR,
  getSetting,
  setSetting,
  verifyAdminPassword,
  verifyOwnerCredentials,
  updateAdminPassword,
  getRecoveryKey,
  regenerateRecoveryKey,
  verifyRecoveryKey,
  getSessionSecret,
  rotateSessionSecret,
  getSiteSettings,
  updateSiteSettings,
  getBotSettings,
  updateBotSettings,
  requestBotLoginConfirmation,
  confirmBotLoginRequest,
  rejectBotLoginRequest,
  getBotLoginStatus,
  listBotConfirmationsAdmin,
  confirmPendingByMobile,
  listSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  listTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
  listLiveSessions,
  getLiveSessionById,
  createLiveSession,
  updateLiveSession,
  deleteLiveSession,
  listVideos,
  getVideoById,
  createVideo,
  updateVideo,
  deleteVideo,
  listMaterials,
  getMaterialById,
  getMaterialByFilePath,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  bulkActionMaterials,
  importBackup,
  getStats,
  listPublicForSitemap,
  VALID_STREAMS,
  normalizeMobile,
  createStudentOtp,
  verifyStudentOtpAndLogin,
  verifyFirebaseStudentLogin,
  loginOrRegisterStudent,
  getStudentById,
  touchStudentActivity,
  listStreamMembers,
  getSubscriptionForStudent,
  requestSubscription,
  redeemActivationKey,
  grantSubscriptionAdmin,
  listSubscriptionsAdmin,
  updateSubscriptionAdmin,
  deleteSubscriptionAdmin,
  listActivationKeysAdmin,
  createActivationKeyAdmin,
  deleteActivationKeyAdmin,
  listChatMessages,
  createChatMessage,
  deleteChatMessage,
  listFeedback,
  createFeedback,
  replyFeedback,
  deleteFeedback,
  listSupportTickets,
  createSupportTicket,
  updateSupportTicket,
  deleteSupportTicket,
  searchCatalogForAi,
  getAiMentorContext,
  listDppQuestions,
  createDppQuestion,
  submitDppAttempt,
  getDppStats,
  computeLevelInfo,
  awardStudentXp,
  getStudentGamification,
  VALID_RBAC_ROLES,
  ROLE_PERMISSIONS,
  hasPermission,
  listRbacAccounts,
  createRbacAccount,
  updateRbacAccount,
  deleteRbacAccount,
  verifyRbacLogin,
  createTeacherAccessRequest,
  listTeacherAccessRequests,
  getTeacherRequestStatus,
  approveTeacherAccessRequest,
  rejectTeacherAccessRequest,
  BACKUPS_DIR,
  BACKUP_MAX_KEEP,
  BACKUP_INTERVAL_MS,
  listAutoBackups,
  createAutoBackup,
  restoreAutoBackup,
  startBackupScheduler,
  checkpointWal,
  logUserActivity,
  listUserActivityLogs,
  getUserActivitySummary,
  clearUserActivityLogs,
  restoreAllOldUsersAccess,
  grantUserAccessOwner
};
