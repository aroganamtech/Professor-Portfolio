import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { getApp, getApps } from 'firebase/app';
import { getFirestore, terminate } from 'firebase/firestore';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);

// Configure test environment before importing bundled server
process.env.NODE_ENV = 'production';
process.env.ADMIN_PASSCODE = 'test-super-admin-99';
process.env.DEMO_ACCOUNT_PASSWORD = 'test-demo-password';
process.env.AUTH_SECRET = 'test-jwt-secret-key-professor-portfolio';
process.env.FUNCTION_TARGET = 'test'; // prevent auto-listen on port 3000

const { app } = require(path.resolve(__dirname, '../../functions/server.cjs'));

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (getApps().length > 0) {
    await terminate(getFirestore(getApp())).catch(() => {});
  }
});

async function api(route, options = {}) {
  const res = await fetch(`${baseUrl}${route}`, options);
  const contentType = res.headers.get('content-type') || '';
  assert.ok(contentType.includes('application/json'), `Expected JSON from ${route}, got ${contentType}`);
  const body = await res.json();
  return { status: res.status, body };
}

let facultyToken = '';
let registeredProfId = '';
let adminToken = '';

test('1. Professor Directory, Search, Filter & Pagination return JSON', async () => {
  const allRes = await api('/api/professors?page=1&limit=16');
  assert.equal(allRes.status, 200);
  assert.equal(allRes.body.totalCount, 3);
  assert.ok(allRes.body.filterOptions);

  const { status, body } = await api('/api/professors?q=Ramesh&page=1&limit=8');
  assert.equal(status, 200);
  assert.ok(Array.isArray(body.professors));
  assert.ok(body.totalCount >= 1);
  assert.ok(body.professors.some((p) => p.name.toLowerCase().includes('ramesh')));
});

test('2. Faculty Registration (OTP not exposed, password hashed, JWT issued)', async () => {
  const unique = Date.now();
  const email = `prof.test.${unique}@gmail.com`;
  const username = `proftest${unique}`;
  const phone = `98${String(unique).slice(-8)}`;

  // 2a. Send OTP must NOT expose tempOtp in response
  const otpRes = await api('/api/auth/send-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, phone })
  });
  assert.equal(otpRes.status, 200);
  assert.equal(otpRes.body.tempOtp, undefined, 'OTP secret must never be exposed to client');
  assert.ok(otpRes.body.sessionId);

  // 2b. Complete faculty registration
  const regRes = await api('/api/professors/register-complete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Automated',
      lastName: 'Tester',
      email,
      phone,
      username,
      password: '739182',
      designation: 'Associate Professor',
      department: 'Computer Science',
      institution: 'IIT Madras'
    })
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.body.success, true);
  assert.ok(regRes.body.token, 'Registration should return signed JWT');
  assert.equal(regRes.body.professor.password, undefined, 'Plaintext password must not be returned');
  assert.equal(regRes.body.professor.passwordHash, undefined, 'Password hash must not be returned');
  registeredProfId = regRes.body.professor.id;

  // 2c. Faculty Login with wrong password must fail (401)
  const badLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'faculty', username: email, password: 'wrong-password' })
  });
  assert.equal(badLogin.status, 401);

  // 2c-role. Faculty account logging in through Candidate role must fail (401) with generic message
  const roleMismatchLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'candidate', username: email, password: '739182' })
  });
  assert.equal(roleMismatchLogin.status, 401);
  assert.equal(
    roleMismatchLogin.body.error,
    'Incorrect username, password or role. Please check and try again.'
  );

  // 2d. Faculty Login with valid password and matching role succeeds and returns JWT
  const goodLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'faculty', username: email, password: '739182' })
  });
  assert.equal(goodLogin.status, 200);
  assert.ok(goodLogin.body.token);
  facultyToken = goodLogin.body.token;
});

