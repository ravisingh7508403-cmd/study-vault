'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PROJECT_DIR = path.resolve(__dirname, '..');
const TEST_PORT = 3191;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

let tmpRoot;
let serverProc;
let adminCookie;

async function waitForServer(proc, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (proc.exitCode !== null) {
      throw new Error(`Server exited early with code ${proc.exitCode}`);
    }
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // Retry until ready
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error('Server did not become healthy in time');
}

test.before(async () => {
  tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-int-'));
  const dataDir = path.join(tmpRoot, 'data');
  const uploadsDir = path.join(tmpRoot, 'uploads');
  const backupsDir = path.join(tmpRoot, 'backups');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(uploadsDir, { recursive: true });
  fs.mkdirSync(backupsDir, { recursive: true });

  serverProc = spawn(process.execPath, ['server.js'], {
    cwd: PROJECT_DIR,
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      HOST: '127.0.0.1',
      DATA_DIR: dataDir,
      UPLOADS_DIR: uploadsDir,
      BACKUPS_DIR: backupsDir,
      ADMIN_PASSWORD: 'test-admin-password',
      REDIS_PREFIX: `svtest:${Date.now()}:`
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  await waitForServer(serverProc);

  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-Proto': 'https' },
    body: JSON.stringify({ password: 'test-admin-password' })
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Strict/i);
  assert.match(setCookie, /Secure/i);
  adminCookie = setCookie.split(';')[0];
});

test.after(async () => {
  if (serverProc && serverProc.exitCode === null) {
    serverProc.kill('SIGTERM');
    await new Promise((resolve) => serverProc.once('exit', resolve));
  }
  if (tmpRoot) {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('health endpoint exposes P95 latency, redis status, and trace headers', async () => {
  const incomingTp = '00-11111111111111111111111111111111-2222222222222222-01';
  const res = await fetch(`${BASE_URL}/api/health`, {
    headers: { traceparent: incomingTp }
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-request-id'), '11111111111111111111111111111111');
  assert.match(res.headers.get('traceparent') || '', /^00-11111111111111111111111111111111-[a-f0-9]{16}-01$/);

  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(typeof body.latency.p95Ms, 'number');
  assert.equal(typeof body.redis.enabled, 'boolean');

  const tracesRes = await fetch(`${BASE_URL}/api/admin/traces?traceId=1111111111111111`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(tracesRes.status, 200);
  const tracesBody = await tracesRes.json();
  assert.ok(tracesBody.count >= 1);
  assert.equal(tracesBody.traces[0].parentSpanId, '2222222222222222');
});

test('settings and DPP endpoints respond and invalidate cache on update', async () => {
  const s1 = await fetch(`${BASE_URL}/api/settings`);
  const s2 = await fetch(`${BASE_URL}/api/settings`);
  assert.equal(s1.status, 200);
  assert.equal(s2.status, 200);

  const health = await fetch(`${BASE_URL}/api/health`).then((r) => r.json());
  if (health.redis.connected) {
    assert.equal(s2.headers.get('x-cache'), 'HIT');
  }

  const patchRes = await fetch(`${BASE_URL}/api/admin/settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ site_tagline: 'Integration Test Tagline' })
  });
  assert.equal(patchRes.status, 200);

  const s3 = await fetch(`${BASE_URL}/api/settings`);
  assert.equal(s3.headers.get('x-cache'), 'MISS');
  const s3Body = await s3.json();
  assert.equal(s3Body.settings.site_tagline, 'Integration Test Tagline');
});

test('RBAC enforces moderator permissions and hides superadmin secrets', async () => {
  const guestAuth = await fetch(`${BASE_URL}/api/auth`).then((r) => r.json());
  assert.equal(guestAuth.role, 'guest');
  assert.equal(guestAuth.isAdmin, false);

  const unauthRoles = await fetch(`${BASE_URL}/api/admin/roles`);
  assert.equal(unauthRoles.status, 401);

  const createMod = await fetch(`${BASE_URL}/api/admin/roles/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ username: 'int_mod', role: 'moderator', password: 'modpassword123' })
  });
  assert.equal(createMod.status, 201);
  const { account } = await createMod.json();

  const modLogin = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'int_mod', password: 'modpassword123' })
  });
  assert.equal(modLogin.status, 200);
  const modCookie = modLogin.headers.get('set-cookie').split(';')[0];

  const modOverview = await fetch(`${BASE_URL}/api/admin/overview`, {
    headers: { Cookie: modCookie }
  }).then((r) => r.json());
  assert.equal(modOverview.role, 'moderator');
  assert.equal(modOverview.recoveryKey, '');

  const forbiddenRoles = await fetch(`${BASE_URL}/api/admin/roles`, {
    headers: { Cookie: modCookie }
  });
  assert.equal(forbiddenRoles.status, 403);

  const subRes = await fetch(`${BASE_URL}/api/subjects`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: modCookie },
    body: JSON.stringify({ name: 'Integration Test Subject' })
  });
  assert.equal(subRes.status, 201);
  const { subject } = await subRes.json();

  const delSub = await fetch(`${BASE_URL}/api/subjects/${subject.id}`, {
    method: 'DELETE',
    headers: { Cookie: modCookie }
  });
  assert.equal(delSub.status, 200);

  const delMod = await fetch(`${BASE_URL}/api/admin/roles/users/${account.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
  assert.equal(delMod.status, 200);
});

test('SQLi/LIKE payloads are safe and API keys remain masked on server', async () => {
  const sqliRes = await fetch(
    `${BASE_URL}/api/materials?q=${encodeURIComponent("' OR 1=1 -- %_")}`,
    { headers: { Cookie: adminCookie } }
  );
  assert.equal(sqliRes.status, 200);
  const sqliBody = await sqliRes.json();
  assert.ok(Array.isArray(sqliBody.materials));

  const botRes = await fetch(`${BASE_URL}/api/admin/bot`, {
    headers: { Cookie: adminCookie }
  }).then((r) => r.json());
  assert.equal('telegram_bot_token' in botRes.botSettings, false);

  const aiKeyRes = await fetch(`${BASE_URL}/api/admin/ai-key`, {
    headers: { Cookie: adminCookie }
  }).then((r) => r.json());
  assert.equal('geminiKey' in aiKeyRes, false);
  assert.equal('customApiKey' in aiKeyRes, false);

  const storageRes = await fetch(`${BASE_URL}/api/admin/storage`, {
    headers: { Cookie: adminCookie }
  }).then((r) => r.json());
  assert.equal(typeof storageRes.storage.configured, 'boolean');
  assert.equal('key' in storageRes.storage, false);
});

test('metrics, automatic backups, and rate limiting work end-to-end', async () => {
  const metrics = await fetch(`${BASE_URL}/api/admin/metrics`, {
    headers: { Cookie: adminCookie }
  }).then((r) => r.json());
  assert.ok(metrics.latency.byRoute.length >= 1);

  const runBackup = await fetch(`${BASE_URL}/api/admin/backups/run`, {
    method: 'POST',
    headers: { Cookie: adminCookie }
  });
  assert.equal(runBackup.status, 201);
  const backupData = await runBackup.json();
  assert.match(backupData.backup.filename, /^studyvault-.*-manual\.db$/);

  let got429 = false;
  for (let i = 0; i < 22; i++) {
    const aiRes = await fetch(`${BASE_URL}/api/ai/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: '' })
    });
    if (aiRes.status === 429) {
      got429 = true;
      assert.ok(Number(aiRes.headers.get('retry-after')) > 0);
      break;
    }
  }
  assert.equal(got429, true);
});

test('Idempotency-Key replays mutation response without duplicating records', async () => {
  const idemKey = 'idem-subject-create-001';
  const r1 = await fetch(`${BASE_URL}/api/subjects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'Idempotency-Key': idemKey
    },
    body: JSON.stringify({ name: 'Idempotent Physics' })
  });
  assert.equal(r1.status, 201);
  assert.equal(r1.headers.get('idempotency-key'), idemKey);
  assert.equal(r1.headers.get('x-idempotency-replayed'), null);
  const b1 = await r1.json();

  const r2 = await fetch(`${BASE_URL}/api/subjects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'Idempotency-Key': idemKey
    },
    body: JSON.stringify({ name: 'Idempotent Physics' })
  });
  assert.equal(r2.status, 201);
  assert.equal(r2.headers.get('x-idempotency-replayed'), 'true');
  const b2 = await r2.json();
  assert.equal(b2.subject.id, b1.subject.id);

  await fetch(`${BASE_URL}/api/subjects/${b1.subject.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie }
  });
});
