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

  CREATE TABLE IF NOT EXISTS materials (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER REFERENCES subjects(id) ON DELETE SET NULL,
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

  CREATE INDEX IF NOT EXISTS idx_materials_subject ON materials(subject_id);
  CREATE INDEX IF NOT EXISTS idx_materials_type ON materials(type);
  CREATE INDEX IF NOT EXISTS idx_materials_status ON materials(status);
  CREATE INDEX IF NOT EXISTS idx_materials_pinned ON materials(pinned);
`);

// Safe migration for existing databases
const materialColumns = db.prepare('PRAGMA table_info(materials)').all();
if (!materialColumns.some((c) => c.name === 'is_public')) {
  db.exec('ALTER TABLE materials ADD COLUMN is_public INTEGER NOT NULL DEFAULT 1');
}
db.exec('CREATE INDEX IF NOT EXISTS idx_materials_public ON materials(is_public)');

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

function ensureAuthSettings() {
  if (!getSetting('session_secret')) {
    setSetting('session_secret', crypto.randomBytes(32).toString('hex'));
  }

  const envPass = (process.env.ADMIN_PASSWORD || '').trim();
  if (envPass) {
    setSetting('admin_password_hash', hashPassword(envPass));
    return;
  }

  if (!getSetting('admin_password_hash')) {
    const generated = `sv-${crypto.randomBytes(5).toString('hex')}`;
    setSetting('admin_password_hash', hashPassword(generated));
    const passFile = path.join(DATA_DIR, 'ADMIN_PASSWORD.txt');
    fs.writeFileSync(
      passFile,
      `StudyVault Initial Admin Password: ${generated}\nChange it anytime after logging in, or set the ADMIN_PASSWORD environment variable.\n`,
      { mode: 0o600 }
    );
    console.log(`[StudyVault] Initial Admin Password generated and saved to ${passFile}: ${generated}`);
  }
}

function verifyAdminPassword(password) {
  return verifyPassword(password, getSetting('admin_password_hash'));
}

function updateAdminPassword(newPassword) {
  setSetting('admin_password_hash', hashPassword(newPassword));
}

function getSessionSecret() {
  return process.env.SESSION_SECRET || getSetting('session_secret');
}

function seedInitialData() {
  const { count } = db.prepare('SELECT COUNT(*) AS count FROM subjects').get();
  if (count > 0) return;

  const insertSubject = db.prepare(
    'INSERT INTO subjects (name, color, icon) VALUES (?, ?, ?)'
  );
  const csId = insertSubject.run('Computer Science', '#4f46e5', '💻').lastInsertRowid;
  const mathId = insertSubject.run('Mathematics', '#0891b2', '📐').lastInsertRowid;
  const sciId = insertSubject.run('Science', '#059669', '🔬').lastInsertRowid;
  insertSubject.run('General & Revision', '#d97706', '📝');

  const insertMaterial = db.prepare(`
    INSERT INTO materials (subject_id, type, title, content, url, tags, status, pinned, is_public)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);

  insertMaterial.run(
    csId,
    'note',
    'Welcome to StudyVault — Free Study Notes & Learning Hub',
    `# Welcome to StudyVault

Your single place to **read, revise, and access** study materials whenever you need them.

## For Students
- Browse by **Subject** or use **Search** (\`/\`) to find notes, PDFs, and links fast.
- Click any item to open **Reader Mode** with **Light**, **Sepia**, and **Dark** themes and adjustable font size.
- Track your personal reading progress locally in your browser.

## For the Owner (Admin)
- Sign in via **Admin Login** in the sidebar to add, upload, edit, delete, or mark items **Public / Private**.
- Export a full JSON backup anytime once logged in.`,
    '',
    'guide, study-tips',
    'reading',
    1
  );

  insertMaterial.run(
    mathId,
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
2. Integration by parts: \`∫ u dv = uv - ∫ v du\`

## Exam Checklist
- [ ] Practice chain rule problems
- [ ] Review definite integral bounds
- [ ] Solve 5 past-paper questions`,
    '',
    'calculus, formulas, exam',
    'to_read',
    0
  );

  insertMaterial.run(
    sciId,
    'link',
    'Khan Academy — Free Video Lectures & Practice',
    'Great fallback resource when revising core physics, chemistry, and biology concepts before tests.',
    'https://www.khanacademy.org/',
    'lectures, practice',
    'to_read',
    0
  );
}

ensureAuthSettings();
seedInitialData();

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
      m.url LIKE ?
    )`);
    params.push(q, q, q, q, q);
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
      s.icon AS subject_icon
    FROM materials m
    LEFT JOIN subjects s ON s.id = m.subject_id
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
      s.icon AS subject_icon
    FROM materials m
    LEFT JOIN subjects s ON s.id = m.subject_id
    WHERE m.id = ?
  `).get(id);
}

function getMaterialByFilePath(filePath) {
  return db.prepare('SELECT * FROM materials WHERE file_path = ?').get(filePath);
}

function createMaterial(data) {
  const result = db.prepare(`
    INSERT INTO materials (
      subject_id, type, title, content, url,
      file_name, file_path, file_mime, file_size,
      tags, status, pinned, is_public
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.subject_id ? Number(data.subject_id) : null,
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

  const nextPublic = data.is_public !== undefined
    ? (data.is_public ? 1 : 0)
    : existing.is_public;

  db.prepare(`
    UPDATE materials
    SET subject_id = ?,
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

function getStats({ publicOnly = false } = {}) {
  const where = publicOnly ? 'WHERE is_public = 1' : '';
  return db.prepare(`
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN type = 'note' THEN 1 ELSE 0 END) AS notes,
      SUM(CASE WHEN type = 'file' THEN 1 ELSE 0 END) AS files,
      SUM(CASE WHEN type = 'link' THEN 1 ELSE 0 END) AS links,
      SUM(CASE WHEN status = 'to_read' THEN 1 ELSE 0 END) AS to_read,
      SUM(CASE WHEN status = 'reading' THEN 1 ELSE 0 END) AS reading,
      SUM(CASE WHEN status = 'revised' THEN 1 ELSE 0 END) AS revised,
      SUM(CASE WHEN pinned = 1 THEN 1 ELSE 0 END) AS pinned
    FROM materials
    ${where}
  `).get();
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
  getSessionSecret,
  listSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
  listMaterials,
  getMaterialById,
  getMaterialByFilePath,
  createMaterial,
  updateMaterial,
  deleteMaterial,
  getStats,
  listPublicForSitemap
};