test('3. Candidate & Organisation Login enforce passwords and return role JWTs', async () => {
  const candBad = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'candidate', username: 'candidate.rahul', password: 'abc' })
  });
  assert.equal(candBad.status, 401, 'Candidate login must reject arbitrary >=3 char passwords');

  const candGood = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'candidate', username: 'candidate.rahul', password: 'test-demo-password' })
  });
  assert.equal(candGood.status, 200);
  assert.equal(candGood.body.role, 'candidate');
  assert.ok(candGood.body.token);

  const orgGood = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'organisation', username: 'admin.annauniv', password: 'test-demo-password' })
  });
  assert.equal(orgGood.status, 200);
  assert.equal(orgGood.body.role, 'organisation');
  assert.ok(orgGood.body.token);
});

test('4. Profile Viewing, Editing, Connections, Messaging & Credits Deduction with RBAC', async () => {
  // Unauthenticated mutation must be rejected (401)
  const unauthPut = await api(`/api/professors/${registeredProfId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ about: 'Unauthorized edit' })
  });
  assert.equal(unauthPut.status, 401);

  // Authenticated owner profile edit succeeds
  const ownerPut = await api(`/api/professors/${registeredProfId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({ about: 'Verified updated research bio' })
  });
  assert.equal(ownerPut.status, 200);
  assert.equal(ownerPut.body.professor.about, 'Verified updated research bio');

  // Connect toggle
  const connRes = await api(`/api/professors/${registeredProfId}/connect`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${facultyToken}` }
  });
  assert.equal(connRes.status, 200);
  assert.equal(connRes.body.success, true);

  // Messaging (POST & GET)
  const postMsg = await api(`/api/professors/${registeredProfId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({ text: 'Hello Professor, sharing our IEEE draft.', senderName: 'Dr. Automated Test' })
  });
  assert.equal(postMsg.status, 200);

  const getMsgs = await api(`/api/professors/${registeredProfId}/messages`, {
    headers: { Authorization: `Bearer ${facultyToken}` }
  });
  assert.equal(getMsgs.status, 200);
  assert.ok(getMsgs.body.messages.some((m) => m.text.includes('IEEE draft')));

  // Credits deduction (-1 credit for View Full Profile)
  const creditRes = await api(`/api/professors/${registeredProfId}/credits`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({ creditsDeducted: 1, action: 'View Full Profile' })
  });
  assert.equal(creditRes.status, 200);
  assert.equal(creditRes.body.credits, 9);
});

