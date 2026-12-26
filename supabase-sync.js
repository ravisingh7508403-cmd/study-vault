'use strict';

const fs = require('node:fs');
const path = require('node:path');

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, 'data');
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'studyvault.db');

function getConfig() {
  const url = String(process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_KEY || '').trim();
  const bucket = String(process.env.SUPABASE_BUCKET || 'studyvolet-data').trim();
  const dbObject = String(process.env.SUPABASE_DB_OBJECT || 'db/studyvault.db').trim();
  const syncIntervalMs = Math.max(30000, Number(process.env.SUPABASE_SYNC_INTERVAL_MS || 120000));
  return {
    configured: Boolean(url && key && bucket),
    url,
    key,
    bucket,
    dbObject,
    syncIntervalMs
  };
}

class SupabaseSync {
  constructor() {
    this.config = getConfig();
    this.bucketReady = false;
    this.syncing = false;
    this.debounceTimer = null;
    this.intervalTimer = null;
    this.stats = {
      configured: this.config.configured,
      bucket: this.config.bucket,
      dbObject: this.config.dbObject,
      lastSyncAt: null,
      lastRestoreAt: null,
      lastError: null,
      syncCount: 0,
      restoreCount: 0,
      fileSyncCount: 0
    };
  }

  _headers(extra = {}) {
    return {
      apikey: this.config.key,
      Authorization: `Bearer ${this.config.key}`,
      ...extra
    };
  }

  _objectUrl(objectPath) {
    const clean = String(objectPath || '').replace(/^\/+/, '');
    const encodedPath = clean.split('/').map(encodeURIComponent).join('/');
    return `${this.config.url}/storage/v1/object/${encodeURIComponent(this.config.bucket)}/${encodedPath}`;
  }

  async ensureBucket() {
    if (!this.config.configured) return false;
    if (this.bucketReady) return true;
    try {
      const res = await fetch(`${this.config.url}/storage/v1/bucket`, {
        method: 'POST',
        headers: this._headers({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          id: this.config.bucket,
          name: this.config.bucket,
          public: false
        })
      });
      if (res.ok || res.status === 409) {
        this.bucketReady = true;
        return true;
      }
      const txt = await res.text().catch(() => '');
      if (txt.toLowerCase().includes('already exists')) {
        this.bucketReady = true;
        return true;
      }
      this.stats.lastError = `Bucket init HTTP ${res.status}: ${txt.slice(0, 160)}`;
      return false;
    } catch (err) {
      this.stats.lastError = err.message;
      return false;
    }
  }

  async restoreDbIfMissing() {
    if (!this.config.configured) return { restored: false, reason: 'not_configured' };
    fs.mkdirSync(DATA_DIR, { recursive: true });

    const force = process.env.SUPABASE_FORCE_RESTORE === 'true';
    const exists = fs.existsSync(DB_PATH) && fs.statSync(DB_PATH).size > 4096;
    if (exists && !force) {
      return { restored: false, reason: 'local_db_present' };
    }

    try {
      const res = await fetch(this._objectUrl(this.config.dbObject), {
        method: 'GET',
        headers: this._headers()
      });
      if (res.status === 404 || res.status === 400) {
        return { restored: false, reason: 'remote_not_found' };
      }
      if (!res.ok) {
        const msg = `Restore HTTP ${res.status}`;
        this.stats.lastError = msg;
        return { restored: false, reason: msg };
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 16 || buf.subarray(0, 15).toString('utf8') !== 'SQLite format 3') {
        const msg = 'Remote file is not a valid SQLite database';
        this.stats.lastError = msg;
        return { restored: false, reason: msg };
      }
      const tmpPath = `${DB_PATH}.restore.tmp`;
      fs.writeFileSync(tmpPath, buf);
      fs.renameSync(tmpPath, DB_PATH);
      for (const suffix of ['-wal', '-shm']) {
        const f = `${DB_PATH}${suffix}`;
        if (fs.existsSync(f)) {
          try { fs.unlinkSync(f); } catch {}
        }
      }
      this.stats.lastRestoreAt = new Date().toISOString();
      this.stats.restoreCount += 1;
      this.stats.lastError = null;
      console.log(`[supabase-sync] Restored SQLite database (${buf.length} bytes) from ${this.config.bucket}/${this.config.dbObject}`);
      return { restored: true, bytes: buf.length };
    } catch (err) {
      this.stats.lastError = err.message;
      return { restored: false, reason: err.message };
    }
  }

