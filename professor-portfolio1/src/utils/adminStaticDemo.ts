import { DEMO_ACCOUNTS_DATA } from '../config/demoAccounts';

export function isStaticAdminToken(token?: string | null): boolean {
  return token === 'demo-admin-static';
}

export function getStaticAdminDashboard() {
  const users = DEMO_ACCOUNTS_DATA;
  const candidates = users.filter((u) => u.role === 'candidate').length;
  const faculty = users.filter((u) => u.role === 'faculty').length;
  const orgs = users.filter((u) => u.role === 'organisation').length;

  return {
    demoMode: true,
    kpis: {
      totalUsers: users.length,
      roleSplit: { candidate: candidates, faculty, organisation: orgs },
      totalUsersDelta: 12,
      newSignups: 3,
      newSignupsDelta: 20,
      activeUsers: users.length,
      activeUsersDelta: 8,
      pendingApprovals: 0,
      revenueInr: 697,
      revenueDelta: 15,
      creditsSold: 230,
      creditsSoldDelta: 18,
      creditsSpent: 21,
      creditsSpentDelta: 5,
      connectionsFormed: 2,
      connectionsDelta: 10
    },
    charts: {
      signupsOverTime: [
        { label: 'Week 1', candidate: 1, faculty: 1, organisation: 1 },
        { label: 'Week 2', candidate: 1, faculty: 1, organisation: 1 },
        { label: 'Week 3', candidate: 1, faculty: 1, organisation: 1 },
        { label: 'Week 4', candidate: 0, faculty: 0, organisation: 0 }
      ],
      revenueOverTime: [
        { label: 'Week 1', revenueInr: 99 },
        { label: 'Week 2', revenueInr: 299 },
        { label: 'Week 3', revenueInr: 299 },
        { label: 'Week 4', revenueInr: 0 }
      ],
      creditsPurchasedVsSpent: [
        { label: 'Week 1', purchased: 30, spent: 10 },
        { label: 'Week 2', purchased: 100, spent: 11 },
        { label: 'Week 3', purchased: 100, spent: 0 },
        { label: 'Week 4', purchased: 0, spent: 0 }
      ],
      usersByRole: [
        { role: 'Candidate', count: candidates, color: '#2557B7' },
        { role: 'Faculty', count: faculty, color: '#52268A' },
        { role: 'Organisation', count: orgs, color: '#12805C' }
      ],
      activityLast60Mins: [1, 2, 1, 3, 2, 1, 0, 2, 1, 2, 1, 3].map((count, i) => ({
        label: `-${(11 - i) * 5}m`,
        count
      }))
    },
    needsAttention: {
      pendingOrganisations: 0,
      failedPayments24h: 0,
      suspendedAccounts: 0,
      zeroCreditConnectAttempts: 0,
      openReports: 0
    },
    recentActivity: getStaticAuditLogs().slice(0, 8),
    recentPayments: getStaticPayments().slice(0, 8)
  };
}

export function getStaticAdminUsers() {
  return DEMO_ACCOUNTS_DATA.map((u) => ({
    id: u.id,
    name: u.displayName,
    email: u.email,
    username: u.username,
    role: u.role,
    designation: u.designation || u.highestQualification || u.organisationType || '',
    institution: u.institution || u.location || '',
    location: u.location || '',
    credits: u.credits ?? 30,
    photo: (u as any).photo || (u as any).avatar || '',
    status: 'active',
    lastPurchase: null
  }));
}

export function getStaticPayments() {
  const now = new Date().toISOString();
  return [
    {
      id: 'pay-demo-1',
      receipt_number: 'RCPT-2026-000101',
      user_id: 'demo-fac-ramesh',
      user_name: 'Dr. Ramesh Kumar',
      user_email: 'ramesh.faculty@professorportfolio.in',
      user_role: 'faculty',
      pack_id: 'popular',
      pack_name: 'Popular Pack',
      credits: 30,
      amount: 8390,
      gst_amount: 1510,
      total: 9900,
      method: 'upi',
      status: 'success',
      razorpay_order_id: 'order_demo_101',
      razorpay_payment_id: 'pay_demo_101',
      paid_at: now,
      created_at: now
    },
    {
      id: 'pay-demo-2',
      receipt_number: 'RCPT-2026-000102',
      user_id: 'demo-org-srimurugan',
      user_name: 'Sri Murugan Engineering College',
      user_email: 'srimurugan.org@professorportfolio.in',
      user_role: 'organisation',
      pack_id: 'pro',
      pack_name: 'Pro Pack',
      credits: 100,
      amount: 25339,
      gst_amount: 4561,
      total: 29900,
      method: 'card',
      status: 'success',
      razorpay_order_id: 'order_demo_102',
      razorpay_payment_id: 'pay_demo_102',
      paid_at: now,
      created_at: now
    }
  ];
}

export function getStaticCreditLedger() {
  const now = new Date().toISOString();
  return [
    {
      id: 'led-demo-1',
      user_id: 'demo-fac-ramesh',
      user_name: 'Dr. Ramesh Kumar',
      user_role: 'faculty',
      type: 'purchase',
      amount: 30,
      balance_after: 50,
      description: 'Popular Pack purchase (30 credits)',
      created_at: now
    },
    {
      id: 'led-demo-2',
      user_id: 'demo-cand-arun',
      user_name: 'Arun Kumar',
      user_role: 'candidate',
      type: 'connection',
      amount: -10,
      balance_after: 30,
      description: 'Connection request to Dr. Ramesh Kumar',
      created_at: now
    }
  ];
}

export function getStaticAuditLogs() {
  const now = new Date().toISOString();
  return [
    {
      id: 'audit-demo-1',
      timestamp: now,
      createdAt: now,
      category: 'auth',
      eventType: 'ADMIN_LOGIN',
      actorName: 'Super Admin',
      actorRole: 'Admin',
      userName: 'Super Admin',
      userRole: 'Admin',
      details: 'Super Admin opened Admin Portal (Firebase Static Preview)'
    },
    {
      id: 'audit-demo-2',
      timestamp: now,
      createdAt: now,
      category: 'credit',
      eventType: 'CREDIT_ADDED',
      actorName: 'Dr. Ramesh Kumar',
      actorRole: 'Faculty',
      userName: 'Dr. Ramesh Kumar',
      userRole: 'Faculty',
      details: 'Dr. Ramesh Kumar purchased 30 credits (₹99)'
    }
  ];
}

export function getStaticSecurityLogs() {
  const now = new Date().toISOString();
  return [
    {
      id: 'sec-demo-1',
      timestamp: now,
      eventType: 'ADMIN_LOGIN_SUCCESS',
      adminName: 'Super Admin',
      adminEmail: 'admin@professorportfolio.in',
      ip: '127.0.0.1',
      details: 'Signed in as super_admin (Static Firebase Preview)'
    }
  ];
}
