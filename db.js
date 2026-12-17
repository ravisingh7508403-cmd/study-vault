const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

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
    scheduled_at TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'upcoming' CHECK(status IN ('live', 'upcoming', 'recorded')),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_materials_subject ON materials(subject_id);
  CREATE INDEX IF NOT EXISTS idx_materials_type ON materials(type);
  CREATE INDEX IF NOT EXISTS idx_materials_status ON materials(status);
  CREATE INDEX IF NOT EXISTS idx_materials_pinned ON materials(pinned);
`);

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

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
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
  if (!getSetting('session_secret')) {
    setSetting('session_secret', crypto.randomBytes(32).toString('hex'));
  }

  const envRecovery = (process.env.RECOVERY_KEY || process.env.ADMIN_KEY || '').trim();
  if (envRecovery) {
    setSetting('recovery_key', envRecovery);
  } else if (!getSetting('recovery_key')) {
    setSetting('recovery_key', DEFAULT_ADMIN_KEY);
  }

  if (getSetting('site_title') === null) setSetting('site_title', 'StudyVault');
  if (getSetting('site_tagline') === null) setSetting('site_tagline', 'Free Student Library');
  if (getSetting('announcement') === null) setSetting('announcement', '');
  if (getSetting('allow_downloads') === null) setSetting('allow_downloads', '1');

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
  return verifyPassword(password, getSetting('admin_password_hash'));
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
    site_title: getSetting('site_title') || 'StudyVault',
    site_tagline: getSetting('site_tagline') || 'Free Student Library',
    announcement: getSetting('announcement') || '',
    allow_downloads: getSetting('allow_downloads') !== '0'
  };
}

function updateSiteSettings(data) {
  if (data.site_title !== undefined) {
    const t = String(data.site_title).trim() || 'StudyVault';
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
  const { subCount } = db.prepare('SELECT COUNT(*) AS subCount FROM subjects').get();
  let csId = null;
  let mathId = null;
  let sciId = null;

  if (subCount === 0) {
    const insertSubject = db.prepare(
      'INSERT INTO subjects (name, color, icon) VALUES (?, ?, ?)'
    );
    csId = insertSubject.run('Computer Science', '#4f46e5', '💻').lastInsertRowid;
    mathId = insertSubject.run('Mathematics', '#0891b2', '📐').lastInsertRowid;
    sciId = insertSubject.run('Science', '#059669', '🔬').lastInsertRowid;
    insertSubject.run('General & Revision', '#d97706', '📝');
  }

  const { teacherCount } = db.prepare('SELECT COUNT(*) AS teacherCount FROM teachers').get();
  let firstTeacherId = null;
  if (teacherCount === 0) {
    const insTeacher = db.prepare(`
      INSERT INTO teachers (name, subject, qualification, bio, avatar, contact_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    firstTeacherId = insTeacher.run(
      'Ravi Singh',
      'Core Subjects & Revision',
      'StudyVault Mentor',
      'Sharing organized study notes, PDFs, and exam revision guides freely for students.',
      '👨‍🏫',
      ''
    ).lastInsertRowid;
  }

  const { matCount } = db.prepare('SELECT COUNT(*) AS matCount FROM materials').get();
  if (matCount === 0 && csId && mathId && sciId) {
    const insertMaterial = db.prepare(`
      INSERT INTO materials (subject_id, teacher_id, type, title, content, url, tags, status, pinned, is_public)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
    `);

    insertMaterial.run(
      csId,
      firstTeacherId,
      'note',
      'Welcome to StudyVault — Free Study Notes & Learning Hub',
      `# Welcome to StudyVault

Your single place to **read, revise, and access** study materials whenever you need them.

## What You Can Explore
- **Library**: Browse Notes, PDFs, and Links by Subject or Teacher.
- **Teachers**: View teacher profiles and all materials shared by them.
- **Live Classes**: Join live doubt sessions or watch upcoming/recorded classes.
- **Reader Mode**: Switch between **Light**, **Sepia**, and **Dark** themes with adjustable font size.

## For Admin
- Click **🔐 Admin Login** in the sidebar to add/edit materials, manage Teachers, start Live sessions, and customize site settings.`,
      '',
      'guide, study-tips',
      'reading',
      1
    );

    insertMaterial.run(
      mathId,
      firstTeacherId,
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
      firstTeacherId,
      'link',
      'Khan Academy — Free Video Lectures & Practice',
      'Great fallback resource when revising core physics, chemistry, and biology concepts before tests.',
      'https://www.khanacademy.org/',
      'lectures, practice',
      'to_read',
      0
    );
  }

  const { liveCount } = db.prepare('SELECT COUNT(*) AS liveCount FROM live_sessions').get();
  if (liveCount === 0) {
    const anySub = db.prepare('SELECT id FROM subjects ORDER BY id ASC LIMIT 1').get();
    const anyTeacher = db.prepare('SELECT id FROM teachers ORDER BY id ASC LIMIT 1').get();
    db.prepare(`
      INSERT INTO live_sessions (subject_id, teacher_id, title, description, stream_url, scheduled_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      anySub ? anySub.id : null,
      anyTeacher ? anyTeacher.id : null,
      'Exam Doubt Solving & Quick Revision Session',
      'Live Q&A and important topic revision. Admin can edit this session or add a YouTube Live / Google Meet link anytime.',
      'https://www.youtube.com/watch?v=jfKfPfyJRdk',
      'Daily • 7:00 PM IST',
      'upcoming'
    );
  }
}

ensureAuthSettings();
seedInitialData();

// Subjects
function listSubjects({ publicOnly = false } = {}) {
  const joinCond = publicOnly
    ? 'm.subject_id = s.id AND m.is_public = 1'
    : 'm.subject_id = s.id';
  return db.prepare(`
    SELECT
      s.*,
      COUNT(m.id) AS material_count
    FROM subjects s
    LEFT JOIN materials m ON ${joinCond}
    GROUP BY s.id
    ORDER BY s.name COLLATE NOCASE ASC
  `).all();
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
function listTeachers({ publicOnly = false } = {}) {
  const joinCond = publicOnly
    ? 'm.teacher_id = t.id AND m.is_public = 1'
    : 'm.teacher_id = t.id';
  return db.prepare(`
    SELECT
      t.*,
      COUNT(m.id) AS material_count
    FROM teachers t
    LEFT JOIN materials m ON ${joinCond}
    GROUP BY t.id
    ORDER BY t.name COLLATE NOCASE ASC
  `).all();
}

function getTeacherById(id) {
  return db.prepare('SELECT * FROM teachers WHERE id = ?').get(id);
}

function createTeacher(data) {
  const result = db.prepare(`
    INSERT INTO teachers (name, subject, qualification, bio, avatar, contact_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    data.name,
    data.subject || '',
    data.qualification || '',
    data.bio || '',
    data.avatar || '👩‍🏫',
    data.contact_url || ''
  );
  return getTeacherById(result.lastInsertRowid);
}

function updateTeacher(id, data) {
  const existing = getTeacherById(id);
  if (!existing) return null;
  db.prepare(`
    UPDATE teachers
    SET name = ?, subject = ?, qualification = ?, bio = ?, avatar = ?, contact_url = ?
    WHERE id = ?
  `).run(
    data.name !== undefined ? data.name : existing.name,
    data.subject !== undefined ? data.subject : existing.subject,
    data.qualification !== undefined ? data.qualification : existing.qualification,
    data.bio !== undefined ? data.bio : existing.bio,
    data.avatar !== undefined ? data.avatar : existing.avatar,
    data.contact_url !== undefined ? data.contact_url : existing.contact_url,
    id
  );
  return getTeacherById(id);
}

function deleteTeacher(id) {
  const result = db.prepare('DELETE FROM teachers WHERE id = ?').run(id);
  return result.changes > 0;
}

// Live Sessions
function listLiveSessions() {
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
    ORDER BY
      CASE l.status WHEN 'live' THEN 0 WHEN 'upcoming' THEN 1 ELSE 2 END,
      l.id DESC
  `).all();
}

function getLiveSessionById(id) {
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
    WHERE l.id = ?
  `).get(id);
}

