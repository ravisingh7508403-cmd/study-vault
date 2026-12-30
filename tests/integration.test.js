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

test('Owner login page, owner-only auth, and user activity monitoring work end-to-end', async () => {
  // 1. /owner serves the dedicated developer/owner login page
  const pageRes = await fetch(`${BASE_URL}/owner`);
  assert.equal(pageRes.status, 200);
  const pageHtml = await pageRes.text();
  assert.match(pageHtml, /Owner Console Login/);

  // 2. Unauthenticated request to /api/owner/activity is rejected with 401
  const unauthRes = await fetch(`${BASE_URL}/api/owner/activity`);
  assert.equal(unauthRes.status, 401);

  // 3. Regular admin/staff cookie without sv_owner cookie is rejected with 403
  const staffOnlyRes = await fetch(`${BASE_URL}/api/owner/activity`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(staffOnlyRes.status, 403);

  // 4. Wrong owner password fails with 401
  const badLogin = await fetch(`${BASE_URL}/api/owner/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'wrong-owner-password' })
  });
  assert.equal(badLogin.status, 401);

  // 5. Valid owner password succeeds and sets sv_owner HttpOnly Strict cookie
  const ownerLogin = await fetch(`${BASE_URL}/api/owner/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: 'test-admin-password' })
  });
  assert.equal(ownerLogin.status, 200);
  const ownerSetCookie = ownerLogin.headers.get('set-cookie') || '';
  assert.match(ownerSetCookie, /sv_owner=/);
  assert.match(ownerSetCookie, /HttpOnly/i);
  assert.match(ownerSetCookie, /SameSite=Strict/i);
  const ownerCookie = ownerSetCookie.split(';')[0];

  // 6. Trigger a tracked user activity (student login + activity track)
  const stuRes = await fetch(`${BASE_URL}/api/student/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mobile: '9876543210',
      stream: 'neet',
      name: 'Activity Test Student',
      pin: '1234'
    })
  });
  assert.equal(stuRes.status, 200);

  await fetch(`${BASE_URL}/api/activity/track`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'page_visit',
      targetType: 'tab',
      targetTitle: 'DPP Practice',
      details: 'Opened NEET DPP'
    })
  });

  // 7. Owner can view summary and filtered activity logs
  const actRes = await fetch(`${BASE_URL}/api/owner/activity?search=Activity+Test+Student`, {
    headers: { Cookie: ownerCookie }
  });
  assert.equal(actRes.status, 200);
  const actData = await actRes.json();
  assert.ok(actData.summary.totalEvents >= 3);
  assert.ok(actData.logs.items.some((item) => item.actor_name === 'Activity Test Student'));

  // 8. Owner logout clears session
  const logoutRes = await fetch(`${BASE_URL}/api/owner/logout`, {
    method: 'POST',
    headers: { Cookie: ownerCookie }
  });
  assert.equal(logoutRes.status, 200);
  const logoutBody = await logoutRes.json();
  assert.equal(logoutBody.authenticated, false);

  // 9. Entering owner mobile 8858336040 with wrong PIN fails with 401
  const badOwnerMobile = await fetch(`${BASE_URL}/api/student/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '8858336040', stream: 'neet', pin: '0000' })
  });
  assert.equal(badOwnerMobile.status, 401);

  // 10. Entering owner mobile 8858336040 with valid owner secret PIN activates Owner Mode directly
  const goodOwnerMobile = await fetch(`${BASE_URL}/api/student/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '+91 8858336040', stream: 'neet', pin: 'test-admin-password' })
  });
  assert.equal(goodOwnerMobile.status, 200);
  const goodOwnerData = await goodOwnerMobile.json();
  assert.equal(goodOwnerData.ownerMode, true);
  assert.equal(goodOwnerData.redirectUrl, '/owner');
  const setCookies = goodOwnerMobile.headers.getSetCookie();
  assert.ok(setCookies.some((c) => c.startsWith('sv_owner=')));
  assert.ok(setCookies.some((c) => c.startsWith('sv_admin=')));
});

test('Direct in-app live streaming works without external URL and is restricted to active subscribers', async () => {
  // 1. Admin creates a live session without any external stream_url
  const createRes = await fetch(`${BASE_URL}/api/live`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      title: 'Direct In-App Physics Live',
      description: 'Live directly from StudyVolet',
      status: 'live'
    })
  });
  assert.equal(createRes.status, 201);
  const { session } = await createRes.json();
  assert.ok(session && session.id);
  assert.equal(session.stream_url, '');

  // 2. Admin has watch-only access on Live (403 on broadcast start); only Teacher can broadcast
  const adminStartBlocked = await fetch(`${BASE_URL}/api/live/${session.id}/stream/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ mimeType: 'video/webm;codecs=vp8,opus' })
  });
  assert.equal(adminStartBlocked.status, 403);

  const teacherUser = `live_teacher_${Date.now()}`;
  const createTeacherRes = await fetch(`${BASE_URL}/api/admin/roles/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ username: teacherUser, password: 'teacher-pass-123', role: 'teacher' })
  });
  assert.equal(createTeacherRes.status, 201);

  const teacherLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: teacherUser, password: 'teacher-pass-123' })
  });
  assert.equal(teacherLoginRes.status, 200);
  const teacherCookie = teacherLoginRes.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

  const startRes = await fetch(`${BASE_URL}/api/live/${session.id}/stream/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
    body: JSON.stringify({ mimeType: 'video/webm;codecs=vp8,opus' })
  });
  assert.equal(startRes.status, 200);

  const initChunk = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x01, 0x02, 0x03]);
  const chunk0Res = await fetch(`${BASE_URL}/api/live/${session.id}/stream/chunk`, {
    method: 'POST',
    headers: {
      Cookie: teacherCookie,
      'Content-Type': 'application/octet-stream',
      'X-Stream-Mime': 'video/webm;codecs=vp8,opus',
      'X-Stream-Seq': '0'
    },
    body: initChunk
  });
  assert.equal(chunk0Res.status, 200);

  const clusterChunk = Buffer.from([0x1f, 0x43, 0xb6, 0x75, 0x04, 0x05, 0x06]);
  const chunk1Res = await fetch(`${BASE_URL}/api/live/${session.id}/stream/chunk`, {
    method: 'POST',
    headers: {
      Cookie: teacherCookie,
      'Content-Type': 'application/octet-stream',
      'X-Stream-Seq': '1'
    },
    body: clusterChunk
  });
  assert.equal(chunk1Res.status, 200);

  // 3. Guest (not logged in) cannot see live sessions or watch stream
  const guestLive = await fetch(`${BASE_URL}/api/live`);
  assert.equal(guestLive.status, 200);
  const guestData = await guestLive.json();
  assert.equal(guestData.locked, true);
  assert.equal(guestData.liveSessions.length, 0);

  const guestWatch = await fetch(`${BASE_URL}/api/live/${session.id}/stream/watch`);
  assert.equal(guestWatch.status, 403);

  // 4. Logged-in student WITHOUT active subscription cannot see or watch live sessions
  const stuLogin = await fetch(`${BASE_URL}/api/student/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mobile: '9876501234', stream: 'neet', name: 'Free Student', pin: '1234' })
  });
  assert.equal(stuLogin.status, 200);
  const stuCookie = stuLogin.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

  const unsubLive = await fetch(`${BASE_URL}/api/live`, { headers: { Cookie: stuCookie } });
  const unsubData = await unsubLive.json();
  assert.equal(unsubData.locked, true);
  assert.equal(unsubData.liveSessions.length, 0);

  const unsubStatus = await fetch(`${BASE_URL}/api/live/${session.id}/stream/status`, {
    headers: { Cookie: stuCookie }
  });
  assert.equal(unsubStatus.status, 403);

  const unsubWatch = await fetch(`${BASE_URL}/api/live/${session.id}/stream/watch`, {
    headers: { Cookie: stuCookie }
  });
  assert.equal(unsubWatch.status, 403);

  // 5. Grant subscription to the student -> now they CAN see & watch the in-app live stream
  const grantRes = await fetch(`${BASE_URL}/api/admin/subscriptions/grant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ mobile: '9876501234', stream: 'neet', days: 30 })
  });
  assert.equal(grantRes.status, 200);

  const subLive = await fetch(`${BASE_URL}/api/live`, { headers: { Cookie: stuCookie } });
  const subData = await subLive.json();
  assert.equal(subData.locked, undefined);
  const found = subData.liveSessions.find((l) => l.id === session.id);
  assert.ok(found, 'Active subscriber should see the live session');
  assert.equal(found.is_broadcasting, true);

  const subStatus = await fetch(`${BASE_URL}/api/live/${session.id}/stream/status`, {
    headers: { Cookie: stuCookie }
  });
  assert.equal(subStatus.status, 200);
  const statusJson = await subStatus.json();
  assert.equal(statusJson.active, true);
  assert.equal(statusJson.hasInit, true);

  const watchController = new AbortController();
  const subWatch = await fetch(`${BASE_URL}/api/live/${session.id}/stream/watch`, {
    headers: { Cookie: stuCookie },
    signal: watchController.signal
  });
  assert.equal(subWatch.status, 200);
  assert.ok((subWatch.headers.get('content-type') || '').includes('video/webm'));
  const reader = subWatch.body.getReader();
  const firstRead = await reader.read();
  assert.ok(firstRead.value && firstRead.value.length > 0);
  watchController.abort();

  // 5b. Active subscriber can fetch MSE chunks endpoint and live alert popup endpoint
  const alertRes = await fetch(`${BASE_URL}/api/live/active-alert`, { headers: { Cookie: stuCookie } });
  assert.equal(alertRes.status, 200);
  const alertJson = await alertRes.json();
  assert.ok(Array.isArray(alertJson.liveNow) && alertJson.liveNow.some((l) => l.id === session.id && l.is_broadcasting));

  const guestAlertRes = await fetch(`${BASE_URL}/api/live/active-alert`);
  assert.equal(guestAlertRes.status, 200);
  const guestAlertJson = await guestAlertRes.json();
  assert.equal(guestAlertJson.liveNow.length, 0);

  // 5c. Face-to-face call signaling (student request blocked -> teacher invites active student -> offer/answer -> end)
  const callReqRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/request`, {
    method: 'POST',
    headers: { Cookie: stuCookie }
  });
  assert.equal(callReqRes.status, 403);

  const stuInitialPoll = await fetch(`${BASE_URL}/api/live/${session.id}/call/poll?role=student`, {
    headers: { Cookie: stuCookie }
  });
  assert.equal(stuInitialPoll.status, 200);

  const teacherPollRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/poll?role=teacher`, {
    headers: { Cookie: adminCookie }
  });
  assert.equal(teacherPollRes.status, 200);
  const teacherPollJson = await teacherPollRes.json();
  assert.equal(teacherPollJson.callRequests.length, 0);
  assert.ok(Array.isArray(teacherPollJson.activeStudents) && teacherPollJson.activeStudents.length >= 1);

  const acceptRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/accept`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      studentKey: teacherPollJson.activeStudents[0].studentKey,
      studentName: teacherPollJson.activeStudents[0].studentName
    })
  });
  assert.equal(acceptRes.status, 200);

  const offerRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/signal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ role: 'teacher', type: 'offer', sdp: { type: 'offer', sdp: 'v=0' } })
  });
  assert.equal(offerRes.status, 200);

  const stuPollRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/poll?role=student`, {
    headers: { Cookie: stuCookie }
  });
  assert.equal(stuPollRes.status, 200);
  const stuPollJson = await stuPollRes.json();
  assert.ok(stuPollJson.activeCall && stuPollJson.activeCall.offer);

  const answerRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/signal`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: stuCookie },
    body: JSON.stringify({ role: 'student', type: 'answer', sdp: { type: 'answer', sdp: 'v=0' } })
  });
  assert.equal(answerRes.status, 200);

  const endCallRes = await fetch(`${BASE_URL}/api/live/${session.id}/call/end`, {
    method: 'POST',
    headers: { Cookie: adminCookie }
  });
  assert.equal(endCallRes.status, 200);

  const chunksRes = await fetch(`${BASE_URL}/api/live/${session.id}/stream/chunks?afterSeq=-1&includeInit=1&vid=test_v1`, {
    headers: { Cookie: stuCookie }
  });
  assert.equal(chunksRes.status, 200);
  const chunksJson = await chunksRes.json();
  assert.equal(chunksJson.active, true);
  assert.equal(chunksJson.hasInit, true);
  assert.ok(chunksJson.initB64 && chunksJson.initB64.length > 0);
  assert.ok(Array.isArray(chunksJson.chunks) && chunksJson.chunks.length >= 1);

  // 6. Teacher stops the broadcast -> recording is saved to recording_url
  const stopRes = await fetch(`${BASE_URL}/api/live/${session.id}/stream/stop`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: teacherCookie },
    body: JSON.stringify({ status: 'recorded' })
  });
  assert.equal(stopRes.status, 200);
  const stopJson = await stopRes.json();
  assert.equal(stopJson.session.is_broadcasting, false);
  assert.equal(stopJson.session.status, 'recorded');
  assert.ok(stopJson.recordingUrl && stopJson.recordingUrl.startsWith('/uploads/live-recordings/'));
  assert.equal(stopJson.session.recording_url, stopJson.recordingUrl);

  // 7. Recording playback is restricted to active subscribers and supports Range requests
  const guestRecRes = await fetch(`${BASE_URL}${stopJson.recordingUrl}`);
  assert.equal(guestRecRes.status, 403);

  const subRecRes = await fetch(`${BASE_URL}${stopJson.recordingUrl}`, {
    headers: { Cookie: stuCookie, Range: 'bytes=0-4' }
  });
  assert.equal(subRecRes.status, 206);
  assert.ok((subRecRes.headers.get('content-type') || '').includes('video/webm'));
  const recBuf = Buffer.from(await subRecRes.arrayBuffer());
  assert.equal(recBuf.length, 5);
});
