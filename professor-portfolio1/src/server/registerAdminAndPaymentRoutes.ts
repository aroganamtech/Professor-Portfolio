import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  AdminRole,
  AdminPermission,
  AdminStreamEventType,
  hasAdminPermission
} from '../config/adminPermissions';
import {
  PaymentRecord,
  CreditLedgerEntry,
  ConnectionRecord,
  AdminAccount,
  PlatformSettings,
  ModerationReport,
  AnnouncementRecord,
  SecurityLogEntry,
  DEFAULT_PLATFORM_SETTINGS,
  createJsonStore,
  generateTotpSecret,
  verifyTotpCode,
  buildDemoPaymentsSeed,
  buildDemoLedgerSeed,
  buildDemoConnectionsSeed
} from './adminStore';
import { Professor } from '../types';

export interface AdminRouteDeps {
  dataDir: string;
  initData: () => Professor[];
  saveData: (profs: Professor[]) => void;
  findProfessor: (id: string) => Professor | undefined;
  findProfessorIndex: (id: string) => number;
  addAuditLog: (entry: any) => any;
  getAuditLogs: () => any[];
  getCustomPages: () => any[];
  emitAdminEvent: (type: AdminStreamEventType, payload: any) => void;
  extractBearerToken: (req: express.Request) => string | undefined;
  verifyAuthToken: (token?: string) => any;
  signAuthToken: (payload: any) => string;
  hashPassword: (pw: string) => string;
  verifyPassword: (pw: string, hash?: string, plain?: string) => boolean;
  isDemoMode: () => boolean;
}

