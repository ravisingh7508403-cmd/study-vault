'use strict';

const net = require('node:net');
const tls = require('node:tls');

/**
 * Lightweight zero-dependency Redis (RESP2) cache client for StudyVolet.
 * Falls back gracefully to SQLite if Redis is unavailable or disabled.
 */

function parseRedisConfig() {
  const enabledRaw = String(process.env.REDIS_ENABLED ?? 'true').trim().toLowerCase();
  const enabled = !['false', '0', 'no', 'off'].includes(enabledRaw);
  const prefix = process.env.REDIS_PREFIX || 'sv:';

  if (process.env.REDIS_URL) {
    try {
      const u = new URL(process.env.REDIS_URL);
      const dbNum = u.pathname && u.pathname.length > 1 ? Number(u.pathname.slice(1)) : 0;
      return {
        enabled,
        tls: u.protocol === 'rediss:',
        host: u.hostname || '127.0.0.1',
        port: Number(u.port || 6379),
        password: u.password ? decodeURIComponent(u.password) : '',
        username: u.username ? decodeURIComponent(u.username) : '',
        db: Number.isFinite(dbNum) ? dbNum : 0,
        prefix
      };
    } catch {
      // Fall through to discrete env vars
    }
  }

  return {
    enabled,
    tls: String(process.env.REDIS_TLS || '').toLowerCase() === 'true',
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: Number(process.env.REDIS_PORT || 6379),
    password: process.env.REDIS_PASSWORD || '',
    username: process.env.REDIS_USERNAME || '',
    db: Number(process.env.REDIS_DB || 0),
    prefix
  };
}

function encodeCommand(args) {
  const parts = [Buffer.from(`*${args.length}\r\n`, 'utf8')];
  for (const arg of args) {
    const buf = Buffer.isBuffer(arg) ? arg : Buffer.from(String(arg), 'utf8');
    parts.push(Buffer.from(`$${buf.length}\r\n`, 'utf8'), buf, Buffer.from('\r\n', 'utf8'));
  }
  return Buffer.concat(parts);
}

function parseResp(buf, offset = 0) {
  if (offset >= buf.length) return null;
  const lineEnd = buf.indexOf('\r\n', offset);
  if (lineEnd === -1) return null;

  const type = String.fromCharCode(buf[offset]);
  const line = buf.slice(offset + 1, lineEnd).toString('utf8');

  if (type === '+') {
    return { value: line, next: lineEnd + 2 };
  }
  if (type === '-') {
    return { error: new Error(line), next: lineEnd + 2 };
  }
  if (type === ':') {
    return { value: Number(line), next: lineEnd + 2 };
  }
  if (type === '$') {
    const len = parseInt(line, 10);
    if (len === -1) return { value: null, next: lineEnd + 2 };
    const start = lineEnd + 2;
    const end = start + len;
    if (buf.length < end + 2) return null;
    return { value: buf.slice(start, end).toString('utf8'), next: end + 2 };
  }
  if (type === '*') {
    const count = parseInt(line, 10);
    if (count === -1) return { value: null, next: lineEnd + 2 };
    const arr = [];
    let cur = lineEnd + 2;
    for (let i = 0; i < count; i++) {
      const item = parseResp(buf, cur);
      if (!item) return null;
      if (item.error) return { error: item.error, next: item.next };
      arr.push(item.value);
      cur = item.next;
    }
    return { value: arr, next: cur };
  }

  return { error: new Error(`Unexpected RESP type: ${type}`), next: lineEnd + 2 };
}

class RedisCache {
  constructor() {
    this.config = parseRedisConfig();
    this.socket = null;
    this.connected = false;
    this.connecting = false;
    this.buffer = Buffer.alloc(0);
    this.pending = [];
    this.reconnectTimer = null;
    this.backoffMs = 500;
    this.memoryRateLimits = new Map();
    this.memoryIdempotency = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      invalidations: 0,
      errors: 0,
      lastError: null
    };