test('5. Admin Login & Role-Based Authorization', async () => {
  // Faculty token cannot access admin stats (403)
  const forbiddenStats = await api('/api/admin/stats', {
    headers: { Authorization: `Bearer ${facultyToken}` }
  });
  assert.equal(forbiddenStats.status, 403);

  // Hardcoded '123' passcode must be rejected
  const badAdmin = await api('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: '123' })
  });
  assert.equal(badAdmin.status, 401);

  // Valid ADMIN_PASSCODE succeeds
  const goodAdmin = await api('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode: 'test-super-admin-99' })
  });
  assert.equal(goodAdmin.status, 200);
  assert.ok(goodAdmin.body.token);
  adminToken = goodAdmin.body.token;

  // Admin stats & toggle-verify & delete work with adminToken
  const adminStats = await api('/api/admin/stats', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(adminStats.status, 200);
  assert.ok(typeof adminStats.body.totalProfessors === 'number');

  const verifyRes = await api(`/api/admin/toggle-verify/${registeredProfId}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(verifyRes.status, 200);
});

test('6. Idempotent Credit Purchase & Credit History Logging', async () => {
  // Invalid packId must be rejected (400)
  const badPack = await api('/api/credits/purchase', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({
      packId: 'nonexistent',
      paymentMethod: 'upi',
      idempotencyKey: `bad-${Date.now()}`
    })
  });
  assert.equal(badPack.status, 400);

  const idemKey = `idem-test-${Date.now()}`;
  const firstPurchase = await api('/api/credits/purchase', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({
      packId: 'starter',
      credits: 9999, // must be ignored by server config
      amountInr: 1, // must be ignored by server config
      paymentMethod: 'upi',
      idempotencyKey: idemKey
    })
  });
  assert.equal(firstPurchase.status, 200);
  assert.equal(firstPurchase.body.deduplicated, false);
  assert.equal(firstPurchase.body.creditsAdded, 10);
  assert.equal(firstPurchase.body.amountInr, 39);
  assert.equal(firstPurchase.body.credits, 19); // 9 after test 4 deduction + 10 purchased
  assert.equal(firstPurchase.body.historyEntry.reason, 'Credit purchase');
  assert.equal(firstPurchase.body.historyEntry.amount, 10);

  // Repeat with same idempotencyKey must NOT add credits twice
  const duplicatePurchase = await api('/api/credits/purchase', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({
      packId: 'starter',
      paymentMethod: 'upi',
      idempotencyKey: idemKey
    })
  });
  assert.equal(duplicatePurchase.status, 200);
  assert.equal(duplicatePurchase.body.deduplicated, true);
  assert.equal(duplicatePurchase.body.credits, 19);

  const histRes = await api('/api/credit-history', {
    headers: { Authorization: `Bearer ${facultyToken}` }
  });
  assert.equal(histRes.status, 200);
  const purchaseRows = histRes.body.history.filter((h) => h.idempotency_key === idemKey);
  assert.equal(purchaseRows.length, 1);

  const delRes = await api(`/api/professors/${registeredProfId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(delRes.status, 200);
});

test('7. Admin-Only SSE /api/admin/events Stream & Server-Calculated Audit Stats', async () => {
  // Unauthenticated must be rejected (401)
  const unauthSse = await fetch(`${baseUrl}/api/admin/events`);
  assert.equal(unauthSse.status, 401);

  // Non-admin faculty token must be rejected (403)
  const nonAdminSse = await fetch(`${baseUrl}/api/admin/events`, {
    headers: { Authorization: `Bearer ${facultyToken}` }
  });
  assert.equal(nonAdminSse.status, 403);

  // Admin token connects to SSE and receives connected + live audit event
  const controller = new AbortController();
  const beforeIso = new Date().toISOString();
  try {
    const sseRes = await fetch(`${baseUrl}/api/admin/events?token=${encodeURIComponent(adminToken)}`, {
      signal: controller.signal
    });
    assert.equal(sseRes.status, 200);
    assert.ok((sseRes.headers.get('content-type') || '').includes('text/event-stream'));

    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    // Read initial 'connected' event
    while (!buffer.includes('event: connected')) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
    }
    assert.ok(buffer.includes('event: connected'));
    assert.ok(buffer.includes('"totalLogins"'));

    // Trigger a new audit log entry and verify live push
    const postAudit = await api('/api/admin/audit-logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        category: 'profile',
        eventType: 'PROFILE_CUSTOMIZED',
        userName: 'Admin',
        userRole: 'Admin',
        details: "Admin edited Dr. Ramesh Kumar's profile"
      })
    });
    assert.equal(postAudit.status, 200);

    while (!buffer.includes("Admin edited Dr. Ramesh Kumar's profile")) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
    }
    assert.ok(buffer.includes('event: audit'));
    assert.ok(buffer.includes("Admin edited Dr. Ramesh Kumar's profile"));
  } finally {
    controller.abort();
  }

  // Catch-up ?since= returns entries after beforeIso
  const catchup = await api(`/api/admin/audit-logs?since=${encodeURIComponent(beforeIso)}`, {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.equal(catchup.status, 200);
  assert.ok(catchup.body.logs.some((l) => l.details === "Admin edited Dr. Ramesh Kumar's profile"));
  assert.ok(typeof catchup.body.stats.totalLogs === 'number');
});