export function registerAdminAndPaymentRoutes(app: express.Express, deps: AdminRouteDeps) {
  const {
    dataDir,
    initData,
    saveData,
    findProfessor,
    findProfessorIndex,
    addAuditLog,
    getAuditLogs,
    getCustomPages,
    emitAdminEvent,
    extractBearerToken,
    verifyAuthToken,
    signAuthToken,
    hashPassword,
    verifyPassword,
    isDemoMode
  } = deps;

  const paymentsStore = createJsonStore<PaymentRecord[]>(
    path.join(dataDir, 'payments.json'),
    () => (isDemoMode() ? buildDemoPaymentsSeed() : [])
  );
  const ledgerStore = createJsonStore<CreditLedgerEntry[]>(
    path.join(dataDir, 'credit_ledger.json'),
    () => (isDemoMode() ? buildDemoLedgerSeed() : [])
  );
  const connectionsStore = createJsonStore<ConnectionRecord[]>(
    path.join(dataDir, 'connections.json'),
    () => (isDemoMode() ? buildDemoConnectionsSeed() : [])
  );
  const settingsStore = createJsonStore<PlatformSettings>(
    path.join(dataDir, 'settings.json'),
    () => ({ ...DEFAULT_PLATFORM_SETTINGS })
  );
  const reportsStore = createJsonStore<ModerationReport[]>(
    path.join(dataDir, 'reports.json'),
    () => []
  );
  const announcementsStore = createJsonStore<AnnouncementRecord[]>(
    path.join(dataDir, 'announcements.json'),
    () => []
  );
  const securityLogsStore = createJsonStore<SecurityLogEntry[]>(
    path.join(dataDir, 'security_logs.json'),
    () => []
  );
  const siteContentStore = createJsonStore<any>(
    path.join(dataDir, 'site_content.json'),
    () => ({
      footerContact: {
        email: 'support@profportfolio.in',
        phone: '+91 (044) 2235-7004',
        address: 'Guindy Institutional Area, Chennai, Tamil Nadu 600025',
        socialLinks: [
          { id: 'instagram', label: 'Professor Portfolio on Instagram', href: 'https://instagram.com/professorportfolio' },
          { id: 'facebook', label: 'Professor Portfolio on Facebook', href: 'https://facebook.com/professorportfolio' },
          { id: 'twitter', label: 'Professor Portfolio on Twitter', href: 'https://twitter.com/profportfolio' }
        ]
      },
      policies: {
        termsLastUpdated: 'December 2026',
        privacyLastUpdated: 'December 2026',
        refundLastUpdated: 'December 2026',
        grievanceOfficer: {
          name: 'Dr. Anand Kumar (TODO: Confirm Name)',
          designation: 'Grievance & Compliance Officer',
          email: 'grievance@profportfolio.in',
          acknowledgeWithin: '48 hours',
          resolveWithin: '30 days'
        }
      },
      lastBackupAt: null as string | null
    })
  );

  const adminAccountsStore = createJsonStore<AdminAccount[]>(
    path.join(dataDir, 'admin_accounts.json'),
    () => {
      const email = process.env.SUPER_ADMIN_EMAIL || 'admin@professorportfolio.in';
      const pw = process.env.SUPER_ADMIN_PASSWORD || process.env.ADMIN_PASSCODE || '123456';
      return [
        {
          id: 'admin-super-1',
          name: 'Super Admin',
          email,
          passwordHash: hashPassword(pw),
          role: 'super_admin',
          status: 'active',
          mustChangePassword: Boolean(process.env.SUPER_ADMIN_PASSWORD),
          totpEnabled: false,
          tokenVersion: 1,
          created_at: new Date().toISOString()
        }
      ];
    }
  );

  // Initialize stores once on startup
  paymentsStore.read();
  ledgerStore.read();
  connectionsStore.read();
  settingsStore.read();
  adminAccountsStore.read();

  const orderRateMap = new Map<string, number[]>();
  const adminFailMap = new Map<string, { count: number; lockedUntil: number }>();

  function appendSecurityLog(entry: Omit<SecurityLogEntry, 'id' | 'timestamp'>) {
    const list = securityLogsStore.read();
    const record: SecurityLogEntry = {
      id: `sec-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    list.unshift(record);
    if (list.length > 1000) list.length = 1000;
    securityLogsStore.write(list);
    return record;
  }

  function resolveAdminSession(req: express.Request): {
    adminId: string;
    adminName: string;
    adminEmail: string;
    adminRole: AdminRole;
  } | null {
    const headerToken = String(req.headers['x-admin-token'] || '').trim();
    const token = headerToken || extractBearerToken(req);
    const decoded = verifyAuthToken(token);
    if (!decoded || decoded.role !== 'admin') return null;

    const accounts = adminAccountsStore.read();
    const acct = accounts.find((a) => a.id === decoded.id);
    if (acct) {
      if (acct.status !== 'active') return null;
      if (decoded.tokenVersion && acct.tokenVersion !== decoded.tokenVersion) return null;
      return {
        adminId: acct.id,
        adminName: acct.name,
        adminEmail: acct.email,
        adminRole: acct.role
      };
    }

    // Legacy single-passcode token compatibility
    return {
      adminId: decoded.id || 'admin',
      adminName: 'Admin',
      adminEmail: decoded.email || 'admin@professorportfolio.in',
      adminRole: (decoded.adminRole as AdminRole) || 'super_admin'
    };
  }

  function requireAdminPerm(perm: AdminPermission) {
    return (req: express.Request, res: express.Response, next: express.NextFunction) => {
      const session = resolveAdminSession(req);
      if (!session) {
        return res.status(401).json({ error: 'Admin authentication required.' });
      }
      if (!hasAdminPermission(session.adminRole, perm)) {
        appendSecurityLog({
          eventType: 'PERMISSION_DENIED',
          adminName: session.adminName,
          adminEmail: session.adminEmail,
          ip: String(req.ip || 'unknown'),
          device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
          details: `Role ${session.adminRole} denied permission ${perm} on ${req.originalUrl}`
        });
        return res.status(403).json({ error: `Forbidden: ${perm} permission required.` });
      }
      (req as any).adminSession = session;
      next();
    };
  }

  // ============================================================================
  // PART 5.1: NAMED ADMIN LOGIN, 2FA, PASSWORD CHANGE, LOGOUT ALL
  // ============================================================================
  app.post('/api/admin/auth/login', (req, res) => {
    const { email, password, totpCode } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPw = String(password || '').trim();
    const ip = String(req.headers['x-forwarded-for'] || req.ip || 'unknown').split(',')[0].trim();
    const device = String(req.headers['user-agent'] || 'unknown').slice(0, 80);

    const failKey = `${ip}:${cleanEmail}`;
    const failState = adminFailMap.get(failKey);
    if (failState && failState.lockedUntil > Date.now()) {
      return res.status(429).json({ error: 'Too many failed attempts. Locked for 15 minutes.' });
    }

    const accounts = adminAccountsStore.read();
    const acct = accounts.find((a) => a.email.toLowerCase() === cleanEmail);

    if (!acct || acct.status !== 'active' || !verifyPassword(cleanPw, acct.passwordHash)) {
      const nextCount = (failState?.count || 0) + 1;
      const lockedUntil = nextCount >= 5 ? Date.now() + 15 * 60 * 1000 : 0;
      adminFailMap.set(failKey, { count: nextCount, lockedUntil });
      appendSecurityLog({
        eventType: 'ADMIN_LOGIN_FAILED',
        adminName: acct?.name || cleanEmail || 'Unknown',
        adminEmail: cleanEmail,
        ip,
        device,
        details: `Failed admin login attempt (${nextCount}/5)`
      });
      return res.status(lockedUntil ? 429 : 401).json({
        error: lockedUntil
          ? 'Too many failed attempts. Locked for 15 minutes.'
          : 'Invalid admin email or password.'
      });
    }

    if (acct.totpEnabled && acct.totpSecret) {
      const code = String(totpCode || '').trim();
      const isRecovery = acct.recoveryCodes?.includes(code);
      if (!verifyTotpCode(acct.totpSecret, code) && !isRecovery) {
        return res.status(401).json({
          requiresTotp: true,
          error: code ? 'Invalid 2FA verification code.' : '2FA code required.'
        });
      }
      if (isRecovery && acct.recoveryCodes) {
        acct.recoveryCodes = acct.recoveryCodes.filter((c) => c !== code);
      }
    }

    adminFailMap.delete(failKey);
    acct.lastLogin = new Date().toISOString();
    adminAccountsStore.write(accounts);

    appendSecurityLog({
      eventType: 'ADMIN_LOGIN_SUCCESS',
      adminName: acct.name,
      adminEmail: acct.email,
      ip,
      device,
      details: `Signed in as ${acct.role}`
    });

    const token = signAuthToken({
      id: acct.id,
      role: 'admin',
      adminRole: acct.role,
      email: acct.email,
      tokenVersion: acct.tokenVersion
    });

    res.json({
      success: true,
      token,
      admin: {
        id: acct.id,
        name: acct.name,
        email: acct.email,
        role: acct.role,
        mustChangePassword: Boolean(acct.mustChangePassword),
        totpEnabled: acct.totpEnabled
      }
    });
  });

  app.post('/api/admin/auth/change-password', (req, res) => {
    const session = resolveAdminSession(req);
    if (!session) return res.status(401).json({ error: 'Admin authentication required.' });
    const { newPassword } = req.body || {};
    if (!newPassword || String(newPassword).length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const accounts = adminAccountsStore.read();
    const acct = accounts.find((a) => a.id === session.adminId);
    if (!acct) return res.status(404).json({ error: 'Admin account not found.' });
    acct.passwordHash = hashPassword(String(newPassword));
    acct.mustChangePassword = false;
    adminAccountsStore.write(accounts);
    appendSecurityLog({
      eventType: 'ADMIN_PASSWORD_CHANGED',
      adminName: acct.name,
      adminEmail: acct.email,
      ip: String(req.ip || 'unknown'),
      device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
      details: 'Admin changed password'
    });
    res.json({ success: true });
  });

  app.post('/api/admin/auth/logout-all', (req, res) => {
    const session = resolveAdminSession(req);
    if (!session) return res.status(401).json({ error: 'Admin authentication required.' });
    const accounts = adminAccountsStore.read();
    const acct = accounts.find((a) => a.id === session.adminId);
    if (acct) {
      acct.tokenVersion = (acct.tokenVersion || 1) + 1;
      adminAccountsStore.write(accounts);
      appendSecurityLog({
        eventType: 'ADMIN_LOGOUT_ALL',
        adminName: acct.name,
        adminEmail: acct.email,
        ip: String(req.ip || 'unknown'),
        device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
        details: 'Signed out of all devices'
      });
    }
    res.json({ success: true });
  });

  app.post('/api/admin/auth/2fa/setup', (req, res) => {
    const session = resolveAdminSession(req);
    if (!session) return res.status(401).json({ error: 'Admin authentication required.' });
    const secret = generateTotpSecret();
    const recoveryCodes = Array.from({ length: 6 }, () => crypto.randomBytes(4).toString('hex').toUpperCase());
    const accounts = adminAccountsStore.read();
    const acct = accounts.find((a) => a.id === session.adminId);
    if (!acct) return res.status(404).json({ error: 'Account not found.' });
    acct.totpSecret = secret;
    acct.recoveryCodes = recoveryCodes;
    adminAccountsStore.write(accounts);
    const otpauthUrl = `otpauth://totp/ProfessorPortfolio:${encodeURIComponent(acct.email)}?secret=${secret}&issuer=ProfessorPortfolio`;
    res.json({ secret, otpauthUrl, recoveryCodes });
  });

  app.post('/api/admin/auth/2fa/enable', (req, res) => {
    const session = resolveAdminSession(req);
    if (!session) return res.status(401).json({ error: 'Admin authentication required.' });
    const { code } = req.body || {};
    const accounts = adminAccountsStore.read();
    const acct = accounts.find((a) => a.id === session.adminId);
    if (!acct || !acct.totpSecret) return res.status(400).json({ error: 'Setup 2FA first.' });
    if (!verifyTotpCode(acct.totpSecret, String(code || ''))) {
      return res.status(400).json({ error: 'Invalid 6-digit TOTP code.' });
    }
    acct.totpEnabled = true;
    adminAccountsStore.write(accounts);
    res.json({ success: true });
  });

  // ============================================================================
  // PART 1.3 & 1.6: REAL AGGREGATED DASHBOARD DATA
  // ============================================================================
  app.get('/api/admin/dashboard', requireAdminPerm('dashboard'), (req, res) => {
    const range = String(req.query.range || '30d');
    const now = Date.now();
    let startMs = now - 30 * 86400 * 1000;
    let endMs = now;
    if (range === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      startMs = d.getTime();
    } else if (range === '7d') {
      startMs = now - 7 * 86400 * 1000;
    } else if (range === 'custom' && req.query.start && req.query.end) {
      const s = Date.parse(String(req.query.start));
      const e = Date.parse(String(req.query.end));
      if (!Number.isNaN(s) && !Number.isNaN(e)) {
        startMs = s;
        endMs = e + 86399999;
      }
    }
    const span = Math.max(86400 * 1000, endMs - startMs);
    const prevStartMs = startMs - span;
    const prevEndMs = startMs - 1;

    const demo = isDemoMode();
    const allUsers = initData().filter((p) => (demo ? p.isDemo === true : !p.isDemo));
    const payments = paymentsStore.read().filter((p) => (demo ? p.isDemo === true : !p.isDemo));
    const ledger = ledgerStore.read().filter((l) => (demo ? l.isDemo === true : !l.isDemo));
    const connections = connectionsStore.read().filter((c) => (demo ? c.isDemo === true : !c.isDemo));
    const reports = reportsStore.read();
    const logs = getAuditLogs();

    const inRange = (iso?: string) => {
      if (!iso) return false;
      const t = Date.parse(iso);
      return !Number.isNaN(t) && t >= startMs && t <= endMs;
    };
    const inPrevRange = (iso?: string) => {
      if (!iso) return false;
      const t = Date.parse(iso);
      return !Number.isNaN(t) && t >= prevStartMs && t <= prevEndMs;
    };
    const pctDelta = (curr: number, prev: number) => {
      if (prev === 0) return curr > 0 ? 100 : 0;
      return Math.round(((curr - prev) / prev) * 100);
    };

    const candidatesCount = allUsers.filter((u) => u.role === 'candidate').length;
    const facultyCount = allUsers.filter((u) => !u.role || u.role === 'faculty').length;
    const orgsCount = allUsers.filter((u) => u.role === 'organisation').length;
    const pendingApprovals = allUsers.filter(
      (u) => u.role === 'organisation' && u.approvalStatus === 'Pending approval'
    ).length;

    const newSignups = allUsers.filter((u: any) => inRange(u.createdAt)).length;
    const prevSignups = allUsers.filter((u: any) => inPrevRange(u.createdAt)).length;

    const fiveMinsAgo = now - 5 * 60 * 1000;
    const activeNowIds = new Set(
      logs
        .filter((l) => Date.parse(l.timestamp) >= fiveMinsAgo && l.userId)
        .map((l) => l.userId)
    );
    const activeUsersSet = new Set(
      logs.filter((l) => inRange(l.timestamp) && l.userId).map((l) => l.userId)
    );
    const prevActiveSet = new Set(
      logs.filter((l) => inPrevRange(l.timestamp) && l.userId).map((l) => l.userId)
    );

    const paidCurr = payments.filter((p) => p.status === 'success' && inRange(p.paid_at || p.created_at));
    const paidPrev = payments.filter((p) => p.status === 'success' && inPrevRange(p.paid_at || p.created_at));
    const revenuePaise = paidCurr.reduce((acc, p) => acc + p.total, 0);
    const prevRevenuePaise = paidPrev.reduce((acc, p) => acc + p.total, 0);
    const creditsSold = paidCurr.reduce((acc, p) => acc + p.credits, 0);
    const prevCreditsSold = paidPrev.reduce((acc, p) => acc + p.credits, 0);

    const spentCurr = ledger
      .filter((l) => l.amount < 0 && l.type !== 'refund' && inRange(l.created_at))
      .reduce((acc, l) => acc + Math.abs(l.amount), 0);
    const spentPrev = ledger
      .filter((l) => l.amount < 0 && l.type !== 'refund' && inPrevRange(l.created_at))
      .reduce((acc, l) => acc + Math.abs(l.amount), 0);

    const connCurr = connections.filter((c) => inRange(c.created_at)).length;
    const connPrev = connections.filter((c) => inPrevRange(c.created_at)).length;

    const failed24h = payments.filter(
      (p) => p.status === 'failed' && Date.parse(p.failed_at || p.created_at) >= now - 86400 * 1000
    ).length;
    const suspendedAccounts = allUsers.filter((u: any) => u.accountStatus === 'suspended').length;
    const zeroCreditAttempts = logs.filter(
      (l) => l.details?.toLowerCase().includes('insufficient') && Date.parse(l.timestamp) >= now - 86400 * 1000
    ).length;
    const openReports = reports.filter((r) => r.status === 'Open' || r.status === 'Reviewing').length;

    // Daily buckets for charts (up to 7 buckets)
    const buckets = 7;
    const stepMs = Math.max(3600 * 1000, Math.ceil((endMs - startMs) / buckets));
    const signupsSeries = [];
    const revenueSeries = [];
    const creditsSeries = [];
    for (let i = 0; i < buckets; i++) {
      const bStart = startMs + i * stepMs;
      const bEnd = i === buckets - 1 ? endMs : bStart + stepMs - 1;
      const label = new Date(bStart).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      const inB = (iso?: string) => {
        if (!iso) return false;
        const t = Date.parse(iso);
        return !Number.isNaN(t) && t >= bStart && t <= bEnd;
      };
      signupsSeries.push({
        label,
        candidate: allUsers.filter((u: any) => u.role === 'candidate' && inB(u.createdAt)).length,
        faculty: allUsers.filter((u: any) => (!u.role || u.role === 'faculty') && inB(u.createdAt)).length,
        organisation: allUsers.filter((u: any) => u.role === 'organisation' && inB(u.createdAt)).length
      });
      const bPaid = payments.filter((p) => p.status === 'success' && inB(p.paid_at || p.created_at));
      revenueSeries.push({
        label,
        revenueInr: Math.round(bPaid.reduce((acc, p) => acc + p.total, 0) / 100)
      });
      creditsSeries.push({
        label,
        purchased: bPaid.reduce((acc, p) => acc + p.credits, 0),
        spent: ledger
          .filter((l) => l.amount < 0 && l.type !== 'refund' && inB(l.created_at))
          .reduce((acc, l) => acc + Math.abs(l.amount), 0)
      });
    }

    // Activity last 60 minutes (12 buckets of 5 minutes)
    const activity60m = [];
    for (let i = 11; i >= 0; i--) {
      const mStart = now - (i + 1) * 5 * 60 * 1000;
      const mEnd = now - i * 5 * 60 * 1000;
      const count = logs.filter((l) => {
        const t = Date.parse(l.timestamp);
        return t >= mStart && t < mEnd;
      }).length;
      activity60m.push({
        label: i === 0 ? 'Now' : `-${i * 5}m`,
        count
      });
    }

    res.json({
      demoMode: demo,
      range,
      kpis: {
        totalUsers: allUsers.length,
        roleSplit: { candidate: candidatesCount, faculty: facultyCount, organisation: orgsCount },
        newSignups,
        newSignupsDelta: pctDelta(newSignups, prevSignups),
        activeUsers: activeUsersSet.size,
        activeUsersDelta: pctDelta(activeUsersSet.size, prevActiveSet.size),
        activeNow: activeNowIds.size,
        pendingApprovals,
        revenueInr: Math.round(revenuePaise / 100),
        revenueDelta: pctDelta(revenuePaise, prevRevenuePaise),
        creditsSold,
        creditsSoldDelta: pctDelta(creditsSold, prevCreditsSold),
        creditsSpent: spentCurr,
        creditsSpentDelta: pctDelta(spentCurr, spentPrev),
        connectionsFormed: connCurr,
        connectionsDelta: pctDelta(connCurr, connPrev)
      },
      charts: {
        signupsOverTime: signupsSeries,
        revenueOverTime: revenueSeries,
        creditsPurchasedVsSpent: creditsSeries,
        usersByRole: [
          { role: 'Candidate', count: candidatesCount, color: '#2557B7' },
          { role: 'Faculty', count: facultyCount, color: '#52268A' },
          { role: 'Organisation', count: orgsCount, color: '#12805C' }
        ],
        activityLast60Mins: activity60m
      },
      needsAttention: {
        pendingOrganisations: pendingApprovals,
        failedPayments24h: failed24h,
        suspendedAccounts,
        zeroCreditConnectAttempts: zeroCreditAttempts,
        openReports
      },
      recentActivity: logs.slice(0, 8),
      recentPayments: [...payments]
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
        .slice(0, 8),
      counts: {
        totalUsers: allUsers.length,
        pendingApprovals,
        openReports,
        failedPayments24h: failed24h,
        bellCount: pendingApprovals + failed24h + openReports
      }
    });
  });

  // ============================================================================
  // PART 1.4: STORAGE HEALTH & BACKUP DOWNLOAD
  // ============================================================================
  app.get('/api/admin/storage-health', requireAdminPerm('audit'), (_req, res) => {
    const files = ['professors.json', 'payments.json', 'credit_ledger.json', 'connections.json', 'audit_logs.json', 'custom_pages.json', 'settings.json', 'security_logs.json'];
    let totalBytes = 0;
    for (const f of files) {
      const p = path.join(dataDir, f);
      if (fs.existsSync(p)) totalBytes += fs.statSync(p).size;
    }
    const contentCfg = siteContentStore.read();
    res.json({
      collections: {
        users: initData().length,
        payments: paymentsStore.read().length,
        creditLedger: ledgerStore.read().length,
        connections: connectionsStore.read().length,
        auditLogs: getAuditLogs().length,
        customPages: getCustomPages().length,
        reports: reportsStore.read().length,
        securityLogs: securityLogsStore.read().length
      },
      storageBytes: totalBytes,
      lastBackupAt: contentCfg.lastBackupAt || null
    });
  });

  app.get('/api/admin/backup', requireAdminPerm('audit'), (req, res) => {
    const contentCfg = siteContentStore.read();
    contentCfg.lastBackupAt = new Date().toISOString();
    siteContentStore.write(contentCfg);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      details: `${admin.adminName} downloaded full JSON backup`
    });
    res.json({
      exportedAt: contentCfg.lastBackupAt,
      users: initData(),
      payments: paymentsStore.read(),
      creditLedger: ledgerStore.read(),
      connections: connectionsStore.read(),
      auditLogs: getAuditLogs(),
      customPages: getCustomPages(),
      settings: settingsStore.read()
    });
  });

  // ============================================================================
  // PART 1.5: CONTENT (FOOTER & CONTACT, POLICIES & FAQS)
  // ============================================================================
  app.get('/api/site/contact', (_req, res) => {
    res.json(siteContentStore.read().footerContact);
  });
  app.get('/api/admin/footer-contact', requireAdminPerm('content'), (_req, res) => {
    res.json(siteContentStore.read().footerContact);
  });
  app.put('/api/admin/footer-contact', requireAdminPerm('content'), (req, res) => {
    const cfg = siteContentStore.read();
    cfg.footerContact = {
      ...cfg.footerContact,
      ...req.body
    };
    siteContentStore.write(cfg);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'PROFILE_CUSTOMIZED',
      userName: admin.adminName,
      userRole: 'Admin',
      details: `${admin.adminName} updated Footer & Contact settings`
    });
    res.json({ success: true, footerContact: cfg.footerContact });
  });

  app.get('/api/site/policies-faqs', (_req, res) => {
    res.json(siteContentStore.read().policies);
  });
  app.get('/api/admin/policies-faqs', requireAdminPerm('content'), (_req, res) => {
    res.json(siteContentStore.read().policies);
  });
  app.put('/api/admin/policies-faqs', requireAdminPerm('content'), (req, res) => {
    const cfg = siteContentStore.read();
    cfg.policies = { ...cfg.policies, ...req.body };
    siteContentStore.write(cfg);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'PROFILE_CUSTOMIZED',
      userName: admin.adminName,
      userRole: 'Admin',
      details: `${admin.adminName} updated Policies & FAQs`
    });
    res.json({ success: true, policies: cfg.policies });
  });

  // ============================================================================
  // PART 2.1: ALL USERS (ROLES) SERVER-SIDE LIST, ACTIONS, BULK
  // ============================================================================
  app.get('/api/admin/users', requireAdminPerm('roles_read'), (req, res) => {
    const roleFilter = String(req.query.role || 'all').toLowerCase();
    const search = String(req.query.search || '').toLowerCase().trim();
    const deptFilter = String(req.query.department || '').toLowerCase().trim();
    const sortBy = String(req.query.sortBy || 'name');
    const sortDir = String(req.query.sortDir || 'asc') === 'desc' ? -1 : 1;
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));

    const demo = isDemoMode();
    const all = initData().filter((p: any) => !p.deletedAt && (demo ? p.isDemo === true : !p.isDemo));
    const payments = paymentsStore.read();

    let filtered = all.filter((p) => {
      const r = p.role || 'faculty';
      if (roleFilter !== 'all' && r !== roleFilter) return false;
      if (deptFilter && !(p.department || p.highestQualification || p.organisationType || '').toLowerCase().includes(deptFilter)) {
        return false;
      }
      if (search) {
        const hay = `${p.name} ${p.email} ${p.username || ''} ${p.institution || ''} ${p.department || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    filtered.sort((a: any, b: any) => {
      if (sortBy === 'credits') return ((a.credits || 0) - (b.credits || 0)) * sortDir;
      if (sortBy === 'role') return String(a.role || 'faculty').localeCompare(String(b.role || 'faculty')) * sortDir;
      return String(a.name || '').localeCompare(String(b.name || '')) * sortDir;
    });

    const totalCount = filtered.length;
    const start = (page - 1) * limit;
    const rows = filtered.slice(start, start + limit).map((u: any) => {
      const { passwordHash: _ph, password: _pw, ...safe } = u;
      const lastPay = payments
        .filter((p) => p.user_id === u.id && p.status === 'success')
        .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0];
      return {
        ...safe,
        role: u.role || 'faculty',
        lastPurchase: lastPay ? { packName: lastPay.pack_name, date: lastPay.paid_at || lastPay.created_at } : null
      };
    });

    res.json({
      users: rows,
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1
    });
  });

  app.post('/api/admin/users', requireAdminPerm('roles_write'), (req, res) => {
    const { name, email, username, role = 'faculty', designation, department, institution, location, password } = req.body || {};
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required.' });
    }
    const profs = initData();
    const id = `usr-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const newUser: any = {
      id,
      userId: id,
      name: String(name).trim(),
      email: String(email).trim(),
      username: username ? String(username).trim() : id,
      role,
      approvalStatus: role === 'organisation' ? 'Approved' : undefined,
      isDemo: isDemoMode(),
      passwordHash: hashPassword(String(password || '123456')),
      designation: designation || (role === 'candidate' ? 'Research Candidate' : role === 'organisation' ? 'Institution' : 'Faculty Member'),
      shortRole: designation || 'Member',
      department: department || 'General',
      institution: institution || 'Academic Institution',
      location: location || 'Chennai, Tamil Nadu',
      avatar: '',
      phone: '',
      languages: ['English'],
      gender: 'Male',
      degree: 'PhD',
      degreeDetail: 'PhD',
      major: 'CSE',
      experienceYears: 1,
      institutionsCount: 1,
      researchInterests: [],
      about: '',
      credits: 10,
      creditsSpent: 0,
      plan: 'Free Plan',
      stats: { experienceYears: 1, researchPapers: 0, achievements: 0, presentations: 0, projectsGrants: 0 },
      quickHighlights: [],
      recentAchievements: [],
      degreeInfo: [],
      workingInfo: { experienceYears: 1, institutionsCount: 1, experiences: [] },
      achievements: [],
      researchPapers: [],
      paperPresentations: [],
      projectsGrants: [],
      photos: [],
      socialProfiles: {},
      createdAt: new Date().toISOString()
    };
    profs.unshift(newUser);
    saveData(profs);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: newUser.name,
      targetId: newUser.id,
      details: `${admin.adminName} created ${role} account ${newUser.name}`
    });
    emitAdminEvent('user_registered', { role, timestamp: newUser.createdAt });
    res.status(201).json({ success: true, user: newUser });
  });

  app.patch('/api/admin/users/:id/role', requireAdminPerm('roles_write'), (req, res) => {
    const idx = findProfessorIndex(req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });
    const nextRole = String(req.body?.role || '');
    if (!['candidate', 'faculty', 'organisation'].includes(nextRole)) {
      return res.status(400).json({ error: 'Invalid role.' });
    }
    const profs = initData();
    const prevRole = profs[idx].role || 'faculty';
    profs[idx].role = nextRole as any;
    saveData(profs);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'PROFILE_CUSTOMIZED',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: profs[idx].name,
      targetId: profs[idx].id,
      details: `${admin.adminName} changed ${profs[idx].name}'s role from ${prevRole} to ${nextRole}`
    });
    res.json({ success: true, user: profs[idx] });
  });

  app.patch('/api/admin/users/:id/status', requireAdminPerm('roles_write'), (req, res) => {
    const idx = findProfessorIndex(req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });
    const status = req.body?.status === 'suspended' ? 'suspended' : 'active';
    const profs = initData();
    (profs[idx] as any).accountStatus = status;
    saveData(profs);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: profs[idx].name,
      targetId: profs[idx].id,
      details: `${admin.adminName} marked ${profs[idx].name} as ${status}`
    });
    res.json({ success: true, status });
  });

  app.post('/api/admin/users/:id/reset-password', requireAdminPerm('roles_write'), (req, res) => {
    const idx = findProfessorIndex(req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });
    const tempPassword = String(req.body?.newPassword || '123456');
    const profs = initData();
    profs[idx].passwordHash = hashPassword(tempPassword);
    saveData(profs);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: profs[idx].name,
      targetId: profs[idx].id,
      details: `${admin.adminName} reset password for ${profs[idx].name}`
    });
    res.json({ success: true });
  });

  app.post('/api/admin/users/bulk-suspend', requireAdminPerm('roles_write'), (req, res) => {
    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const profs = initData();
    let count = 0;
    for (const p of profs) {
      if (ids.includes(p.id)) {
        (p as any).accountStatus = 'suspended';
        count++;
      }
    }
    saveData(profs);
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      details: `${admin.adminName} suspended ${count} user(s) in bulk`
    });
    res.json({ success: true, updated: count });
  });

  // ============================================================================
  // PART 2.3 & 2.4: PAYMENT HISTORY & CREDIT LEDGER (ADMIN)
  // ============================================================================
  app.get('/api/admin/payments', requireAdminPerm('payments'), (req, res) => {
    const demo = isDemoMode();
    const all = paymentsStore.read().filter((p) => (demo ? p.isDemo === true : !p.isDemo));
    const status = String(req.query.status || 'all').toLowerCase();
    const pack = String(req.query.pack || 'all').toLowerCase();
    const role = String(req.query.role || 'all').toLowerCase();
    const method = String(req.query.method || 'all').toLowerCase();
    const search = String(req.query.search || '').toLowerCase().trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));

    const filtered = all
      .filter((p) => {
        if (status !== 'all' && p.status !== status) return false;
        if (pack !== 'all' && p.pack_id !== pack) return false;
        if (role !== 'all' && p.user_role !== role) return false;
        if (method !== 'all' && p.method !== method) return false;
        if (search) {
          const hay = `${p.user_name} ${p.user_email} ${p.id} ${p.receipt_number} ${p.razorpay_payment_id || ''}`.toLowerCase();
          if (!hay.includes(search)) return false;
        }
        return true;
      })
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

    const now = Date.now();
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const successful = all.filter((p) => p.status === 'success');
    const failedCount = all.filter((p) => p.status === 'failed').length;
    const totalRevPaise = successful.reduce((acc, p) => acc + p.total, 0);
    const todayRevPaise = successful
      .filter((p) => Date.parse(p.paid_at || p.created_at) >= todayStart.getTime())
      .reduce((acc, p) => acc + p.total, 0);

    const start = (page - 1) * limit;
    res.json({
      payments: filtered.slice(start, start + limit),
      totalCount: filtered.length,
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit) || 1,
      summary: {
        totalRevenueInr: Math.round(totalRevPaise / 100),
        paymentsTodayInr: Math.round(todayRevPaise / 100),
        successCount: successful.length,
        failedCount,
        averageOrderInr: successful.length ? Math.round(totalRevPaise / successful.length / 100) : 0,
        creditsSold: successful.reduce((acc, p) => acc + p.credits, 0)
      }
    });
  });

  app.get('/api/admin/credit-ledger', requireAdminPerm('credits_read'), (req, res) => {
    const demo = isDemoMode();
    const all = ledgerStore.read().filter((l) => (demo ? l.isDemo === true : !l.isDemo));
    const type = String(req.query.type || 'all');
    const role = String(req.query.role || 'all');
    const userId = String(req.query.userId || '');
    const search = String(req.query.search || '').toLowerCase().trim();
    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || '25'), 10) || 25));

    const filtered = all
      .filter((l) => {
        if (type !== 'all' && l.type !== type) return false;
        if (role !== 'all' && l.user_role !== role) return false;
        if (userId && l.user_id !== userId) return false;
        if (search && !`${l.user_name} ${l.description}`.toLowerCase().includes(search)) return false;
        return true;
      })
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));

    const users = initData().filter((u) => (demo ? u.isDemo === true : !u.isDemo));
    const sold = all.filter((l) => l.type === 'purchase').reduce((acc, l) => acc + l.amount, 0);
    const spent = all.filter((l) => l.amount < 0 && l.type !== 'refund').reduce((acc, l) => acc + Math.abs(l.amount), 0);
    const refunded = all.filter((l) => l.type === 'refund').reduce((acc, l) => acc + Math.abs(l.amount), 0);
    const outstanding = users.reduce((acc, u) => acc + (u.credits || 0), 0);

    const roleSpend: Record<string, number> = {};
    all.filter((l) => l.amount < 0).forEach((l) => {
      roleSpend[l.user_role] = (roleSpend[l.user_role] || 0) + Math.abs(l.amount);
    });
    const topSpendingRole = Object.entries(roleSpend).sort((a, b) => b[1] - a[1])[0]?.[0] || 'faculty';

    const start = (page - 1) * limit;
    res.json({
      entries: filtered.slice(start, start + limit),
      totalCount: filtered.length,
      page,
      limit,
      totalPages: Math.ceil(filtered.length / limit) || 1,
      summary: { sold, spent, refunded, outstanding, topSpendingRole }
    });
  });

  app.post('/api/admin/credits/adjust', requireAdminPerm('credits_adjust'), (req, res) => {
    const { userId, amount, reason } = req.body || {};
    const delta = parseInt(String(amount), 10);
    if (!userId || Number.isNaN(delta) || delta === 0 || !String(reason || '').trim()) {
      return res.status(400).json({ error: 'userId, non-zero integer amount, and reason are required.' });
    }
    const idx = findProfessorIndex(String(userId));
    if (idx === -1) return res.status(404).json({ error: 'User not found.' });
    const profs = initData();
    const prev = profs[idx].credits ?? 0;
    const next = Math.max(0, prev + delta);
    profs[idx].credits = next;
    saveData(profs);

    const admin = (req as any).adminSession;
    const ledger = ledgerStore.read();
    const entry: CreditLedgerEntry = {
      id: `led-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      user_id: profs[idx].id,
      user_name: profs[idx].name,
      user_role: profs[idx].role || 'faculty',
      type: 'admin_adjustment',
      amount: next - prev,
      balance_after: next,
      description: String(reason).trim(),
      admin_name: admin.adminName,
      isDemo: profs[idx].isDemo,
      created_at: new Date().toISOString()
    };
    ledger.unshift(entry);
    ledgerStore.write(ledger);

    addAuditLog({
      category: 'credit',
      eventType: delta > 0 ? 'CREDIT_ADDED' : 'CREDIT_SPENT',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: profs[idx].name,
      targetId: profs[idx].id,
      creditsBalance: next,
      details: `${admin.adminName} adjusted ${profs[idx].name}'s credits by ${delta > 0 ? `+${delta}` : delta} (${reason})`
    });

    res.json({ success: true, balance: next, entry });
  });

  // ============================================================================
  // PART 3 & 4: RAZORPAY CHECKOUT, VERIFY, WEBHOOK, RECEIPTS & REFUNDS
  // ============================================================================
  app.get('/api/payments/config', (_req, res) => {
    const s = settingsStore.read();
    res.json({
      paymentsMode: process.env.PAYMENTS_MODE === 'live' ? 'live' : 'test',
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
      packs: s.packs.filter((p) => p.active),
      gstPercent: s.gstPercent,
      businessName: s.businessName,
      businessAddress: s.businessAddress,
      gstin: s.gstin
    });
  });

  app.post('/api/payments/create-order', async (req, res) => {
    const headerToken = String(req.headers['x-admin-token'] || '').trim();
    const token = headerToken || extractBearerToken(req);
    const user = verifyAuthToken(token);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    // Rate limit: 10 orders per user per hour
    const now = Date.now();
    const timestamps = (orderRateMap.get(user.id) || []).filter((t) => now - t < 3600 * 1000);
    if (timestamps.length >= 10) {
      return res.status(429).json({ error: 'Order limit reached (10 per hour). Please try again later.' });
    }
    timestamps.push(now);
    orderRateMap.set(user.id, timestamps);

    const { packId, customAmountInr } = req.body || {};
    const s = settingsStore.read();
    let totalInr = 0;
    let credits = 0;
    let packName = 'Custom Credits';
    let resolvedPackId = 'custom';

    if (packId && packId !== 'custom') {
      const pack = s.packs.find((p) => p.id === packId && p.active);
      if (!pack) return res.status(400).json({ error: 'Invalid or inactive credit package.' });
      totalInr = pack.priceInr;
      credits = pack.credits;
      packName = pack.name;
      resolvedPackId = pack.id;
    } else {
      const amt = Number(customAmountInr);
      if (!Number.isFinite(amt) || amt < 39 || amt > 5000) {
        return res.status(400).json({ error: 'Custom amount must be between ₹39 and ₹5,000.' });
      }
      totalInr = Math.round(amt);
      credits = Math.floor(totalInr / 3.9);
    }

    const totalPaise = Math.round(totalInr * 100);
    const basePaise = Math.round(totalPaise / (1 + s.gstPercent / 100));
    const gstPaise = totalPaise - basePaise;

    const prof = findProfessor(user.id);
    const payments = paymentsStore.read();
    const seq = String(payments.length + 101).padStart(6, '0');
    const internalId = `pay-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const receiptNumber = `RCPT-2026-${seq}`;
    let orderId = `order_test_${Date.now()}`;

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (keyId && keySecret && !keyId.startsWith('rzp_test_demo')) {
      try {
        const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: totalPaise, currency: 'INR', receipt: receiptNumber })
        });
        if (rzpRes.ok) {
          const rzpOrder = await rzpRes.json();
          if (rzpOrder?.id) orderId = rzpOrder.id;
        }
      } catch {
        // Fallback to local test order in dev
      }
    }

    const record: PaymentRecord = {
      id: internalId,
      receipt_number: receiptNumber,
      user_id: user.id,
      user_name: prof?.name || user.email || 'User',
      user_role: prof?.role || user.role || 'faculty',
      user_email: prof?.email || user.email || '',
      pack_id: resolvedPackId,
      pack_name: packName,
      credits,
      base_amount: basePaise,
      gst_amount: gstPaise,
      total: totalPaise,
      refund_amount: 0,
      currency: 'INR',
      method: 'razorpay',
      status: 'created',
      razorpay_order_id: orderId,
      isDemo: prof?.isDemo ?? isDemoMode(),
      created_at: new Date().toISOString()
    };

    payments.unshift(record);
    paymentsStore.write(payments);

    res.json({
      paymentId: internalId,
      orderId,
      amount: totalPaise,
      amountPaise: totalPaise,
      credits,
      packName,
      currency: 'INR',
      keyId: keyId || 'rzp_test_demo',
      paymentsMode: process.env.PAYMENTS_MODE === 'live' ? 'live' : 'test',
      prefill: {
        name: record.user_name,
        email: record.user_email
      }
    });
  });

  function settlePaymentSuccess(
    orderId: string,
    gatewayPaymentId: string,
    method = 'upi',
    methodDetail = 'Razorpay Checkout'
  ): { payment: PaymentRecord; alreadySettled: boolean; newBalance: number } | null {
    const payments = paymentsStore.read();
    // Idempotency: check if gatewayPaymentId already settled
    const dup = payments.find((p) => p.razorpay_payment_id === gatewayPaymentId && p.status === 'success');
    if (dup) {
      const u = findProfessor(dup.user_id);
      return { payment: dup, alreadySettled: true, newBalance: dup.balance_after ?? u?.credits ?? 0 };
    }

    const idx = payments.findIndex((p) => p.razorpay_order_id === orderId);
    if (idx === -1) return null;
    const pay = payments[idx];
    if (pay.status === 'success') {
      const u = findProfessor(pay.user_id);
      return { payment: pay, alreadySettled: true, newBalance: pay.balance_after ?? u?.credits ?? 0 };
    }

    const profs = initData();
    const uIdx = profs.findIndex((p) => p.id === pay.user_id);
    const prevBal = uIdx !== -1 ? (profs[uIdx].credits ?? 0) : 0;
    const newBal = prevBal + pay.credits;
    if (uIdx !== -1) {
      profs[uIdx].credits = newBal;
      saveData(profs);
    }
    if (uIdx !== -1) {
      profs[uIdx].credits = newBal;
      saveData(profs);
    }

    const ledgerId = `led-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`;
    const ledger = ledgerStore.read();
    ledger.unshift({
      id: ledgerId,
      user_id: pay.user_id,
      user_name: pay.user_name,
      user_role: pay.user_role,
      type: 'purchase',
      amount: pay.credits,
      balance_after: newBal,
      related_id: pay.id,
      description: `${pay.pack_name} purchase (${pay.credits} credits)`,
      isDemo: pay.isDemo,
      created_at: new Date().toISOString()
    });
    ledgerStore.write(ledger);

    pay.status = 'success';
    pay.razorpay_payment_id = gatewayPaymentId;
    pay.method = method;
    pay.method_detail = methodDetail;
    pay.paid_at = new Date().toISOString();
    pay.ledger_entry_id = ledgerId;
    pay.balance_after = newBal;
    payments[idx] = pay;
    paymentsStore.write(payments);

    addAuditLog({
      category: 'credit',
      eventType: 'CREDIT_ADDED',
      userName: pay.user_name,
      userRole: pay.user_role,
      userId: pay.user_id,
      creditsBalance: newBal,
      details: `${pay.user_name} purchased ${pay.credits} credits (₹${Math.round(pay.total / 100)})`
    });
    emitAdminEvent('payment_success', {
      role: pay.user_role,
      amount: pay.total,
      credits: pay.credits,
      timestamp: pay.paid_at,
      payment: pay
    });

    return { payment: pay, alreadySettled: false, newBalance: newBal };
  }

  app.post('/api/payments/verify', (req, res) => {
    const headerToken = String(req.headers['x-admin-token'] || '').trim();
    const token = headerToken || extractBearerToken(req);
    const user = verifyAuthToken(token);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, method, methodDetail } = req.body || {};
    if (!razorpay_order_id || !razorpay_payment_id) {
      return res.status(400).json({ error: 'Order ID and payment ID are required.' });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || '';
    const isTestMode = process.env.PAYMENTS_MODE !== 'live';
    if (secret) {
      const expectedSig = crypto
        .createHmac('sha256', secret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');
      if (razorpay_signature !== expectedSig && !(isTestMode && razorpay_signature === 'test_signature')) {
        return res.status(400).json({ error: 'Invalid payment signature.' });
      }
    } else if (!isTestMode) {
      return res.status(500).json({ error: 'Payment verification secret not configured.' });
    }

    const settled = settlePaymentSuccess(
      String(razorpay_order_id),
      String(razorpay_payment_id),
      String(method || 'upi'),
      String(methodDetail || 'Razorpay Checkout')
    );
    if (!settled) return res.status(404).json({ error: 'Payment order not found.' });

    res.json({
      success: true,
      alreadySettled: settled.alreadySettled,
      credits: settled.newBalance,
      creditsAdded: settled.payment.credits,
      payment: settled.payment
    });
  });

  app.post('/api/payments/fail', (req, res) => {
    const headerToken = String(req.headers['x-admin-token'] || '').trim();
    const token = headerToken || extractBearerToken(req);
    const user = verifyAuthToken(token);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    const { orderId, status = 'failed', failureCode, failureReason } = req.body || {};
    const payments = paymentsStore.read();
    const idx = payments.findIndex((p) => p.razorpay_order_id === orderId && p.user_id === user.id);
    if (idx !== -1 && payments[idx].status === 'created') {
      const nowIso = new Date().toISOString();
      payments[idx].status = status === 'cancelled' ? 'cancelled' : 'failed';
      if (payments[idx].status === 'cancelled') payments[idx].cancelled_at = nowIso;
      else payments[idx].failed_at = nowIso;
      payments[idx].failure_code = failureCode || 'PAYMENT_CANCELLED';
      payments[idx].failure_reason = failureReason || 'Payment was cancelled or failed at checkout.';
      paymentsStore.write(payments);
      emitAdminEvent('payment_failed', {
        role: payments[idx].user_role,
        amount: payments[idx].total,
        timestamp: nowIso,
        payment: payments[idx]
      });
    }
    res.json({ success: true });
  });

  app.post('/api/payments/webhook', (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const sig = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as any).rawBody || JSON.stringify(req.body || {});
    if (webhookSecret) {
      const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
      if (sig !== expected) {
        appendSecurityLog({
          eventType: 'WEBHOOK_INVALID_SIGNATURE',
          adminName: 'System',
          ip: String(req.ip || 'unknown'),
          device: 'Razorpay Webhook',
          details: 'Rejected webhook with invalid X-Razorpay-Signature'
        });
        return res.status(400).json({ error: 'Invalid webhook signature' });
      }
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity || {};
    if (event === 'payment.captured' && entity.order_id && entity.id) {
      settlePaymentSuccess(entity.order_id, entity.id, entity.method || 'upi', entity.bank || entity.wallet || 'Razorpay');
    } else if (event === 'payment.failed' && entity.order_id) {
      const payments = paymentsStore.read();
      const idx = payments.findIndex((p) => p.razorpay_order_id === entity.order_id);
      if (idx !== -1 && payments[idx].status === 'created') {
        payments[idx].status = 'failed';
        payments[idx].failed_at = new Date().toISOString();
        payments[idx].failure_code = entity.error_code || 'GATEWAY_FAILED';
        payments[idx].failure_reason = entity.error_description || 'Payment failed at gateway.';
        paymentsStore.write(payments);
        emitAdminEvent('payment_failed', { role: payments[idx].user_role, amount: payments[idx].total, timestamp: payments[idx].failed_at });
      }
    } else if (event === 'refund.processed') {
      const refundEntity = req.body?.payload?.refund?.entity || {};
      const payments = paymentsStore.read();
      const idx = payments.findIndex((p) => p.razorpay_payment_id === refundEntity.payment_id);
      if (idx !== -1) {
        payments[idx].status = 'refunded';
        payments[idx].refunded_at = new Date().toISOString();
        payments[idx].refund_amount = refundEntity.amount || payments[idx].total;
        paymentsStore.write(payments);
      }
    }

    appendSecurityLog({
      eventType: 'RAZORPAY_WEBHOOK',
      adminName: 'System',
      ip: String(req.ip || 'unknown'),
      device: 'Razorpay Webhook',
      details: `Processed webhook event: ${event || 'unknown'}`
    });
    res.json({ status: 'ok' });
  });

  app.get('/api/payments/my', (req, res) => {
    const headerToken = String(req.headers['x-admin-token'] || '').trim();
    const token = headerToken || extractBearerToken(req);
    const user = verifyAuthToken(token);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    const my = paymentsStore
      .read()
      .filter((p) => p.user_id === user.id)
      .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
    res.json({ payments: my });
  });

  app.post('/api/admin/payments/:id/refund', requireAdminPerm('refunds'), (req, res) => {
    const { reason, overrideSpent } = req.body || {};
    if (!String(reason || '').trim()) {
      return res.status(400).json({ error: 'Refund reason is required.' });
    }
    const payments = paymentsStore.read();
    const idx = payments.findIndex((p) => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Payment not found.' });
    const pay = payments[idx];
    if (pay.status !== 'success') {
      return res.status(400).json({ error: 'Only successful, unrefunded payments can be refunded.' });
    }

    const profs = initData();
    const uIdx = profs.findIndex((p) => p.id === pay.user_id);
    const currentBal = uIdx !== -1 ? (profs[uIdx].credits ?? 0) : 0;
    if (currentBal < pay.credits && !overrideSpent) {
      return res.status(400).json({
        requiresOverride: true,
        error: 'Credits from this purchase have already been partially spent. Confirm override to refund.'
      });
    }

    const nextBal = Math.max(0, currentBal - pay.credits);
    if (uIdx !== -1) {
      profs[uIdx].credits = nextBal;
      saveData(profs);
    }

    const admin = (req as any).adminSession;
    const ledger = ledgerStore.read();
    ledger.unshift({
      id: `led-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      user_id: pay.user_id,
      user_name: pay.user_name,
      user_role: pay.user_role,
      type: 'refund',
      amount: -(currentBal - nextBal),
      balance_after: nextBal,
      related_id: pay.id,
      description: `Refund: ${reason}`,
      admin_name: admin.adminName,
      isDemo: pay.isDemo,
      created_at: new Date().toISOString()
    });
    ledgerStore.write(ledger);

    pay.status = 'refunded';
    pay.refunded_at = new Date().toISOString();
    pay.refund_amount = pay.total;
    payments[idx] = pay;
    paymentsStore.write(payments);

    addAuditLog({
      category: 'credit',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: pay.user_name,
      details: `${admin.adminName} issued refund for ${pay.receipt_number} (${reason})`
    });
    appendSecurityLog({
      eventType: 'REFUND_ISSUED',
      adminName: admin.adminName,
      adminEmail: admin.adminEmail,
      ip: String(req.ip || 'unknown'),
      device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
      details: `Refunded ${pay.receipt_number} (₹${Math.round(pay.total / 100)}): ${reason}`
    });
    emitAdminEvent('refund_issued', { role: pay.user_role, amount: pay.total, timestamp: pay.refunded_at, payment: pay });

    res.json({ success: true, payment: pay });
  });

  app.post('/api/admin/payments/:id/resend-receipt', requireAdminPerm('payments'), (req, res) => {
    const pay = paymentsStore.read().find((p) => p.id === req.params.id);
    if (!pay) return res.status(404).json({ error: 'Payment not found.' });
    if (pay.status !== 'success') return res.status(400).json({ error: 'Receipts can only be sent for successful payments.' });
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: pay.user_name,
      details: `${admin.adminName} resent receipt ${pay.receipt_number} to ${pay.user_email}`
    });
    res.json({ success: true, message: `Receipt ${pay.receipt_number} queued for ${pay.user_email}` });
  });

  // ============================================================================
  // PART 5: ADMIN ACCOUNTS, APPROVALS, SETTINGS, REPORTS, ANNOUNCEMENTS, SECURITY
  // ============================================================================
  app.get('/api/admin/accounts', requireAdminPerm('admin_accounts'), (_req, res) => {
    const list = adminAccountsStore.read().map(({ passwordHash: _p, totpSecret: _s, recoveryCodes: _r, ...safe }) => safe);
    res.json({ accounts: list });
  });

  app.post('/api/admin/accounts', requireAdminPerm('admin_accounts'), (req, res) => {
    const { name, email, role, password } = req.body || {};
    if (!name || !email || !['super_admin', 'finance', 'support', 'content_editor'].includes(role)) {
      return res.status(400).json({ error: 'Valid name, email, and role are required.' });
    }
    const list = adminAccountsStore.read();
    if (list.some((a) => a.email.toLowerCase() === String(email).toLowerCase())) {
      return res.status(409).json({ error: 'An admin with this email already exists.' });
    }
    const acct: AdminAccount = {
      id: `admin-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      passwordHash: hashPassword(String(password || '123456')),
      role,
      status: 'active',
      mustChangePassword: true,
      totpEnabled: false,
      tokenVersion: 1,
      created_at: new Date().toISOString()
    };
    list.push(acct);
    adminAccountsStore.write(list);
    const admin = (req as any).adminSession;
    appendSecurityLog({
      eventType: 'ADMIN_ACCOUNT_CREATED',
      adminName: admin.adminName,
      adminEmail: admin.adminEmail,
      ip: String(req.ip || 'unknown'),
      device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
      details: `Created admin ${acct.email} (${acct.role})`
    });
    const { passwordHash: _p, ...safe } = acct;
    res.status(201).json({ success: true, account: safe });
  });

  app.patch('/api/admin/accounts/:id', requireAdminPerm('admin_accounts'), (req, res) => {
    const list = adminAccountsStore.read();
    const acct = list.find((a) => a.id === req.params.id);
    if (!acct) return res.status(404).json({ error: 'Admin account not found.' });
    if (req.body?.role) acct.role = req.body.role;
    if (req.body?.status) acct.status = req.body.status;
    if (req.body?.reset2fa) {
      acct.totpEnabled = false;
      acct.totpSecret = undefined;
      acct.recoveryCodes = undefined;
    }
    adminAccountsStore.write(list);
    const admin = (req as any).adminSession;
    appendSecurityLog({
      eventType: 'ADMIN_ACCOUNT_UPDATED',
      adminName: admin.adminName,
      adminEmail: admin.adminEmail,
      ip: String(req.ip || 'unknown'),
      device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
      details: `Updated admin ${acct.email} (role=${acct.role}, status=${acct.status})`
    });
    res.json({ success: true });
  });

  app.get('/api/admin/approvals', requireAdminPerm('approvals'), (_req, res) => {
    const demo = isDemoMode();
    const pending = initData().filter(
      (u) =>
        (demo ? u.isDemo === true : !u.isDemo) &&
        u.role === 'organisation' &&
        u.approvalStatus === 'Pending approval'
    );
    res.json({ organisations: pending });
  });

  app.post('/api/admin/approvals/:id/decide', requireAdminPerm('approvals'), (req, res) => {
    const { decision, reason } = req.body || {};
    const idx = findProfessorIndex(req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Organisation not found.' });
    const profs = initData();
    const org = profs[idx];
    if (decision === 'approve') org.approvalStatus = 'Approved';
    else if (decision === 'reject') org.approvalStatus = 'Rejected';
    else if (decision === 'request_info') org.approvalStatus = 'Pending approval';
    else return res.status(400).json({ error: 'Invalid decision.' });
    (org as any).approvalNote = reason || '';
    saveData(profs);

    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: org.name,
      targetId: org.id,
      details: `${admin.adminName} ${decision}d organisation ${org.name}${reason ? ` (${reason})` : ''}`
    });
    emitAdminEvent('approval_decided', {
      orgId: org.id,
      decision,
      timestamp: new Date().toISOString()
    });
    res.json({ success: true, approvalStatus: org.approvalStatus });
  });

  app.get('/api/site/settings', (_req, res) => {
    const s = settingsStore.read();
    res.json({
      connectionCost: s.connectionCost,
      profileViewCost: s.profileViewCost,
      packs: s.packs.filter((p) => p.active),
      gstPercent: s.gstPercent,
      allowSignups: s.allowSignups,
      maintenanceMode: s.maintenanceMode,
      maintenanceMessage: s.maintenanceMessage
    });
  });

  app.get('/api/admin/settings', requireAdminPerm('settings'), (_req, res) => {
    res.json({
      settings: settingsStore.read(),
      demoMode: isDemoMode()
    });
  });

  app.put('/api/admin/settings', requireAdminPerm('settings'), (req, res) => {
    const prev = settingsStore.read();
    const admin = (req as any).adminSession;
    const next: PlatformSettings = {
      ...prev,
      ...req.body,
      updatedAt: new Date().toISOString(),
      updatedBy: admin.adminName
    };
    settingsStore.write(next);
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      details: `${admin.adminName} updated platform settings (connectionCost=${next.connectionCost}, maintenance=${next.maintenanceMode})`
    });
    appendSecurityLog({
      eventType: 'SETTINGS_UPDATED',
      adminName: admin.adminName,
      adminEmail: admin.adminEmail,
      ip: String(req.ip || 'unknown'),
      device: String(req.headers['user-agent'] || 'unknown').slice(0, 80),
      details: `Updated settings (prevCost=${prev.connectionCost} -> nextCost=${next.connectionCost})`
    });
    res.json({ success: true, settings: next });
  });

  app.post('/api/reports', (req, res) => {
    const headerToken = String(req.headers['x-admin-token'] || '').trim();
    const token = headerToken || extractBearerToken(req);
    const user = verifyAuthToken(token);
    if (!user) return res.status(401).json({ error: 'Authentication required.' });
    const { reportedId, reason, note } = req.body || {};
    if (!reportedId || !reason) return res.status(400).json({ error: 'reportedId and reason are required.' });
    const list = reportsStore.read();
    if (list.some((r) => r.reported_id === reportedId && r.reporter_id === user.id && (r.status === 'Open' || r.status === 'Reviewing'))) {
      return res.status(409).json({ error: 'You already have an open report for this profile.' });
    }
    const target = findProfessor(String(reportedId));
    const reporter = findProfessor(user.id);
    const report: ModerationReport = {
      id: `rep-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      reported_id: String(reportedId),
      reported_name: target?.name || 'Profile',
      reporter_id: user.id,
      reporter_name: reporter?.name || user.email || 'User',
      reason: String(reason),
      note: note ? String(note) : '',
      status: 'Open',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    list.unshift(report);
    reportsStore.write(list);
    emitAdminEvent('report_created', { report, timestamp: report.created_at });
    res.status(201).json({ success: true, report });
  });

  app.get('/api/admin/reports', requireAdminPerm('reports'), (_req, res) => {
    res.json({ reports: reportsStore.read() });
  });

  app.patch('/api/admin/reports/:id', requireAdminPerm('reports'), (req, res) => {
    const { action } = req.body || {};
    const list = reportsStore.read();
    const rep = list.find((r) => r.id === req.params.id);
    if (!rep) return res.status(404).json({ error: 'Report not found.' });
    rep.admin_action = action;
    rep.status = action === 'dismiss' ? 'Dismissed' : 'Resolved';
    rep.updated_at = new Date().toISOString();
    reportsStore.write(list);
    if (action === 'suspend') {
      const profs = initData();
      const target = profs.find((p) => p.id === rep.reported_id);
      if (target) {
        (target as any).accountStatus = 'suspended';
        saveData(profs);
      }
    }
    const admin = (req as any).adminSession;
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      targetName: rep.reported_name,
      details: `${admin.adminName} ${action}d report on ${rep.reported_name}`
    });
    res.json({ success: true, report: rep });
  });

  app.get('/api/admin/announcements', requireAdminPerm('announcements'), (_req, res) => {
    res.json({ announcements: announcementsStore.read() });
  });

  app.post('/api/admin/announcements', requireAdminPerm('announcements'), (req, res) => {
    const { title, body, audience = 'all', sendEmail = false } = req.body || {};
    if (!title || !body) return res.status(400).json({ error: 'Title and body are required.' });
    const users = initData().filter((u) => audience === 'all' || (u.role || 'faculty') === audience);
    const admin = (req as any).adminSession;
    const item: AnnouncementRecord = {
      id: `ann-${Date.now()}`,
      title: String(title),
      body: String(body),
      audience,
      sendEmail: Boolean(sendEmail),
      recipientCount: users.length,
      created_by: admin.adminName,
      created_at: new Date().toISOString()
    };
    const list = announcementsStore.read();
    list.unshift(item);
    announcementsStore.write(list);
    addAuditLog({
      category: 'admin',
      eventType: 'SYSTEM',
      userName: admin.adminName,
      userRole: 'Admin',
      details: `${admin.adminName} sent announcement "${item.title}" to ${item.recipientCount} (${audience})`
    });
    res.status(201).json({ success: true, announcement: item });
  });

  app.get('/api/admin/security-logs', requireAdminPerm('security'), (req, res) => {
    const search = String(req.query.search || '').toLowerCase().trim();
    const list = securityLogsStore.read().filter((l) => {
      if (!search) return true;
      return `${l.eventType} ${l.adminName} ${l.adminEmail || ''} ${l.details}`.toLowerCase().includes(search);
    });
    res.json({ logs: list });
  });
}
