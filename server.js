const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { Readable } = require('node:stream');
const db = require('./db');
const cache = require('./redis-cache');
const supabaseSync = require('./supabase-sync');
const { askAiTeacher, getProactiveSuggestions, getAiProviderStatus } = require('./ai-teacher');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.join(__dirname, 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const COOKIE_NAME = 'sv_admin';
const OWNER_COOKIE_NAME = 'sv_owner';
const STUDENT_COOKIE_NAME = 'sv_student';
const OWNER_MOBILE = db.normalizeMobile(process.env.OWNER_MOBILE || '8858336040');
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const OWNER_SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const STUDENT_SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const authAttempts = new Map();

const SLOW_REQUEST_MS = Number(process.env.SLOW_REQUEST_MS || 1000);
const LATENCY_WINDOW_SIZE = 1000;
const ROUTE_LATENCY_WINDOW_SIZE = 250;

function normalizeRouteKey(method, pathname) {
  const cleanPath = String(pathname || '/')
    .replace(/\/\d+(?=\/|$)/g, '/:id')
    .replace(/^\/uploads\/.+$/, '/uploads/:file');
  return `${method} ${cleanPath}`;
}

function computePercentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return Number(sorted[idx].toFixed(2));
}

function summarizeSamples(samples, totalCount, errorCount, slowCount) {
  if (samples.length === 0) {
    return {
      totalRequests: totalCount,
      windowSamples: 0,
      p50Ms: 0,
      p95Ms: 0,
      p99Ms: 0,
      avgMs: 0,
      maxMs: 0,
      errorRatePct: 0,
      slowRequests: slowCount
    };
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    totalRequests: totalCount,
    windowSamples: sorted.length,
    p50Ms: computePercentile(sorted, 50),
    p95Ms: computePercentile(sorted, 95),
    p99Ms: computePercentile(sorted, 99),
    avgMs: Number((sum / sorted.length).toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
    errorRatePct: totalCount > 0 ? Number(((errorCount / totalCount) * 100).toFixed(2)) : 0,
    slowRequests: slowCount
  };
}

class LatencyMonitor {
  constructor() {
    this.samples = [];
    this.totalCount = 0;
    this.errorCount = 0;
    this.slowCount = 0;
    this.routes = new Map();
  }

  record(method, pathname, statusCode, durationMs) {
    const isErr = statusCode >= 500;
    const isSlow = durationMs >= SLOW_REQUEST_MS;
    this.totalCount += 1;
    if (isErr) this.errorCount += 1;
    if (isSlow) {
      this.slowCount += 1;
      console.warn(`[latency] Slow request: ${method} ${pathname} -> ${statusCode} in ${durationMs.toFixed(1)}ms`);
    }

    this.samples.push(durationMs);
    if (this.samples.length > LATENCY_WINDOW_SIZE) this.samples.shift();

    const key = normalizeRouteKey(method, pathname);
    let r = this.routes.get(key);
    if (!r) {
      if (this.routes.size >= 200) {
        const firstKey = this.routes.keys().next().value;
        this.routes.delete(firstKey);
      }
      r = { samples: [], totalCount: 0, errorCount: 0, slowCount: 0 };
      this.routes.set(key, r);
    }
    r.totalCount += 1;
    if (isErr) r.errorCount += 1;
    if (isSlow) r.slowCount += 1;
    r.samples.push(durationMs);
    if (r.samples.length > ROUTE_LATENCY_WINDOW_SIZE) r.samples.shift();
  }

  getSummary() {
    return summarizeSamples(this.samples, this.totalCount, this.errorCount, this.slowCount);
  }

  getDetailed() {
    const byRoute = [];
    for (const [route, r] of this.routes.entries()) {
      byRoute.push({
        route,
        ...summarizeSamples(r.samples, r.totalCount, r.errorCount, r.slowCount)
      });
    }
    byRoute.sort((a, b) => b.p95Ms - a.p95Ms);
    return {
      global: this.getSummary(),
      slowThresholdMs: SLOW_REQUEST_MS,
      byRoute: byRoute.slice(0, 30)
    };
  }
}

const latencyMonitor = new LatencyMonitor();

const TRACE_BUFFER_SIZE = 200;
const recentTraces = [];

function extractTraceContext(req) {
  const tp = String(req.headers.traceparent || '').trim();
  const tpMatch = tp.match(/^00-([a-f0-9]{32})-([a-f0-9]{16})-[a-f0-9]{2}$/i);
  if (tpMatch) {
    return {
      traceId: tpMatch[1].toLowerCase(),
      parentSpanId: tpMatch[2].toLowerCase(),
      spanId: crypto.randomBytes(8).toString('hex')
    };
  }
  const rawReqId = String(req.headers['x-request-id'] || '').trim();
  const traceId = /^[a-zA-Z0-9_-]{8,64}$/.test(rawReqId)
    ? rawReqId
    : crypto.randomBytes(16).toString('hex');
  return {
    traceId,
    parentSpanId: null,
    spanId: crypto.randomBytes(8).toString('hex')
  };
}

function recordTrace(entry) {
  recentTraces.push(entry);
  if (recentTraces.length > TRACE_BUFFER_SIZE) {
    recentTraces.shift();
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.c': 'text/plain; charset=utf-8',
  '.cpp': 'text/plain; charset=utf-8',
  '.java': 'text/plain; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mkv': 'video/x-matroska',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.apk': 'application/vnd.android.package-archive'
};

function sendJson(res, status, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...extraHeaders
  });
  res.end(body);
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

async function sendCachedJson(res, cacheKey, ttlSec, loaderFn) {
  const { value, hit } = await cache.wrap(cacheKey, ttlSec, loaderFn);
  sendJson(res, 200, value, { 'X-Cache': hit ? 'HIT' : 'MISS' });
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function createSessionToken(staffUser = null) {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = staffUser
    ? `rbac.${staffUser.id}.${staffUser.role}.${encodeURIComponent(staffUser.username)}.${exp}`
    : `admin.${exp}`;
  const sig = crypto
    .createHmac('sha256', db.getSessionSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');

  if (parts.length === 3) {
    const [role, expStr, sig] = parts;
    if (role !== 'admin') return null;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return null;

    const expected = crypto
      .createHmac('sha256', db.getSessionSecret())
      .update(`${role}.${expStr}`)
      .digest('hex');

    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    return { id: null, role: 'admin', username: 'superadmin' };
  }

  if (parts.length === 6 && parts[0] === 'rbac') {
    const [prefix, idStr, role, encUser, expStr, sig] = parts;
    if (!db.VALID_RBAC_ROLES.includes(role)) return null;
    const id = Number(idStr);
    const exp = Number(expStr);
    if (!Number.isInteger(id) || !Number.isFinite(exp) || Date.now() > exp) return null;

    const payload = `${prefix}.${idStr}.${role}.${encUser}.${expStr}`;
    const expected = crypto
      .createHmac('sha256', db.getSessionSecret())
      .update(payload)
      .digest('hex');

    const sigBuf = Buffer.from(sig, 'hex');
    const expBuf = Buffer.from(expected, 'hex');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
    return { id, role, username: decodeURIComponent(encUser) };
  }

  return null;
}

function getStaffSession(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

function createOwnerToken() {
  const exp = Date.now() + OWNER_SESSION_TTL_MS;
  const payload = `owner.${exp}`;
  const sig = crypto
    .createHmac('sha256', db.getSessionSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifyOwnerToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [role, expStr, sig] = parts;
  if (role !== 'owner') return null;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return null;

  const expected = crypto
    .createHmac('sha256', db.getSessionSecret())
    .update(`${role}.${expStr}`)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  return { role: 'owner', username: 'developer' };
}

function getOwnerSession(req) {
  const cookies = parseCookies(req);
  return verifyOwnerToken(cookies[OWNER_COOKIE_NAME]);
}

function requireOwner(req, res) {
  const owner = getOwnerSession(req);
  if (owner) return owner;
  const staff = getStaffSession(req);
  if (staff) {
    sendError(res, 403, 'Forbidden: Developer/Owner access only.');
    return null;
  }
  sendError(res, 401, 'Owner authentication required.');
  return null;
}

function recordActivity(req, action, opts = {}) {
  const auth = opts.auth || getAuthContext(req);
  let actorType = auth.role || 'guest';
  let actorId = null;
  let actorName = 'Guest';
  let actorIdentifier = '';

  if (opts.actorType) {
    actorType = opts.actorType;
    actorId = opts.actorId ?? null;
    actorName = opts.actorName || actorType;
    actorIdentifier = opts.actorIdentifier || '';
  } else if (auth.staff) {
    actorType = auth.staff.role;
    actorId = auth.staff.id;
    actorName = auth.staff.username;
    actorIdentifier = `staff:${auth.staff.role}`;
  } else if (auth.student) {
    actorType = 'student';
    actorId = auth.student.id;
    actorName = auth.student.name;
    actorIdentifier = `${auth.student.mobile_masked || ''} (${auth.student.stream || ''})`.trim();
  }

  db.logUserActivity({
    actorType,
    actorId,
    actorName,
    actorIdentifier,
    action,
    targetType: opts.targetType || '',
    targetId: opts.targetId != null ? String(opts.targetId) : '',
    targetTitle: opts.targetTitle || '',
    details: opts.details || '',
    ipAddress: getClientIp(req),
    userAgent: String(req.headers['user-agent'] || '').slice(0, 200),
    path: opts.path || req.url || '',
    method: req.method || ''
  });
}

function getFirebaseConfig() {
  const apiKey = process.env.FIREBASE_WEB_API_KEY || db.getSetting('firebase_api_key') || 'AIzaSyAuXlWozStBKKScU_9n0UMpjv_TGOB3MAk';
  const authDomain = process.env.FIREBASE_AUTH_DOMAIN || db.getSetting('firebase_auth_domain') || 'study-volet.firebaseapp.com';
  const projectId = process.env.FIREBASE_PROJECT_ID || db.getSetting('firebase_project_id') || 'study-volet';
  const appId = process.env.FIREBASE_APP_ID || db.getSetting('firebase_app_id') || '1:299486772032:web:338144d0359530fd3618a5';
  const enabled = Boolean(apiKey && projectId);
  return {
    enabled,
    config: enabled ? { apiKey, authDomain, projectId, appId } : null
  };
}

function getSmsGatewayStatus() {
  const fastKey = process.env.FAST2SMS_API_KEY || db.getSetting('fast2sms_api_key') || '';
  const twoFactorKey = process.env.TWOFACTOR_API_KEY || db.getSetting('twofactor_api_key') || '';
  const twilioKey = process.env.TWILIO_CREDENTIALS || db.getSetting('twilio_api_key') || '';
  const whatsappKey = process.env.WHATSAPP_CLOUD_CREDENTIALS || db.getSetting('whatsapp_cloud_key') || '';
  const tgCfg = db.getBotSettings();
  const telegramOtpKey = db.getSetting('telegram_otp_key') || (tgCfg.telegram_bot_token && tgCfg.telegram_admin_chat_id ? `${tgCfg.telegram_bot_token}|${tgCfg.telegram_admin_chat_id}` : '');
  const DEFAULT_SMS_RELAY_URL = 'https://api.infinireach.io/api/v1/messages';
  const DEFAULT_SMS_RELAY_KEY = 'smsrelay_cec96ae37539af6c475138ddca6659c6761c02f799a6a9ed40fd0af6917aa3dd';
  const webhookUrl = process.env.SMS_WEBHOOK_URL || db.getSetting('sms_webhook_url') || DEFAULT_SMS_RELAY_URL;
  const relayKey = process.env.SMS_RELAY_API_KEY || db.getSetting('sms_relay_api_key') || DEFAULT_SMS_RELAY_KEY;
  let provider = db.getSetting('sms_provider') || '';
  if (!provider) {
    if (fastKey) provider = 'fast2sms';
    else if (twoFactorKey) provider = 'twofactor';
    else if (twilioKey) provider = 'twilio';
    else if (whatsappKey) provider = 'whatsapp_cloud';
    else if (relayKey && webhookUrl) provider = 'smsrelay';
    else if (telegramOtpKey) provider = 'telegram';
    else provider = 'smsrelay';
  }
  const configured = Boolean(
    (provider === 'fast2sms' && fastKey) ||
    (provider === 'twofactor' && twoFactorKey) ||
    (provider === 'twilio' && twilioKey) ||
    (provider === 'whatsapp_cloud' && whatsappKey) ||
    (provider === 'telegram' && telegramOtpKey) ||
    (provider === 'smsrelay' && relayKey && webhookUrl) ||
    ((provider === 'webhook' || provider === 'messenger') && webhookUrl) ||
    fastKey || twoFactorKey || twilioKey || whatsappKey || webhookUrl
  );
  return {
    provider,
    configured,
    fast2smsConfigured: Boolean(fastKey),
    twofactorConfigured: Boolean(twoFactorKey),
    twilioConfigured: Boolean(twilioKey),
    whatsappConfigured: Boolean(whatsappKey),
    telegramConfigured: Boolean(telegramOtpKey),
    webhookConfigured: Boolean(webhookUrl),
    webhookUrl
  };
}

async function sendSmsOtp(mobile, otp) {
  const status = getSmsGatewayStatus();
  const fastKey = process.env.FAST2SMS_API_KEY || db.getSetting('fast2sms_api_key') || '';
  const twoFactorKey = process.env.TWOFACTOR_API_KEY || db.getSetting('twofactor_api_key') || '';
  const twilioKey = process.env.TWILIO_CREDENTIALS || db.getSetting('twilio_api_key') || '';
  const whatsappKey = process.env.WHATSAPP_CLOUD_CREDENTIALS || db.getSetting('whatsapp_cloud_key') || '';
  const tgCfg = db.getBotSettings();
  const telegramOtpKey = db.getSetting('telegram_otp_key') || (tgCfg.telegram_bot_token && tgCfg.telegram_admin_chat_id ? `${tgCfg.telegram_bot_token}|${tgCfg.telegram_admin_chat_id}` : '');
  const webhookUrl = process.env.SMS_WEBHOOK_URL || db.getSetting('sms_webhook_url') || 'https://api.infinireach.io/api/v1/messages';
  const relayKey = process.env.SMS_RELAY_API_KEY || db.getSetting('sms_relay_api_key') || 'smsrelay_cec96ae37539af6c475138ddca6659c6761c02f799a6a9ed40fd0af6917aa3dd';
  const otpText = `Your StudyVolet login OTP is ${otp}. Valid for 5 minutes.`;

  if (status.provider === 'whatsapp_cloud' && whatsappKey) {
    try {
      const [token, phoneId] = whatsappKey.split('|').map((s) => s.trim());
      if (token && phoneId) {
        const toNum = mobile.length === 10 ? `91${mobile}` : mobile.replace(/^\+/, '');
        const res = await fetch(`https://graph.facebook.com/v19.0/${encodeURIComponent(phoneId)}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: toNum,
            type: 'text',
            text: { body: otpText }
          })
        });
        if (res.ok) return { smsSent: true, provider: 'whatsapp_cloud', channel: 'WhatsApp' };
      }
    } catch {}
  }

  if (status.provider === 'twilio' && twilioKey) {
    try {
      const [sid, authToken, fromNum] = twilioKey.split(':').map((s) => s.trim());
      if (sid && authToken && fromNum) {
        const toNum = mobile.startsWith('+') ? mobile : `+91${mobile}`;
        const toValue = fromNum.startsWith('whatsapp:') ? `whatsapp:${toNum}` : toNum;
        const params = new URLSearchParams({ To: toValue, From: fromNum, Body: otpText });
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
          method: 'POST',
          headers: {
            Authorization: `Basic ${Buffer.from(`${sid}:${authToken}`).toString('base64')}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: params.toString()
        });
        if (res.ok) {
          return {
            smsSent: true,
            provider: 'twilio',
            channel: fromNum.startsWith('whatsapp:') ? 'WhatsApp' : 'SMS'
          };
        }
      }
    } catch {}
  }

  if (status.provider === 'telegram' && telegramOtpKey) {
    try {
      const [botToken, chatId] = telegramOtpKey.split('|').map((s) => s.trim());
      if (botToken && chatId) {
        const tgRes = await telegramApi(botToken, 'sendMessage', {
          chat_id: chatId,
          text: `🔐 StudyVolet OTP\nMobile: ${mobile}\nOTP: ${otp}\n(Valid 5 min)`
        });
        if (tgRes && tgRes.ok) return { smsSent: true, provider: 'telegram', channel: 'Telegram Messenger' };
      }
    } catch {}
  }

  if (status.provider === 'twofactor' && twoFactorKey) {
    try {
      const url = `https://2factor.in/API/V1/${encodeURIComponent(twoFactorKey)}/SMS/${encodeURIComponent(mobile)}/${encodeURIComponent(otp)}`;
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.Status === 'Success') {
        return { smsSent: true, provider: 'twofactor', channel: 'SMS' };
      }
    } catch {}
  }

  let lastError = '';
  if ((status.provider === 'smsrelay' || status.provider === 'webhook' || status.provider === 'messenger') && webhookUrl) {
    try {
      const finalUrl = webhookUrl
        .replace(/\{mobile\}/g, encodeURIComponent(mobile))
        .replace(/\{otp\}/g, encodeURIComponent(otp));
      const toE164 = mobile.startsWith('+') ? mobile : `+91${mobile}`;
      const [actualKey, explicitFrom] = relayKey.includes('|')
        ? relayKey.split('|').map((s) => s.trim())
        : [relayKey, process.env.SMS_RELAY_FROM || db.getSetting('sms_relay_from') || '+918858336040'];
      let fromNumber = explicitFrom;
      const headers = { 'Content-Type': 'application/json' };
      if (actualKey) {
        headers['X-API-Key'] = actualKey;
        headers.Authorization = `Bearer ${actualKey}`;
      }
      const isInfiniReach = finalUrl.includes('infinireach.io');
      if (isInfiniReach && !fromNumber && actualKey) {
        try {
          const devRes = await fetch('https://api.infinireach.io/api/v1/devices', {
            headers: { 'X-API-Key': actualKey }
          });
          if (devRes.ok) {
            const devData = await devRes.json().catch(() => ({}));
            const sim = (devData.devices || []).flatMap((d) => d.simSlots || []).find((s) => s.smsReady && s.phoneNumber);
            if (sim && sim.phoneNumber) fromNumber = sim.phoneNumber;
          }
        } catch {}
      }
      const payload = isInfiniReach
        ? { to: toE164, from: fromNumber, channel: 'sms', message: otpText }
        : { to: toE164, ...(fromNumber ? { from: fromNumber } : {}), channel: 'sms', message: otpText, mobile, otp, text: otpText };
      const res = await fetch(finalUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        return {
          smsSent: true,
          provider: status.provider,
          channel: status.provider === 'messenger' ? 'Messenger' : 'SMS'
        };
      }
      const errBody = await res.text().catch(() => '');
      lastError = `SMS Relay (${res.status}): ${errBody.slice(0, 220) || res.statusText}`;
    } catch (err) {
      lastError = `SMS Relay error: ${err && err.message ? err.message : 'Request failed'}`;
    }
  }

  if (fastKey) {
    try {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: { authorization: fastKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ route: 'otp', variables_values: otp, numbers: mobile })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.return === true) {
        return { smsSent: true, provider: 'fast2sms', channel: 'SMS' };
      }
      // Fallback to Quick Transactional SMS route if DLT OTP route is not enabled on account
      const qRes = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: { authorization: fastKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          route: 'q',
          message: otpText,
          numbers: mobile
        })
      });
      const qData = await qRes.json().catch(() => ({}));
      if (qRes.ok && qData.return === true) {
        return { smsSent: true, provider: 'fast2sms', channel: 'SMS' };
      }
    } catch {}
  }

  return { smsSent: false, provider: status.provider || 'none', channel: '', error: lastError || 'SMS gateway failed to send OTP.' };
}