    if (this.config.enabled) {
      this.connect();
    }
  }

  key(name) {
    return `${this.config.prefix}${name}`;
  }

  connect() {
    if (!this.config.enabled || this.connecting || this.connected) return;
    this.connecting = true;

    const onConnect = async () => {
      this.connecting = false;
      this.connected = true;
      this.backoffMs = 500;
      this.stats.lastError = null;
      try {
        if (this.config.password) {
          const authArgs = this.config.username
            ? ['AUTH', this.config.username, this.config.password]
            : ['AUTH', this.config.password];
          await this._sendRaw(authArgs);
        }
        if (this.config.db > 0) {
          await this._sendRaw(['SELECT', this.config.db]);
        }
      } catch (err) {
        this._recordError(err);
      }
    };

    const opts = {
      host: this.config.host,
      port: this.config.port
    };

    const sock = this.config.tls
      ? tls.connect(opts, onConnect)
      : net.createConnection(opts, onConnect);

    sock.setNoDelay(true);
    sock.setKeepAlive(true, 15000);
    this.socket = sock;

    sock.on('data', (chunk) => {
      this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
      let offset = 0;
      while (this.pending.length > 0) {
        const parsed = parseResp(this.buffer, offset);
        if (!parsed) break;
        offset = parsed.next;
        const entry = this.pending.shift();
        clearTimeout(entry.timer);
        if (parsed.error) entry.reject(parsed.error);
        else entry.resolve(parsed.value);
      }
      if (offset > 0) {
        this.buffer = offset >= this.buffer.length ? Buffer.alloc(0) : this.buffer.slice(offset);
      }
    });

    const handleDisconnect = (err) => {
      if (err) this._recordError(err);
      this.connected = false;
      this.connecting = false;
      this.buffer = Buffer.alloc(0);
      while (this.pending.length > 0) {
        const entry = this.pending.shift();
        clearTimeout(entry.timer);
        entry.reject(err || new Error('Redis disconnected'));
      }
      if (this.socket === sock) {
        this.socket = null;
      }
      this._scheduleReconnect();
    };

    sock.on('error', handleDisconnect);
    sock.on('close', () => handleDisconnect());
  }

  _scheduleReconnect() {
    if (!this.config.enabled || this.reconnectTimer) return;
    const delay = this.backoffMs;
    this.backoffMs = Math.min(this.backoffMs * 2, 15000);
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
    if (typeof this.reconnectTimer.unref === 'function') {
      this.reconnectTimer.unref();
    }
  }

  _recordError(err) {
    this.stats.errors += 1;
    this.stats.lastError = err ? String(err.message || err) : 'Unknown Redis error';
  }

  _sendRaw(args, timeoutMs = 1500) {
    if (!this.config.enabled || !this.connected || !this.socket || this.socket.destroyed) {
      return Promise.reject(new Error('Redis unavailable'));
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const idx = this.pending.indexOf(entry);
        if (idx !== -1) this.pending.splice(idx, 1);
        reject(new Error('Redis command timeout'));
      }, timeoutMs);
      if (typeof timer.unref === 'function') timer.unref();

      const entry = { resolve, reject, timer };
      this.pending.push(entry);
      this.socket.write(encodeCommand(args));
    });
  }

  async command(args) {
    if (!this.config.enabled || !this.connected) return null;
    try {
      return await this._sendRaw(args);
    } catch (err) {
      this._recordError(err);
      return null;
    }
  }

  async getJson(keyName) {
    const raw = await this.command(['GET', this.key(keyName)]);
    if (raw === null || raw === undefined) {
      this.stats.misses += 1;
      return null;
    }
    try {
      const parsed = JSON.parse(raw);
      this.stats.hits += 1;
      return parsed;
    } catch {
      this.stats.misses += 1;
      return null;
    }
  }

  async setJson(keyName, value, ttlSec = 120) {
    if (!this.config.enabled || !this.connected) return false;
    try {
      const payload = JSON.stringify(value);
      const ttl = Math.max(1, Math.floor(Number(ttlSec) || 120));
      const res = await this.command(['SET', this.key(keyName), payload, 'EX', ttl]);
      if (res === 'OK') {
        this.stats.sets += 1;
        return true;
      }
      return false;
    } catch (err) {
      this._recordError(err);
      return false;
    }
  }

  async getText(keyName) {
    const raw = await this.command(['GET', this.key(keyName)]);
    if (raw === null || raw === undefined) {
      this.stats.misses += 1;
      return null;
    }
    this.stats.hits += 1;
    return raw;
  }

  async setText(keyName, text, ttlSec = 300) {
    if (!this.config.enabled || !this.connected) return false;
    const ttl = Math.max(1, Math.floor(Number(ttlSec) || 300));
    const res = await this.command(['SET', this.key(keyName), String(text), 'EX', ttl]);
    if (res === 'OK') {
      this.stats.sets += 1;
      return true;
    }
    return false;
  }

  /**
   * Read-through cache helper. Returns { value, hit }.
   */
  async wrap(keyName, ttlSec, loaderFn) {
    const cached = await this.getJson(keyName);
    if (cached !== null) {
      return { value: cached, hit: true };
    }
    const fresh = await loaderFn();
    await this.setJson(keyName, fresh, ttlSec);
    return { value: fresh, hit: false };
  }

  async del(...keyNames) {
    if (!this.config.enabled || !this.connected || keyNames.length === 0) return 0;
    const fullKeys = keyNames.map((k) => this.key(k));
    const count = await this.command(['DEL', ...fullKeys]);
    if (typeof count === 'number' && count > 0) {
      this.stats.invalidations += count;
    }
    return Number(count || 0);
  }

  async invalidatePrefix(...prefixes) {
    if (!this.config.enabled || !this.connected || prefixes.length === 0) return 0;
    let totalDeleted = 0;
    for (const prefix of prefixes) {
      const pattern = `${this.key(prefix)}*`;
      let cursor = '0';
      do {
        const res = await this.command(['SCAN', cursor, 'MATCH', pattern, 'COUNT', '100']);
        if (!Array.isArray(res) || res.length < 2) break;
        cursor = String(res[0]);
        const keys = Array.isArray(res[1]) ? res[1] : [];
        if (keys.length > 0) {
          const deleted = await this.command(['DEL', ...keys]);
          if (typeof deleted === 'number') totalDeleted += deleted;
        }
      } while (cursor !== '0');
    }
    if (totalDeleted > 0) {
      this.stats.invalidations += totalDeleted;
    }
    return totalDeleted;
  }

  async ping() {
    if (!this.config.enabled) return false;
    const res = await this.command(['PING']);
    return res === 'PONG';
  }

  /**
   * Fixed-window rate limiter backed by Redis with automatic in-memory fallback.
   */
  async consumeRateLimit(bucket, identifier, maxRequests, windowSec) {
    const safeId = String(identifier || 'unknown').replace(/[^a-zA-Z0-9._:-]/g, '_');
    const rlKey = `rl:${bucket}:${safeId}`;

    if (this.config.enabled && this.connected) {
      const count = await this.command(['INCR', this.key(rlKey)]);
      if (typeof count === 'number') {
        let ttl = await this.command(['TTL', this.key(rlKey)]);
        if (count === 1 || ttl === -1) {
          await this.command(['EXPIRE', this.key(rlKey), windowSec]);
          ttl = windowSec;
        }
        const resetAfterSec = Math.max(1, Number(ttl > 0 ? ttl : windowSec));
        return {
          allowed: count <= maxRequests,
          limit: maxRequests,
          remaining: Math.max(0, maxRequests - count),
          resetAfterSec,
          source: 'redis'
        };
      }
    }

    const now = Date.now();
    let entry = this.memoryRateLimits.get(rlKey);
    if (!entry || now > entry.resetAt) {
      entry = { count: 1, resetAt: now + windowSec * 1000 };
      this.memoryRateLimits.set(rlKey, entry);
    } else {
      entry.count += 1;
    }
    if (this.memoryRateLimits.size > 5000) {
      for (const [k, v] of this.memoryRateLimits) {
        if (now > v.resetAt) this.memoryRateLimits.delete(k);
      }
    }
    return {
      allowed: entry.count <= maxRequests,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - entry.count),
      resetAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
      source: 'memory'
    };
  }

  async getIdempotency(scopeKey) {
    const fullKey = `idem:${scopeKey}`;
    if (this.config.enabled && this.connected) {
      return await this.getJson(fullKey);
    }
    const entry = this.memoryIdempotency.get(fullKey);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryIdempotency.delete(fullKey);
      return null;
    }
    return entry.value;
  }

  async acquireIdempotencyLock(scopeKey, lockTtlSec = 30) {
    const fullKey = `idem:${scopeKey}`;
    const lockVal = { state: 'in_flight', createdAt: Date.now() };
    if (this.config.enabled && this.connected) {
      const res = await this.command(['SET', this.key(fullKey), JSON.stringify(lockVal), 'NX', 'EX', lockTtlSec]);
      return res === 'OK';
    }
    const existing = this.memoryIdempotency.get(fullKey);
    if (existing && Date.now() <= existing.expiresAt) {
      return false;
    }
    this.memoryIdempotency.set(fullKey, {
      value: lockVal,
      expiresAt: Date.now() + lockTtlSec * 1000
    });
    return true;
  }

  async saveIdempotencyResult(scopeKey, statusCode, bodyText, ttlSec = 86400) {
    const fullKey = `idem:${scopeKey}`;
    const val = { state: 'completed', statusCode, bodyText };
    if (this.config.enabled && this.connected) {
      await this.setJson(fullKey, val, ttlSec);
      return;
    }
    if (this.memoryIdempotency.size > 2000) {
      const now = Date.now();
      for (const [k, v] of this.memoryIdempotency) {
        if (now > v.expiresAt) this.memoryIdempotency.delete(k);
      }
    }
    this.memoryIdempotency.set(fullKey, {
      value: val,
      expiresAt: Date.now() + ttlSec * 1000
    });
  }

  async releaseIdempotencyLock(scopeKey) {
    const fullKey = `idem:${scopeKey}`;
    if (this.config.enabled && this.connected) {
      await this.del(fullKey);
      return;
    }
    this.memoryIdempotency.delete(fullKey);
  }

  getStatus() {
    return {
      enabled: this.config.enabled,
      connected: this.connected,
      host: this.config.host,
      port: this.config.port,
      prefix: this.config.prefix,
      ...this.stats
    };
  }

  close() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.destroy();
      this.socket = null;
    }
    this.connected = false;
  }
}

module.exports = new RedisCache();