test('8. Site Hero Image Endpoints, Magic-Byte Validation & Audit Logging', async () => {
  // Public GET /api/site/hero returns default
  const initialHero = await api('/api/site/hero');
  assert.equal(initialHero.status, 200);
  assert.equal(initialHero.body.heroImage, '/assets/extracted/home_hero_wide.jpg');

  // Unauthenticated and non-admin PUT /api/admin/hero must fail
  const unauthPut = await api('/api/admin/hero', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: '/assets/extracted/prof_meena.jpg' })
  });
  assert.equal(unauthPut.status, 401);

  const nonAdminPut = await api('/api/admin/hero', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${facultyToken}`
    },
    body: JSON.stringify({ url: '/assets/extracted/prof_meena.jpg' })
  });
  assert.equal(nonAdminPut.status, 403);

  // Reject disguised non-image file (wrong magic bytes)
  const fakePng = `data:image/png;base64,${Buffer.from('not-a-real-png-file').toString('base64')}`;
  const badMagic = await api('/api/admin/hero', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ fileDataUrl: fakePng })
  });
  assert.equal(badMagic.status, 400);

  // Reject unsafe URL scheme
  const badUrl = await api('/api/admin/hero', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ url: 'javascript:alert(1)' })
  });
  assert.equal(badUrl.status, 400);

  // Valid /assets/ URL updates hero image and logs audit entry
  const goodUrl = await api('/api/admin/hero', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ url: '/assets/extracted/prof_meena.jpg' })
  });
  assert.equal(goodUrl.status, 200);
  assert.equal(goodUrl.body.heroImage, '/assets/extracted/prof_meena.jpg');
  assert.ok(goodUrl.body.cacheBustedUrl.includes('?v='));

  const afterSave = await api('/api/site/hero');
  assert.equal(afterSave.body.heroImage, '/assets/extracted/prof_meena.jpg');

  // Reset restores default and logs reset audit entry
  const resetRes = await api('/api/admin/hero', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ reset: true })
  });
  assert.equal(resetRes.status, 200);
  assert.equal(resetRes.body.heroImage, '/assets/extracted/home_hero_wide.jpg');

  const logsRes = await api('/api/admin/audit-logs', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert.ok(logsRes.body.logs.some((l) => l.details === 'Admin changed the Home hero image'));
  assert.ok(logsRes.body.logs.some((l) => l.details === 'Admin reset the Home hero image to default'));
});

test('9. Role-Based Registration (Candidate & Organisation), Drafts, Approval & Rate Limit', async () => {
  const uniq = Date.now();

  // Save & resume draft
  const draftRes = await api('/api/register/draft', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      draftId: `draft-${uniq}`,
      role: 'candidate',
      step: 3,
      data: { firstName: 'Priya' }
    })
  });
  assert.equal(draftRes.status, 200);
  const getDraft = await api(`/api/register/draft/draft-${uniq}`);
  assert.equal(getDraft.status, 200);
  assert.equal(getDraft.body.draft.step, 3);

  // Register Candidate
  const candRes = await api('/api/register/role', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'candidate',
      firstName: 'Priya',
      lastName: 'Nair',
      username: `priya${uniq}`,
      gender: 'Female',
      dob: '2000-01-15',
      countryCode: '+91',
      phone: `97${String(uniq).slice(-8)}`,
      email: `priya.${uniq}@gmail.com`,
      password: '654321',
      education: {
        highestQualification: 'M.Tech / M.Sc',
        institution: 'IIT Bombay',
        year: '2024',
        fieldOfStudy: 'Data Science'
      },
      skills: ['Python', 'PyTorch'],
      experienceYears: 1,
      preferences: {
        preferredRoles: 'Research Assistant',
        preferredLocation: 'Bengaluru',
        availability: 'Immediate'
      }
    })
  });
  assert.equal(candRes.status, 201);
  assert.equal(candRes.body.role, 'candidate');
  assert.equal(candRes.body.professor.passwordHash, undefined);

  // Duplicate username across roles must be rejected
  const dupOrg = await api('/api/register/role', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'organisation',
      organisationName: 'Test College',
      organisationType: 'College',
      username: `priya${uniq}`,
      email: `org.${uniq}@college.edu`,
      phone: `96${String(uniq).slice(-8)}`,
      password: '654321'
    })
  });
  assert.equal(dupOrg.status, 400);

  // Register Organisation -> Pending approval
  const orgRes = await api('/api/register/role', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      role: 'organisation',
      organisationName: 'SRM Research Institute',
      organisationType: 'University',
      username: `srmorg${uniq}`,
      email: `hr.${uniq}@srm.edu`,
      phone: `95${String(uniq).slice(-8)}`,
      password: '654321',
      registrationNumber: 'UGC-991',
      yearEstablished: '1985',
      address: { street: 'Main Campus', city: 'Chennai', state: 'Tamil Nadu', pinCode: '603203' },
      contactPerson: { name: 'Rao', designation: 'Dean', phone: '9500000001', email: `dean.${uniq}@srm.edu` }
    })
  });
  assert.equal(orgRes.status, 201);
  assert.equal(orgRes.body.approvalStatus, 'Pending approval');

  // Pending organisation cannot send connect requests
  const blockedConn = await api('/api/professors/demo-faculty-ramesh/connect-request', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${orgRes.body.token}`
    },
    body: JSON.stringify({ currentCredits: 10 })
  });
  assert.equal(blockedConn.status, 403);

  // Admin approves organisation
  const approveRes = await api(`/api/admin/organisations/${orgRes.body.professor.id}/approval`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`
    },
    body: JSON.stringify({ action: 'approve' })
  });
  assert.equal(approveRes.status, 200);
  assert.equal(approveRes.body.approvalStatus, 'Approved');

  // 5 failed logins lock the account for 15 minutes (429)
  const lockEmail = `priya.${uniq}@gmail.com`;
  for (let i = 0; i < 4; i++) {
    const bad = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: 'candidate', username: lockEmail, password: '000000' })
    });
    assert.equal(bad.status, 401);
  }
  const fifth = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'candidate', username: lockEmail, password: '000000' })
  });
  assert.equal(fifth.status, 429);
});

test('10. Demo Mode Toggle & Demo Accounts Endpoint', async () => {
  const prevDemo = process.env.DEMO_MODE;
  try {
    process.env.DEMO_MODE = 'false';
    const offRes = await api('/api/auth/demo-accounts?role=faculty');
    assert.equal(offRes.status, 404);

    process.env.DEMO_MODE = 'true';
    const facRes = await api('/api/auth/demo-accounts?role=faculty');
    assert.equal(facRes.status, 200);
    assert.equal(facRes.body.accounts.length, 3);
    assert.deepEqual(
      facRes.body.accounts.map((a) => a.username),
      ['ramesh.faculty', 'selvi.faculty', 'karthikeyan.faculty']
    );

    const candRes = await api('/api/auth/demo-accounts?role=candidate');
    assert.equal(candRes.status, 200);
    assert.deepEqual(
      candRes.body.accounts.map((a) => a.username),
      ['arun.candidate', 'priya.candidate', 'vignesh.candidate']
    );

    const orgRes = await api('/api/auth/demo-accounts?role=organisation');
    assert.equal(orgRes.status, 200);
    assert.deepEqual(
      orgRes.body.accounts.map((a) => a.username),
      ['srimurugan.org', 'annai.org', 'chennaitech.org']
    );
  } finally {
    if (prevDemo === undefined) {
      delete process.env.DEMO_MODE;
    } else {
      process.env.DEMO_MODE = prevDemo;
    }
  }
});

test('11. Role-Based Combined Directory & Profile Access Control', async () => {
  // Guest: faculty only (3), candidate/organisation type query -> 403
  const guestDir = await api('/api/directory');
  assert.equal(guestDir.status, 200);
  assert.equal(guestDir.body.totalCount, 3);
  assert.equal((await api('/api/directory?type=candidate')).status, 403);
  assert.equal((await api('/api/directory?type=organisation')).status, 403);

  // Login as demo Candidate (arun.candidate / 111111)
  const candLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.11' },
    body: JSON.stringify({ role: 'candidate', username: 'arun.candidate', password: '111111' })
  });
  assert.equal(candLogin.status, 200);
  const candToken = candLogin.body.token;
  const candDir = await api('/api/directory', { headers: { Authorization: `Bearer ${candToken}` } });
  assert.equal(candDir.status, 200);
  assert.equal(candDir.body.totalCount, 6); // 3 Faculty + 3 Candidates
  assert.equal((await api('/api/directory?type=organisation', { headers: { Authorization: `Bearer ${candToken}` } })).status, 403);
  assert.equal((await api('/api/professors/demo-org-srimurugan', { headers: { Authorization: `Bearer ${candToken}` } })).status, 403);

  // Login as demo Faculty (ramesh.faculty / 111111)
  const facLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.12' },
    body: JSON.stringify({ role: 'faculty', username: 'ramesh.faculty', password: '111111' })
  });
  assert.equal(facLogin.status, 200);
  const facToken = facLogin.body.token;
  const facDir = await api('/api/directory', { headers: { Authorization: `Bearer ${facToken}` } });
  assert.equal(facDir.status, 200);
  assert.equal(facDir.body.totalCount, 6); // 3 Faculty + 3 Organisations
  assert.equal((await api('/api/directory?type=candidate', { headers: { Authorization: `Bearer ${facToken}` } })).status, 403);

  // Login as demo Organisation (srimurugan.org / 111111)
  const orgLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.13' },
    body: JSON.stringify({ role: 'organisation', username: 'srimurugan.org', password: '111111' })
  });
  assert.equal(orgLogin.status, 200);
  const orgToken = orgLogin.body.token;
  const orgDir = await api('/api/directory', { headers: { Authorization: `Bearer ${orgToken}` } });
  assert.equal(orgDir.status, 200);
  assert.equal(orgDir.body.totalCount, 9); // 3 Faculty + 3 Candidates + 3 Organisations
});

test('12. Named Admin Auth, Dashboard Aggregates, RBAC & SSE Stream', async () => {
  const superEmail = process.env.SUPER_ADMIN_EMAIL || 'admin@professorportfolio.in';
  const superPassword = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '123456';
  const loginRes = await api('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.21' },
    body: JSON.stringify({ email: superEmail, password: superPassword })
  });
  assert.equal(loginRes.status, 200);
  assert.ok(loginRes.body.token);
  assert.equal(loginRes.body.admin.role, 'super_admin');
  const superToken = loginRes.body.token;

  const dashRes = await api('/api/admin/dashboard?range=30d', {
    headers: { 'x-admin-token': superToken }
  });
  assert.equal(dashRes.status, 200);
  assert.ok((typeof dashRes.body.kpis.totalUsers === 'number' ? dashRes.body.kpis.totalUsers : dashRes.body.kpis.totalUsers?.value) >= 0);
  assert.ok(dashRes.body.charts);

  // Create a support admin and verify RBAC 403 on payments & settings
  const supportEmail = `support-${Date.now()}@professorportfolio.in`;
  const createSupport = await api('/api/admin/accounts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': superToken },
    body: JSON.stringify({
      name: 'Support Tester',
      email: supportEmail,
      password: 'SupportPassword123!',
      role: 'support'
    })
  });
  assert.equal(createSupport.status, 201);

  const supportLogin = await api('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.22' },
    body: JSON.stringify({ email: supportEmail, password: 'SupportPassword123!' })
  });
  assert.equal(supportLogin.status, 200);
  const supportToken = supportLogin.body.token;

  const forbiddenPay = await api('/api/admin/payments', {
    headers: { 'x-admin-token': supportToken }
  });
  assert.equal(forbiddenPay.status, 403);

  const forbiddenSettings = await api('/api/admin/settings', {
    headers: { 'x-admin-token': supportToken }
  });
  assert.equal(forbiddenSettings.status, 403);

  // Verify SSE /api/admin/events rejects unauthenticated and connects with token
  const unauthSse = await fetch(`${baseUrl}/api/admin/events`);
  assert.equal(unauthSse.status, 401);

  const ac = new AbortController();
  const sseRes = await fetch(`${baseUrl}/api/admin/events?token=${encodeURIComponent(superToken)}&lastEventId=nonexistent`, {
    signal: ac.signal
  });
  assert.equal(sseRes.status, 200);
  assert.ok((sseRes.headers.get('content-type') || '').includes('text/event-stream'));
  ac.abort();
});

test('13. Razorpay Order, Verify, Idempotent Webhook & Admin Refund', async () => {
  // Login as candidate
  const candLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.31' },
    body: JSON.stringify({ role: 'candidate', username: 'arun.candidate', password: '111111' })
  });
  assert.equal(candLogin.status, 200);
  const userToken = candLogin.body.token;
  const startCredits = candLogin.body.professor.credits;

  const orderRes = await api('/api/payments/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({ packId: 'starter' })
  });
  assert.equal(orderRes.status, 200);
  assert.ok(orderRes.body.orderId);
  assert.equal(orderRes.body.credits, 10);

  const payId = `pay_test_${Date.now()}`;
  const verifyRes = await api('/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      razorpay_order_id: orderRes.body.orderId,
      razorpay_payment_id: payId,
      razorpay_signature: 'test_mode_signature',
      method: 'upi'
    })
  });
  assert.equal(verifyRes.status, 200);
  assert.equal(verifyRes.body.credits, startCredits + 10);

  // Idempotent second verify must not double-credit
  const verifyAgain = await api('/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      razorpay_order_id: orderRes.body.orderId,
      razorpay_payment_id: payId,
      razorpay_signature: 'test_mode_signature',
      method: 'upi'
    })
  });
  assert.equal(verifyAgain.status, 200);
  assert.equal(verifyAgain.body.credits, startCredits + 10);

  // Admin refund deducts credits and marks refunded
  const superLogin = await api('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.32' },
    body: JSON.stringify({
      email: process.env.SUPER_ADMIN_EMAIL || 'admin@professorportfolio.in',
      password: process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '123456'
    })
  });
  const superToken = superLogin.body.token;
  const refundRes = await api(`/api/admin/payments/${encodeURIComponent(verifyRes.body.payment.id)}/refund`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-token': superToken },
    body: JSON.stringify({ reason: 'Test refund verification', deductCredits: true })
  });
  assert.equal(refundRes.status, 200);
  assert.equal(refundRes.body.payment.status, 'refunded');
});

test('14. Admin Settings, Approvals & User Profile Reports', async () => {
  const superLogin = await api('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.41' },
    body: JSON.stringify({
      email: process.env.SUPER_ADMIN_EMAIL || 'admin@professorportfolio.in',
      password: process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '123456'
    })
  });
  const superToken = superLogin.body.token;

  const siteSettings = await api('/api/site/settings');
  assert.equal(siteSettings.status, 200);
  assert.ok(siteSettings.body.connectionCost > 0);

  const approvalsRes = await api('/api/admin/approvals', {
    headers: { 'x-admin-token': superToken }
  });
  assert.equal(approvalsRes.status, 200);
  assert.ok(Array.isArray(approvalsRes.body.organisations || approvalsRes.body.approvals));

  // Candidate submits a profile report
  const candLogin = await api('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.0.0.42' },
    body: JSON.stringify({ role: 'candidate', username: 'arun.candidate', password: '111111' })
  });
  const targetId = `demo-fac-ramesh-${Date.now()}`;
  const reportRes = await api('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${candLogin.body.token}` },
    body: JSON.stringify({
      reportedId: targetId,
      reason: 'Automated test report',
      note: 'Checking moderation queue'
    })
  });
  assert.equal(reportRes.status, 201);

  const adminReports = await api('/api/admin/reports', {
    headers: { 'x-admin-token': superToken }
  });
  assert.equal(adminReports.status, 200);
  assert.ok(adminReports.body.reports.some((r) => r.id === reportRes.body.report.id));
});