function createLiveSession(data) {
  const res = db.prepare(`
    INSERT INTO live_sessions (subject_id, teacher_id, title, description, stream_url, scheduled_at, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.subject_id ? Number(data.subject_id) : null,
    data.teacher_id ? Number(data.teacher_id) : null,
    data.title,
    data.description || '',
    data.stream_url || '',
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
    SET subject_id = ?, teacher_id = ?, title = ?, description = ?, stream_url = ?, scheduled_at = ?, status = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    nextSub,
    nextTeacher,
    data.title !== undefined ? data.title : existing.title,
    data.description !== undefined ? data.description : existing.description,
    data.stream_url !== undefined ? data.stream_url : existing.stream_url,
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

// Materials
function listMaterials(filters = {}) {
  const clauses = [];
  const params = [];

  if (filters.publicOnly) {
    clauses.push('m.is_public = 1');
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
    const q = `%${filters.q.trim()}%`;
    clauses.push(`(
      m.title LIKE ? OR
      m.content LIKE ? OR
      m.tags LIKE ? OR
      m.file_name LIKE ? OR
      m.url LIKE ? OR
      t.name LIKE ?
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

function bulkActionMaterials(ids, action) {
  const cleanIds = ids.map(Number).filter((n) => Number.isInteger(n) && n > 0);
  if (cleanIds.length === 0) return { affected: 0, deletedFiles: [] };

  const placeholders = cleanIds.map(() => '?').join(',');
  if (action === 'delete') {
    const rows = db.prepare(
      `SELECT file_path FROM materials WHERE id IN (${placeholders}) AND file_path != ''`
    ).all(...cleanIds);
    const res = db.prepare(`DELETE FROM materials WHERE id IN (${placeholders})`).run(...cleanIds);
    return { affected: res.changes, deletedFiles: rows.map((r) => r.file_path) };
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

  let addedSubjects = 0;
  let addedTeachers = 0;
  let addedMaterials = 0;
  let addedLive = 0;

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
      'INSERT INTO teachers (name, subject, qualification, bio, avatar, contact_url) VALUES (?, ?, ?, ?, ?, ?)'
    );
    for (const t of teachers) {
      const name = String(t.name || '').trim();
      if (!name) continue;
      if (!teacherMap.has(name.toLowerCase())) {
        const res = insTeacher.run(
          name,
          String(t.subject || ''),
          String(t.qualification || ''),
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
      INSERT INTO live_sessions (subject_id, teacher_id, title, description, stream_url, scheduled_at, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    for (const l of liveSessions) {
      const title = String(l.title || '').trim();
      if (!title || existingLive.has(title)) continue;
      const subId = l.subject_name ? (subjectMap.get(String(l.subject_name).toLowerCase()) || null) : null;
      const tId = l.teacher_name ? (teacherMap.get(String(l.teacher_name).toLowerCase()) || null) : null;
      const status = ['live', 'upcoming', 'recorded'].includes(l.status) ? l.status : 'upcoming';
      insLive.run(
        subId,
        tId,
        title,
        String(l.description || ''),
        String(l.stream_url || ''),
        String(l.scheduled_at || ''),
        status
      );
      existingLive.add(title);
      addedLive++;
    }

    if (backup.settings && typeof backup.settings === 'object') {
      updateSiteSettings(backup.settings);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  return { addedSubjects, addedTeachers, addedMaterials, addedLive };
}

function getStats({ publicOnly = false } = {}) {
  const where = publicOnly ? 'WHERE is_public = 1' : '';
  const matStats = db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN type = 'note' THEN 1 ELSE 0 END) AS notes,
      SUM(CASE WHEN type = 'file' THEN 1 ELSE 0 END) AS files,
      SUM(CASE WHEN type = 'link' THEN 1 ELSE 0 END) AS links,
      SUM(CASE WHEN status = 'to_read' THEN 1 ELSE 0 END) AS to_read,
      SUM(CASE WHEN status = 'reading' THEN 1 ELSE 0 END) AS reading,
      SUM(CASE WHEN status = 'revised' THEN 1 ELSE 0 END) AS revised,
      SUM(CASE WHEN pinned = 1 THEN 1 ELSE 0 END) AS pinned,
      SUM(CASE WHEN is_public = 1 THEN 1 ELSE 0 END) AS public_count,
      SUM(CASE WHEN is_public = 0 THEN 1 ELSE 0 END) AS private_count,
      COALESCE(SUM(read_count), 0) AS total_views,
      COALESCE(SUM(file_size), 0) AS total_storage_bytes
    FROM materials
    ${where}
  `).get();

  const { subject_count } = db.prepare('SELECT COUNT(*) AS subject_count FROM subjects').get();
  const { teacher_count } = db.prepare('SELECT COUNT(*) AS teacher_count FROM teachers').get();
  const { live_now_count } = db.prepare("SELECT COUNT(*) AS live_now_count FROM live_sessions WHERE status = 'live'").get();
  return { ...matStats, subject_count, teacher_count, live_now_count };
}

function listPublicForSitemap() {
  return db.prepare(
    'SELECT id, updated_at FROM materials WHERE is_public = 1 ORDER BY updated_at DESC'
  ).all();
}

module.exports = {
  DATA_DIR,
  verifyAdminPassword,
  updateAdminPassword,
  getRecoveryKey,
  regenerateRecoveryKey,
  verifyRecoveryKey,
  getSessionSecret,
  rotateSessionSecret,
  getSiteSettings,
  updateSiteSettings,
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
  listMaterials,
  getMaterialById,
  getMaterialByFilePath,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  bulkActionMaterials,
  importBackup,
  getStats,
  listPublicForSitemap
};