  async syncDbNow(checkpointFn = null) {
    if (!this.config.configured || this.syncing) return false;
    if (!fs.existsSync(DB_PATH)) return false;

    this.syncing = true;
    try {
      await this.ensureBucket();
      if (typeof checkpointFn === 'function') {
        try { checkpointFn(); } catch {}
      }
      const data = await fs.promises.readFile(DB_PATH);
      const res = await fetch(this._objectUrl(this.config.dbObject), {
        method: 'POST',
        headers: this._headers({
          'Content-Type': 'application/x-sqlite3',
          'x-upsert': 'true'
        }),
        body: data
      });
      if (!res.ok) {
        const txt = await res.text().catch(() => '');
        this.stats.lastError = `Sync HTTP ${res.status}: ${txt.slice(0, 160)}`;
        return false;
      }
      this.stats.lastSyncAt = new Date().toISOString();
      this.stats.syncCount += 1;
      this.stats.lastError = null;
      return true;
    } catch (err) {
      this.stats.lastError = err.message;
      return false;
    } finally {
      this.syncing = false;
    }
  }

  scheduleDbSync(checkpointFn = null, delayMs = 3000) {
    if (!this.config.configured) return;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.debounceTimer = null;
      this.syncDbNow(checkpointFn).catch(() => {});
    }, delayMs);
    if (typeof this.debounceTimer.unref === 'function') {
      this.debounceTimer.unref();
    }
  }

  async uploadFile(storedName, diskPath, mimeType = 'application/octet-stream') {
    if (!this.config.configured || !storedName || !fs.existsSync(diskPath)) return false;
    try {
      await this.ensureBucket();
      const buf = await fs.promises.readFile(diskPath);
      const res = await fetch(this._objectUrl(`uploads/${storedName}`), {
        method: 'POST',
        headers: this._headers({
          'Content-Type': mimeType || 'application/octet-stream',
          'x-upsert': 'true'
        }),
        body: buf
      });
      if (res.ok) {
        this.stats.fileSyncCount += 1;
        return true;
      }
      return false;
    } catch (err) {
      this.stats.lastError = err.message;
      return false;
    }
  }

  async restoreFileIfMissing(storedName, targetPath) {
    if (!this.config.configured || !storedName) return false;
    if (fs.existsSync(targetPath)) return true;
    try {
      const res = await fetch(this._objectUrl(`uploads/${storedName}`), {
        method: 'GET',
        headers: this._headers()
      });
      if (!res.ok) return false;
      const buf = Buffer.from(await res.arrayBuffer());
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      await fs.promises.writeFile(targetPath, buf);
      return true;
    } catch {
      return false;
    }
  }

  startScheduler(checkpointFn = null) {
    if (!this.config.configured) return null;
    if (this.intervalTimer) clearInterval(this.intervalTimer);
    this.intervalTimer = setInterval(() => {
      this.syncDbNow(checkpointFn).catch(() => {});
    }, this.config.syncIntervalMs);
    if (typeof this.intervalTimer.unref === 'function') {
      this.intervalTimer.unref();
    }
    return this.intervalTimer;
  }

  getStatus() {
    return {
      ...this.stats,
      syncIntervalSec: Math.round(this.config.syncIntervalMs / 1000)
    };
  }
}

const instance = new SupabaseSync();

if (require.main === module && process.argv.includes('--restore')) {
  instance.restoreDbIfMissing()
    .then((res) => {
      if (res.restored) {
        console.log('[supabase-sync] Pre-boot restore complete.');
      }
      process.exit(0);
    })
    .catch((err) => {
      console.error('[supabase-sync] Pre-boot restore error:', err.message);
      process.exit(0);
    });
}

module.exports = instance;