function isAdminRequest(req) {
  return Boolean(getStaffSession(req));
}

function createStudentToken(student) {
  const exp = Date.now() + STUDENT_SESSION_TTL_MS;
  const payload = `student.${student.id}.${student.stream}.${exp}`;
  const sig = crypto
    .createHmac('sha256', db.getSessionSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

function verifyStudentToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 5) return null;
  const [role, idStr, stream, expStr, sig] = parts;
  if (role !== 'student') return null;
  const exp = Number(expStr);
  const id = Number(idStr);
  if (!Number.isFinite(exp) || !Number.isInteger(id) || Date.now() > exp) return null;

  const expected = crypto
    .createHmac('sha256', db.getSessionSecret())
    .update(`${role}.${idStr}.${stream}.${expStr}`)
    .digest('hex');

  const sigBuf = Buffer.from(sig, 'hex');
  const expBuf = Buffer.from(expected, 'hex');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  const student = db.getStudentById(id);
  if (!student || student.stream !== stream) return null;
  return student;
}

function getStudentRequest(req) {
  const cookies = parseCookies(req);
  return verifyStudentToken(cookies[STUDENT_COOKIE_NAME]);
}

function isSecureRequest(req) {
  if (process.env.FORCE_SECURE_COOKIES === 'true') return true;
  if (process.env.FORCE_SECURE_COOKIES === 'false') return false;
  const fwdProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  if (fwdProto === 'https') return true;
  if (req.socket && req.socket.encrypted) return true;
  const host = String(req.headers.host || '').toLowerCase();
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1') || host.startsWith('[::1]');
  return process.env.NODE_ENV === 'production' && !isLocal;
}

function cookieHeader(req, value, maxAgeSeconds, name = COOKIE_NAME) {
  const isSecure = isSecureRequest(req);
  const sameSite = (name === COOKIE_NAME || name === OWNER_COOKIE_NAME) ? 'Strict' : 'Lax';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    `SameSite=${sameSite}`,
    `Max-Age=${maxAgeSeconds}`,
    'Priority=High'
  ];
  if (maxAgeSeconds <= 0) {
    parts.push('Expires=Thu, 01 Jan 1970 00:00:00 GMT');
  }
  if (isSecure) parts.push('Secure');
  return parts.join('; ');
}

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return { allowed: true };
  }
  if (entry.count >= 12) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true };
}

function recordFailedAuth(ip) {
  const now = Date.now();
  const entry = authAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    authAttempts.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
  } else {
    entry.count += 1;
  }
}

async function readRawBody(req, maxBytes = 10 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw Object.assign(new Error('Request body too large'), { status: 413 });
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req, maxBytes = 8 * 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > maxBytes) {
      throw Object.assign(new Error('Request body too large'), { status: 413 });
    }
    chunks.push(chunk);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw Object.assign(new Error('Invalid JSON payload'), { status: 400 });
  }
}

function isValidHttpUrl(value) {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// In-Memory Live Stream Broadcast Rooms (Direct In-App Streaming & Recording)
const LIVE_RECORDINGS_DIR = path.join(UPLOADS_DIR, 'live-recordings');
fs.mkdirSync(LIVE_RECORDINGS_DIR, { recursive: true });

const liveStreams = new Map();
const WEBM_CLUSTER_BYTES = Buffer.from([0x1f, 0x43, 0xb6, 0x75]);

function containsWebmCluster(buf) {
  if (!buf || buf.length < 4) return false;
  return buf.indexOf(WEBM_CLUSTER_BYTES) !== -1;
}

function splitWebmInitHeader(buf) {
  if (!buf || buf.length < 4) return { header: buf, cluster: null };
  const idx = buf.indexOf(WEBM_CLUSTER_BYTES);
  if (idx > 0) {
    return {
      header: buf.subarray(0, idx),
      cluster: buf.subarray(idx)
    };
  }
  return { header: buf, cluster: null };
}

function getRoomViewerCount(room) {
  if (!room) return 0;
  const now = Date.now();
  for (const [vid, lastSeen] of room.mseViewers.entries()) {
    if (now - lastSeen > 12000) room.mseViewers.delete(vid);
  }
  return room.viewers.size + room.mseViewers.size;
}

function startRoomRecording(room) {
  if (!room || room.recordingStream) return;
  const filename = `live-${room.sessionId}-${Date.now()}.webm`;
  const relPath = `live-recordings/${filename}`;
  const fullPath = path.join(UPLOADS_DIR, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  const ws = fs.createWriteStream(fullPath);
  ws.on('error', () => {
    room.recordingEnabled = false;
    room.recordingStream = null;
  });
  const headerBuf = room.initHeader || room.initChunk;
  if (headerBuf && headerBuf.length > 0) {
    ws.write(headerBuf);
    room.recordingBytes += headerBuf.length;
  }
  room.recordingEnabled = true;
  room.recordingFile = relPath;
  room.recordingFullPath = fullPath;
  room.recordingStream = ws;
  room.recordingBytes = 0;

  if (room.initHeader) {
    ws.write(room.initHeader);
    room.recordingBytes += room.initHeader.length;
    const startIdx = Math.max(0, Math.min(room.lastClusterIndex, room.chunks.length - 1));
    for (let i = startIdx; i < room.chunks.length; i += 1) {
      ws.write(room.chunks[i].data);
      room.recordingBytes += room.chunks[i].data.length;
    }
  }
}

function stopRoomRecording(room) {
  return new Promise((resolve) => {
    if (!room || !room.recordingStream) {
      resolve('');
      return;
    }
    const ws = room.recordingStream;
    const relPath = room.recordingFile;
    const fullPath = room.recordingFullPath;
    const bytes = room.recordingBytes || 0;
    room.recordingStream = null;
    room.recordingEnabled = false;
    ws.end(() => {
      if (bytes > 0 && relPath && fullPath && fs.existsSync(fullPath)) {
        resolve(`/uploads/${relPath}`);
      } else {
        if (fullPath && fs.existsSync(fullPath)) {
          try { fs.unlinkSync(fullPath); } catch {}
        }
        resolve('');
      }
    });
  });
}

function getOrCreateLiveRoom(sessionId) {
  let room = liveStreams.get(sessionId);
  if (!room) {
    room = {
      sessionId,
      active: true,
      mimeType: 'video/webm',
      startedAt: Date.now(),
      lastChunkAt: Date.now(),
      initChunk: null,
      initHeader: null,
      chunks: [],
      lastClusterIndex: 0,
      seq: 0,
      viewers: new Set(),
      mseViewers: new Map(),
      recordingEnabled: false,
      recordingFile: '',
      recordingFullPath: '',
      recordingStream: null,
      recordingBytes: 0,
      callRequests: new Map(),
      activeStudents: new Map(),
      activeCall: null,
      comments: [],
      poll: null
    };
    liveStreams.set(sessionId, room);
  }
  return room;
}

function serializeLivePoll(poll, voterKey = '') {
  if (!poll) return null;
  const totalVotes = poll.options.reduce((sum, o) => sum + (o.votes || 0), 0);
  return {
    id: poll.id,
    question: poll.question,
    type: poll.type,
    active: Boolean(poll.active),
    correctIndex: Number.isInteger(poll.correctIndex) ? poll.correctIndex : null,
    totalVotes,
    votedIndex: voterKey && poll.voters && poll.voters.has(voterKey) ? poll.voters.get(voterKey) : null,
    options: poll.options.map((o) => ({
      label: o.label,
      text: o.text,
      votes: o.votes || 0
    }))
  };
}

function cleanupLiveRoom(sessionId) {
  const room = liveStreams.get(sessionId);
  if (!room) return;
  room.active = false;
  if (room.recordingStream) {
    try { room.recordingStream.end(); } catch {}
    room.recordingStream = null;
  }
  for (const viewerRes of room.viewers) {
    try {
      if (!viewerRes.writableEnded) viewerRes.end();
    } catch {
      // ignore closed socket
    }
  }
  room.viewers.clear();
  room.mseViewers.clear();
  room.callRequests.clear();
  if (room.activeStudents) room.activeStudents.clear();
  room.activeCall = null;
  room.chunks = [];
  room.initChunk = null;
  room.initHeader = null;
  liveStreams.delete(sessionId);
}

function enrichLiveSession(session) {
  if (!session) return session;
  const room = liveStreams.get(Number(session.id));
  return {
    ...session,
    is_broadcasting: Boolean(room && room.active),
    is_recording: Boolean(room && room.active && room.recordingEnabled),
    viewer_count: getRoomViewerCount(room)
  };
}

function canAccessLiveSession(session, auth) {
  if (!session) return false;
  if (auth && auth.isStaff) return true;
  const student = auth && auth.student;
  if (!student || !student.hasActiveSubscription) return false;
  if (session.subject_id == null && session.teacher_id == null) return true;
  const subNames = db.getStreamSubjectNames(student.stream) || [];
  if (session.subject_name && subNames.includes(session.subject_name)) return true;
  if (session.teacher_section && String(session.teacher_section).toLowerCase() === String(student.stream).toLowerCase()) {
    return true;
  }
  return false;
}

function sanitizeFilename(name) {
  const base = path.basename(name || 'file');
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'file';
}

function getBaseUrl(req) {
  const proto = req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  const host = req.headers.host || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function removeUploadedFile(storedName) {
  if (!storedName) return;
  const diskPath = path.resolve(UPLOADS_DIR, storedName);
  if (diskPath.startsWith(UPLOADS_DIR + path.sep)) {
    fs.promises.unlink(diskPath).catch(() => {});
  }
}

function serveFile(res, filePath, { downloadName, contentType, req } = {}) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendError(res, 404, 'File not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    const mime = contentType || MIME_TYPES[ext] || 'application/octet-stream';
    const headers = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff'
    };
    if (path.basename(filePath) === 'app-version.json' || ext === '.apk') {
      headers['Cache-Control'] = 'no-store';
    }
    if (downloadName) {
      const safeDownload = sanitizeFilename(downloadName);
      headers['Content-Disposition'] = `attachment; filename="${safeDownload}"`;
    } else if (ext === '.apk') {
      const safeDownload = sanitizeFilename(path.basename(filePath));
      headers['Content-Disposition'] = `attachment; filename="${safeDownload}"`;
    } else if (ext === '.pdf' || mime.startsWith('image/') || mime.startsWith('text/')) {
      headers['Content-Disposition'] = 'inline';
    }

    const rangeHeader = !downloadName && req && req.headers ? req.headers.range : null;
    if (rangeHeader && stat.size > 0) {
      const m = String(rangeHeader).match(/bytes=(\d*)-(\d*)/);
      if (m) {
        const start = m[1] ? parseInt(m[1], 10) : 0;
        const end = m[2] ? Math.min(parseInt(m[2], 10), stat.size - 1) : stat.size - 1;
        if (Number.isFinite(start) && Number.isFinite(end) && start <= end && start < stat.size) {
          headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
          headers['Content-Length'] = end - start + 1;
          res.writeHead(206, headers);
          fs.createReadStream(filePath, { start, end }).pipe(res);
          return;
        }
      }
    }

    headers['Content-Length'] = stat.size;
    res.writeHead(200, headers);
    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleUpload(req, res) {
  const webReq = new Request(`http://localhost${req.url}`, {
    method: req.method,
    headers: req.headers,
    body: Readable.toWeb(req),
    duplex: 'half'
  });

  const formData = await webReq.formData();
  const file = formData.get('file');
  if (!file || typeof file === 'string' || file.size === 0) {
    sendError(res, 400, 'Please choose a non-empty file to upload.');
    return;
  }

  const maxUploadBytes = 100 * 1024 * 1024;
  if (file.size > maxUploadBytes) {
    sendError(res, 413, 'File exceeds 100 MB limit.');
    return;
  }

  const originalName = file.name || 'uploaded-file';
  const ext = path.extname(originalName).toLowerCase();
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${sanitizeFilename(originalName)}`;
  const targetPath = path.join(UPLOADS_DIR, storedName);

  const arrayBuffer = await file.arrayBuffer();
  const mime = file.type || MIME_TYPES[ext] || 'application/octet-stream';
  await fs.promises.writeFile(targetPath, Buffer.from(arrayBuffer));
  supabaseSync.uploadFile(storedName, targetPath, mime).catch(() => {});

  const title = String(formData.get('title') || '').trim() || originalName;
  const subjectIdRaw = String(formData.get('subject_id') || '').trim();
  const teacherIdRaw = String(formData.get('teacher_id') || '').trim();
  const content = String(formData.get('content') || '');
  const tags = String(formData.get('tags') || '');
  const status = String(formData.get('status') || 'to_read');
  const pinned = String(formData.get('pinned') || '') === 'true';
  const isPublicRaw = formData.get('is_public');
  const isPublic = isPublicRaw === null ? true : String(isPublicRaw) !== 'false';

  const safeStatus = ['to_read', 'reading', 'revised'].includes(status) ? status : 'to_read';

  const material = db.createMaterial({
    subject_id: subjectIdRaw ? Number(subjectIdRaw) : null,
    teacher_id: teacherIdRaw ? Number(teacherIdRaw) : null,
    type: 'file',
    title,
    content,
    file_name: originalName,
    file_path: storedName,
    file_mime: mime,
    file_size: file.size,
    tags,
    status: safeStatus,
    pinned,
    is_public: isPublic
  });

  await cache.invalidatePrefix('materials:', 'sitemap:');
  supabaseSync.scheduleDbSync(db.checkpointWal, 2500);
  sendJson(res, 201, { material });
}

/**
 * Streams a raw binary file directly to disk without Base64 or full-file RAM buffering.
 */
async function handleRawUpload(req, res) {
  const maxUploadBytes = 250 * 1024 * 1024;
  const declaredLen = Number(req.headers['content-length'] || 0);
  if (declaredLen > maxUploadBytes) {
    sendError(res, 413, 'File exceeds 250 MB limit.');
    return;
  }

  let originalName = 'uploaded-file';
  try {
    const rawName = String(req.headers['x-file-name'] || '').trim();
    if (rawName) originalName = decodeURIComponent(rawName);
  } catch {
    originalName = String(req.headers['x-file-name'] || 'uploaded-file').trim() || 'uploaded-file';
  }

  const ext = path.extname(originalName).toLowerCase();
  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${sanitizeFilename(originalName)}`;
  const targetPath = path.join(UPLOADS_DIR, storedName);
  const headerMime = String(req.headers['x-file-mime'] || '').trim();
  const mime = headerMime || MIME_TYPES[ext] || 'application/octet-stream';

  let totalBytes = 0;
  let aborted = false;

  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(targetPath, { highWaterMark: 256 * 1024 });
    ws.on('error', (err) => reject(err));
    ws.on('finish', () => resolve());

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > maxUploadBytes && !aborted) {
        aborted = true;
        ws.destroy();
        fs.unlink(targetPath, () => {});
        reject(Object.assign(new Error('File exceeds 250 MB limit.'), { statusCode: 413 }));
        return;
      }
      if (!ws.write(chunk)) {
        req.pause();
        ws.once('drain', () => req.resume());
      }
    });
    req.on('end', () => {
      if (!aborted) ws.end();
    });
    req.on('error', (err) => {
      aborted = true;
      ws.destroy();
      fs.unlink(targetPath, () => {});
      reject(err);
    });
  }).catch((err) => {
    sendError(res, err.statusCode || 500, err.message || 'Upload failed.');
    totalBytes = -1;
  });

  if (totalBytes < 0) return;
  if (totalBytes === 0) {
    fs.unlink(targetPath, () => {});
    sendError(res, 400, 'Please choose a non-empty file to upload.');
    return;
  }

  supabaseSync.uploadFile(storedName, targetPath, mime).catch(() => {});
  const fileUrl = `/uploads/${encodeURIComponent(storedName)}`;

  if (String(req.headers['x-create-material'] || '') === '1') {
    const decodeHeader = (h, fallback = '') => {
      const v = String(req.headers[h] || '').trim();
      if (!v) return fallback;
      try { return decodeURIComponent(v); } catch { return v; }
    };
    const statusRaw = decodeHeader('x-status', 'to_read');
    const safeStatus = ['to_read', 'reading', 'revised'].includes(statusRaw) ? statusRaw : 'to_read';
    const subjectIdRaw = decodeHeader('x-subject-id', '');
    const teacherIdRaw = decodeHeader('x-teacher-id', '');
    const material = db.createMaterial({
      subject_id: subjectIdRaw ? Number(subjectIdRaw) : null,
      teacher_id: teacherIdRaw ? Number(teacherIdRaw) : null,
      type: 'file',
      title: decodeHeader('x-title', originalName) || originalName,
      content: decodeHeader('x-content', ''),
      file_name: originalName,
      file_path: storedName,
      file_mime: mime,
      file_size: totalBytes,
      tags: decodeHeader('x-tags', ''),
      status: safeStatus,
      pinned: decodeHeader('x-pinned', 'false') === 'true',
      is_public: decodeHeader('x-is-public', 'true') !== 'false'
    });
    await cache.invalidatePrefix('materials:', 'sitemap:');
    supabaseSync.scheduleDbSync(db.checkpointWal, 2500);
    sendJson(res, 201, { material, url: fileUrl });
    return;
  }

  sendJson(res, 201, {
    ok: true,
    file_name: originalName,
    file_path: storedName,
    url: fileUrl,
    file_mime: mime,
    file_size: totalBytes
  });
}

/**
 * Handles chunked binary uploads (e.g. 4 MB chunks) so large videos bypass
 * reverse-proxy body/timeout limits and support automatic per-chunk retries.
 */
async function handleChunkedUpload(req, res) {
  const maxChunkBytes = 10 * 1024 * 1024;
  const maxTotalBytes = 250 * 1024 * 1024;
  const uploadIdRaw = String(req.headers['x-upload-id'] || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!uploadIdRaw || uploadIdRaw.length < 6) {
    sendError(res, 400, 'Invalid X-Upload-Id.');
    return;
  }
  const chunkIndex = Number(req.headers['x-chunk-index'] ?? 0);
  const isLast = String(req.headers['x-is-last'] || '') === '1';

  let originalName = 'uploaded-file';
  try {
    const rawName = String(req.headers['x-file-name'] || '').trim();
    if (rawName) originalName = decodeURIComponent(rawName);
  } catch {
    originalName = String(req.headers['x-file-name'] || 'uploaded-file').trim() || 'uploaded-file';
  }
  const ext = path.extname(originalName).toLowerCase();
  const headerMime = String(req.headers['x-file-mime'] || '').trim();
  const mime = headerMime || MIME_TYPES[ext] || 'application/octet-stream';

  const tmpPath = path.join(UPLOADS_DIR, `.tmp-${uploadIdRaw}`);
  const flags = chunkIndex === 0 ? 'w' : 'a';

  let chunkBytes = 0;
  let aborted = false;

  await new Promise((resolve, reject) => {
    const ws = fs.createWriteStream(tmpPath, { flags, highWaterMark: 256 * 1024 });
    ws.on('error', (err) => reject(err));
    ws.on('finish', () => resolve());

    req.on('data', (chunk) => {
      chunkBytes += chunk.length;
      if (chunkBytes > maxChunkBytes && !aborted) {
        aborted = true;
        ws.destroy();
        reject(Object.assign(new Error('Chunk exceeds 10 MB limit.'), { statusCode: 413 }));
        return;
      }
      if (!ws.write(chunk)) {
        req.pause();
        ws.once('drain', () => req.resume());
      }
    });
    req.on('end', () => {
      if (!aborted) ws.end();
    });
    req.on('error', (err) => {
      aborted = true;
      ws.destroy();
      reject(err);
    });
  }).catch((err) => {
    sendError(res, err.statusCode || 500, err.message || 'Chunk upload failed.');
    chunkBytes = -1;
  });

  if (chunkBytes < 0) return;

  const stat = await fs.promises.stat(tmpPath).catch(() => null);
  if (!stat || stat.size > maxTotalBytes) {
    fs.unlink(tmpPath, () => {});
    sendError(res, 413, 'File exceeds 250 MB limit.');
    return;
  }

  if (!isLast) {
    sendJson(res, 200, { ok: true, chunkIndex, receivedBytes: stat.size });
    return;
  }

  const storedName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}-${sanitizeFilename(originalName)}`;
  const targetPath = path.join(UPLOADS_DIR, storedName);
  await fs.promises.rename(tmpPath, targetPath);

  supabaseSync.uploadFile(storedName, targetPath, mime).catch(() => {});
  const fileUrl = `/uploads/${encodeURIComponent(storedName)}`;

  if (String(req.headers['x-create-material'] || '') === '1') {
    const decodeHeader = (h, fallback = '') => {
      const v = String(req.headers[h] || '').trim();
      if (!v) return fallback;
      try { return decodeURIComponent(v); } catch { return v; }
    };
    const statusRaw = decodeHeader('x-status', 'to_read');
    const safeStatus = ['to_read', 'reading', 'revised'].includes(statusRaw) ? statusRaw : 'to_read';
    const subjectIdRaw = decodeHeader('x-subject-id', '');
    const teacherIdRaw = decodeHeader('x-teacher-id', '');
    const material = db.createMaterial({
      subject_id: subjectIdRaw ? Number(subjectIdRaw) : null,
      teacher_id: teacherIdRaw ? Number(teacherIdRaw) : null,
      type: 'file',
      title: decodeHeader('x-title', originalName) || originalName,
      content: decodeHeader('x-content', ''),
      file_name: originalName,
      file_path: storedName,
      file_mime: mime,
      file_size: stat.size,
      tags: decodeHeader('x-tags', ''),
      status: safeStatus,
      pinned: decodeHeader('x-pinned', 'false') === 'true',
      is_public: decodeHeader('x-is-public', 'true') !== 'false'
    });
    await cache.invalidatePrefix('materials:', 'sitemap:');
    supabaseSync.scheduleDbSync(db.checkpointWal, 2500);
    sendJson(res, 201, { material, url: fileUrl });
    return;
  }

  sendJson(res, 201, {
    ok: true,
    file_name: originalName,
    file_path: storedName,
    url: fileUrl,
    file_mime: mime,
    file_size: stat.size
  });
}

function getAuthContext(req) {
  const staff = getStaffSession(req);
  if (staff) {
    return {
      role: staff.role,
      permissions: db.ROLE_PERMISSIONS[staff.role] || [],
      isStaff: true,
      isAdmin: staff.role === 'admin',
      staff,
      student: null
    };
  }
  const student = getStudentRequest(req);
  if (student) {
    return {
      role: 'student',
      permissions: db.ROLE_PERMISSIONS.student,
      isStaff: false,
      isAdmin: false,
      staff: null,
      student
    };
  }
  return {
    role: 'guest',
    permissions: db.ROLE_PERMISSIONS.guest,
    isStaff: false,
    isAdmin: false,
    staff: null,
    student: null
  };
}

function requirePermission(req, res, permission) {
  const auth = getAuthContext(req);
  if (db.hasPermission(auth.role, permission)) {
    return auth;
  }
  if (auth.role === 'guest') {
    sendError(res, 401, 'Authentication required.');
    return null;
  }
  sendError(res, 403, `Forbidden: '${auth.role}' role does not have '${permission}' permission.`);
  return null;
}

function requireAdmin(req, res) {
  return Boolean(requirePermission(req, res, 'content:write'));
}

function requireTeacherBroadcast(req, res) {
  const auth = getAuthContext(req);
  if (auth.role === 'teacher') {
    return auth;
  }
  if (auth.role === 'guest') {
    sendError(res, 401, 'Teacher authentication required to broadcast live.');
    return null;
  }
  sendError(res, 403, 'Forbidden: Only Teacher accounts can Go Live. Admin has watch-only access.');
  return null;
}

function getRateLimitRule(pathname, method) {
  if (method === 'POST' && pathname === '/api/ai/ask') {
    return { bucket: 'ai', max: 20, windowSec: 60 };
  }
  if (
    method === 'POST' &&
    [
      '/api/auth/login',
      '/api/auth/recover',
      '/api/owner/login',
      '/api/student/send-otp',
      '/api/student/verify-otp',
      '/api/student/firebase-login',
      '/api/student/login',
      '/api/student/bot-confirm'
    ].includes(pathname)
  ) {
    return { bucket: 'auth', max: 20, windowSec: 600 };
  }
  if (
    method === 'POST' &&
    [
      '/api/feedback',
      '/api/support',
      '/api/chat',
      '/api/dpp/submit',
      '/api/student/subscription/request',
      '/api/student/subscription/redeem'
    ].includes(pathname)
  ) {
    return { bucket: 'write', max: 30, windowSec: 60 };
  }
  return { bucket: 'api', max: 180, windowSec: 60 };
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  const rlRule = getRateLimitRule(pathname, method);
  const rl = await cache.consumeRateLimit(rlRule.bucket, getClientIp(req), rlRule.max, rlRule.windowSec);
  res.setHeader('X-RateLimit-Limit', String(rl.limit));
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  res.setHeader('X-RateLimit-Reset', String(rl.resetAfterSec));
  if (!rl.allowed) {
    sendJson(
      res,
      429,
      {
        error: `Too many requests. Please try again in ${rl.resetAfterSec}s.`,
        retryAfterSec: rl.resetAfterSec
      },
      { 'Retry-After': String(rl.resetAfterSec) }
    );
    return true;
  }

  const rawIdemKey = req.headers['idempotency-key'];
  let idemScopeKey = null;
  if (rawIdemKey !== undefined && ['POST', 'PATCH', 'DELETE'].includes(method)) {
    const idemKey = String(rawIdemKey || '').trim();
    if (!/^[a-zA-Z0-9_.:-]{8,128}$/.test(idemKey)) {
      sendError(res, 400, 'Invalid Idempotency-Key header (must be 8-128 safe characters).');
      return true;
    }
    idemScopeKey = crypto
      .createHash('sha256')
      .update(`${method}:${pathname}:${getClientIp(req)}:${idemKey}`)
      .digest('hex')
      .slice(0, 32);

    const existing = await cache.getIdempotency(idemScopeKey);
    if (existing) {
      if (existing.state === 'in_flight') {
        sendError(res, 409, 'A request with this Idempotency-Key is already in progress.');
        return true;
      }
      if (existing.state === 'completed') {
        const bodyBuf = Buffer.from(existing.bodyText || '{}', 'utf8');
        res.writeHead(existing.statusCode || 200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Length': bodyBuf.length,
          'Cache-Control': 'no-store',
          'Idempotency-Key': idemKey,
          'X-Idempotency-Replayed': 'true'
        });
        res.end(bodyBuf);
        return true;
      }
    }

    const locked = await cache.acquireIdempotencyLock(idemScopeKey, 30);
    if (!locked) {
      sendError(res, 409, 'Duplicate concurrent request for this Idempotency-Key.');
      return true;
    }

    res.setHeader('Idempotency-Key', idemKey);
    const origWriteHead = res.writeHead.bind(res);
    const origEnd = res.end.bind(res);
    let capturedStatus = 200;
    const chunks = [];

    res.writeHead = (statusCode, ...args) => {
      capturedStatus = statusCode;
      return origWriteHead(statusCode, ...args);
    };
    res.end = (chunk, encoding, cb) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), encoding || 'utf8'));
      }
      const fullBody = Buffer.concat(chunks).toString('utf8');
      if (capturedStatus >= 500) {
        cache.releaseIdempotencyLock(idemScopeKey).catch(() => {});
      } else if (capturedStatus !== 429) {
        cache.saveIdempotencyResult(idemScopeKey, capturedStatus, fullBody, 86400).catch(() => {});
      }
      return origEnd(chunk, encoding, cb);
    };
  }

  const auth = getAuthContext(req);
  const isAdmin = auth.isStaff;
  const studentSession = auth.student;
  const hasBranchAccess = Boolean(isAdmin || (studentSession && studentSession.hasActiveSubscription));
  const lockedStream = studentSession ? studentSession.stream : undefined;

  if (pathname === '/api/settings' && method === 'GET') {
    await sendCachedJson(res, 'settings:site', 300, () => ({ settings: db.getSiteSettings() }));
    return true;
  }

  // Developer / Owner Exclusive Auth & Activity Monitor
  if (pathname === '/api/owner/session' && method === 'GET') {
    const owner = getOwnerSession(req);
    sendJson(res, 200, {
      authenticated: Boolean(owner),
      owner: owner || null
    });
    return true;
  }

  if (pathname === '/api/owner/login' && method === 'POST') {
    const ip = getClientIp(req);
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      sendError(res, 429, `Too many failed attempts. Try again in ${limit.retryAfterSec}s.`);
      return true;
    }

    const body = await readJsonBody(req);
    const credential = String(body.password || body.ownerKey || body.key || '');
    if (!db.verifyOwnerCredentials(credential)) {
      recordFailedAuth(ip);
      recordActivity(req, 'owner_login_failed', {
        actorType: 'guest',
        actorName: 'Unknown',
        targetType: 'auth',
        details: 'Invalid developer/owner credential'
      });
      sendError(res, 401, 'Invalid Owner password or Developer key.');
      return true;
    }

    authAttempts.delete(ip);
    const token = createOwnerToken();
    const adminToken = createSessionToken();
    recordActivity(req, 'owner_login', {
      actorType: 'owner',
      actorName: 'developer',
      actorIdentifier: 'owner',
      targetType: 'auth',
      details: 'Developer/Owner logged in'
    });
    sendJson(
      res,
      200,
      {
        authenticated: true,
        owner: { role: 'owner', username: 'developer' }
      },
      {
        'Set-Cookie': [
          cookieHeader(req, token, Math.floor(OWNER_SESSION_TTL_MS / 1000), OWNER_COOKIE_NAME),
          cookieHeader(req, adminToken, Math.floor(SESSION_TTL_MS / 1000), COOKIE_NAME)
        ]
      }
    );
    return true;
  }

  if (pathname === '/api/owner/logout' && method === 'POST') {
    const owner = getOwnerSession(req);
    if (owner) {
      recordActivity(req, 'owner_logout', {
        actorType: 'owner',
        actorName: 'developer',
        actorIdentifier: 'owner',
        targetType: 'auth'
      });
    }
    sendJson(
      res,
      200,
      { authenticated: false },
      { 'Set-Cookie': cookieHeader(req, '', 0, OWNER_COOKIE_NAME) }
    );
    return true;
  }

  if (pathname === '/api/owner/activity' && method === 'GET') {
    if (!requireOwner(req, res)) return true;
    const limit = Number(urlObj.searchParams.get('limit') || 100);
    const offset = Number(urlObj.searchParams.get('offset') || 0);
    const action = urlObj.searchParams.get('action') || '';
    const actorType = urlObj.searchParams.get('actorType') || '';
    const search = urlObj.searchParams.get('search') || '';
    sendJson(res, 200, {
      summary: db.getUserActivitySummary(),
      logs: db.listUserActivityLogs({ limit, offset, action, actorType, search })
    });
    return true;
  }

  if (pathname === '/api/owner/activity/clear' && method === 'POST') {
    if (!requireOwner(req, res)) return true;
    const body = await readJsonBody(req);
    const olderThanDays = body.olderThanDays != null ? Number(body.olderThanDays) : null;
    const deleted = db.clearUserActivityLogs(olderThanDays);
    recordActivity(req, 'owner_clear_logs', {
      actorType: 'owner',
      actorName: 'developer',
      actorIdentifier: 'owner',
      details: `Cleared ${deleted} activity logs`
    });
    sendJson(res, 200, { deleted });
    return true;
  }

  if (pathname === '/api/owner/users/restore-access' && method === 'POST') {
    if (!requireOwner(req, res)) return true;
    const result = db.restoreAllOldUsersAccess();
    recordActivity(req, 'owner_restore_users', {
      actorType: 'owner',
      actorName: 'developer',
      actorIdentifier: 'owner',
      details: `Restored ${result.restoredStudents} users, activated ${result.activatedSubscriptions} subscriptions`
    });
    supabaseSync.scheduleDbSync(db.checkpointWal, 1500);
    sendJson(res, 200, result);
    return true;
  }

  if (pathname === '/api/owner/users/grant' && method === 'POST') {
    if (!requireOwner(req, res)) return true;
    const body = await readJsonBody(req);
    try {
      const result = db.grantUserAccessOwner({
        name: body.name,
        mobile: body.mobile,
        stream: body.stream,
        days: body.days != null ? Number(body.days) : 365
      });
      recordActivity(req, 'owner_grant_access', {
        actorType: 'owner',
        actorName: 'developer',
        actorIdentifier: 'owner',
        targetType: 'student',
        targetId: String(result.student.id),
        targetTitle: `${result.student.name} (${result.student.stream})`,
        details: `Granted ${result.student.stream} access`
      });
      supabaseSync.scheduleDbSync(db.checkpointWal, 1500);
      sendJson(res, 200, result);
    } catch (err) {
      sendError(res, 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/activity/track' && method === 'POST') {
    const body = await readJsonBody(req);
    const action = String(body.action || 'page_visit').trim().slice(0, 64);
    if (action) {
      recordActivity(req, action, {
        targetType: String(body.targetType || 'page').slice(0, 48),
        targetId: body.targetId != null ? String(body.targetId).slice(0, 64) : '',
        targetTitle: String(body.targetTitle || '').slice(0, 200),
        details: body.details ? String(body.details).slice(0, 500) : '',
        path: String(body.path || pathname).slice(0, 200)
      });
    }
    sendJson(res, 200, { ok: true });
    return true;
  }

  // Auth
  if (pathname === '/api/auth' && method === 'GET') {
    sendJson(res, 200, {
      isAdmin: auth.isStaff,
      role: auth.role,
      permissions: auth.permissions,
      username: auth.staff ? auth.staff.username : (auth.student ? auth.student.name : null)
    });
    return true;
  }

  // Teacher ID Access Request (Bot / Email Verification + Mandatory Admin Approval)
  if (pathname === '/api/teacher/request-access' && method === 'POST') {
    const ip = getClientIp(req);
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      sendError(res, 429, `Too many requests. Try again in ${limit.retryAfterSec}s.`);
      return true;
    }
    const body = await readJsonBody(req);
    const verifyMethod = body.verifyMethod === 'email' ? 'email' : 'bot';
    let emailVerified = false;
    let botVerified = false;
    let verifiedEmail = String(body.email || '').trim().toLowerCase();
    let finalUsername = String(body.username || '').trim().toLowerCase();

    if (verifyMethod === 'email' && body.firebaseIdToken) {
      const fb = getFirebaseConfig();
      if (fb.enabled && fb.config && fb.config.apiKey) {
        try {
          const verifyRes = await fetch(
            `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.config.apiKey)}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ idToken: String(body.firebaseIdToken) })
            }
          );
          const verifyData = await verifyRes.json().catch(() => ({}));
          const fbUser = verifyData && Array.isArray(verifyData.users) ? verifyData.users[0] : null;
          if (verifyRes.ok && fbUser && fbUser.email) {
            emailVerified = true;
            verifiedEmail = String(fbUser.email).trim().toLowerCase();
            if (!finalUsername) finalUsername = verifiedEmail;
          }
        } catch {
          // ignore transient lookup error
        }
      }
    } else if (verifyMethod === 'bot') {
      botVerified = Boolean(db.getSetting('bot_enabled') !== '0');
    }

    try {
      const request = db.createTeacherAccessRequest({
        username: finalUsername || verifiedEmail,
        name: body.name,
        email: verifiedEmail,
        mobile: body.mobile,
        aadhaar: body.aadhaar,
        qualification: body.qualification,
        subject: body.subject,
        password: body.password,
        verifyMethod,
        emailVerified,
        botVerified
      });
      recordActivity(req, 'teacher_access_request', {
        actorType: 'guest',
        actorName: request.name,
        actorIdentifier: `${request.username} (${verifyMethod})`,
        targetType: 'auth',
        details: `Pending Admin Approval | Method: ${verifyMethod}`
      });
      sendJson(res, 201, {
        ok: true,
        request,
        message: 'Teacher request submitted & verified! Admin approve karne ke baad aap Teacher ID se login kar sakenge.'
      });
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/admin/teacher-requests' && method === 'GET') {
    if (!requirePermission(req, res, 'admin:roles')) return true;
    const requests = db.listTeacherAccessRequests();
    const teachers = db.listRbacAccounts().filter((a) => a.role === 'teacher');
    sendJson(res, 200, { requests, teachers });
    return true;
  }

  const teacherReqMatch = pathname.match(/^\/api\/admin\/teacher-requests\/(\d+)\/(approve|reject)$/);
  if (teacherReqMatch && method === 'POST') {
    if (!requirePermission(req, res, 'admin:roles')) return true;
    const reqId = Number(teacherReqMatch[1]);
    const act = teacherReqMatch[2];
    const updated = act === 'approve'
      ? db.approveTeacherAccessRequest(reqId)
      : db.rejectTeacherAccessRequest(reqId);
    if (!updated) {
      sendError(res, 404, 'Teacher request not found.');
      return true;
    }
    supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
    sendJson(res, 200, { ok: true, request: updated });
    return true;
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const ip = getClientIp(req);
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      sendError(res, 429, `Too many failed attempts. Try again in ${limit.retryAfterSec}s.`);
      return true;
    }

    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (username) {
      const staffUser = db.verifyRbacLogin(username, password);
      if (!staffUser) {
        const reqStatus = db.getTeacherRequestStatus(username);
        if (reqStatus && reqStatus.status === 'pending') {
          sendError(res, 403, 'Aapka Teacher ID verify ho gaya hai, lekin Admin approval pending hai.');
          return true;
        }
        if (reqStatus && reqStatus.status === 'rejected') {
          sendError(res, 403, 'Aapki Teacher request Admin dwara reject kar di gayi hai.');
          return true;
        }
        recordFailedAuth(ip);
        sendError(res, 401, 'Invalid username or password.');
        return true;
      }
      authAttempts.delete(ip);
      const token = createSessionToken(staffUser);
      recordActivity(req, 'staff_login', {
        actorType: staffUser.role,
        actorId: staffUser.id,
        actorName: staffUser.username,
        actorIdentifier: `staff:${staffUser.role}`,
        targetType: 'auth'
      });
      sendJson(
        res,
        200,
        {
          isAdmin: true,
          role: staffUser.role,
          permissions: db.ROLE_PERMISSIONS[staffUser.role] || [],
          username: staffUser.username
        },
        { 'Set-Cookie': cookieHeader(req, token, Math.floor(SESSION_TTL_MS / 1000)) }
      );
      return true;
    }

    if (!db.verifyAdminPassword(password)) {
      recordFailedAuth(ip);
      sendError(res, 401, 'Incorrect admin password.');
      return true;
    }

    authAttempts.delete(ip);
    const token = createSessionToken();
    recordActivity(req, 'admin_login', {
      actorType: 'admin',
      actorName: 'superadmin',
      actorIdentifier: 'staff:admin',
      targetType: 'auth'
    });
    sendJson(
      res,
      200,
      {
        isAdmin: true,
        role: 'admin',
        permissions: db.ROLE_PERMISSIONS.admin,
        username: 'superadmin'
      },
      { 'Set-Cookie': cookieHeader(req, token, Math.floor(SESSION_TTL_MS / 1000)) }
    );
    return true;
  }

  if (pathname === '/api/auth/recover' && method === 'POST') {
    const ip = getClientIp(req);
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      sendError(res, 429, `Too many failed attempts. Try again in ${limit.retryAfterSec}s.`);
      return true;
    }

    const body = await readJsonBody(req);
    const recoveryKey = String(body.recoveryKey || body.adminKey || '').trim();
    const newPassword = String(body.newPassword || '');

    if (!db.verifyRecoveryKey(recoveryKey)) {
      recordFailedAuth(ip);
      sendError(res, 401, 'Invalid Admin Key.');
      return true;
    }
    if (newPassword.length < 6) {
      sendError(res, 400, 'New password must be at least 6 characters.');
      return true;
    }

    authAttempts.delete(ip);
    db.updateAdminPassword(newPassword);
    db.rotateSessionSecret();
    const token = createSessionToken();
    sendJson(
      res,
      200,
      { isAdmin: true, reset: true },
      { 'Set-Cookie': cookieHeader(req, token, Math.floor(SESSION_TTL_MS / 1000)) }
    );
    return true;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    sendJson(
      res,
      200,
      { isAdmin: false },
      { 'Set-Cookie': cookieHeader(req, '', 0) }
    );
    return true;
  }

  if (pathname === '/api/auth/password' && method === 'POST') {
    if (!requirePermission(req, res, 'system:manage')) return true;
    const body = await readJsonBody(req);
    const currentPassword = String(body.currentPassword || '');
    const newPassword = String(body.newPassword || '');
    if (!db.verifyAdminPassword(currentPassword)) {
      sendError(res, 401, 'Current password is incorrect.');
      return true;
    }
    if (newPassword.length < 6) {
      sendError(res, 400, 'New password must be at least 6 characters.');
      return true;
    }
    db.updateAdminPassword(newPassword);
    sendJson(res, 200, { updated: true });
    return true;
  }

  // Admin Panel
  if (pathname === '/api/admin/overview' && method === 'GET') {
    const overviewAuth = requirePermission(req, res, 'admin:overview');
    if (!overviewAuth) return true;
    sendJson(res, 200, {
      role: overviewAuth.role,
      permissions: overviewAuth.permissions,
      stats: db.getStats({ publicOnly: false }),
      settings: db.getSiteSettings(),
      recoveryKey: db.hasPermission(overviewAuth.role, 'recovery:manage') ? db.getRecoveryKey() : '',
      subjects: db.listSubjects({ publicOnly: false }),
      teachers: db.listTeachers({ publicOnly: false }),
      liveSessions: db.listLiveSessions(),
      videoCourses: db.listVideos({}),
      materials: db.listMaterials({ publicOnly: false })
    });
    return true;
  }

  // RBAC Roles & Staff Accounts (Super Admin only)
  if (pathname === '/api/admin/roles' && method === 'GET') {
    if (!requirePermission(req, res, 'rbac:manage')) return true;
    sendJson(res, 200, {
      roles: db.ROLE_PERMISSIONS,
      validRoles: db.VALID_RBAC_ROLES,
      accounts: db.listRbacAccounts()
    });
    return true;
  }

  if (pathname === '/api/admin/roles/users' && method === 'POST') {
    if (!requirePermission(req, res, 'rbac:manage')) return true;
    const body = await readJsonBody(req);
    try {
      const account = db.createRbacAccount(body);
      sendJson(res, 201, { account });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        sendError(res, 409, 'Username already exists.');
      } else {
        sendError(res, 400, err.message);
      }
    }
    return true;
  }

  const rbacUserMatch = pathname.match(/^\/api\/admin\/roles\/users\/(\d+)$/);
  if (rbacUserMatch) {
    if (!requirePermission(req, res, 'rbac:manage')) return true;
    const id = Number(rbacUserMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      try {
        const account = db.updateRbacAccount(id, body);
        if (!account) {
          sendError(res, 404, 'Account not found.');
          return true;
        }
        sendJson(res, 200, { account });
      } catch (err) {
        sendError(res, 400, err.message);
      }
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteRbacAccount(id);
      if (!ok) {
        sendError(res, 404, 'Account not found.');
        return true;
      }
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  if (pathname === '/api/admin/settings' && method === 'PATCH') {
    if (!requirePermission(req, res, 'settings:manage')) return true;
    const body = await readJsonBody(req);
    const settings = db.updateSiteSettings(body);
    await cache.del('settings:site');
    sendJson(res, 200, { settings });
    return true;
  }

  if (pathname === '/api/admin/cache' && method === 'GET') {
    if (!requirePermission(req, res, 'cache:manage')) return true;
    const pingOk = await cache.ping();
    sendJson(res, 200, { ping: pingOk, cache: cache.getStatus() });
    return true;
  }

  if (pathname === '/api/admin/metrics' && method === 'GET') {
    if (!requirePermission(req, res, 'admin:overview')) return true;
    const mem = process.memoryUsage();
    sendJson(res, 200, {
      uptimeSec: Math.round(process.uptime()),
      memoryMB: {
        rss: Math.round(mem.rss / (1024 * 1024)),
        heapUsed: Math.round(mem.heapUsed / (1024 * 1024))
      },
      latency: latencyMonitor.getDetailed(),
      redis: cache.getStatus()
    });
    return true;
  }

  if (pathname === '/api/admin/traces' && method === 'GET') {
    if (!requirePermission(req, res, 'admin:overview')) return true;
    const qTraceId = String(urlObj.searchParams.get('traceId') || '').trim().toLowerCase();
    const qPath = String(urlObj.searchParams.get('path') || '').trim().toLowerCase();
    const qStatus = Number(urlObj.searchParams.get('status') || 0);
    const limit = Math.max(1, Math.min(200, Number(urlObj.searchParams.get('limit') || 50)));

    let filtered = recentTraces;
    if (qTraceId) filtered = filtered.filter((t) => t.traceId.toLowerCase().includes(qTraceId));
    if (qPath) filtered = filtered.filter((t) => t.path.toLowerCase().includes(qPath));
    if (qStatus > 0) filtered = filtered.filter((t) => t.statusCode >= qStatus);

    const traces = filtered.slice(-limit).reverse();
    sendJson(res, 200, { count: traces.length, traces });
    return true;
  }

  if (pathname === '/api/admin/cache/clear' && method === 'POST') {
    if (!requirePermission(req, res, 'cache:manage')) return true;
    const cleared = await cache.invalidatePrefix('');
    sendJson(res, 200, { cleared, cache: cache.getStatus() });
    return true;
  }

  if (pathname === '/api/admin/bot' && method === 'GET') {
    if (!requirePermission(req, res, 'bot:manage')) return true;
    sendJson(res, 200, {
      botSettings: db.getBotSettings({ includeSecret: false }),
      confirmations: db.listBotConfirmationsAdmin()
    });
    return true;
  }

  if (pathname === '/api/admin/bot' && method === 'PATCH') {
    if (!requirePermission(req, res, 'bot:manage')) return true;
    const body = await readJsonBody(req);
    const botSettings = db.updateBotSettings(body);
    sendJson(res, 200, {
      botSettings,
      confirmations: db.listBotConfirmationsAdmin()
    });
    return true;
  }

  if (pathname === '/api/admin/bot/test-telegram' && method === 'POST') {
    if (!requirePermission(req, res, 'bot:manage')) return true;
    const cfg = db.getBotSettings({ includeSecret: true });
    if (!cfg.telegram_bot_token || !cfg.telegram_admin_chat_id) {
      sendError(res, 400, 'Please enter both Telegram Bot Token and Admin Chat ID first.');
      return true;
    }
    try {
      const tgRes = await telegramApi(cfg.telegram_bot_token, 'sendMessage', {
        chat_id: cfg.telegram_admin_chat_id,
        text: '🤖 StudyVolet Login Confirmation Bot connected successfully!'
      });
      if (!tgRes || !tgRes.ok) {
        sendError(res, 400, (tgRes && tgRes.description) || 'Telegram API rejected the request.');
        return true;
      }
      sendJson(res, 200, { ok: true });
    } catch (err) {
      sendError(res, 500, err.message || 'Failed to reach Telegram API.');
    }
    return true;
  }

  const adminBotConfirmMatch = pathname.match(/^\/api\/admin\/bot\/confirmations\/(\d+)\/(confirm|reject)$/);
  if (adminBotConfirmMatch && method === 'POST') {
    if (!requirePermission(req, res, 'bot:manage')) return true;
    const [, reqId, action] = adminBotConfirmMatch;
    try {
      if (action === 'confirm') {
        const result = db.confirmBotLoginRequest(reqId, 'admin_panel');
        sendJson(res, 200, {
          confirmation: result.confirmation,
          student: result.student,
          confirmations: db.listBotConfirmationsAdmin()
        });
      } else {
        const confirmation = db.rejectBotLoginRequest(reqId, 'admin_panel');
        sendJson(res, 200, {
          confirmation,
          confirmations: db.listBotConfirmationsAdmin()
        });
      }
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/admin/recovery/regenerate' && method === 'POST') {
    if (!requirePermission(req, res, 'recovery:manage')) return true;
    const recoveryKey = db.regenerateRecoveryKey();
    sendJson(res, 200, { recoveryKey });
    return true;
  }

  if (pathname === '/api/admin/logout-all' && method === 'POST') {
    if (!requirePermission(req, res, 'system:manage')) return true;
    db.rotateSessionSecret();
    sendJson(
      res,
      200,
      { isAdmin: false },
      { 'Set-Cookie': cookieHeader(req, '', 0) }
    );
    return true;
  }

  if (pathname === '/api/admin/bulk' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    const ids = Array.isArray(body.ids) ? body.ids : [];
    const action = String(body.action || '');
    try {
      const result = db.bulkActionMaterials(ids, action);
      for (const file of result.deletedFiles) {
        removeUploadedFile(file);
      }
      await cache.invalidatePrefix('materials:', 'material:', 'sitemap:');
      sendJson(res, 200, { affected: result.affected });
    } catch (err) {
      sendError(res, 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/admin/import' && method === 'POST') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    const body = await readJsonBody(req, 10 * 1024 * 1024);
    const result = db.importBackup(body);
    await cache.invalidatePrefix('');
    sendJson(res, 200, result);
    return true;
  }

  if (pathname === '/api/admin/backups' && method === 'GET') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    sendJson(res, 200, {
      backups: db.listAutoBackups(),
      intervalHours: Number((db.BACKUP_INTERVAL_MS / (60 * 60 * 1000)).toFixed(2)),
      maxKeep: db.BACKUP_MAX_KEEP
    });
    return true;
  }

  if (pathname === '/api/admin/backups/run' && method === 'POST') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    const backup = db.createAutoBackup('manual');
    sendJson(res, 201, { backup, backups: db.listAutoBackups() });
    return true;
  }

  if (pathname === '/api/admin/backups/restore' && method === 'POST') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    const body = await readJsonBody(req);
    try {
      const result = db.restoreAutoBackup(body.filename);
      await cache.invalidatePrefix('');
      sendJson(res, 200, { ...result, backups: db.listAutoBackups() });
    } catch (err) {
      sendError(res, 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/admin/storage' && method === 'GET') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    sendJson(res, 200, { storage: supabaseSync.getStatus() });
    return true;
  }

  if (pathname === '/api/admin/storage/sync' && method === 'POST') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    const ok = await supabaseSync.syncDbNow(db.checkpointWal);
    sendJson(res, ok ? 200 : 503, { synced: ok, storage: supabaseSync.getStatus() });
    return true;
  }

  // Admin Subscriptions & Activation Keys
  if (pathname === '/api/admin/subscriptions' && method === 'GET') {
    if (!requirePermission(req, res, 'subscriptions:manage')) return true;
    sendJson(res, 200, {
      subscriptions: db.listSubscriptionsAdmin(),
      activationKeys: db.listActivationKeysAdmin()
    });
    return true;
  }

  if (pathname === '/api/admin/subscriptions/grant' && method === 'POST') {
    if (!requirePermission(req, res, 'subscriptions:manage')) return true;
    const body = await readJsonBody(req);
    try {
      const sub = db.grantSubscriptionAdmin({
        mobile: body.mobile,
        stream: body.stream,
        plan: body.plan || 'yearly',
        days: body.days !== undefined ? Number(body.days) : 365,
        status: body.status || 'active',
        payment_ref: body.payment_ref || 'ADMIN_GRANT'
      });
      sendJson(res, 200, { subscription: sub });
    } catch (err) {
      sendError(res, 400, err.message);
    }
    return true;
  }

  const adminSubMatch = pathname.match(/^\/api\/admin\/subscriptions\/(\d+)$/);
  if (adminSubMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(adminSubMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const sub = db.updateSubscriptionAdmin(id, { status: body.status, days: body.days });
      if (!sub) {
        sendError(res, 404, 'Subscription not found.');
        return true;
      }
      sendJson(res, 200, { subscription: sub });
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteSubscriptionAdmin(id);
      if (!ok) {
        sendError(res, 404, 'Subscription not found.');
        return true;
      }
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  if (pathname === '/api/admin/activation-keys' && method === 'POST') {
    if (!requirePermission(req, res, 'subscriptions:manage')) return true;
    const body = await readJsonBody(req);
    try {
      const key = db.createActivationKeyAdmin({
        code: body.code,
        stream: body.stream || 'all',
        plan: body.plan || 'yearly',
        days: body.days !== undefined ? Number(body.days) : 365,
        max_uses: body.max_uses !== undefined ? Number(body.max_uses) : 100
      });
      sendJson(res, 201, { key });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        sendError(res, 409, 'Activation code already exists.');
      } else {
        sendError(res, 400, err.message);
      }
    }
    return true;
  }

  const adminKeyMatch = pathname.match(/^\/api\/admin\/activation-keys\/(\d+)$/);
  if (adminKeyMatch && method === 'DELETE') {
    if (!requireAdmin(req, res)) return true;
    const ok = db.deleteActivationKeyAdmin(Number(adminKeyMatch[1]));
    if (!ok) {
      sendError(res, 404, 'Activation key not found.');
      return true;
    }
    sendJson(res, 200, { deleted: true });
    return true;
  }

  // Subjects
  if (pathname === '/api/subjects' && method === 'GET') {
    if (!hasBranchAccess) {
      sendJson(res, 200, { subjects: [], locked: true });
      return true;
    }
    const cacheKey = `subjects:${isAdmin ? 'admin' : 'pub'}:${lockedStream || 'all'}`;
    await sendCachedJson(res, cacheKey, 120, () => ({
      subjects: db.listSubjects({ publicOnly: !isAdmin, stream: lockedStream })
    }));
    return true;
  }

  if (pathname === '/api/subjects' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Subject name is required.');
      return true;
    }
    try {
      const subject = db.createSubject({
        name,
        color: String(body.color || '#4f46e5').trim(),
        icon: String(body.icon || '📚').trim()
      });
      await cache.invalidatePrefix('subjects:', 'materials:');
      sendJson(res, 201, { subject });
    } catch (err) {
      if (String(err.message).includes('UNIQUE')) {
        sendError(res, 409, 'A subject with that name already exists.');
      } else {
        throw err;
      }
    }
    return true;
  }

  const subjectMatch = pathname.match(/^\/api\/subjects\/(\d+)$/);
  if (subjectMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(subjectMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      try {
        const subject = db.updateSubject(id, body);
        if (!subject) {
          sendError(res, 404, 'Subject not found.');
          return true;
        }
        await cache.invalidatePrefix('subjects:', 'materials:');
        sendJson(res, 200, { subject });
      } catch (err) {
        if (String(err.message).includes('UNIQUE')) {
          sendError(res, 409, 'A subject with that name already exists.');
        } else {
          throw err;
        }
      }
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteSubject(id);
      if (!ok) {
        sendError(res, 404, 'Subject not found.');
        return true;
      }
      await cache.invalidatePrefix('subjects:', 'materials:');
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Teachers
  if (pathname === '/api/teachers' && method === 'GET') {
    if (!hasBranchAccess) {
      sendJson(res, 200, { teachers: [], locked: true });
      return true;
    }
    const language = urlObj.searchParams.get('language') || undefined;
    const section = lockedStream || urlObj.searchParams.get('section') || undefined;
    const cacheKey = `teachers:${isAdmin ? 'admin' : 'pub'}:${section || 'all'}:${language || 'all'}`;
    await sendCachedJson(res, cacheKey, 120, () => ({
      teachers: db.listTeachers({ publicOnly: !isAdmin, language, section })
    }));
    return true;
  }

  if (pathname === '/api/teachers' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    const name = String(body.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Teacher name is required.');
      return true;
    }
    const contactUrl = String(body.contact_url || '').trim();
    const telegramUrl = String(body.telegram_url || '').trim();
    const twitterUrl = String(body.twitter_url || '').trim();
    if (contactUrl && !isValidHttpUrl(contactUrl)) {
      sendError(res, 400, 'Contact / Channel URL must start with http:// or https://');
      return true;
    }
    if (telegramUrl && !isValidHttpUrl(telegramUrl)) {
      sendError(res, 400, 'Telegram URL must start with http:// or https://');
      return true;
    }
    if (twitterUrl && !isValidHttpUrl(twitterUrl)) {
      sendError(res, 400, 'Twitter / X URL must start with http:// or https://');
      return true;
    }
    const teacher = db.createTeacher({
      name,
      subject: String(body.subject || '').trim(),
      section: String(body.section || 'general').trim() || 'general',
      qualification: String(body.qualification || '').trim(),
      language: String(body.language || 'English').trim() || 'English',
      bio: String(body.bio || '').trim(),
      avatar: String(body.avatar || '👩‍🏫').trim() || '👩‍🏫',
      contact_url: contactUrl,
      telegram_url: telegramUrl,
      twitter_url: twitterUrl
    });
    await cache.invalidatePrefix('teachers:', 'materials:', 'videos:', 'live:');
    sendJson(res, 201, { teacher });
    return true;
  }

  const teacherMatch = pathname.match(/^\/api\/teachers\/(\d+)$/);
  if (teacherMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(teacherMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      if (body.name !== undefined && !String(body.name).trim()) {
        sendError(res, 400, 'Teacher name cannot be empty.');
        return true;
      }
      if (body.contact_url !== undefined && body.contact_url !== '' && !isValidHttpUrl(String(body.contact_url).trim())) {
        sendError(res, 400, 'Contact / Channel URL must start with http:// or https://');
        return true;
      }
      if (body.telegram_url !== undefined && body.telegram_url !== '' && !isValidHttpUrl(String(body.telegram_url).trim())) {
        sendError(res, 400, 'Telegram URL must start with http:// or https://');
        return true;
      }
      if (body.twitter_url !== undefined && body.twitter_url !== '' && !isValidHttpUrl(String(body.twitter_url).trim())) {
        sendError(res, 400, 'Twitter / X URL must start with http:// or https://');
        return true;
      }
      const teacher = db.updateTeacher(id, {
        ...body,
        name: body.name !== undefined ? String(body.name).trim() : undefined,
        contact_url: body.contact_url !== undefined ? String(body.contact_url).trim() : undefined,
        telegram_url: body.telegram_url !== undefined ? String(body.telegram_url).trim() : undefined,
        twitter_url: body.twitter_url !== undefined ? String(body.twitter_url).trim() : undefined
      });
      if (!teacher) {
        sendError(res, 404, 'Teacher not found.');
        return true;
      }
      await cache.invalidatePrefix('teachers:', 'materials:', 'videos:', 'live:');
      sendJson(res, 200, { teacher });
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteTeacher(id);
      if (!ok) {
        sendError(res, 404, 'Teacher not found.');
        return true;
      }
      await cache.invalidatePrefix('teachers:', 'materials:', 'videos:', 'live:');
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Live Sessions
  if (pathname === '/api/live/active-alert' && method === 'GET') {
    if (!hasBranchAccess) {
      sendJson(res, 200, { liveNow: [] });
      return true;
    }
    const liveNow = db.listLiveSessions({ stream: lockedStream })
      .map(enrichLiveSession)
      .filter((s) => s.status === 'live' || s.is_broadcasting)
      .map((s) => ({
        id: s.id,
        title: s.title,
        subject_name: s.subject_name || '',
        teacher_name: s.teacher_name || '',
        is_broadcasting: s.is_broadcasting,
        stream_url: s.stream_url || ''
      }));
    sendJson(res, 200, { liveNow });
    return true;
  }

  if (pathname === '/api/live' && method === 'GET') {
    if (!hasBranchAccess) {
      sendJson(res, 200, { liveSessions: [], locked: true });
      return true;
    }
    const liveSessions = db.listLiveSessions({ stream: lockedStream }).map(enrichLiveSession);
    sendJson(res, 200, { liveSessions });
    return true;
  }

  // Face-to-Face Call Signaling Endpoints (Teacher <-> Student WebRTC)
  const liveCallMatch = pathname.match(/^\/api\/live\/(\d+)\/call\/(request|accept|decline|signal|poll|end)$/);
  if (liveCallMatch) {
    const id = Number(liveCallMatch[1]);
    const action = liveCallMatch[2];
    const session = db.getLiveSessionById(id);
    if (!session) {
      sendError(res, 404, 'Live session not found.');
      return true;
    }
    const room = liveStreams.get(id);
    const myKey = auth.student ? `stu_${auth.student.id}` : (auth.isStaff ? 'admin' : '');
    const myName = auth.student ? (auth.student.name || auth.student.mobile || 'Student') : 'Teacher';
    const recordStudentPresence = () => {
      if (!room || !auth.student) return;
      if (!room.activeStudents) room.activeStudents = new Map();
      room.activeStudents.set(myKey, {
        studentKey: myKey,
        studentName: myName,
        stream: auth.student.stream || '',
        lastSeen: Date.now()
      });
    };
    const getActiveStudentsList = () => {
      if (!room || !room.activeStudents) return [];
      const now = Date.now();
      const list = [];
      for (const [k, info] of room.activeStudents.entries()) {
        if (now - info.lastSeen > 15000) {
          room.activeStudents.delete(k);
        } else {
          list.push(info);
        }
      }
      return list;
    };

    if (action === 'request' && method === 'POST') {
      sendError(res, 403, 'Only the teacher can initiate a face-to-face call during live.');
      return true;
    }

    if (action === 'accept' && method === 'POST') {
      if (!requireAdmin(req, res)) return true;
      if (!room || !room.active) {
        sendError(res, 400, 'Live broadcast is not active.');
        return true;
      }
      const body = await readJsonBody(req);
      const studentKey = String(body.studentKey || '').trim();
      const reqInfo = room.callRequests.get(studentKey);
      const studentName = (reqInfo && reqInfo.studentName) || String(body.studentName || 'Student');
      room.callRequests.delete(studentKey);
      room.activeCall = {
        studentKey,
        studentName,
        status: 'accepted',
        offer: null,
        answer: null,
        teacherIce: [],
        studentIce: [],
        updatedAt: Date.now()
      };
      sendJson(res, 200, { ok: true, activeCall: { studentKey, studentName, status: 'accepted' } });
      return true;
    }

    if (action === 'decline' && method === 'POST') {
      if (!requireAdmin(req, res)) return true;
      const body = await readJsonBody(req);
      const studentKey = String(body.studentKey || '').trim();
      if (room) room.callRequests.delete(studentKey);
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (action === 'signal' && method === 'POST') {
      if (!room || !room.activeCall) {
        sendError(res, 404, 'No active face-to-face call.');
        return true;
      }
      const body = await readJsonBody(req);
      const role = body.role === 'teacher' ? 'teacher' : 'student';
      if (role === 'teacher') {
        if (!requireAdmin(req, res)) return true;
      } else {
        if (!hasBranchAccess || !canAccessLiveSession(session, auth) || room.activeCall.studentKey !== myKey) {
          sendError(res, 403, 'Not authorized for this face-to-face call.');
          return true;
        }
      }
      if (body.type === 'offer' && body.sdp && role === 'teacher') {
        room.activeCall.offer = body.sdp;
        room.activeCall.status = 'offering';
      } else if (body.type === 'answer' && body.sdp && role === 'student') {
        room.activeCall.answer = body.sdp;
        room.activeCall.status = 'connected';
      } else if (body.type === 'ice' && body.candidate) {
        const list = role === 'teacher' ? room.activeCall.teacherIce : room.activeCall.studentIce;
        if (list.length < 60) list.push(body.candidate);
      }
      room.activeCall.updatedAt = Date.now();
      sendJson(res, 200, { ok: true });
      return true;
    }

    if (action === 'poll' && method === 'GET') {
      if (!hasBranchAccess || !canAccessLiveSession(session, auth)) {
        sendError(res, 403, 'Active subscription required.');
        return true;
      }
      if (!room || !room.active) {
        sendJson(res, 200, { active: false, callRequests: [], activeCall: null, pendingRequest: false });
        return true;
      }
      if (auth.isStaff && urlObj.searchParams.get('role') === 'teacher') {
        sendJson(res, 200, {
          active: true,
          callRequests: [],
          activeStudents: getActiveStudentsList(),
          activeCall: room.activeCall
        });
        return true;
      }
      recordStudentPresence();
      const pendingRequest = false;
      const isMyCall = Boolean(room.activeCall && room.activeCall.studentKey === myKey);
      sendJson(res, 200, {
        active: true,
        myKey,
        pendingRequest,
        activeCall: isMyCall ? room.activeCall : null
      });
      return true;
    }

    if (action === 'end' && method === 'POST') {
      if (!auth.isStaff && (!room || !room.activeCall || room.activeCall.studentKey !== myKey)) {
        if (!hasBranchAccess || !canAccessLiveSession(session, auth)) {
          sendError(res, 403, 'Forbidden');
          return true;
        }
      }
      if (room) {
        room.callRequests.delete(myKey);
        if (auth.isStaff || (room.activeCall && room.activeCall.studentKey === myKey)) {
          room.activeCall = null;
        }
      }
      sendJson(res, 200, { ok: true });
      return true;
    }
  }

  // Live Comments, Live Polls (Yes/No & A/B/C/D), and Delete Recording
  const liveFeatureMatch = pathname.match(/^\/api\/live\/(\d+)\/(comments|poll|poll\/vote|recording\/delete)$/);
  if (liveFeatureMatch) {
    const id = Number(liveFeatureMatch[1]);
    const feature = liveFeatureMatch[2];
    const session = db.getLiveSessionById(id);
    if (!session) {
      sendError(res, 404, 'Live session not found.');
      return true;
    }
    const adminUser = getAuthUser(req);
    const studentUser = getStudentRequest(req);
    const isStaff = Boolean(adminUser);
    const hasBranchAccess = Boolean(isStaff || (studentUser && studentUser.hasActiveSubscription));
    const auth = { isStaff, student: studentUser };
    const voterKey = studentUser ? `stu_${studentUser.id}` : (isStaff ? `staff_${adminUser.id}` : `ip_${getClientIp(req)}`);

    if (feature === 'recording/delete' && method === 'POST') {
      if (!requireTeacherBroadcast(req, res)) return true;
      const oldUrl = String(session.recording_url || '');
      if (oldUrl.startsWith('/uploads/')) {
        const rel = oldUrl.replace(/^\/uploads\//, '');
        const full = path.join(UPLOADS_DIR, rel);
        if (full.startsWith(UPLOADS_DIR)) {
          fs.promises.unlink(full).catch(() => {});
        }
      }
      const updated = db.updateLiveSession(id, { recording_url: '' });
      await cache.invalidatePrefix('live:', 'materials:');
      sendJson(res, 200, { ok: true, session: enrichLiveSession(updated) });
      return true;
    }

    if (!hasBranchAccess || !canAccessLiveSession(session, auth)) {
      sendError(res, 403, 'Active subscription required to access live features.');
      return true;
    }

    const room = getOrCreateLiveRoom(id);

    if (feature === 'comments' && method === 'GET') {
      sendJson(res, 200, { comments: (room.comments || []).slice(-60) });
      return true;
    }

    if (feature === 'comments' && method === 'POST') {
      const body = await readJsonBody(req);
      const text = String(body.text || '').trim().slice(0, 400);
      if (!text) {
        sendError(res, 400, 'Comment cannot be empty.');
        return true;
      }
      const author = isStaff
        ? `👨‍🏫 ${adminUser.username || 'Teacher'}`
        : (studentUser ? studentUser.name : 'Student');
      const entry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        author,
        role: isStaff ? 'teacher' : 'student',
        text,
        ts: Date.now()
      };
      if (!Array.isArray(room.comments)) room.comments = [];
      room.comments.push(entry);
      if (room.comments.length > 120) room.comments = room.comments.slice(-120);
      sendJson(res, 201, { comment: entry, comments: room.comments.slice(-60) });
      return true;
    }

    if (feature === 'poll' && method === 'POST') {
      if (!requireTeacherBroadcast(req, res)) return true;
      const body = await readJsonBody(req);
      if (body.action === 'close') {
        if (room.poll) room.poll.active = false;
        sendJson(res, 200, { ok: true, poll: serializeLivePoll(room.poll, voterKey) });
        return true;
      }
      const question = String(body.question || '').trim().slice(0, 240);
      if (!question) {
        sendError(res, 400, 'Poll question is required.');
        return true;
      }
      const type = body.type === 'yesno' ? 'yesno' : 'abcd';
      const rawOpts = Array.isArray(body.options) ? body.options : [];
      const options = type === 'yesno'
        ? [
            { label: 'Yes', text: String(rawOpts[0] || 'Yes').trim().slice(0, 80) || 'Yes', votes: 0 },
            { label: 'No', text: String(rawOpts[1] || 'No').trim().slice(0, 80) || 'No', votes: 0 }
          ]
        : ['A', 'B', 'C', 'D'].map((lbl, idx) => ({
            label: lbl,
            text: String(rawOpts[idx] || `Option ${lbl}`).trim().slice(0, 80) || `Option ${lbl}`,
            votes: 0
          }));
      const correctIdx = Number.isInteger(body.correctIndex) && body.correctIndex >= 0 && body.correctIndex < options.length
        ? body.correctIndex
        : null;
      room.poll = {
        id: `poll_${Date.now()}`,
        question,
        type,
        options,
        correctIndex: correctIdx,
        active: true,
        voters: new Map()
      };
      sendJson(res, 201, { ok: true, poll: serializeLivePoll(room.poll, voterKey) });
      return true;
    }

    if (feature === 'poll/vote' && method === 'POST') {
      if (!room.poll || !room.poll.active) {
        sendError(res, 400, 'No active poll right now.');
        return true;
      }
      const body = await readJsonBody(req);
      const optionIndex = Number(body.optionIndex);
      if (!Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= room.poll.options.length) {
        sendError(res, 400, 'Invalid poll option.');
        return true;
      }
      if (!room.poll.voters.has(voterKey)) {
        room.poll.voters.set(voterKey, optionIndex);
        room.poll.options[optionIndex].votes += 1;
      }
      sendJson(res, 200, { ok: true, poll: serializeLivePoll(room.poll, voterKey) });
      return true;
    }
  }

  // Direct In-App Live Streaming Endpoints
  const liveStreamMatch = pathname.match(/^\/api\/live\/(\d+)\/stream\/(start|chunk|stop|status|watch|chunks|record)$/);
  if (liveStreamMatch) {
    const id = Number(liveStreamMatch[1]);
    const action = liveStreamMatch[2];
    const session = db.getLiveSessionById(id);
    if (!session) {
      sendError(res, 404, 'Live session not found.');
      return true;
    }

    if (action === 'start' && method === 'POST') {
      if (!requireTeacherBroadcast(req, res)) return true;
      cleanupLiveRoom(id);
      const body = await readJsonBody(req);
      const room = getOrCreateLiveRoom(id);
      if (body.mimeType) room.mimeType = String(body.mimeType).slice(0, 120);
      if (body.record !== false) {
        startRoomRecording(room);
      }
      const updated = db.updateLiveSession(id, { status: 'live' });
      await cache.invalidatePrefix('live:', 'materials:');
      sendJson(res, 200, {
        ok: true,
        streamActive: true,
        recording: room.recordingEnabled,
        session: enrichLiveSession(updated)
      });
      return true;
    }

    if (action === 'record' && method === 'POST') {
      if (!requireTeacherBroadcast(req, res)) return true;
      const room = liveStreams.get(id);
      if (!room || !room.active) {
        sendError(res, 404, 'No active live broadcast.');
        return true;
      }
      const body = await readJsonBody(req);
      const enable = body.enabled !== false;
      if (enable && !room.recordingStream) {
        startRoomRecording(room);
      } else if (!enable && room.recordingStream) {
        const savedUrl = await stopRoomRecording(room);
        if (savedUrl) {
          db.updateLiveSession(id, { recording_url: savedUrl });
          await cache.invalidatePrefix('live:', 'materials:');
        }
      }
      sendJson(res, 200, { ok: true, recording: room.recordingEnabled });
      return true;
    }

    if (action === 'chunk' && method === 'POST') {
      if (!requireTeacherBroadcast(req, res)) return true;
      const room = getOrCreateLiveRoom(id);
      const mime = String(req.headers['x-stream-mime'] || '').trim();
      if (mime) room.mimeType = mime.slice(0, 120);
      const seqHeader = Number(req.headers['x-stream-seq']);
      const buf = await readRawBody(req, 10 * 1024 * 1024);
      if (!buf || buf.length === 0) {
        sendJson(res, 200, { ok: true, viewers: getRoomViewerCount(room) });
        return true;
      }

      room.active = true;
      room.lastChunkAt = Date.now();

      if (seqHeader === 0 || !room.initChunk) {
        room.initChunk = buf;
        const { header, cluster } = splitWebmInitHeader(buf);
        room.initHeader = header;
        room.seq = 0;
        if (cluster && cluster.length > 0) {
          room.chunks.push({ seq: 0, data: cluster, ts: Date.now() });
          room.lastClusterIndex = 0;
        }
        if (room.recordingEnabled && room.recordingStream) {
          room.recordingStream.write(buf);
          room.recordingBytes += buf.length;
        }
      } else {
        room.seq = Number.isFinite(seqHeader) ? seqHeader : room.seq + 1;
        room.chunks.push({ seq: room.seq, data: buf, ts: Date.now() });
        if (containsWebmCluster(buf)) {
          room.lastClusterIndex = room.chunks.length - 1;
        }
        if (room.chunks.length > 120) {
          const removed = room.chunks.length - 120;
          room.chunks.splice(0, removed);
          room.lastClusterIndex = Math.max(0, room.lastClusterIndex - removed);
        }
        if (room.recordingEnabled && room.recordingStream) {
          room.recordingStream.write(buf);
          room.recordingBytes += buf.length;
        }
        for (const viewerRes of Array.from(room.viewers)) {
          if (viewerRes.writableEnded || viewerRes.destroyed) {
            room.viewers.delete(viewerRes);
            continue;
          }
          try {
            viewerRes.write(buf);
          } catch {
            room.viewers.delete(viewerRes);
          }
        }
      }

      sendJson(res, 200, {
        ok: true,
        seq: room.seq,
        viewers: getRoomViewerCount(room),
        recording: room.recordingEnabled
      });
      return true;
    }

    if (action === 'stop' && method === 'POST') {
      if (!requireTeacherBroadcast(req, res)) return true;
      const body = await readJsonBody(req);
      const room = liveStreams.get(id);
      const savedRecordingUrl = room ? await stopRoomRecording(room) : '';
      cleanupLiveRoom(id);
      const nextStatus = ['recorded', 'upcoming', 'live'].includes(body.status) ? body.status : 'recorded';
      const patch = { status: nextStatus };
      if (savedRecordingUrl) patch.recording_url = savedRecordingUrl;
      const updated = db.updateLiveSession(id, patch);
      await cache.invalidatePrefix('live:', 'materials:');
      sendJson(res, 200, {
        ok: true,
        recordingUrl: savedRecordingUrl,
        session: enrichLiveSession(updated)
      });
      return true;
    }

    if (action === 'status' && method === 'GET') {
      if (!hasBranchAccess || !canAccessLiveSession(session, auth)) {
        sendError(res, 403, 'Active subscription required to access live classes.');
        return true;
      }
      const room = liveStreams.get(id);
      const voterKey = auth.student ? `stu_${auth.student.id}` : `ip_${getClientIp(req)}`;
      sendJson(res, 200, {
        active: Boolean(room && room.active),
        hasInit: Boolean(room && room.initChunk),
        mimeType: room ? room.mimeType : '',
        viewers: getRoomViewerCount(room),
        recording: Boolean(room && room.active && room.recordingEnabled),
        startedAt: room ? room.startedAt : null,
        poll: room ? serializeLivePoll(room.poll, voterKey) : null,
        comments: room && Array.isArray(room.comments) ? room.comments.slice(-50) : []
      });
      return true;
    }

    if (action === 'chunks' && method === 'GET') {
      if (!hasBranchAccess || !canAccessLiveSession(session, auth)) {
        sendError(res, 403, 'Active subscription required to watch live classes.');
        return true;
      }
      const room = liveStreams.get(id);
      if (!room || !room.active || !room.initChunk) {
        sendJson(res, 200, {
          active: Boolean(room && room.active),
          hasInit: false,
          mimeType: room ? room.mimeType : '',
          latestSeq: -1,
          viewers: getRoomViewerCount(room),
          chunks: []
        });
        return true;
      }
      const vid = String(urlObj.searchParams.get('vid') || '').slice(0, 64);
      if (vid) room.mseViewers.set(vid, Date.now());
      if (auth.student) {
        if (!room.activeStudents) room.activeStudents = new Map();
        room.activeStudents.set(`stu_${auth.student.id}`, {
          studentKey: `stu_${auth.student.id}`,
          studentName: auth.student.name || auth.student.mobile || 'Student',
          stream: auth.student.stream || '',
          lastSeen: Date.now()
        });
      }
      const afterSeq = Number(urlObj.searchParams.get('afterSeq') ?? -1);
      const includeInit = urlObj.searchParams.get('includeInit') === '1';
      let selected = [];
      if (afterSeq < 0) {
        const tailIdx = Math.max(0, room.chunks.length - 4);
        const startIdx = Math.max(0, Math.min(room.lastClusterIndex, tailIdx));
        selected = room.chunks.slice(startIdx);
      } else {
        selected = room.chunks.filter((c) => c.seq > afterSeq);
      }
      const initBuf = includeInit || afterSeq < 0 ? (room.initHeader || room.initChunk) : null;
      sendJson(res, 200, {
        active: room.active,
        hasInit: true,
        mimeType: room.mimeType || 'video/webm',
        latestSeq: room.seq,
        viewers: getRoomViewerCount(room),
        initB64: initBuf ? initBuf.toString('base64') : null,
        chunks: selected.map((c) => ({ seq: c.seq, b64: c.data.toString('base64') }))
      });
      return true;
    }

    if (action === 'watch' && method === 'GET') {
      if (!hasBranchAccess || !canAccessLiveSession(session, auth)) {
        sendError(res, 403, 'Active subscription required to watch live classes.');
        return true;
      }
      const room = liveStreams.get(id);
      if (!room || !room.active || !room.initChunk) {
        sendError(res, 404, 'Live stream has not started yet.');
        return true;
      }

      res.writeHead(200, {
        'Content-Type': room.mimeType || 'video/webm',
        'Cache-Control': 'no-store, no-cache, must-revalidate',
        'Connection': 'keep-alive',
        'X-Accel-Buffering': 'no'
      });

      res.write(room.initHeader || room.initChunk);
      if (room.chunks.length > 0) {
        const startIdx = Math.max(0, Math.min(room.lastClusterIndex, room.chunks.length - 1));
        for (let i = startIdx; i < room.chunks.length; i += 1) {
          res.write(room.chunks[i].data);
        }
      }

      room.viewers.add(res);
      req.on('close', () => {
        room.viewers.delete(res);
      });
      return true;
    }
  }

  if (pathname === '/api/live' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    if (!title) {
      sendError(res, 400, 'Session title is required.');
      return true;
    }
    const streamUrl = String(body.stream_url || '').trim();
    if (streamUrl && !isValidHttpUrl(streamUrl)) {
      sendError(res, 400, 'Stream / Meeting URL must start with http:// or https://');
      return true;
    }
    const session = db.createLiveSession({
      subject_id: body.subject_id || null,
      teacher_id: body.teacher_id || null,
      title,
      description: String(body.description || '').trim(),
      stream_url: streamUrl,
      scheduled_at: String(body.scheduled_at || '').trim(),
      status: body.status || 'upcoming'
    });
    await cache.invalidatePrefix('live:', 'materials:');
    sendJson(res, 201, { session });
    return true;
  }

  const liveMatch = pathname.match(/^\/api\/live\/(\d+)$/);
  if (liveMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(liveMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      if (body.title !== undefined && !String(body.title).trim()) {
        sendError(res, 400, 'Session title cannot be empty.');
        return true;
      }
      if (body.stream_url !== undefined && body.stream_url !== '' && !isValidHttpUrl(String(body.stream_url).trim())) {
        sendError(res, 400, 'Stream / Meeting URL must start with http:// or https://');
        return true;
      }
      const session = db.updateLiveSession(id, {
        ...body,
        title: body.title !== undefined ? String(body.title).trim() : undefined,
        stream_url: body.stream_url !== undefined ? String(body.stream_url).trim() : undefined
      });
      if (!session) {
        sendError(res, 404, 'Live session not found.');
        return true;
      }
      await cache.invalidatePrefix('live:', 'materials:');
      sendJson(res, 200, { session });
      return true;
    }
    if (method === 'DELETE') {
      cleanupLiveRoom(id);
      const ok = db.deleteLiveSession(id);
      if (!ok) {
        sendError(res, 404, 'Live session not found.');
        return true;
      }
      await cache.invalidatePrefix('live:', 'materials:');
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Video Courses & Marathons
  if (pathname === '/api/videos' && method === 'GET') {
    if (!hasBranchAccess) {
      sendJson(res, 200, { videos: [], locked: true });
      return true;
    }
    const filters = {
      category: lockedStream || urlObj.searchParams.get('category') || undefined,
      language: urlObj.searchParams.get('language') || undefined,
      branch: urlObj.searchParams.get('branch') || undefined,
      teacher_id: urlObj.searchParams.get('teacher_id') || undefined,
      q: urlObj.searchParams.get('q') || undefined
    };
    const cacheKey = `videos:${filters.category || 'all'}:${filters.language || 'all'}:${filters.branch || 'all'}:${filters.teacher_id || 'all'}:${encodeURIComponent(filters.q || '')}`;
    await sendCachedJson(res, cacheKey, 120, () => ({ videos: db.listVideos(filters) }));
    return true;
  }

  if (pathname === '/api/videos' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    if (!title) {
      sendError(res, 400, 'Video title is required.');
      return true;
    }
    const videoUrl = String(body.video_url || '').trim();
    if (videoUrl && !isValidHttpUrl(videoUrl)) {
      sendError(res, 400, 'Video URL must start with http:// or https://');
      return true;
    }
    const video = db.createVideo({
      subject_id: body.subject_id || null,
      teacher_id: body.teacher_id || null,
      category: body.category || 'medical',
      branch: String(body.branch || '').trim(),
      language: String(body.language || 'English').trim() || 'English',
      duration_type: body.duration_type || 'marathon',
      duration_label: String(body.duration_label || '').trim(),
      title,
      description: String(body.description || '').trim(),
      video_url: videoUrl,
      tags: String(body.tags || '').trim()
    });
    await cache.invalidatePrefix('videos:', 'materials:');
    sendJson(res, 201, { video });
    return true;
  }

  const videoMatch = pathname.match(/^\/api\/videos\/(\d+)$/);
  if (videoMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(videoMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      if (body.title !== undefined && !String(body.title).trim()) {
        sendError(res, 400, 'Video title cannot be empty.');
        return true;
      }
      if (body.video_url !== undefined && body.video_url !== '' && !isValidHttpUrl(String(body.video_url).trim())) {
        sendError(res, 400, 'Video URL must start with http:// or https://');
        return true;
      }
      const video = db.updateVideo(id, {
        ...body,
        title: body.title !== undefined ? String(body.title).trim() : undefined,
        video_url: body.video_url !== undefined ? String(body.video_url).trim() : undefined
      });
      if (!video) {
        sendError(res, 404, 'Video course not found.');
        return true;
      }
      await cache.invalidatePrefix('videos:', 'materials:');
      sendJson(res, 200, { video });
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteVideo(id);
      if (!ok) {
        sendError(res, 404, 'Video course not found.');
        return true;
      }
      await cache.invalidatePrefix('videos:', 'materials:');
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Student Stream Auth (Mobile Number + OTP + Password + Branch)
  if (pathname === '/api/student/me' && method === 'GET') {
    sendJson(res, 200, { student: getStudentRequest(req) });
    return true;
  }

  if (pathname === '/api/student/send-otp' && method === 'POST') {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      sendError(res, 429, `Too many OTP requests. Try again in ${rate.retryAfterSec}s.`);
      return true;
    }
    const body = await readJsonBody(req);
    try {
      const { otp, mobile, stream, expiresInSec } = db.createStudentOtp({
        mobile: body.mobile,
        stream: body.stream
      });
      const smsResult = await sendSmsOtp(mobile, otp);
      recordActivity(req, 'otp_sent', {
        actorType: 'guest',
        actorName: `Mobile ${mobile.slice(-4)}`,
        actorIdentifier: `${mobile.slice(0, 2)}******${mobile.slice(-2)} (${stream})`,
        targetType: 'auth',
        details: smsResult.smsSent ? `SMS sent via ${smsResult.provider}` : `SMS failed: ${smsResult.error || smsResult.provider}`
      });
      if (!smsResult.smsSent) {
        sendError(res, 502, smsResult.error || 'OTP SMS bhejne mein error aaya.');
        return true;
      }
      sendJson(res, 200, {
        sent: true,
        smsSent: true,
        provider: smsResult.provider,
        channel: smsResult.channel || 'SMS',
        expiresInSec
      });
    } catch (err) {
      recordFailedAuth(ip);
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/firebase-config' && method === 'GET') {
    sendJson(res, 200, getFirebaseConfig());
    return true;
  }

  if (pathname === '/api/student/firebase-login' && method === 'POST') {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      sendError(res, 429, `Too many attempts. Try again in ${rate.retryAfterSec}s.`);
      return true;
    }
    const fb = getFirebaseConfig();
    if (!fb.enabled || !fb.config || !fb.config.apiKey) {
      sendError(res, 400, 'Firebase Authentication is not configured on the server.');
      return true;
    }
    const body = await readJsonBody(req);
    const idToken = String(body.idToken || '').trim();
    if (!idToken) {
      sendError(res, 400, 'Missing Firebase idToken.');
      return true;
    }
    try {
      const verifyRes = await fetch(
        `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.config.apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ idToken })
        }
      );
      const verifyData = await verifyRes.json().catch(() => ({}));
      const fbUser = verifyData && Array.isArray(verifyData.users) ? verifyData.users[0] : null;
      if (!verifyRes.ok || !fbUser || (!fbUser.phoneNumber && !fbUser.email)) {
        recordFailedAuth(ip);
        sendError(res, 401, 'Invalid or expired Firebase authentication token.');
        return true;
      }
      const verifiedMobile = fbUser.phoneNumber ? db.normalizeMobile(fbUser.phoneNumber) : '';
      const verifiedEmail = fbUser.email ? String(fbUser.email).trim().toLowerCase() : '';
      if (verifiedMobile && body.mobile) {
        const requestedMobile = db.normalizeMobile(body.mobile);
        if (requestedMobile && verifiedMobile !== requestedMobile) {
          recordFailedAuth(ip);
          sendError(res, 401, 'Verified phone number does not match entered mobile number.');
          return true;
        }
      }
      const { student, isNew } = db.verifyFirebaseStudentLogin({
        mobile: verifiedMobile,
        email: verifiedEmail,
        uid: fbUser.localId || '',
        stream: body.stream,
        name: body.name || fbUser.displayName || '',
        password: body.password
      });
      authAttempts.delete(ip);
      const token = createStudentToken(student);
      supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
      recordActivity(req, isNew ? 'student_register' : 'student_login', {
        actorType: 'student',
        actorId: student.id,
        actorName: student.name,
        actorIdentifier: `${student.mobile_masked || verifiedEmail} (${student.stream || ''})`,
        targetType: 'auth',
        details: `Firebase ${verifiedMobile ? 'Phone' : (verifiedEmail ? 'Email/Google' : 'Auth')} | Stream: ${student.stream}`
      });
      sendJson(
        res,
        200,
        { student, isNew, firebaseVerified: true },
        { 'Set-Cookie': cookieHeader(req, token, Math.floor(STUDENT_SESSION_TTL_MS / 1000), STUDENT_COOKIE_NAME) }
      );
    } catch (err) {
      recordFailedAuth(ip);
      sendError(res, err.status || 400, err.message || 'Firebase verification failed.');
    }
    return true;
  }

  if (pathname === '/api/student/verify-otp' && method === 'POST') {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      sendError(res, 429, `Too many attempts. Try again in ${rate.retryAfterSec}s.`);
      return true;
    }
    const body = await readJsonBody(req);
    try {
      const { student, isNew } = db.verifyStudentOtpAndLogin({
        mobile: body.mobile,
        stream: body.stream,
        otp: body.otp,
        name: body.name,
        password: body.password
      });
      authAttempts.delete(ip);
      const token = createStudentToken(student);
      supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
      recordActivity(req, isNew ? 'student_register' : 'student_login', {
        actorType: 'student',
        actorId: student.id,
        actorName: student.name,
        actorIdentifier: `${student.mobile_masked || ''} (${student.stream || ''})`,
        targetType: 'auth',
        details: `Stream: ${student.stream}`
      });
      sendJson(
        res,
        200,
        { student, isNew },
        { 'Set-Cookie': cookieHeader(req, token, Math.floor(STUDENT_SESSION_TTL_MS / 1000), STUDENT_COOKIE_NAME) }
      );
    } catch (err) {
      recordFailedAuth(ip);
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/student/login' && method === 'POST') {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      sendError(res, 429, `Too many attempts. Try again in ${rate.retryAfterSec}s.`);
      return true;
    }
    const body = await readJsonBody(req);
    if (db.normalizeMobile(body.mobile) === OWNER_MOBILE) {
      const secretPin = String(body.pin || '');
      if (!db.verifyOwnerCredentials(secretPin)) {
        recordFailedAuth(ip);
        recordActivity(req, 'owner_login_failed', {
          actorType: 'guest',
          actorName: 'Owner Mobile Attempt',
          actorIdentifier: OWNER_MOBILE,
          targetType: 'auth',
          details: 'Invalid Owner Secret PIN via mobile login'
        });
        sendError(res, 401, 'Invalid Owner Secret PIN.');
        return true;
      }
      authAttempts.delete(ip);
      const ownerToken = createOwnerToken();
      const adminToken = createSessionToken();
      recordActivity(req, 'owner_login', {
        actorType: 'owner',
        actorName: 'developer',
        actorIdentifier: OWNER_MOBILE,
        targetType: 'auth',
        details: 'Direct Owner Mode activated via owner mobile'
      });
      sendJson(
        res,
        200,
        {
          ownerMode: true,
          redirectUrl: '/owner',
          isAdmin: true,
          role: 'admin',
          username: 'superadmin'
        },
        {
          'Set-Cookie': [
            cookieHeader(req, ownerToken, Math.floor(OWNER_SESSION_TTL_MS / 1000), OWNER_COOKIE_NAME),
            cookieHeader(req, adminToken, Math.floor(SESSION_TTL_MS / 1000), COOKIE_NAME)
          ]
        }
      );
      return true;
    }
    try {
      const { student, isNew } = db.loginOrRegisterStudent({
        mobile: body.mobile,
        stream: body.stream,
        name: body.name,
        pin: body.pin
      });
      authAttempts.delete(ip);
      const token = createStudentToken(student);
      supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
      recordActivity(req, isNew ? 'student_register' : 'student_login', {
        actorType: 'student',
        actorId: student.id,
        actorName: student.name,
        actorIdentifier: `${student.mobile_masked || ''} (${student.stream || ''})`,
        targetType: 'auth',
        details: `Stream: ${student.stream}`
      });
      sendJson(
        res,
        200,
        { student, isNew },
        { 'Set-Cookie': cookieHeader(req, token, Math.floor(STUDENT_SESSION_TTL_MS / 1000), STUDENT_COOKIE_NAME) }
      );
    } catch (err) {
      recordFailedAuth(ip);
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/student/bot-confirm' && method === 'POST') {
    const ip = getClientIp(req);
    const rate = checkRateLimit(ip);
    if (!rate.allowed) {
      sendError(res, 429, `Too many attempts. Try again in ${rate.retryAfterSec}s.`);
      return true;
    }
    const body = await readJsonBody(req);
    try {
      const result = db.requestBotLoginConfirmation({
        mobile: body.mobile,
        stream: body.stream,
        name: body.name,
        password: body.password
      });
      authAttempts.delete(ip);
      if (result.status === 'confirmed' && result.student) {
        notifyTelegramBotEvent(
          `🤖 <b>Auto-Confirmed Student Login</b>\n` +
          `👤 ${escapeHtmlTg(result.student.name)}\n` +
          `📱 ${escapeHtmlTg(result.confirmation ? result.confirmation.mobile : result.student.mobile_masked)}\n` +
          `🎓 Branch: ${escapeHtmlTg(result.student.stream)}`
        ).catch(() => {});
        const token = createStudentToken(result.student);
        sendJson(
          res,
          200,
          {
            status: 'confirmed',
            requestToken: result.requestToken,
            student: result.student,
            isNew: result.isNew
          },
          { 'Set-Cookie': cookieHeader(req, token, Math.floor(STUDENT_SESSION_TTL_MS / 1000), STUDENT_COOKIE_NAME) }
        );
      } else {
        notifyTelegramLoginConfirmation(result.confirmation).catch(() => {});
        sendJson(res, 200, {
          status: 'pending',
          requestToken: result.requestToken
        });
      }
    } catch (err) {
      recordFailedAuth(ip);
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/student/bot-confirm/status' && method === 'GET') {
    const tokenParam = urlObj.searchParams.get('token') || '';
    try {
      const st = db.getBotLoginStatus(tokenParam);
      if (st.status === 'confirmed' && st.student) {
        const cookieToken = createStudentToken(st.student);
        sendJson(
          res,
          200,
          { status: 'confirmed', confirmed_by: st.confirmed_by, student: st.student },
          { 'Set-Cookie': cookieHeader(req, cookieToken, Math.floor(STUDENT_SESSION_TTL_MS / 1000), STUDENT_COOKIE_NAME) }
        );
      } else {
        sendJson(res, 200, { status: st.status, confirmed_by: st.confirmed_by });
      }
    } catch (err) {
      sendError(res, err.status || 404, err.message);
    }
    return true;
  }

  if (pathname === '/api/student/logout' && method === 'POST') {
    const student = getStudentRequest(req);
    if (student) {
      recordActivity(req, 'student_logout', {
        actorType: 'student',
        actorId: student.id,
        actorName: student.name,
        actorIdentifier: `${student.mobile_masked || ''} (${student.stream || ''})`,
        targetType: 'auth'
      });
    }
    sendJson(
      res,
      200,
      { student: null },
      { 'Set-Cookie': cookieHeader(req, '', 0, STUDENT_COOKIE_NAME) }
    );
    return true;
  }

  // Student Branch Subscription
  if (pathname === '/api/student/subscription' && method === 'GET') {
    const student = getStudentRequest(req);
    if (!student) {
      sendError(res, 401, 'Please login with your mobile number first.');
      return true;
    }
    sendJson(res, 200, {
      subscription: student.subscription,
      hasActiveSubscription: student.hasActiveSubscription
    });
    return true;
  }

  if (pathname === '/api/student/subscription/request' && method === 'POST') {
    const student = getStudentRequest(req);
    if (!student) {
      sendError(res, 401, 'Please login with your mobile number first.');
      return true;
    }
    const body = await readJsonBody(req);
    try {
      const subscription = db.requestSubscription({
        studentId: student.id,
        stream: student.stream,
        plan: body.plan || 'yearly',
        paymentRef: body.payment_ref || ''
      });
      recordActivity(req, 'subscription_request', {
        targetType: 'subscription',
        targetTitle: `${student.stream} (${body.plan || 'yearly'})`,
        details: body.payment_ref ? `Ref: ${String(body.payment_ref).slice(0, 60)}` : ''
      });
      supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
      sendJson(res, 200, { subscription, student: db.getStudentById(student.id) });
    } catch (err) {
      sendError(res, 400, err.message);
    }
    return true;
  }

  if (pathname === '/api/student/subscription/redeem' && method === 'POST') {
    const student = getStudentRequest(req);
    if (!student) {
      sendError(res, 401, 'Please login with your mobile number first.');
      return true;
    }
    const body = await readJsonBody(req);
    try {
      const subscription = db.redeemActivationKey({
        studentId: student.id,
        stream: student.stream,
        code: body.code
      });
      recordActivity(req, 'subscription_redeem', {
        targetType: 'subscription',
        targetTitle: `${student.stream} key redeemed`,
        details: `Code: ${String(body.code || '').slice(0, 16)}`
      });
      supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
      sendJson(res, 200, { subscription, student: db.getStudentById(student.id) });
    } catch (err) {
      sendError(res, err.status || 400, err.message);
    }
    return true;
  }

  // Student Chat (Stream-Isolated + Subscription-Gated)
  if (pathname === '/api/chat' && method === 'GET') {
    const student = getStudentRequest(req);
    const requestedRoom = (urlObj.searchParams.get('room') || '').toLowerCase().trim();

    if (isAdmin) {
      const room = requestedRoom || (student ? student.stream : 'medical');
      sendJson(res, 200, {
        room,
        messages: db.listChatMessages(room, 80),
        members: db.listStreamMembers(room, 30),
        isAdmin: true
      });
      return true;
    }

    if (!student) {
      sendError(res, 401, 'Please login with your mobile number & branch to access same-stream student chat.');
      return true;
    }
    if (!student.hasActiveSubscription) {
      sendError(res, 403, `Active subscription for "${student.stream}" is required to access same-stream chat.`);
      return true;
    }

    if (requestedRoom && requestedRoom !== student.stream) {
      sendError(res, 403, `Access denied: You are logged into "${student.stream}". Only same-stream students can chat here.`);
      return true;
    }

    db.touchStudentActivity(student.id);
    sendJson(res, 200, {
      room: student.stream,
      student,
      messages: db.listChatMessages(student.stream, 80),
      members: db.listStreamMembers(student.stream, 30)
    });
    return true;
  }

  if (pathname === '/api/chat' && method === 'POST') {
    const student = getStudentRequest(req);
    const body = await readJsonBody(req);
    const message = String(body.message || '').trim().slice(0, 800);
    if (!message) {
      sendError(res, 400, 'Message cannot be empty.');
      return true;
    }

    if (isAdmin && !student) {
      const room = String(body.room || 'medical').toLowerCase().trim().slice(0, 32) || 'medical';
      const sender = String(body.sender_name || 'Admin').trim().slice(0, 40) || 'Admin';
      const msg = db.createChatMessage({ room, sender_name: sender, role: 'admin', message });
      sendJson(res, 201, { message: msg, room });
      return true;
    }

    if (!student) {
      sendError(res, 401, 'Please login with your mobile number & branch to send messages.');
      return true;
    }
    if (!student.hasActiveSubscription) {
      sendError(res, 403, `Active subscription for "${student.stream}" is required to send messages.`);
      return true;
    }

    db.touchStudentActivity(student.id);
    const msg = db.createChatMessage({
      room: student.stream,
      student_id: student.id,
      sender_name: student.name,
      role: isAdmin ? 'admin' : 'student',
      message
    });
    sendJson(res, 201, { message: msg, room: student.stream });
    return true;
  }

  const chatMatch = pathname.match(/^\/api\/chat\/(\d+)$/);
  if (chatMatch && method === 'DELETE') {
    if (!requireAdmin(req, res)) return true;
    const ok = db.deleteChatMessage(Number(chatMatch[1]));
    if (!ok) {
      sendError(res, 404, 'Message not found.');
      return true;
    }
    sendJson(res, 200, { deleted: true });
    return true;
  }

  // StudyVolet DPP (Daily Practice Problems) & Mock Tests
  if (pathname === '/api/dpp' && method === 'GET') {
    const stream = urlObj.searchParams.get('stream') || 'all';
    await sendCachedJson(res, `dpp:${stream}`, 180, () => ({
      questions: db.listDppQuestions({ stream })
    }));
    return true;
  }

  if (pathname === '/api/dpp' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    if (!body.question || !Array.isArray(body.options) || body.options.length < 2) {
      sendError(res, 400, 'Question and at least 2 options are required.');
      return true;
    }
    const created = db.createDppQuestion(body);
    await cache.invalidatePrefix('dpp:');
    sendJson(res, 201, { question: created });
    return true;
  }

  if (pathname === '/api/dpp/submit' && method === 'POST') {
    const body = await readJsonBody(req);
    const student = getStudentRequest(req);
    const result = db.submitDppAttempt({
      student_id: student ? student.id : null,
      stream: String(body.stream || (student ? student.stream : 'general')),
      answers: Array.isArray(body.answers) ? body.answers : [],
      duration_sec: Number(body.duration_sec) || 0
    });
    recordActivity(req, 'dpp_submit', {
      targetType: 'dpp',
      targetTitle: `${String(body.stream || (student ? student.stream : 'general'))} DPP`,
      details: `Score: ${result.correct_count ?? 0}/${result.total_questions ?? 0} (${result.score_pct ?? 0}%)`
    });
    sendJson(res, 200, result);
    return true;
  }

  if (pathname === '/api/dpp/stats' && method === 'GET') {
    const student = getStudentRequest(req);
    sendJson(res, 200, db.getDppStats(student ? student.id : null));
    return true;
  }

  if (pathname === '/api/student/gamification' && method === 'GET') {
    const student = getStudentRequest(req);
    sendJson(res, 200, db.getStudentGamification(student ? student.id : null));
    return true;
  }

  if (pathname === '/api/student/xp/ping' && method === 'POST') {
    const student = getStudentRequest(req);
    if (!student) {
      sendJson(res, 200, { ok: false, guest: true });
      return true;
    }
    const body = await readJsonBody(req);
    const kind = String(body.kind || 'study_minute').trim();
    const xpMap = {
      pdf_read: { delta: 15, mins: 1 },
      class_join: { delta: 30, mins: 2 },
      study_minute: { delta: 1, mins: 1 }
    };
    const rule = xpMap[kind] || xpMap.study_minute;
    db.awardStudentXp(student.id, rule.delta, kind, rule.mins);
    sendJson(res, 200, { ok: true, awarded: rule.delta, ...db.getStudentGamification(student.id) });
    return true;
  }

  // AI Teacher & Mentor
  if (pathname === '/api/ai/ask' && method === 'POST') {
    const body = await readJsonBody(req);
    const question = String(body.question || '').trim().slice(0, 2500);
    const section = String(body.section || 'general').trim().slice(0, 32);
    const mode = String(body.mode || 'auto').trim().slice(0, 24);
    const history = Array.isArray(body.history) ? body.history : [];
    const quizContext = body.quizContext && typeof body.quizContext === 'object' ? body.quizContext : null;
    if (!question) {
      sendError(res, 400, 'Please enter a question for AI Guru.');
      return true;
    }
    const student = getStudentRequest(req);
    recordActivity(req, 'ai_ask', {
      targetType: 'ai',
      targetTitle: `${section} (${mode})`,
      details: question.slice(0, 180)
    });
    if (history.length === 0 && !quizContext) {
      const qHash = crypto.createHash('sha256').update(question.toLowerCase()).digest('hex').slice(0, 24);
      const aiKey = `ai:${section}:${mode}:${qHash}`;
      const { value, hit } = await cache.wrap(aiKey, 600, () =>
        askAiTeacher(question, section, history, {
          mode,
          studentId: student ? student.id : null,
          quizContext
        })
      );
      sendJson(res, 200, value, { 'X-Cache': hit ? 'HIT' : 'MISS' });
      return true;
    }
    const result = await askAiTeacher(question, section, history, {
      mode,
      studentId: student ? student.id : null,
      quizContext
    });
    sendJson(res, 200, result, { 'X-Cache': 'BYPASS' });
    return true;
  }

  if (pathname === '/api/ai/suggestions' && method === 'GET') {
    const section = String(url.searchParams.get('section') || 'general').trim().slice(0, 32);
    const student = getStudentRequest(req);
    sendJson(res, 200, getProactiveSuggestions(section, student ? student.id : null));
    return true;
  }

  if (pathname === '/api/ai/status' && method === 'GET') {
    const st = getAiProviderStatus();
    sendJson(res, 200, {
      liveAiEnabled: st.liveAiEnabled,
      provider: st.provider,
      model: st.model,
      hasGemini: st.hasGemini,
      hasCustomLlm: st.hasCustomLlm
    });
    return true;
  }

  if (pathname === '/api/admin/sms-key' && method === 'GET') {
    if (!requirePermission(req, res, 'settings:manage')) return true;
    sendJson(res, 200, getSmsGatewayStatus());
    return true;
  }

  if (pathname === '/api/admin/sms-key' && method === 'POST') {
    if (!requirePermission(req, res, 'settings:manage')) return true;
    const body = await readJsonBody(req);
    const provider = String(body.provider || 'fast2sms').trim().toLowerCase();
    if (['fast2sms', 'twofactor', 'twilio', 'whatsapp_cloud', 'telegram', 'smsrelay', 'messenger', 'webhook'].includes(provider)) {
      db.setSetting('sms_provider', provider);
    }
    const apiKey = String(body.apiKey || '').trim();
    if (apiKey) {
      if (provider === 'twofactor') {
        db.setSetting('twofactor_api_key', apiKey);
      } else if (provider === 'twilio') {
        db.setSetting('twilio_api_key', apiKey);
      } else if (provider === 'whatsapp_cloud') {
        db.setSetting('whatsapp_cloud_key', apiKey);
      } else if (provider === 'telegram') {
        db.setSetting('telegram_otp_key', apiKey);
      } else if (provider === 'smsrelay' || provider === 'webhook' || provider === 'messenger') {
        db.setSetting('sms_relay_api_key', apiKey);
      } else {
        db.setSetting('fast2sms_api_key', apiKey);
      }
    }
    if (body.webhookUrl !== undefined) {
      const wh = String(body.webhookUrl || '').trim();
      if (wh && !/^https?:\/\//i.test(wh)) {
        sendError(res, 400, 'Webhook URL must start with http:// or https://');
        return true;
      }
      db.setSetting('sms_webhook_url', wh);
    }
    supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
    sendJson(res, 200, { saved: true, ...getSmsGatewayStatus() });
    return true;
  }

  if (pathname === '/api/admin/firebase-config' && method === 'GET') {
    if (!requirePermission(req, res, 'settings:manage')) return true;
    sendJson(res, 200, getFirebaseConfig());
    return true;
  }

  if (pathname === '/api/admin/firebase-config' && method === 'POST') {
    if (!requirePermission(req, res, 'settings:manage')) return true;
    const body = await readJsonBody(req);
    if (body.apiKey !== undefined) db.setSetting('firebase_api_key', String(body.apiKey || '').trim());
    if (body.authDomain !== undefined) db.setSetting('firebase_auth_domain', String(body.authDomain || '').trim());
    if (body.projectId !== undefined) db.setSetting('firebase_project_id', String(body.projectId || '').trim());
    if (body.appId !== undefined) db.setSetting('firebase_app_id', String(body.appId || '').trim());
    supabaseSync.scheduleDbSync(db.checkpointWal, 1000);
    sendJson(res, 200, { saved: true, ...getFirebaseConfig() });
    return true;
  }

  if (pathname === '/api/admin/ai-key' && method === 'GET') {
    if (!requirePermission(req, res, 'ai_key:manage')) return true;
    sendJson(res, 200, getAiProviderStatus());
    return true;
  }

  if (pathname === '/api/admin/ai-key' && method === 'POST') {
    if (!requirePermission(req, res, 'ai_key:manage')) return true;
    const body = await readJsonBody(req);
    if (body.gemini_api_key !== undefined) {
      db.setSetting('gemini_api_key', String(body.gemini_api_key || '').trim());
    }
    if (body.gemini_model !== undefined) {
      db.setSetting('gemini_model', String(body.gemini_model || '').trim() || 'gemini-2.5-flash');
    }
    if (body.ai_base_url !== undefined) {
      const base = String(body.ai_base_url || '').trim().replace(/\/+$/, '');
      if (base && !/^https?:\/\//i.test(base)) {
        sendError(res, 400, 'Custom AI Base URL must start with http:// or https://');
        return true;
      }
      db.setSetting('ai_base_url', base);
    }
    if (body.ai_api_key !== undefined) {
      db.setSetting('ai_api_key', String(body.ai_api_key || '').trim());
    }
    if (body.ai_model !== undefined) {
      db.setSetting('ai_model', String(body.ai_model || '').trim());
    }
    sendJson(res, 200, { saved: true, ...getAiProviderStatus() });
    return true;
  }

  // Feedback
  if (pathname === '/api/feedback' && method === 'GET') {
    sendJson(res, 200, db.listFeedback());
    return true;
  }

  if (pathname === '/api/feedback' && method === 'POST') {
    const body = await readJsonBody(req);
    const studentName = String(body.student_name || '').trim().slice(0, 50);
    const message = String(body.message || '').trim().slice(0, 1000);
    if (!studentName) {
      sendError(res, 400, 'Your name is required.');
      return true;
    }
    if (!message) {
      sendError(res, 400, 'Feedback message is required.');
      return true;
    }
    const item = db.createFeedback({
      student_name: studentName,
      section: String(body.section || 'general').trim().slice(0, 32),
      rating: Number(body.rating || 5),
      category: String(body.category || 'General').trim().slice(0, 40),
      message
    });
    sendJson(res, 201, { item });
    return true;
  }

  const fbMatch = pathname.match(/^\/api\/feedback\/(\d+)$/);
  if (fbMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(fbMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const item = db.replyFeedback(id, String(body.admin_reply || '').trim().slice(0, 800));
      if (!item) {
        sendError(res, 404, 'Feedback not found.');
        return true;
      }
      sendJson(res, 200, { item });
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteFeedback(id);
      if (!ok) {
        sendError(res, 404, 'Feedback not found.');
        return true;
      }
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Student Support Tickets
  if (pathname === '/api/support' && method === 'GET') {
    const code = urlObj.searchParams.get('code') || '';
    if (isAdmin) {
      sendJson(res, 200, { tickets: db.listSupportTickets(code ? { code } : {}), isAdmin: true });
      return true;
    }
    if (code.trim()) {
      sendJson(res, 200, { tickets: db.listSupportTickets({ code }), isAdmin: false });
      return true;
    }
    sendJson(res, 200, { tickets: [], isAdmin: false });
    return true;
  }

  if (pathname === '/api/support' && method === 'POST') {
    const body = await readJsonBody(req);
    const studentName = String(body.student_name || '').trim().slice(0, 50);
    const subject = String(body.subject || '').trim().slice(0, 140);
    const message = String(body.message || '').trim().slice(0, 1500);
    if (!studentName || !subject || !message) {
      sendError(res, 400, 'Name, subject, and description are required.');
      return true;
    }
    const ticket = db.createSupportTicket({
      student_name: studentName,
      contact: String(body.contact || '').trim().slice(0, 100),
      category: String(body.category || 'Study Doubt').trim().slice(0, 50),
      subject,
      message
    });
    sendJson(res, 201, { ticket });
    return true;
  }

  const supportMatch = pathname.match(/^\/api\/support\/(\d+)$/);
  if (supportMatch) {
    if (!requireAdmin(req, res)) return true;
    const id = Number(supportMatch[1]);
    if (method === 'PATCH') {
      const body = await readJsonBody(req);
      const ticket = db.updateSupportTicket(id, {
        status: body.status,
        admin_reply: body.admin_reply !== undefined ? String(body.admin_reply).trim().slice(0, 1200) : undefined
      });
      if (!ticket) {
        sendError(res, 404, 'Support ticket not found.');
        return true;
      }
      sendJson(res, 200, { ticket });
      return true;
    }
    if (method === 'DELETE') {
      const ok = db.deleteSupportTicket(id);
      if (!ok) {
        sendError(res, 404, 'Support ticket not found.');
        return true;
      }
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  // Materials
  if (pathname === '/api/materials' && method === 'GET') {
    if (!hasBranchAccess) {
      sendJson(res, 200, {
        materials: [],
        stats: { total: 0, notes: 0, files: 0, links: 0, to_read: 0, reading: 0, revised: 0, pinned: 0, subject_count: 0, teacher_count: 0, live_now_count: 0, video_count: 0 },
        locked: true
      });
      return true;
    }
    const filters = {
      publicOnly: !isAdmin,
      stream: lockedStream,
      subject_id: urlObj.searchParams.get('subject_id') || undefined,
      teacher_id: urlObj.searchParams.get('teacher_id') || undefined,
      type: urlObj.searchParams.get('type') || undefined,
      status: isAdmin ? (urlObj.searchParams.get('status') || undefined) : undefined,
      pinned: urlObj.searchParams.get('pinned') || undefined,
      q: urlObj.searchParams.get('q') || undefined,
      sort: urlObj.searchParams.get('sort') || undefined
    };
    if (filters.q && filters.q.trim()) {
      recordActivity(req, 'search_materials', {
        targetType: 'search',
        targetTitle: filters.q.trim().slice(0, 120),
        details: `Stream: ${lockedStream || 'all'}`
      });
    }
    const cacheKey = [
      'materials',
      isAdmin ? 'admin' : 'pub',
      lockedStream || 'all',
      filters.subject_id || '',
      filters.teacher_id || '',
      filters.type || '',
      filters.status || '',
      filters.pinned || '',
      encodeURIComponent(filters.q || ''),
      filters.sort || ''
    ].join(':');
    await sendCachedJson(res, cacheKey, 60, () => ({
      materials: db.listMaterials(filters),
      stats: db.getStats({ publicOnly: !isAdmin, stream: lockedStream })
    }));
    return true;
  }

  if (pathname === '/api/upload/raw' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    await handleRawUpload(req, res);
    return true;
  }

  if (pathname === '/api/upload/chunk' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    await handleChunkedUpload(req, res);
    return true;
  }

  if (pathname === '/api/materials/upload' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    await handleUpload(req, res);
    return true;
  }

  if (pathname === '/api/materials' && method === 'POST') {
    if (!requireAdmin(req, res)) return true;
    const body = await readJsonBody(req);
    const type = body.type;
    if (!['note', 'link'].includes(type)) {
      sendError(res, 400, 'Material type must be note or link (use /upload for files).');
      return true;
    }
    const title = String(body.title || '').trim();
    if (!title) {
      sendError(res, 400, 'Title is required.');
      return true;
    }
    const url = String(body.url || '').trim();
    if (type === 'link' && !isValidHttpUrl(url)) {
      sendError(res, 400, 'Please enter a valid http:// or https:// URL.');
      return true;
    }
    const status = ['to_read', 'reading', 'revised'].includes(body.status) ? body.status : 'to_read';
    const material = db.createMaterial({
      subject_id: body.subject_id || null,
      teacher_id: body.teacher_id || null,
      type,
      title,
      content: String(body.content || ''),
      url: type === 'link' ? url : '',
      tags: String(body.tags || ''),
      status,
      pinned: Boolean(body.pinned),
      is_public: body.is_public !== false
    });
    await cache.invalidatePrefix('materials:', 'sitemap:');
    sendJson(res, 201, { material });
    return true;
  }

  const viewMatch = pathname.match(/^\/api\/materials\/(\d+)\/view$/);
  if (viewMatch && method === 'POST') {
    if (!hasBranchAccess) {
      sendError(res, 403, 'Active branch subscription required.');
      return true;
    }
    const id = Number(viewMatch[1]);
    const mat = db.getMaterialById(id);
    if (!mat || (!isAdmin && !mat.is_public)) {
      sendError(res, 404, 'Material not found.');
      return true;
    }
    const updated = db.updateMaterial(id, { mark_read: true });
    recordActivity(req, 'view_material', {
      targetType: 'material',
      targetId: String(id),
      targetTitle: mat.title || `Material #${id}`,
      details: `Type: ${mat.type || 'note'}`
    });
    await cache.invalidatePrefix('materials:', `material:${id}:`);
    sendJson(res, 200, { material: updated });
    return true;
  }

  const materialMatch = pathname.match(/^\/api\/materials\/(\d+)$/);
  if (materialMatch) {
    const id = Number(materialMatch[1]);
    if (method === 'GET') {
      if (!hasBranchAccess) {
        sendError(res, 403, 'Active branch subscription required.');
        return true;
      }
      const cacheKey = `material:${id}:${isAdmin ? 'admin' : 'pub'}`;
      const cached = await cache.getJson(cacheKey);
      if (cached) {
        sendJson(res, 200, { material: cached }, { 'X-Cache': 'HIT' });
        return true;
      }
      const material = db.getMaterialById(id);
      if (!material || (!isAdmin && !material.is_public)) {
        sendError(res, 404, 'Material not found.');
        return true;
      }
      await cache.setJson(cacheKey, material, 120);
      sendJson(res, 200, { material }, { 'X-Cache': 'MISS' });
      return true;
    }
    if (method === 'PATCH') {
      if (!requireAdmin(req, res)) return true;
      const body = await readJsonBody(req);
      if (body.url !== undefined && body.url !== '' && !isValidHttpUrl(String(body.url).trim())) {
        sendError(res, 400, 'Please enter a valid http:// or https:// URL.');
        return true;
      }
      if (body.status !== undefined && !['to_read', 'reading', 'revised'].includes(body.status)) {
        sendError(res, 400, 'Invalid status.');
        return true;
      }
      if (body.title !== undefined && !String(body.title).trim()) {
        sendError(res, 400, 'Title cannot be empty.');
        return true;
      }
      const updated = db.updateMaterial(id, {
        ...body,
        title: body.title !== undefined ? String(body.title).trim() : undefined,
        url: body.url !== undefined ? String(body.url).trim() : undefined
      });
      if (!updated) {
        sendError(res, 404, 'Material not found.');
        return true;
      }
      await cache.invalidatePrefix('materials:', `material:${id}:`, 'sitemap:');
      sendJson(res, 200, { material: updated });
      return true;
    }
    if (method === 'DELETE') {
      if (!requireAdmin(req, res)) return true;
      const removed = db.deleteMaterial(id);
      if (!removed) {
        sendError(res, 404, 'Material not found.');
        return true;
      }
      removeUploadedFile(removed.file_path);
      await cache.invalidatePrefix('materials:', `material:${id}:`, 'sitemap:');
      sendJson(res, 200, { deleted: true });
      return true;
    }
  }

  if (pathname === '/api/export' && method === 'GET') {
    if (!requirePermission(req, res, 'backup:manage')) return true;
    const payload = JSON.stringify({
      exported_at: new Date().toISOString(),
      settings: db.getSiteSettings(),
      subjects: db.listSubjects(),
      teachers: db.listTeachers(),
      live_sessions: db.listLiveSessions(),
      video_courses: db.listVideos({}),
      materials: db.listMaterials({})
    }, null, 2);
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="studyvolet-backup-${new Date().toISOString().slice(0, 10)}.json"`,
      'Content-Length': Buffer.byteLength(payload)
    });
    res.end(payload);
    return true;
  }

  return false;
}

const server = http.createServer(async (req, res) => {
  const startNs = process.hrtime.bigint();
  const trace = extractTraceContext(req);
  res.setHeader('X-Request-Id', trace.traceId);
  if (/^[a-f0-9]{32}$/.test(trace.traceId)) {
    res.setHeader('traceparent', `00-${trace.traceId}-${trace.spanId}-01`);
  }

  let reqPathname = '/';
  res.on('finish', () => {
    const durationMs = Number((Number(process.hrtime.bigint() - startNs) / 1e6).toFixed(2));
    const statusCode = res.statusCode || 200;
    latencyMonitor.record(req.method || 'GET', reqPathname, statusCode, durationMs);
    recordTrace({
      traceId: trace.traceId,
      spanId: trace.spanId,
      parentSpanId: trace.parentSpanId,
      method: req.method || 'GET',
      path: reqPathname,
      statusCode,
      durationMs,
      cacheStatus: res.getHeader('X-Cache') || null,
      ip: getClientIp(req),
      timestamp: new Date().toISOString()
    });
    if (statusCode >= 500) {
      console.error(`[trace:${trace.traceId}] ${req.method} ${reqPathname} -> ${statusCode} (${durationMs}ms)`);
    }
  });

  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    reqPathname = urlObj.pathname;

    if (urlObj.pathname === '/health' || urlObj.pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        service: 'study-volet',
        uptime: Math.round(process.uptime()),
        latency: latencyMonitor.getSummary(),
        redis: cache.getStatus(),
        storage: supabaseSync.getStatus()
      });
      return;
    }

    if (urlObj.pathname.startsWith('/api/')) {
      const handled = await handleApi(req, res, urlObj);
      if (!handled) {
        sendError(res, 404, 'API endpoint not found.');
      } else if (['POST', 'PATCH', 'DELETE'].includes(req.method) && (res.statusCode || 200) < 400) {
        supabaseSync.scheduleDbSync(db.checkpointWal, 2500);
      }
      return;
    }

    if (urlObj.pathname === '/robots.txt') {
      const baseUrl = getBaseUrl(req);
      const robots = `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`;
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(robots);
      return;
    }

    if (urlObj.pathname === '/sitemap.xml') {
      const baseUrl = getBaseUrl(req);
      const sitemapKey = `sitemap:${baseUrl}`;
      let xml = await cache.getText(sitemapKey);
      let cacheStatus = 'HIT';
      if (!xml) {
        cacheStatus = 'MISS';
        const items = db.listPublicForSitemap();
        const urls = [
          `  <url><loc>${baseUrl}/</loc><changefreq>daily</changefreq><priority>1.0</priority></url>`,
          ...items.map((item) => {
            const lastmod = String(item.updated_at || '').slice(0, 10);
            return `  <url><loc>${baseUrl}/?material=${item.id}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<priority>0.8</priority></url>`;
          })
        ];
        xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
        await cache.setText(sitemapKey, xml, 300);
      }
      res.writeHead(200, { 'Content-Type': 'application/xml; charset=utf-8', 'X-Cache': cacheStatus });
      res.end(xml);
      return;
    }

    if (urlObj.pathname.startsWith('/uploads/')) {
      const rel = decodeURIComponent(urlObj.pathname.slice('/uploads/'.length));
      const target = path.resolve(UPLOADS_DIR, rel);
      if (!target.startsWith(UPLOADS_DIR + path.sep)) {
        sendError(res, 403, 'Forbidden');
        return;
      }
      const authCtx = getAuthContext(req);
      const isAdmin = authCtx.isStaff;
      const studentSess = authCtx.student;
      if (rel.startsWith('live-recordings/') && !isAdmin && !(studentSess && studentSess.hasActiveSubscription)) {
        sendError(res, 403, 'Active subscription required to access recorded live classes.');
        return;
      }
      const mat = db.getMaterialByFilePath(rel);
      if (mat && !mat.is_public && !isAdmin) {
        sendError(res, 403, 'Private file. Admin login required.');
        return;
      }
      const wantsDownload = Boolean(urlObj.searchParams.get('download'));
      if (wantsDownload && !isAdmin && !db.getSiteSettings().allow_downloads) {
        sendError(res, 403, 'Downloads are disabled by the site admin.');
        return;
      }
      const downloadName = wantsDownload ? (urlObj.searchParams.get('name') || path.basename(target)) : null;
      if (!fs.existsSync(target)) {
        await supabaseSync.restoreFileIfMissing(rel, target);
      }
      recordActivity(req, wantsDownload ? 'download_file' : 'view_file', {
        targetType: 'file',
        targetId: mat ? String(mat.id) : '',
        targetTitle: (mat && mat.title) || path.basename(target),
        details: rel
      });
      serveFile(res, target, { downloadName, req });
      return;
    }

    let relPath = decodeURIComponent(urlObj.pathname);
    if (relPath === '/') relPath = '/index.html';
    if (relPath === '/owner' || relPath === '/owner/' || relPath === '/developer' || relPath === '/developer/') {
      relPath = '/owner.html';
    }
    if (relPath === '/StudyVault.apk') relPath = '/StudyVolet.apk';
    const target = path.resolve(PUBLIC_DIR, '.' + relPath);
    if (!target.startsWith(PUBLIC_DIR + path.sep) && target !== path.join(PUBLIC_DIR, 'index.html')) {
      sendError(res, 403, 'Forbidden');
      return;
    }

    fs.stat(target, (err, stat) => {
      if (!err && stat.isFile()) {
        serveFile(res, target);
      } else {
        serveFile(res, path.join(PUBLIC_DIR, 'index.html'));
      }
    });
  } catch (err) {
    const status = err.status || 500;
    sendError(res, status, err.message || 'Internal server error');
  }
});

function escapeHtmlTg(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function telegramApi(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload || {})
  });
  return res.json();
}

async function notifyTelegramBotEvent(htmlText) {
  const cfg = db.getBotSettings({ includeSecret: true });
  if (!cfg.telegram_bot_token || !cfg.telegram_admin_chat_id) return;
  await telegramApi(cfg.telegram_bot_token, 'sendMessage', {
    chat_id: cfg.telegram_admin_chat_id,
    text: htmlText,
    parse_mode: 'HTML',
    disable_notification: true
  });
}

async function notifyTelegramLoginConfirmation(conf) {
  const cfg = db.getBotSettings({ includeSecret: true });
  if (!cfg.telegram_bot_token || !cfg.telegram_admin_chat_id || !conf) return;
  await telegramApi(cfg.telegram_bot_token, 'sendMessage', {
    chat_id: cfg.telegram_admin_chat_id,
    text:
      `🔐 <b>New Student Login Confirmation</b>\n` +
      `👤 Name: ${escapeHtmlTg(conf.name)}\n` +
      `📱 Mobile: <code>${escapeHtmlTg(conf.mobile)}</code>\n` +
      `🎓 Branch: ${escapeHtmlTg(conf.stream)}\n` +
      `🆔 Request #${conf.id}`,
    parse_mode: 'HTML',
    reply_markup: {
      inline_keyboard: [[
        { text: '✅ Confirm Login', callback_data: `bot_confirm:${conf.id}` },
        { text: '❌ Reject', callback_data: `bot_reject:${conf.id}` }
      ]]
    }
  });
}

let tgPollOffset = 0;
let tgPollingActive = false;

async function pollTelegramBotOnce() {
  if (tgPollingActive) return;
  const cfg = db.getBotSettings({ includeSecret: true });
  if (!cfg.bot_enabled || !cfg.telegram_bot_token || !cfg.telegram_admin_chat_id) return;

  tgPollingActive = true;
  try {
    const data = await telegramApi(cfg.telegram_bot_token, 'getUpdates', {
      offset: tgPollOffset,
      timeout: 2,
      allowed_updates: ['message', 'callback_query']
    });
    if (!data || !data.ok || !Array.isArray(data.result)) return;

    for (const upd of data.result) {
      tgPollOffset = Math.max(tgPollOffset, upd.update_id + 1);

      if (upd.callback_query) {
        const cq = upd.callback_query;
        const fromChat = String(cq.message && cq.message.chat && cq.message.chat.id || '');
        if (fromChat !== String(cfg.telegram_admin_chat_id)) continue;

        const cqData = String(cq.data || '');
        const match = cqData.match(/^bot_(confirm|reject):(\d+)$/);
        if (match) {
          const [, action, reqId] = match;
          try {
            if (action === 'confirm') {
              const res = db.confirmBotLoginRequest(reqId, 'telegram_bot');
              const mobDisplay = (res.confirmation && res.confirmation.mobile) || res.student.mobile_masked;
              await telegramApi(cfg.telegram_bot_token, 'answerCallbackQuery', {
                callback_query_id: cq.id,
                text: `✅ Confirmed ${mobDisplay}`
              });
              await telegramApi(cfg.telegram_bot_token, 'editMessageText', {
                chat_id: fromChat,
                message_id: cq.message.message_id,
                text: `✅ <b>Confirmed via Telegram Bot</b>\n👤 ${escapeHtmlTg(res.student.name)}\n📱 ${escapeHtmlTg(mobDisplay)} (${escapeHtmlTg(res.student.stream)})`,
                parse_mode: 'HTML'
              });
            } else {
              const conf = db.rejectBotLoginRequest(reqId, 'telegram_bot');
              await telegramApi(cfg.telegram_bot_token, 'answerCallbackQuery', {
                callback_query_id: cq.id,
                text: `❌ Rejected ${conf.mobile}`
              });
              await telegramApi(cfg.telegram_bot_token, 'editMessageText', {
                chat_id: fromChat,
                message_id: cq.message.message_id,
                text: `❌ <b>Rejected via Telegram Bot</b>\n📱 ${escapeHtmlTg(conf.mobile)} (${escapeHtmlTg(conf.stream)})`,
                parse_mode: 'HTML'
              });
            }
          } catch (err) {
            await telegramApi(cfg.telegram_bot_token, 'answerCallbackQuery', {
              callback_query_id: cq.id,
              text: err.message || 'Action failed'
            });
          }
        }
      } else if (upd.message && upd.message.text) {
        const msg = upd.message;
        const fromChat = String(msg.chat && msg.chat.id || '');
        if (fromChat !== String(cfg.telegram_admin_chat_id)) continue;

        const text = String(msg.text || '').trim();
        if (text === '/start' || text === '/help') {
          await telegramApi(cfg.telegram_bot_token, 'sendMessage', {
            chat_id: fromChat,
            text:
              '🤖 StudyVolet Login Confirmation Bot\n' +
              'Commands:\n' +
              '/pending - Show pending confirmations\n' +
              '/confirm <mobile> - Confirm latest request for mobile\n' +
              '/mode auto - Auto-confirm all logins\n' +
              '/mode approval - Require 1-tap Telegram/Admin confirmation'
          });
        } else if (text === '/pending') {
          const pending = db.listBotConfirmationsAdmin(20).filter((r) => r.status === 'pending');
          const reply = pending.length === 0
            ? '✅ No pending login confirmations.'
            : pending.map((p) => `#${p.id} • ${p.name} • ${p.mobile} (${p.stream})`).join('\n');
          await telegramApi(cfg.telegram_bot_token, 'sendMessage', { chat_id: fromChat, text: reply });
        } else if (text.startsWith('/confirm ')) {
          const mob = text.slice(9).trim();
          const res = db.confirmPendingByMobile(mob, 'telegram_bot');
          await telegramApi(cfg.telegram_bot_token, 'sendMessage', {
            chat_id: fromChat,
            text: res ? `✅ Confirmed ${res.student.name} (${(res.confirmation && res.confirmation.mobile) || res.student.mobile_masked})` : `No pending request found for ${mob}`
          });
        } else if (text === '/mode auto' || text === '/mode approval') {
          const nextMode = text.endsWith('auto') ? 'auto' : 'approval';
          db.updateBotSettings({ bot_mode: nextMode });
          await telegramApi(cfg.telegram_bot_token, 'sendMessage', {
            chat_id: fromChat,
            text: `🤖 Bot mode set to: ${nextMode}`
          });
        }
      }
    }
  } catch {
    // Ignore transient Telegram network errors
  } finally {
    tgPollingActive = false;
  }
}

server.listen(PORT, HOST, () => {
  console.log(`StudyVolet server running on port ${PORT}`);
  const restored = db.restoreAllOldUsersAccess();
  if (restored.restoredStudents > 0 || restored.activatedSubscriptions > 0) {
    console.log(`Restored ${restored.restoredStudents} old users and ${restored.activatedSubscriptions} section subscriptions.`);
  }
  db.startBackupScheduler();
  supabaseSync.startScheduler(db.checkpointWal);
  setInterval(pollTelegramBotOnce, 3000);
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, async () => {
    setTimeout(() => process.exit(0), 6000).unref();
    try {
      await supabaseSync.syncDbNow(db.checkpointWal);
    } catch {}
    cache.close();
    server.close(() => process.exit(0));
  });
}
