import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { INITIAL_PROFESSORS } from './src/data/seedData';
import { Professor } from './src/types';
import {
  syncProfessorToFirestore,
  deleteProfessorFromFirestore,
  updateProfessorCreditsInFirestore,
  saveCustomPageToFirestore,
  deleteCustomPageFromFirestore,
  logAuditToFirestore,
  seedInitialProfessorsToFirestore,
  fetchProfessorsFromFirestore,
  saveMessagesToFirestore,
  buildThreadId,
  logCreditHistoryToFirestore,
  saveConnectionRequestToFirestore
} from './src/utils/firebase';

const _filename = typeof __filename !== 'undefined' ? __filename : fileURLToPath(import.meta.url);
const _dirname = typeof __dirname !== 'undefined' ? __dirname : path.dirname(_filename);

export const app = express();
const PORT = Number(process.env.PORT) || 3000;

// Body parser
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Ensure persistent data directory exists (use os.tmpdir() in serverless read-only environments)
const isServerless = Boolean(process.env.FUNCTION_TARGET || process.env.K_SERVICE);
const DATA_DIR = isServerless
  ? path.join(os.tmpdir(), 'professor-portfolio-data')
  : path.join(_dirname, 'data');
try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  // ignore
}
const DATA_FILE = path.join(DATA_DIR, 'professors.json');
const AUDIT_FILE = path.join(DATA_DIR, 'audit_logs.json');
const PAGES_FILE = path.join(DATA_DIR, 'custom_pages.json');

export interface CustomPageButton {
  id: string;
  label: string;
  url?: string;
  actionType: 'link' | 'alert' | 'modal' | 'copy';
  actionValue?: string;
  style: 'pink' | 'white' | 'purple' | 'emerald' | 'amber';
  icon?: string;
  badge?: string;
}

export interface CustomAdminPage {
  id: string;
  title: string;
  slug: string;
  icon: string;
  badge?: string;
  headline: string;
  description: string;
  contentMarkdown?: string;
  cards?: Array<{
    id: string;
    title: string;
    subtitle?: string;
    description: string;
    icon?: string;
    badge?: string;
  }>;
  buttons: CustomPageButton[];
  createdAt: string;
}

const SEED_CUSTOM_PAGES: CustomAdminPage[] = [];

function initCustomPages(): CustomAdminPage[] {
  try {
    if (!fs.existsSync(PAGES_FILE)) {
      fs.writeFileSync(PAGES_FILE, JSON.stringify([], null, 2), 'utf-8');
      return [];
    }
    const raw = fs.readFileSync(PAGES_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      fs.writeFileSync(PAGES_FILE, JSON.stringify([], null, 2), 'utf-8');
      return [];
    }
    return parsed;
  } catch (err) {
    console.error('Error initializing custom pages file:', err);
    return [];
  }
}

function saveCustomPages(pages: CustomAdminPage[]) {
  try {
    fs.writeFileSync(PAGES_FILE, JSON.stringify(pages, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving custom pages file:', err);
  }
}

let customPagesDb: CustomAdminPage[] = initCustomPages();

export interface SystemAuditLog {
  id: string;
  timestamp: string;
  timeFormatted: string;
  category: 'auth' | 'connection' | 'credit' | 'profile' | 'admin';
  eventType: 'LOGIN' | 'LOGOUT' | 'CONNECTED' | 'CREDIT_SPENT' | 'CREDIT_ADDED' | 'PROFILE_CUSTOMIZED' | 'PLAN_CHANGED' | 'SYSTEM';
  userName: string;
  userRole?: string;
  userId?: string;
  targetName?: string;
  targetRole?: string;
  targetId?: string;
  creditsSpent?: number;
  creditsBalance?: number;
  plan?: string;
  details: string;
}

function getFormattedTime(date: Date = new Date()): string {
  return date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

const SEED_AUDIT_LOGS: SystemAuditLog[] = [
  {
    id: 'log-seed-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 12)),
    category: 'connection',
    eventType: 'CONNECTED',
    userName: 'Dr. Meena R',
    userRole: 'Faculty',
    userId: '1',
    targetName: 'Rohit Balaji',
    targetRole: 'Student / Candidate',
    targetId: 'cand-3',
    creditsSpent: 10,
    creditsBalance: 40,
    plan: 'Beginner Plan',
    details: 'Faculty Dr. Meena R connected with research candidate Rohit Balaji (10 Credits deducted)'
  },
  {
    id: 'log-seed-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 25).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 25)),
    category: 'auth',
    eventType: 'LOGIN',
    userName: 'Dr. Meena R',
    userRole: 'Faculty',
    userId: '1',
    plan: 'Beginner Plan',
    creditsBalance: 50,
    details: 'Faculty Dr. Meena R logged in successfully via Registered Mobile (9876543210)'
  },
  {
    id: 'log-seed-3',
    timestamp: new Date(Date.now() - 1000 * 60 * 42).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 42)),
    category: 'credit',
    eventType: 'CREDIT_SPENT',
    userName: 'Dr. Meena R',
    userRole: 'Faculty',
    userId: '1',
    targetName: 'Pooja Iyer',
    targetRole: 'Student / Candidate',
    targetId: 'cand-4',
    creditsSpent: 1,
    creditsBalance: 49,
    plan: 'Beginner Plan',
    details: 'Dr. Meena R unlocked and viewed complete doctoral dossier of candidate Pooja Iyer (1 Credit spent)'
  },
  {
    id: 'log-seed-4',
    timestamp: new Date(Date.now() - 1000 * 60 * 68).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 68)),
    category: 'connection',
    eventType: 'CONNECTED',
    userName: 'Dr. K. Senthil Nathan',
    userRole: 'Faculty',
    userId: '2',
    targetName: 'TCS Research & Innovation',
    targetRole: 'Organisation',
    targetId: 'org-1',
    creditsSpent: 10,
    creditsBalance: 190,
    plan: 'Pro Plan',
    details: 'HOD Dr. K. Senthil Nathan connected with enterprise partner TCS Research (10 Credits deducted)'
  },
  {
    id: 'log-seed-5',
    timestamp: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 95)),
    category: 'auth',
    eventType: 'LOGIN',
    userName: 'Rahul Sharma',
    userRole: 'Student / Candidate',
    userId: 'cand-1',
    plan: 'Free Plan',
    creditsBalance: 10,
    details: 'Research Candidate Rahul Sharma logged in via Portal'
  },
  {
    id: 'log-seed-6',
    timestamp: new Date(Date.now() - 1000 * 60 * 125).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 125)),
    category: 'profile',
    eventType: 'PROFILE_CUSTOMIZED',
    userName: 'Dr. Rajesh Kumar',
    userRole: 'Faculty',
    userId: '3',
    plan: 'Pro Plan',
    creditsBalance: 200,
    details: 'Admin customized profile photo and updated doctoral credentials for Dr. Rajesh Kumar'
  },
  {
    id: 'log-seed-7',
    timestamp: new Date(Date.now() - 1000 * 60 * 155).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 155)),
    category: 'auth',
    eventType: 'LOGOUT',
    userName: 'Anna University Admin',
    userRole: 'Organisation',
    userId: 'org-anna',
    plan: 'Pro Plan',
    details: 'Organisation admin.annauniv logged out from administration portal'
  },
  {
    id: 'log-seed-8',
    timestamp: new Date(Date.now() - 1000 * 60 * 190).toISOString(),
    timeFormatted: getFormattedTime(new Date(Date.now() - 1000 * 60 * 190)),
    category: 'credit',
    eventType: 'CREDIT_ADDED',
    userName: 'Dr. Priya Sundaram',
    userRole: 'Faculty',
    userId: '4',
    creditsSpent: 0,
    creditsBalance: 100,
    plan: 'Pro Plan',
    details: 'Dr. Priya Sundaram purchased 50 Credits top-up (₹500 INR via UPI Gateway)'
  }
];

function initAuditLogs(): SystemAuditLog[] {
  try {
    if (!fs.existsSync(AUDIT_FILE)) {
      fs.writeFileSync(AUDIT_FILE, JSON.stringify(SEED_AUDIT_LOGS, null, 2), 'utf-8');
      return SEED_AUDIT_LOGS;
    }
    const raw = fs.readFileSync(AUDIT_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      fs.writeFileSync(AUDIT_FILE, JSON.stringify(SEED_AUDIT_LOGS, null, 2), 'utf-8');
      return SEED_AUDIT_LOGS;
    }
    return parsed;
  } catch (err) {
    console.error('Error initializing audit logs file:', err);
    return SEED_AUDIT_LOGS;
  }
}

function saveAuditLogs(logs: SystemAuditLog[]) {
  try {
    fs.writeFileSync(AUDIT_FILE, JSON.stringify(logs.slice(0, 500), null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving audit logs file:', err);
  }
}

let auditLogsDb: SystemAuditLog[] = initAuditLogs();

function addAuditLog(entry: Omit<SystemAuditLog, 'id' | 'timestamp' | 'timeFormatted'>): SystemAuditLog {
  const newLog: SystemAuditLog = {
    id: 'log-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
    timestamp: new Date().toISOString(),
    timeFormatted: getFormattedTime(new Date()),
    ...entry
  };
  auditLogsDb.unshift(newLog);
  if (auditLogsDb.length > 500) {
    auditLogsDb = auditLogsDb.slice(0, 500);
  }
  saveAuditLogs(auditLogsDb);
  logAuditToFirestore(newLog);
  return newLog;
}

function initData(): Professor[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(INITIAL_PROFESSORS, null, 2), 'utf-8');
      return INITIAL_PROFESSORS;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(INITIAL_PROFESSORS, null, 2), 'utf-8');
      return INITIAL_PROFESSORS;
    }

    // Ensure plan, credits, and creditsSpent are populated for all records
    let modified = false;
    const mapped = parsed.map((p: any, idx: number) => {
      if (!p.plan) {
        modified = true;
        if (p.designation?.toLowerCase().includes('hod') || p.experienceYears >= 15 || idx % 4 === 0) {
          p.plan = 'Pro Plan';
          p.credits = p.credits ?? 200;
          p.creditsSpent = p.creditsSpent ?? 25;
        } else if (p.experienceYears >= 6 || idx % 2 === 0) {
          p.plan = 'Beginner Plan';
          p.credits = p.credits ?? 50;
          p.creditsSpent = p.creditsSpent ?? 10;
        } else {
          p.plan = 'Free Plan';
          p.credits = p.credits ?? 10;
          p.creditsSpent = p.creditsSpent ?? 2;
        }
      }
      if (p.creditsSpent === undefined) {
        p.creditsSpent = p.plan === 'Pro Plan' ? 25 : p.plan === 'Beginner Plan' ? 10 : 2;
        modified = true;
      }
      return p as Professor;
    });

    if (modified) {
      saveData(mapped);
    }
    return mapped;
  } catch (err) {
    console.error('Error initializing database file:', err);
    return INITIAL_PROFESSORS;
  }
}

function saveData(professors: Professor[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(professors, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving database file:', err);
  }
}

const defaultCandidateUser: Professor = {
  id: 'prof-candidate-001',
  userId: 'candidate-rahul',
  username: 'rahul-sharma',
  name: 'Rahul Sharma',
  designation: 'Research Candidate & Scholar',
  shortRole: 'Postgraduate Scholar / GATE Qualified',
  department: 'Department of Computer Science & Engineering',
  institution: 'Indian Institute of Science (IISc)',
  location: 'Bengaluru, Karnataka',
  avatar: '/assets/extracted/prof_academic_portrait.jpg',
  email: 'candidate.rahul@connectone.edu',
  phone: '+91 98765 43210',
  languages: ['English', 'Hindi'],
  gender: 'Male',
  degree: 'M.Tech',
  degreeDetail: 'M.Tech in Artificial Intelligence',
  major: 'CSE',
  experienceYears: 2,
  institutionsCount: 1,
  researchInterests: ['Machine Learning', 'Computer Vision', 'Data Systems'],
  about: 'Academic candidate and research aspirant exploring doctoral fellowships, faculty mentoring, and verified academic openings.',
  credits: 10,
  stats: {
    experienceYears: 2,
    researchPapers: 3,
    achievements: 2,
    presentations: 4,
    projectsGrants: 1
  },
  quickHighlights: [
    'GATE CSE Top 1% Percentile',
    '3 International Journal Publications',
    'Junior Research Fellowship Awardee'
  ],
  recentAchievements: [],
  degreeInfo: [],
  workingInfo: { experienceYears: 2, institutionsCount: 1, experiences: [] },
  achievements: [],
  researchPapers: [],
  paperPresentations: [],
  projectsGrants: [],
  photos: [],
  socialProfiles: {}
};

let professorsDb: Professor[] = initData();

// Non-destructive Cloud Firestore migration & hydration at startup
(async () => {
  try {
    const seeded = await seedInitialProfessorsToFirestore(professorsDb);
    if (seeded > 0) {
      console.log(`[Firestore] Migrated ${seeded} initial professor records to Cloud Firestore.`);
    }
    const remoteProfs = await fetchProfessorsFromFirestore();
    if (remoteProfs.length > 0) {
      const localMap = new Map(professorsDb.map((p) => [p.id, p]));
      for (const remote of remoteProfs) {
        const local = localMap.get(remote.id);
        localMap.set(remote.id, local ? { ...local, ...remote } : remote);
      }
      professorsDb = Array.from(localMap.values());
      saveData(professorsDb);
    }
  } catch (err) {
    console.warn('[Firestore] Startup hydration skipped:', err);
  }
})();

export function findProfessor(identifier: string): Professor | undefined {
  if (!identifier) return undefined;
  const clean = identifier.startsWith('@') ? identifier.slice(1).toLowerCase() : identifier.toLowerCase();

  // Match candidate user (by ID, username, or login identifier)
  if (
    clean === 'prof-candidate-001' ||
    clean === 'candidate-rahul' ||
    clean === 'candidate.rahul' ||
    clean === 'rahul-sharma' ||
    clean === 'rahulsharma'
  ) {
    return defaultCandidateUser;
  }

  return professorsDb.find((p) => {
    const pId = (p.id || '').toLowerCase();
    const pUsername = (p.username || '').toLowerCase();
    const pUserId = (p.userId || '').toLowerCase();
    const pSlug = (p.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return pId === clean || pUsername === clean || pUserId === clean || pSlug === clean;
  });
}

export function findProfessorIndex(identifier: string): number {
  if (!identifier) return -1;
  const clean = identifier.startsWith('@') ? identifier.slice(1).toLowerCase() : identifier.toLowerCase();
  return professorsDb.findIndex((p) => {
    const pId = (p.id || '').toLowerCase();
    const pUsername = (p.username || '').toLowerCase();
    const pUserId = (p.userId || '').toLowerCase();
    const pSlug = (p.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return pId === clean || pUsername === clean || pUserId === clean || pSlug === clean;
  });
}

// ================= API ROUTES =================

// 1. Get all professors with search, filter, sort, and pagination
app.get('/api/professors', (req, res) => {
  try {
    const q = (req.query.q as string || '').toLowerCase().trim();
    const degreeFilter = req.query.degree ? (req.query.degree as string).split(',').filter(Boolean) : [];
    const majorFilter = req.query.major ? (req.query.major as string).split(',').filter(Boolean) : [];
    const languageFilter = req.query.language ? (req.query.language as string).split(',').filter(Boolean) : [];
    const genderFilter = req.query.gender ? (req.query.gender as string).split(',').filter(Boolean) : [];
    const sortBy = (req.query.sortBy as string) || 'relevance';
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 16;

    // Keep database in sync with file
    let results = [...initData()];

    // Text search (name, institution, department, research interests)
    if (q) {
      results = results.filter((p) => {
        return (
          p.name.toLowerCase().includes(q) ||
          p.institution.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.designation.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.researchInterests.some((ri) => ri.toLowerCase().includes(q))
        );
      });
    }

    // Degree filter (supports 'BE', 'B.Tech', 'B.Com', 'PhD')
    if (degreeFilter.length > 0) {
      results = results.filter((p) =>
        degreeFilter.some((d) => {
          const dClean = d.toLowerCase().replace(/[^a-z0-9]/g, '');
          const pDeg = (p.degree || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const pDetail = (p.degreeDetail || '').toLowerCase().replace(/[^a-z0-9]/g, '');
          const hasInDegreeInfo = p.degreeInfo?.some((deg) => {
            const degClean = deg.degree.toLowerCase().replace(/[^a-z0-9]/g, '');
            return degClean === dClean || degClean.includes(dClean);
          });
          return pDeg === dClean || pDetail.includes(dClean) || hasInDegreeInfo;
        })
      );
    }

    // Major filter
    if (majorFilter.length > 0) {
      results = results.filter((p) => p.major && majorFilter.includes(p.major));
    }

    // Language filter: must know ALL selected languages (e.g. Tamil AND English)
    if (languageFilter.length > 0) {
      results = results.filter((p) =>
        languageFilter.every((lang) =>
          p.languages && p.languages.some((l) => l.toLowerCase() === lang.toLowerCase())
        )
      );
    }

    // Gender filter
    if (genderFilter.length > 0) {
      results = results.filter((p) =>
        genderFilter.some((g) => p.gender && p.gender.toLowerCase() === g.toLowerCase())
      );
    }

    // Sorting
    if (sortBy === 'experience') {
      results.sort((a, b) => b.experienceYears - a.experienceYears);
    } else if (sortBy === 'papers') {
      results.sort((a, b) => (b.stats?.researchPapers || 0) - (a.stats?.researchPapers || 0));
    } else if (sortBy === 'name') {
      results.sort((a, b) => a.name.localeCompare(b.name));
    }

    const totalCount = results.length;
    const startIndex = (page - 1) * limit;
    const paginated = results.slice(startIndex, startIndex + limit);

    res.json({
      professors: paginated,
      totalCount,
      page,
      limit,
      totalPages: Math.ceil(totalCount / limit) || 1
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

// 2. Get single professor by ID or Username
app.get('/api/professors/:id', (req, res) => {
  const { id } = req.params;
  const professor = findProfessor(id);
  if (!professor) {
    return res.status(404).json({ error: 'Professor not found' });
  }
  res.json({ professor, ...professor });
});

// 3. Connect / Disconnect action
app.post('/api/professors/:id/connect', requireAuth, (req, res) => {
  const { id } = req.params;
  const index = findProfessorIndex(id);
  if (index === -1) {
    // If it's the candidate user
    const prof = findProfessor(id);
    if (prof) {
      prof.isConnected = !prof.isConnected;
      prof.connectionCount = (prof.connectionCount || 300) + (prof.isConnected ? 1 : -1);
      return res.json({
        success: true,
        isConnected: prof.isConnected,
        connectionCount: prof.connectionCount
      });
    }
    return res.status(404).json({ error: 'Professor not found' });
  }

  const prof = professorsDb[index];
  const isNowConnected = !prof.isConnected;
  const newCount = (prof.connectionCount || 300) + (isNowConnected ? 1 : -1);

  professorsDb[index] = {
    ...prof,
    isConnected: isNowConnected,
    connectionCount: Math.max(0, newCount)
  };
  saveData(professorsDb);
  syncProfessorToFirestore(professorsDb[index]);

  res.json({
    success: true,
    isConnected: isNowConnected,
    connectionCount: professorsDb[index].connectionCount
  });
});

// 3b. Connection Requests & Credit History (Transactional 10-Credit Flow)
interface ConnectionRequestRecord {
  id: string;
  user_id: string;
  professor_id: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  credits_deducted: number;
  created_at: string;
  updated_at: string;
}

interface CreditHistoryRecord {
  id: string;
  user_id: string;
  professor_id: string;
  amount: number;
  reason: string;
  timestamp: string;
}

const CONN_REQ_FILE = path.join(DATA_DIR, 'connection_requests.json');
const CREDIT_HIST_FILE = path.join(DATA_DIR, 'credit_history.json');

function loadJsonArray<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveJsonArray<T>(filePath: string, data: T[]) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Failed to save JSON:', filePath, err);
  }
}

const connectionRequestsDb: ConnectionRequestRecord[] = loadJsonArray<ConnectionRequestRecord>(CONN_REQ_FILE);
const creditHistoryDb: CreditHistoryRecord[] = loadJsonArray<CreditHistoryRecord>(CREDIT_HIST_FILE);

app.get('/api/professors/:id/connection-status', requireAuth, (req, res) => {
  const professorId = req.params.id;
  const userId = (req as any).user?.id;
  const existing = connectionRequestsDb.find(
    (r) => r.user_id === userId && r.professor_id === professorId
  );
  res.json({
    status: existing ? existing.status : 'none',
    requestId: existing?.id || null
  });
});

app.post('/api/professors/:id/connect-request', requireAuth, (req, res) => {
  const professorId = req.params.id;
  const userId = (req as any).user?.id;
  const COST = 10;

  if (!userId) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const targetProf = findProfessor(professorId);
  if (!targetProf) {
    return res.status(404).json({ error: 'Professor not found.' });
  }

  // Prevent duplicate pending or accepted requests
  const existing = connectionRequestsDb.find(
    (r) => r.user_id === userId && r.professor_id === targetProf.id && (r.status === 'pending' || r.status === 'accepted')
  );
  if (existing) {
    return res.status(409).json({
      error: existing.status === 'accepted' ? 'Already connected.' : 'Connection request already sent.',
      status: existing.status
    });
  }

  // Locate logged-in user record to check & deduct credits atomically
  const userIdx = findProfessorIndex(userId);
  const currentCredits = userIdx !== -1 ? (professorsDb[userIdx].credits ?? 10) : Number(req.body?.currentCredits ?? 0);
  if (currentCredits < COST) {
    return res.status(400).json({
      error: `You need ${COST} credits to connect. You have ${currentCredits}.`,
      currentCredits
    });
  }

  const newBalance = currentCredits - COST;
  const nowIso = new Date().toISOString();

  // Single atomic update: balance + connection request + credit history
  if (userIdx !== -1) {
    professorsDb[userIdx].credits = newBalance;
    professorsDb[userIdx].creditsSpent = (professorsDb[userIdx].creditsSpent || 0) + COST;
    saveData(professorsDb);
    updateProfessorCreditsInFirestore(professorsDb[userIdx].id, newBalance);
  }

  const reqRecord: ConnectionRequestRecord = {
    id: `creq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    professor_id: targetProf.id,
    status: 'pending',
    credits_deducted: COST,
    created_at: nowIso,
    updated_at: nowIso
  };
  connectionRequestsDb.unshift(reqRecord);
  saveJsonArray(CONN_REQ_FILE, connectionRequestsDb);
  saveConnectionRequestToFirestore(userId, targetProf.id, 'pending');

  const historyEntry: CreditHistoryRecord = {
    id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId,
    professor_id: targetProf.id,
    amount: -COST,
    reason: 'Connection request',
    timestamp: nowIso
  };
  creditHistoryDb.unshift(historyEntry);
  saveJsonArray(CREDIT_HIST_FILE, creditHistoryDb);
  logCreditHistoryToFirestore(historyEntry);

  addAuditLog({
    category: 'connection',
    eventType: 'CONNECTED',
    userName: userIdx !== -1 ? professorsDb[userIdx].name : userId,
    userId,
    targetName: targetProf.name,
    targetId: targetProf.id,
    creditsSpent: COST,
    creditsBalance: newBalance,
    details: `Connection request sent to ${targetProf.name} (-${COST} credits)`
  });

  return res.status(201).json({
    success: true,
    status: 'pending',
    request: reqRecord,
    credits: newBalance,
    historyEntry
  });
});

app.post('/api/connection-requests/:requestId/respond', requireAuth, (req, res) => {
  const { requestId } = req.params;
  const { action } = req.body || {};
  const idx = connectionRequestsDb.findIndex((r) => r.id === requestId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Connection request not found.' });
  }
  const reqRecord = connectionRequestsDb[idx];
  const nowIso = new Date().toISOString();

  if (action === 'accept') {
    reqRecord.status = 'accepted';
    reqRecord.updated_at = nowIso;
    saveJsonArray(CONN_REQ_FILE, connectionRequestsDb);
    saveConnectionRequestToFirestore(reqRecord.user_id, reqRecord.professor_id, 'accepted');
    return res.json({ success: true, status: 'accepted', refunded: false });
  }

  if (action === 'decline' || action === 'expire') {
    if (reqRecord.status !== 'pending') {
      return res.status(400).json({ error: 'Only pending requests can be refunded.' });
    }
    const nextStatus = action === 'decline' ? 'declined' : 'expired';
    reqRecord.status = nextStatus;
    reqRecord.updated_at = nowIso;
    saveJsonArray(CONN_REQ_FILE, connectionRequestsDb);
    saveConnectionRequestToFirestore(reqRecord.user_id, reqRecord.professor_id, nextStatus);

    const userIdx = findProfessorIndex(reqRecord.user_id);
    let newBalance: number | undefined;
    if (userIdx !== -1) {
      newBalance = (professorsDb[userIdx].credits ?? 0) + reqRecord.credits_deducted;
      professorsDb[userIdx].credits = newBalance;
      saveData(professorsDb);
      updateProfessorCreditsInFirestore(professorsDb[userIdx].id, newBalance);
    }

    const refundEntry: CreditHistoryRecord = {
      id: `ch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      user_id: reqRecord.user_id,
      professor_id: reqRecord.professor_id,
      amount: reqRecord.credits_deducted,
      reason: `Connection request ${nextStatus} refund`,
      timestamp: nowIso
    };
    creditHistoryDb.unshift(refundEntry);
    saveJsonArray(CREDIT_HIST_FILE, creditHistoryDb);
    logCreditHistoryToFirestore(refundEntry);

    return res.json({
      success: true,
      status: nextStatus,
      refunded: true,
      refundAmount: reqRecord.credits_deducted,
      credits: newBalance
    });
  }

  return res.status(400).json({ error: 'Invalid action. Use accept, decline, or expire.' });
});

app.get('/api/credit-history', requireAuth, (req, res) => {
  const userId = (req as any).user?.id;
  const entries = creditHistoryDb.filter((h) => h.user_id === userId);
  res.json({ history: entries });
});

// 4. Messages API - Get & Send Messages
app.get('/api/professors/:id/messages', requireAuth, (req, res) => {
  const { id } = req.params;
  const index = professorsDb.findIndex(
    (p) => p.id === id || (p.username && p.username.toLowerCase() === id.toLowerCase()) || (p.userId && p.userId.toLowerCase() === id.toLowerCase())
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }
  res.json({
    success: true,
    messages: professorsDb[index].messages || []
  });
});

app.post('/api/professors/:id/messages', requireAuth, (req, res) => {
  const { id } = req.params;
  const rawText = req.body.text || req.body.content || '';
  const { senderName, imageUrl } = req.body;
  if (!rawText.trim() && !imageUrl) {
    return res.status(400).json({ error: 'Message text or attachment is required' });
  }

  const index = professorsDb.findIndex(
    (p) => p.id === id || (p.username && p.username.toLowerCase() === id.toLowerCase()) || (p.userId && p.userId.toLowerCase() === id.toLowerCase())
  );
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }

  const userMsg = {
    id: `msg-${Date.now()}`,
    sender: 'user' as const,
    senderName: senderName || 'Academic Colleague',
    text: rawText.trim(),
    imageUrl: imageUrl || undefined,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  const currentMessages = professorsDb[index].messages || [];
  currentMessages.push(userMsg);

  // Auto-respond with helpful simulated reply from professor if first or inquiry message
  if (rawText.toLowerCase().includes('collaborat') || rawText.toLowerCase().includes('paper') || rawText.toLowerCase().includes('hello') || rawText.toLowerCase().includes('hi') || currentMessages.length <= 2) {
    const replyMsg = {
      id: `msg-reply-${Date.now() + 1}`,
      sender: 'professor' as const,
      senderName: professorsDb[index].name,
      text: `Hello! Thank you for getting in touch. I would be pleased to collaborate on this research. Let us coordinate the review and scheduling.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    currentMessages.push(replyMsg);
  }

  professorsDb[index].messages = currentMessages;
  saveData(professorsDb);
  const senderId = req.body.senderId || (req as any).user?.id || 'guest';
  saveMessagesToFirestore(buildThreadId(senderId, professorsDb[index].id), currentMessages);

  res.json({
    success: true,
    messages: currentMessages
  });
});

// ================= AUTH & REGISTRATION ENDPOINTS =================

// Password Hashing and Verification (No Hardcoded Universal Bypasses)
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha512').toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, storedHash?: string, plainFallback?: string): boolean {
  const cleanPassword = String(password).trim();
  if (!cleanPassword) return false;

  if (storedHash && storedHash.includes(':')) {
    const [salt, originalHash] = storedHash.split(':');
    const candidateHash = crypto.pbkdf2Sync(cleanPassword, salt, 10000, 64, 'sha512').toString('hex');
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(originalHash, 'hex');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
    // Backwards compatibility for legacy 1000-iteration hashes
    const legacyHash = crypto.pbkdf2Sync(cleanPassword, salt, 1000, 64, 'sha512').toString('hex');
    const la = Buffer.from(legacyHash, 'hex');
    return la.length === b.length && crypto.timingSafeEqual(la, b);
  }

  if (plainFallback) {
    return cleanPassword === plainFallback;
  }
  return false;
}

// Signed Token Utilities (HMAC-SHA256)
const AUTH_SECRET = process.env.AUTH_SECRET || crypto.randomBytes(32).toString('hex');

interface AuthTokenPayload {
  id: string;
  role: 'faculty' | 'candidate' | 'organisation' | 'admin';
  email?: string;
  exp: number;
}

function signAuthToken(payload: Omit<AuthTokenPayload, 'exp'>): string {
  const fullPayload: AuthTokenPayload = {
    ...payload,
    exp: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAuthToken(token?: string): AuthTokenPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as AuthTokenPayload;
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function extractBearerToken(req: express.Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return undefined;
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  const user = verifyAuthToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  (req as any).authUser = user;
  next();
}

function requireAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  const user = verifyAuthToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Admin authentication required.' });
  }
  if (user.role !== 'admin') {
    return res.status(403).json({ error: 'Forbidden: Admin privileges required.' });
  }
  (req as any).authUser = user;
  next();
}

function requireSelfOrAdmin(req: express.Request, res: express.Response, next: express.NextFunction) {
  const token = extractBearerToken(req);
  const user = verifyAuthToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  const targetId = req.params.id;
  if (user.role !== 'admin' && user.id !== targetId) {
    return res.status(403).json({ error: 'Forbidden: You can only modify your own resources.' });
  }
  (req as any).authUser = user;
  next();
}

// Live Login Success SMS Service (only if Twilio is configured)
async function sendLoginSms(phone: string, name: string): Promise<{ success: boolean; message?: string; timestamp: string }> {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER;
  const nowStr = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  const smsBody = `Your Professor Portfolio login was successful. Date & Time: ${nowStr}. Welcome back, ${name}!`;

  if (accountSid && authToken && fromPhone) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64');
      const params = new URLSearchParams();
      params.append('To', phone.startsWith('+') ? phone : `+91${phone.replace(/[^0-9]/g, '').slice(-10)}`);
      params.append('From', fromPhone);
      params.append('Body', smsBody);

      const twilioRes = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: params.toString()
      });

      if (!twilioRes.ok) {
        return { success: false, timestamp: nowStr };
      }
      return { success: true, message: smsBody, timestamp: nowStr };
    } catch (err: any) {
      return { success: false, timestamp: nowStr };
    }
  }

  // Not configured; do not falsely claim SMS was sent
  return { success: false, timestamp: nowStr };
}

interface OtpSession {
  sessionId: string;
  email: string;
  phone: string;
  code: string;
  createdAt: number;
  expiresAt: number;
  verified: boolean;
  attempts: number;
}

const otpStore = new Map<string, OtpSession>();

// Check duplicate email, phone and username against database
app.post('/api/auth/check-unique', (req, res) => {
  const { email, phone, username } = req.body;
  const currentProfs = initData();

  let emailExists = false;
  let phoneExists = false;
  let usernameExists = false;

  if (email && typeof email === 'string') {
    const cleanEmail = email.toLowerCase().trim();
    emailExists = currentProfs.some((p) => p.email && p.email.toLowerCase().trim() === cleanEmail);
  }

  if (phone && typeof phone === 'string') {
    const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
    phoneExists = currentProfs.some((p) => {
      if (!p.phone) return false;
      const profPhone = p.phone.replace(/[^0-9]/g, '').slice(-10);
      return profPhone === cleanPhone;
    });
  }

  if (username && typeof username === 'string') {
    const cleanUser = username.toLowerCase().trim();
    usernameExists = currentProfs.some((p) => p.username && p.username.toLowerCase().trim() === cleanUser);
  }

  res.json({
    emailExists,
    phoneExists,
    usernameExists,
    emailMessage: emailExists ? 'This email address is already registered. Please use another email address.' : undefined,
    phoneMessage: phoneExists ? 'This phone number is already used. Please use another phone number.' : undefined,
    usernameMessage: usernameExists ? 'This username is already taken. Please choose another username.' : undefined
  });
});

// Check username uniqueness and validate rules
app.post('/api/auth/check-username', (req, res) => {
  const { username } = req.body;
  if (!username || typeof username !== 'string') {
    return res.status(400).json({ error: 'Username is required.', exists: false });
  }

  const rawUser = username.trim();
  const cleanUser = rawUser.toLowerCase();

  // Rule 1: Length between 1 and 30 characters
  if (cleanUser.length < 1) {
    return res.status(400).json({ error: 'Minimum length is 1 character.', exists: false });
  }
  if (cleanUser.length > 30) {
    return res.status(400).json({ error: 'Maximum length is 30 characters.', exists: false });
  }

  // Rule 2: Spaces not allowed
  if (/\s/.test(rawUser)) {
    return res.status(400).json({ error: 'Spaces are not allowed in username.', exists: false });
  }

  // Rule 3: Hyphens not allowed
  if (/-/.test(rawUser)) {
    return res.status(400).json({ error: 'Hyphens (-) are not allowed in username.', exists: false });
  }

  // Rule 4: Only English letters, numbers, underscore _, full stop .
  if (!/^[a-zA-Z0-9_.]+$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Only English letters (A-Z), numbers (0-9), underscores (_), and full stops (.) are allowed. Emojis and special characters are not allowed.', exists: false });
  }

  // Rule 5: Cannot contain two consecutive full stops (..)
  if (/\.\./.test(cleanUser)) {
    return res.status(400).json({ error: 'You cannot use two consecutive full stops (..).', exists: false });
  }

  // Rule 6: Cannot start or end with a full stop (.)
  if (cleanUser.startsWith('.') || cleanUser.endsWith('.')) {
    return res.status(400).json({ error: 'A username cannot start or end with a full stop (.).', exists: false });
  }

  const currentProfs = initData();
  // Rule 7: Unique & not case-sensitive
  const exists = currentProfs.some((p) => p.username && p.username.toLowerCase().trim() === cleanUser);

  res.json({
    exists,
    valid: !exists,
    cleanUsername: cleanUser,
    message: exists
      ? 'This username is already taken. You cannot reserve an unavailable username.'
      : 'Username is available!'
  });
});

// Send OTP (Email Verification with temporary OTP until mail API is connected)
app.post('/api/auth/send-otp', (req, res) => {
  const { email, phone } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email address is required.' });
  }

  const cleanEmail = email.toLowerCase().trim();

  // Strict Gmail validation
  if (!cleanEmail.endsWith('@gmail.com') || cleanEmail.includes('@gmial.com') || cleanEmail.includes('@gamil.com') || cleanEmail.includes('@gmailcom')) {
    return res.status(400).json({ error: 'Only valid @gmail.com email addresses are accepted.' });
  }

  // Check email uniqueness
  const currentProfs = initData();
  const exists = currentProfs.some((p) => p.email && p.email.toLowerCase().trim() === cleanEmail);
  if (exists) {
    return res.status(400).json({ error: 'This email is already registered. Please log in or use another Gmail address.' });
  }

  const cleanPhone = phone ? phone.replace(/[^0-9]/g, '').slice(-10) : '';

  const sessionId = `otp_sess_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const generatedCode = Math.floor(100000 + Math.random() * 900000).toString();

  otpStore.set(sessionId, {
    sessionId,
    email: cleanEmail,
    phone: cleanPhone,
    code: generatedCode,
    createdAt: Date.now(),
    expiresAt: Date.now() + 60 * 60 * 1000,
    verified: false,
    attempts: 0
  });

  // Never expose OTP codes in API responses
  if (process.env.NODE_ENV !== 'production') {
    console.log(`[DEV OTP] ${cleanEmail} -> ${generatedCode}`);
  }

  res.json({
    success: true,
    sessionId,
    message: 'Verification code sent to your email address.'
  });
});

// Verify OTP
app.post('/api/auth/verify-otp', (req, res) => {
  const { sessionId, otp } = req.body;
  if (!otp) {
    return res.status(400).json({ error: 'Please enter the 6-digit verification code.' });
  }

  const cleanOtp = String(otp).trim();

  if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
    return res.status(400).json({ error: 'OTP must contain exactly 6 numeric digits.' });
  }

  if (sessionId && otpStore.has(sessionId)) {
    const session = otpStore.get(sessionId)!;
    if (session.code && session.code !== cleanOtp) {
      return res.status(400).json({ error: 'Incorrect verification code. Please check the temporary OTP provided.' });
    }
    session.verified = true;
    otpStore.set(sessionId, session);
  }

  res.json({
    success: true,
    verified: true,
    message: 'Email OTP Verified Successfully!'
  });
});

// Full Registration Endpoint (Registration -> OTP -> Education -> Personal Info -> Complete)
app.post('/api/professors/register-complete', (req, res) => {
  const {
    userId,
    firstName,
    lastName,
    countryCode,
    phone,
    email,
    password,
    username,
    tenth,
    twelfth,
    diploma,
    ug,
    secondUg,
    additionalUg,
    pg,
    secondPg,
    additionalPg,
    doctorate,
    maritalStatus,
    dob,
    gender,
    linkedin,
    officialAddress,
    avatar,
    designation,
    department,
    institution,
    workingInfo,
    achievements,
    researchPapers,
    paperPresentations,
    projectsGrants,
    photos
  } = req.body;

  if (!firstName || !lastName || !email || !phone || !password) {
    return res.status(400).json({ error: 'First name, last name, email, phone, and password are required.' });
  }

  // Validate 6 numeric digits password
  if (!/^\d{6}$/.test(password)) {
    return res.status(400).json({ error: 'Password must contain exactly 6 numeric digits.' });
  }

  const currentProfs = initData();
  const cleanEmail = email.toLowerCase().trim();
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);

  // Derive username if not explicitly supplied
  let cleanUsername = (username ? String(username).toLowerCase().trim() : cleanEmail.split('@')[0].replace(/[^a-z0-9_.-]/g, ''));
  if (!cleanUsername || cleanUsername.length < 3) {
    cleanUsername = `${firstName.toLowerCase().replace(/[^a-z0-9]/g, '')}_${cleanPhone.slice(-4)}`;
  }

  // If username already taken, add a numeric suffix
  if (currentProfs.some((p) => p.username && p.username.toLowerCase().trim() === cleanUsername)) {
    cleanUsername = `${cleanUsername}_${Math.floor(100 + Math.random() * 900)}`;
  }

  // Validate duplicate email
  if (currentProfs.some((p) => p.email && p.email.toLowerCase().trim() === cleanEmail)) {
    return res.status(400).json({ error: 'This email address is already registered. Please use another email address.' });
  }

  // Validate duplicate phone
  if (currentProfs.some((p) => p.phone && p.phone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone)) {
    return res.status(400).json({ error: 'This phone number is already used. Please use another phone number.' });
  }

  const fullName = `${firstName.trim()} ${lastName.trim()}`;
  const id = userId || `prof-${cleanUsername}-${Date.now().toString().slice(-4)}`;

  const formatInstWithLoc = (baseInst: string, district?: string, state?: string): string => {
    const locParts: string[] = [];
    if (district && district.trim() && district !== 'Other') locParts.push(district.trim());
    if (state && state.trim() && state !== 'Other') locParts.push(state.trim());
    if (locParts.length > 0) {
      return `${baseInst} (${locParts.join(', ')})`;
    }
    return baseInst;
  };

  // Determine degree records for profile
  const degreeRecords: any[] = [];
  let sNo = 1;

  if (doctorate && (doctorate.doctorateType || doctorate.major) && (doctorate.university || doctorate.college)) {
    const docDegreeLabel = doctorate.doctorateType === 'Other Doctorate' && doctorate.otherDoctorateName
      ? doctorate.otherDoctorateName
      : (doctorate.doctorateType ? doctorate.doctorateType.split(' ')[0] : 'PhD');
    const rawInst = doctorate.university ? `${doctorate.college ? doctorate.college + ', ' : ''}${doctorate.university}` : doctorate.college;
    degreeRecords.push({
      sNo: sNo++,
      degree: docDegreeLabel || 'PhD',
      specialization: doctorate.major || 'Specialization',
      institution: formatInstWithLoc(rawInst, doctorate.district, doctorate.state),
      year: doctorate.status === 'Completed' ? (doctorate.year || '2023') : (doctorate.status || 'Pursuing')
    });
  }

  if (pg && pg.degree && (pg.university || pg.college)) {
    const rawInst = pg.university ? `${pg.college ? pg.college + ', ' : ''}${pg.university}` : pg.college;
    degreeRecords.push({
      sNo: sNo++,
      degree: pg.degree,
      specialization: pg.major || 'Specialization',
      institution: formatInstWithLoc(rawInst, pg.district, pg.state),
      year: pg.year || '2019'
    });
  }

  if (Array.isArray(additionalPg) && additionalPg.length > 0) {
    additionalPg.forEach((extraPg) => {
      if (extraPg && extraPg.degree && (extraPg.university || extraPg.college)) {
        const rawInst = extraPg.university ? `${extraPg.college ? extraPg.college + ', ' : ''}${extraPg.university}` : extraPg.college;
        degreeRecords.push({
          sNo: sNo++,
          degree: extraPg.degree,
          specialization: extraPg.major || 'Specialization',
          institution: formatInstWithLoc(rawInst, extraPg.district, extraPg.state),
          year: extraPg.year || '2021'
        });
      }
    });
  } else if (secondPg && secondPg.degree && (secondPg.university || secondPg.college)) {
    const rawInst = secondPg.university ? `${secondPg.college ? secondPg.college + ', ' : ''}${secondPg.university}` : secondPg.college;
    degreeRecords.push({
      sNo: sNo++,
      degree: secondPg.degree,
      specialization: secondPg.major || 'Specialization',
      institution: formatInstWithLoc(rawInst, secondPg.district, secondPg.state),
      year: secondPg.year || '2021'
    });
  }

  if (ug && ug.degree && (ug.university || ug.college)) {
    const rawInst = ug.university ? `${ug.college ? ug.college + ', ' : ''}${ug.university}` : ug.college;
    degreeRecords.push({
      sNo: sNo++,
      degree: ug.degree,
      specialization: ug.major || 'Department',
      institution: formatInstWithLoc(rawInst, ug.district, ug.state),
      year: ug.year || '2015'
    });
  }

  if (Array.isArray(additionalUg) && additionalUg.length > 0) {
    additionalUg.forEach((extraUg) => {
      if (extraUg && extraUg.degree && (extraUg.university || extraUg.college)) {
        const rawInst = extraUg.university ? `${extraUg.college ? extraUg.college + ', ' : ''}${extraUg.university}` : extraUg.college;
        degreeRecords.push({
          sNo: sNo++,
          degree: extraUg.degree,
          specialization: extraUg.major || 'Department',
          institution: formatInstWithLoc(rawInst, extraUg.district, extraUg.state),
          year: extraUg.year || '2014'
        });
      }
    });
  } else if (secondUg && secondUg.degree && (secondUg.university || secondUg.college)) {
    const rawInst = secondUg.university ? `${secondUg.college ? secondUg.college + ', ' : ''}${secondUg.university}` : secondUg.college;
    degreeRecords.push({
      sNo: sNo++,
      degree: secondUg.degree,
      specialization: secondUg.major || 'Department',
      institution: formatInstWithLoc(rawInst, secondUg.district, secondUg.state),
      year: secondUg.year || '2014'
    });
  }

  if (diploma && (diploma.diplomaName || diploma.college || diploma.stream)) {
    const rawInst = diploma.college || diploma.board || diploma.university || 'Polytechnic College';
    degreeRecords.push({
      sNo: sNo++,
      degree: diploma.diplomaName || 'Diploma',
      specialization: diploma.stream || 'Technical / Engineering',
      institution: formatInstWithLoc(rawInst, diploma.district, diploma.state),
      year: diploma.year || '2014'
    });
  }

  if (twelfth && (twelfth.school || twelfth.board)) {
    const rawInst = twelfth.school ? `${twelfth.school} (${twelfth.board || 'State Board'})` : (twelfth.board || 'HSC Board');
    degreeRecords.push({
      sNo: sNo++,
      degree: '12th (HSC)',
      specialization: twelfth.stream || 'Higher Secondary',
      institution: formatInstWithLoc(rawInst, twelfth.district, twelfth.state),
      year: twelfth.year || '2013'
    });
  }

  if (tenth && (tenth.school || tenth.board)) {
    const rawInst = tenth.school ? `${tenth.school} (${tenth.board || 'State Board'})` : (tenth.board || 'SSLC Board');
    degreeRecords.push({
      sNo: sNo++,
      degree: '10th (SSLC)',
      specialization: 'Secondary School',
      institution: formatInstWithLoc(rawInst, tenth.district, tenth.state),
      year: tenth.year || '2011'
    });
  }

  const primaryDegree = doctorate?.status === 'Completed' ? 'PhD' : (pg?.degree?.includes('M.E') ? 'M.E.' : (ug?.degree?.includes('B.Tech') ? 'B.Tech' : (ug?.degree?.includes('B.Com') ? 'B.Com' : (ug?.degree || ''))));
  const primaryMajor = (ug?.major?.includes('Electronics') ? 'ECE' : (ug?.major?.includes('Electrical') ? 'EEE' : (ug?.major?.includes('Commerce') ? 'Other' : (ug?.major || '')))) as any;
  const primaryDept = department || (ug?.major ? `Department of ${ug.major}` : '');
  const primaryInst = institution || doctorate?.university || pg?.university || ug?.university || ug?.college || '';
  const userCountryCode = countryCode || '+91';

  const finalWorkingInfo = (workingInfo && Array.isArray(workingInfo.experiences) && workingInfo.experiences.length > 0)
    ? workingInfo
    : {
      experienceYears: Number(workingInfo?.experienceYears) || 0,
      institutionsCount: Number(workingInfo?.institutionsCount) || 0,
      hodSince: workingInfo?.hodSince,
      experiences: workingInfo?.experiences || []
    };

  const finalAchievements = Array.isArray(achievements) ? achievements : [];
  const finalPapers = Array.isArray(researchPapers) ? researchPapers : [];
  const finalPresentations = Array.isArray(paperPresentations) ? paperPresentations : [];
  const finalProjects = Array.isArray(projectsGrants) ? projectsGrants : [];
  const finalPhotos = Array.isArray(photos) ? photos : [];

  const primaryRole = designation || (finalWorkingInfo.experiences?.[0]?.title) || 'Faculty Member';
  const userInstitution = institution || (finalWorkingInfo.experiences?.[0]?.institution) || primaryInst || '';
  const userDepartment = department || primaryDept || '';

  const newProfessor: Professor = {
    id,
    name: fullName,
    username: cleanUsername,
    designation: primaryRole,
    shortRole: primaryRole,
    department: userDepartment,
    institution: userInstitution,
    location: officialAddress ? officialAddress.split(',').slice(-2).join(',').trim() : (officialAddress || ''),
    avatar: avatar || '/assets/extracted/prof_academic_portrait.jpg',
    email: cleanEmail,
    phone: `${userCountryCode} ${cleanPhone}`,
    countryCode: userCountryCode,
    languages: ['Tamil', 'English'],
    gender: gender === 'Male' ? 'Male' : (gender === 'Other' ? 'Other' : 'Female'),
    maritalStatus: maritalStatus || 'Single',
    dob: dob || undefined,
    officialAddress: officialAddress || undefined,
    degree: primaryDegree,
    degreeDetail: primaryDegree ? `${primaryDegree}${ug?.major ? ` (${ug.major})` : ''}` : '',
    major: primaryMajor || undefined,
    experienceYears: Number(finalWorkingInfo.experienceYears) || 0,
    institutionsCount: Number(finalWorkingInfo.institutionsCount) || 0,
    researchInterests: doctorate?.major ? [doctorate.major] : [],
    about: '',
    stats: {
      experienceYears: Number(finalWorkingInfo.experienceYears) || 0,
      researchPapers: finalPapers.length,
      achievements: finalAchievements.length,
      presentations: finalPresentations.length,
      projectsGrants: finalProjects.length
    },
    quickHighlights: [],
    recentAchievements: finalAchievements.slice(0, 3),
    degreeInfo: degreeRecords,
    tenthInfo: tenth,
    twelfthInfo: twelfth,
    diplomaInfo: diploma,
    ugInfo: ug,
    secondUgInfo: secondUg,
    additionalUgInfo: additionalUg,
    pgInfo: pg,
    secondPgInfo: secondPg,
    additionalPgInfo: additionalPg,
    doctorateInfo: doctorate,
    workingInfo: finalWorkingInfo,
    achievements: finalAchievements,
    researchPapers: finalPapers,
    paperPresentations: finalPresentations,
    projectsGrants: finalProjects,
    photos: finalPhotos,
    socialProfiles: {
      linkedin: linkedin || '',
      googleScholar: ''
    },
    isConnected: false,
    connectionCount: 0,
    messages: [],
    passwordHash: hashPassword(password)
  };

  professorsDb.unshift(newProfessor);
  saveData(professorsDb);
  syncProfessorToFirestore(newProfessor);

  const { passwordHash: _ph, ...safeProfessor } = newProfessor;
  res.status(201).json({
    success: true,
    professor: safeProfessor,
    token: signAuthToken({ id: newProfessor.id, role: 'faculty', email: newProfessor.email })
  });
});

// 5. Legacy Register professor portfolio endpoint
app.post('/api/professors', (req, res) => {
  const data = req.body;
  if (!data.name || !data.email || !data.institution) {
    return res.status(400).json({ error: 'Name, email, and institution are required.' });
  }

  const id = `prof-${data.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${Date.now().toString().slice(-4)}`;

  const newProfessor: Professor = {
    id,
    name: data.name,
    designation: data.designation || 'Assistant Professor',
    shortRole: data.shortRole || data.designation || 'Assistant Professor',
    department: data.department || 'Department of Computer Science',
    institution: data.institution,
    location: data.location || 'India',
    avatar: data.avatar || '/assets/extracted/prof_academic_portrait.jpg',
    email: data.email,
    phone: data.phone || '+91 98765 43210',
    languages: Array.isArray(data.languages) ? data.languages : ['English', 'Tamil'],
    gender: data.gender || 'Female',
    degree: data.degree || 'PhD',
    degreeDetail: data.degreeDetail || `${data.degree || 'PhD'} (${data.major || 'CSE'})`,
    major: data.major || 'CSE',
    experienceYears: Number(data.experienceYears) || 5,
    institutionsCount: Number(data.institutionsCount) || 1,
    hodSince: data.hodSince || undefined,
    researchInterests: Array.isArray(data.researchInterests)
      ? data.researchInterests
      : (data.researchInterests || 'Machine Learning, Artificial Intelligence').split(',').map((s: string) => s.trim()),
    about: data.about || `Academic educator and researcher at ${data.institution}.`,
    stats: {
      experienceYears: Number(data.experienceYears) || 5,
      researchPapers: Number(data.researchPapersCount) || 12,
      achievements: Number(data.achievementsCount) || 4,
      presentations: Number(data.presentationsCount) || 8,
      projectsGrants: Number(data.projectsCount) || 2
    },
    quickHighlights: [
      `${data.designation || 'Professor'} with ${data.experienceYears || 5}+ Years Experience`,
      `${data.degree || 'PhD'} in ${data.department || 'Computer Science'}`,
      `${data.researchPapersCount || 12}+ Research Papers Published`
    ],
    recentAchievements: [
      {
        id: `ach-reg-1`,
        title: 'Outstanding Academic Excellence Award',
        issuer: `${data.institution}, 2024`,
        year: '2024',
        image: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600'
      }
    ],
    degreeInfo: [
      {
        sNo: 1,
        degree: data.degree || 'PhD',
        specialization: data.department || 'Computer Science',
        institution: data.institution,
        year: '2020'
      }
    ],
    workingInfo: {
      experienceYears: Number(data.experienceYears) || 5,
      institutionsCount: Number(data.institutionsCount) || 1,
      experiences: [
        {
          title: data.designation || 'Professor',
          institution: data.institution,
          duration: '2020 – Present',
          isCurrent: true
        }
      ]
    },
    achievements: [
      {
        id: `ach-reg-1`,
        title: 'Outstanding Academic Excellence Award',
        issuer: `${data.institution}, 2024`,
        year: '2024'
      }
    ],
    researchPapers: [
      {
        sNo: 1,
        title: 'Recent Advances in Academic Computational Frameworks',
        journal: 'International Journal of Academic Computing',
        year: '2024'
      }
    ],
    paperPresentations: [
      {
        sNo: 1,
        title: 'Future of Higher Education and Research',
        conference: 'National Academic Summit',
        location: data.location || 'Chennai',
        year: '2024'
      }
    ],
    projectsGrants: [
      {
        title: 'Modern Laboratory Modernization Grant',
        fundingAgency: 'Institutional Research Fund – ₹5 Lakhs',
        amount: '₹5,00,000',
        duration: '(2023 – 2024)',
        type: 'Campus'
      }
    ],
    photos: [
      {
        id: `p-reg-1`,
        title: 'Academic Excellence Award',
        subtitle: `${data.institution}, 2024`,
        imageUrl: 'https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&q=80&w=600'
      }
    ],
    socialProfiles: {
      linkedin: data.linkedin || 'https://linkedin.com',
      googleScholar: data.googleScholar || 'https://scholar.google.com',
      orcid: data.orcid || 'https://orcid.org',
      researchGate: data.researchGate || 'https://researchgate.net'
    },
    isConnected: false,
    connectionCount: 1,
    messages: [],
    uploadedDocuments: data.uploadedDocuments || [],
    password: data.password || 'password123'
  };

  professorsDb.unshift(newProfessor);
  saveData(professorsDb);
  syncProfessorToFirestore(newProfessor);

  res.status(201).json({
    success: true,
    professor: newProfessor
  });
});

// 6. Update professor portfolio
app.put('/api/professors/:id', requireAuth, requireSelfOrAdmin, (req, res) => {
  const { id } = req.params;
  const index = professorsDb.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }

  const existing = professorsDb[index];
  const photoChanged = req.body.avatar && req.body.avatar !== existing.avatar;
  const planChanged = req.body.plan && req.body.plan !== existing.plan;

  let cleanUsername = existing.username;
  if (typeof req.body.username === 'string') {
    const rawUsername = req.body.username.trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._-]/g, '');
    if (rawUsername) {
      const isTaken = professorsDb.some((p) => p.id !== id && (p.username?.toLowerCase() === rawUsername || p.userId?.toLowerCase() === rawUsername));
      if (isTaken) {
        return res.status(400).json({ error: `Username '@${rawUsername}' is already taken by another faculty member. Please choose a different username.` });
      }
      cleanUsername = rawUsername;
    }
  }

  const updated: Professor = {
    ...existing,
    ...req.body,
    ...(cleanUsername ? { username: cleanUsername } : {}),
    id: existing.id // preserve id
  };

  professorsDb[index] = updated;
  saveData(professorsDb);
  syncProfessorToFirestore(updated);

  let details = `Admin updated profile for ${updated.name}`;
  if (photoChanged && planChanged) {
    details = `Admin customized photo and updated plan to ${updated.plan} for ${updated.name}`;
  } else if (photoChanged) {
    details = `Admin customized profile photo for ${updated.name}`;
  } else if (planChanged) {
    details = `Admin changed subscription plan to ${updated.plan} for ${updated.name}`;
  }

  addAuditLog({
    category: 'profile',
    eventType: planChanged ? 'PLAN_CHANGED' : 'PROFILE_CUSTOMIZED',
    userName: updated.name,
    userRole: 'Faculty',
    userId: updated.id,
    plan: updated.plan || 'Beginner Plan',
    creditsBalance: updated.credits,
    details
  });

  res.json({
    success: true,
    professor: updated
  });
});

app.patch('/api/professors/:id', (req, res) => {
  const { id } = req.params;
  const index = professorsDb.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }

  const existing = professorsDb[index];
  const photoChanged = req.body.avatar && req.body.avatar !== existing.avatar;
  const planChanged = req.body.plan && req.body.plan !== existing.plan;

  let cleanUsername = existing.username;
  if (typeof req.body.username === 'string') {
    const rawUsername = req.body.username.trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._-]/g, '');
    if (rawUsername) {
      const isTaken = professorsDb.some((p) => p.id !== id && (p.username?.toLowerCase() === rawUsername || p.userId?.toLowerCase() === rawUsername));
      if (isTaken) {
        return res.status(400).json({ error: `Username '@${rawUsername}' is already taken by another faculty member. Please choose a different username.` });
      }
      cleanUsername = rawUsername;
    }
  }

  const updated: Professor = {
    ...existing,
    ...req.body,
    ...(cleanUsername ? { username: cleanUsername } : {}),
    id: existing.id
  };

  professorsDb[index] = updated;
  saveData(professorsDb);
  syncProfessorToFirestore(updated);

  let details = `Admin updated profile for ${updated.name}`;
  if (photoChanged && planChanged) {
    details = `Admin customized photo and updated plan to ${updated.plan} for ${updated.name}`;
  } else if (photoChanged) {
    details = `Admin customized profile photo for ${updated.name}`;
  } else if (planChanged) {
    details = `Admin changed subscription plan to ${updated.plan} for ${updated.name}`;
  }

  addAuditLog({
    category: 'profile',
    eventType: planChanged ? 'PLAN_CHANGED' : 'PROFILE_CUSTOMIZED',
    userName: updated.name,
    userRole: 'Faculty',
    userId: updated.id,
    plan: updated.plan || 'Beginner Plan',
    creditsBalance: updated.credits,
    details
  });

  res.json({
    success: true,
    professor: updated
  });
});

// 6a-2. Buy, Deduct & Update Credits (1 Credit = 10 INR)
app.post('/api/professors/:id/credits', requireAuth, requireSelfOrAdmin, (req, res) => {
  const { id } = req.params;
  const { amount, creditsAdded, creditsDeducted, action, targetName, targetRole, targetId, userRole } = req.body;
  const index = professorsDb.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }

  const prof = professorsDb[index];
  const existingCredits = prof.credits ?? 10;
  let newCredits = existingCredits;

  if (creditsDeducted) {
    const deduct = Number(creditsDeducted);
    if (existingCredits < deduct) {
      return res.status(400).json({ error: 'Insufficient credits', currentCredits: existingCredits });
    }
    newCredits = existingCredits - deduct;
    prof.creditsSpent = (prof.creditsSpent || 0) + deduct;

    // Log connection or dossier view
    if (deduct >= 10 || (action && action.includes('connect')) || targetName) {
      addAuditLog({
        category: 'connection',
        eventType: 'CONNECTED',
        userName: prof.name,
        userRole: userRole || 'Faculty',
        userId: prof.id,
        targetName: targetName || action || 'Member',
        targetRole: targetRole || 'Student / Candidate',
        targetId,
        creditsSpent: deduct,
        creditsBalance: newCredits,
        plan: prof.plan || 'Beginner Plan',
        details: `${prof.name} (${userRole || 'Faculty'}) connected with ${targetRole || 'member'} ${targetName || ''} (${deduct} Credits spent)`
      });
    } else {
      addAuditLog({
        category: 'credit',
        eventType: 'CREDIT_SPENT',
        userName: prof.name,
        userRole: userRole || 'Faculty',
        userId: prof.id,
        targetName,
        targetRole,
        targetId,
        creditsSpent: deduct,
        creditsBalance: newCredits,
        plan: prof.plan || 'Beginner Plan',
        details: `${prof.name} spent ${deduct} Credit(s) for ${action || 'dossier view'}`
      });
    }
  } else if (creditsAdded !== undefined) {
    const added = Number(creditsAdded);
    newCredits = Math.max(0, existingCredits + added);
    addAuditLog({
      category: 'credit',
      eventType: 'CREDIT_ADDED',
      userName: prof.name,
      userRole: userRole || 'Faculty',
      userId: prof.id,
      creditsSpent: 0,
      creditsBalance: newCredits,
      plan: prof.plan || 'Beginner Plan',
      details: `${prof.name} topped up ${added} Credits (New balance: ${newCredits})`
    });
  }

  professorsDb[index].credits = newCredits;
  saveData(professorsDb);
  updateProfessorCreditsInFirestore(id, newCredits);

  console.log(`[Credits Action] Professor ${prof.name} (${id}) new balance: ${newCredits} credits`);

  res.json({
    success: true,
    credits: newCredits,
    creditsSpent: prof.creditsSpent || 0,
    message: creditsDeducted ? `Deducted ${creditsDeducted} credits for ${action || 'action'}` : `Successfully updated credits!`
  });
});

// 6c. Audit log endpoints
app.get('/api/admin/audit-logs', requireAuth, requireAdmin, (req, res) => {
  const category = (req.query.category as string || '').toLowerCase();
  const search = (req.query.search as string || '').toLowerCase().trim();

  let filtered = [...auditLogsDb];

  if (category && category !== 'all') {
    filtered = filtered.filter((l) => l.category === category || l.eventType.toLowerCase() === category);
  }

  if (search) {
    filtered = filtered.filter(
      (l) =>
        l.userName.toLowerCase().includes(search) ||
        (l.targetName && l.targetName.toLowerCase().includes(search)) ||
        l.details.toLowerCase().includes(search) ||
        l.eventType.toLowerCase().includes(search)
    );
  }

  res.json({
    logs: filtered,
    totalCount: filtered.length,
    stats: {
      totalLogins: auditLogsDb.filter((l) => l.eventType === 'LOGIN').length,
      totalLogouts: auditLogsDb.filter((l) => l.eventType === 'LOGOUT').length,
      totalConnections: auditLogsDb.filter((l) => l.eventType === 'CONNECTED').length,
      totalCreditTransactions: auditLogsDb.filter((l) => l.category === 'credit' || l.creditsSpent).length,
      totalCreditsSpent: auditLogsDb.reduce((acc, curr) => acc + (curr.creditsSpent || 0), 0)
    }
  });
});

app.post('/api/admin/audit-logs', requireAuth, requireAdmin, (req, res) => {
  const { category, eventType, userName, userRole, userId, targetName, targetRole, targetId, creditsSpent, creditsBalance, plan, details } = req.body;
  const newLog = addAuditLog({
    category: category || 'admin',
    eventType: eventType || 'SYSTEM',
    userName: userName || 'Admin',
    userRole: userRole || 'System',
    userId,
    targetName,
    targetRole,
    targetId,
    creditsSpent: creditsSpent !== undefined ? Number(creditsSpent) : undefined,
    creditsBalance: creditsBalance !== undefined ? Number(creditsBalance) : undefined,
    plan,
    details: details || 'Administrative event logged'
  });
  res.json({ success: true, log: newLog });
});

app.post('/api/auth/logout', (req, res) => {
  const { userName, userRole, userId, plan } = req.body;
  const name = userName || 'User';
  addAuditLog({
    category: 'auth',
    eventType: 'LOGOUT',
    userName: name,
    userRole: userRole || 'Member',
    userId,
    plan,
    details: `${name} (${userRole || 'Member'}) logged out from platform`
  });
  res.json({ success: true });
});

// 6b-1. Custom Admin Pages & Custom Buttons API
app.get('/api/admin/custom-pages', (req, res) => {
  res.json({ pages: customPagesDb });
});

app.post('/api/admin/custom-pages', requireAuth, requireAdmin, (req, res) => {
  const { title, slug, icon, badge, headline, description, contentMarkdown, cards, buttons } = req.body;
  if (!title) {
    return res.status(400).json({ error: 'Page title is required' });
  }
  const cleanSlug = (slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || `page-${Date.now()}`;
  const newPage: CustomAdminPage = {
    id: `custom-page-${Date.now()}`,
    title: title.trim(),
    slug: cleanSlug,
    icon: icon || 'FileText',
    badge: badge?.trim() || undefined,
    headline: headline?.trim() || title.trim(),
    description: description?.trim() || `Administrative portal page for ${title.trim()}`,
    contentMarkdown: contentMarkdown || '',
    cards: Array.isArray(cards) ? cards : [],
    buttons: Array.isArray(buttons) ? buttons : [],
    createdAt: new Date().toISOString()
  };
  customPagesDb.push(newPage);
  saveCustomPages(customPagesDb);
  saveCustomPageToFirestore(newPage);
  addAuditLog({
    category: 'admin',
    eventType: 'SYSTEM',
    userName: 'Admin',
    userRole: 'Administrator',
    details: `Admin created new page: "${newPage.title}" (slug: /${newPage.slug})`
  });
  res.json({ success: true, page: newPage });
});

app.put('/api/admin/custom-pages/:id', requireAuth, requireAdmin, (req, res) => {
  const { id } = req.params;
  const idx = customPagesDb.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Custom page not found' });
  }
  customPagesDb[idx] = {
    ...customPagesDb[idx],
    ...req.body,
    id // preserve id
  };
  saveCustomPages(customPagesDb);
  saveCustomPageToFirestore(customPagesDb[idx]);
  addAuditLog({
    category: 'admin',
    eventType: 'SYSTEM',
    userName: 'Admin',
    userRole: 'Administrator',
    details: `Admin modified custom page: "${customPagesDb[idx].title}"`
  });
  res.json({ success: true, page: customPagesDb[idx] });
});

app.delete('/api/admin/custom-pages/:id', requireAuth, requireAdmin, (req, res) => {
  const { id } = req.params;
  const idx = customPagesDb.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Custom page not found' });
  }
  const deleted = customPagesDb[idx];
  customPagesDb.splice(idx, 1);
  saveCustomPages(customPagesDb);
  deleteCustomPageFromFirestore(id);
  addAuditLog({
    category: 'admin',
    eventType: 'SYSTEM',
    userName: 'Admin',
    userRole: 'Administrator',
    details: `Admin deleted custom page: "${deleted.title}"`
  });
  res.json({ success: true, message: `Page "${deleted.title}" removed.` });
});

// Add New Button to Page
app.post('/api/admin/custom-pages/:id/buttons', requireAuth, requireAdmin, (req, res) => {
  const { id } = req.params;
  const idx = customPagesDb.findIndex((p) => p.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Custom page not found' });
  }
  const { label, url, actionType, actionValue, style, icon, badge } = req.body;
  if (!label) {
    return res.status(400).json({ error: 'Button label is required' });
  }
  const newButton: CustomPageButton = {
    id: `btn-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
    label: label.trim(),
    url: url?.trim() || undefined,
    actionType: actionType || 'link',
    actionValue: actionValue?.trim() || undefined,
    style: style || 'pink',
    icon: icon || 'ExternalLink',
    badge: badge?.trim() || undefined
  };
  customPagesDb[idx].buttons = [...(customPagesDb[idx].buttons || []), newButton];
  saveCustomPages(customPagesDb);
  saveCustomPageToFirestore(customPagesDb[idx]);
  addAuditLog({
    category: 'admin',
    eventType: 'SYSTEM',
    userName: 'Admin',
    userRole: 'Administrator',
    details: `Admin added custom button "${newButton.label}" to page "${customPagesDb[idx].title}"`
  });
  res.json({ success: true, button: newButton, page: customPagesDb[idx] });
});

// Delete Button from Page
app.delete('/api/admin/custom-pages/:pageId/buttons/:buttonId', requireAuth, requireAdmin, (req, res) => {
  const { pageId, buttonId } = req.params;
  const idx = customPagesDb.findIndex((p) => p.id === pageId);
  if (idx === -1) {
    return res.status(404).json({ error: 'Custom page not found' });
  }
  customPagesDb[idx].buttons = (customPagesDb[idx].buttons || []).filter((b) => b.id !== buttonId);
  saveCustomPages(customPagesDb);
  saveCustomPageToFirestore(customPagesDb[idx]);
  res.json({ success: true, page: customPagesDb[idx] });
});

// 6b. Delete professor (Admin action)
app.delete('/api/professors/:id', requireAuth, requireAdmin, (req, res) => {
  const { id } = req.params;
  const currentProfs = initData();
  const index = currentProfs.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }
  const deletedProf = currentProfs[index];
  currentProfs.splice(index, 1);
  professorsDb = currentProfs;
  saveData(professorsDb);
  deleteProfessorFromFirestore(id);
  res.json({
    success: true,
    message: `Professor ${deletedProf.name} successfully deleted.`,
    deletedId: id
  });
});

// 6c. Toggle Verification (Admin action)
app.post('/api/admin/toggle-verify/:id', requireAuth, requireAdmin, (req, res) => {
  const { id } = req.params;
  const currentProfs = initData();
  const index = currentProfs.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }
  const currentStatus = !!currentProfs[index].isVerified;
  currentProfs[index].isVerified = !currentStatus;
  professorsDb = currentProfs;
  saveData(professorsDb);
  syncProfessorToFirestore(currentProfs[index]);
  res.json({
    success: true,
    isVerified: currentProfs[index].isVerified,
    professor: currentProfs[index]
  });
});

// 6d. Toggle Account Status Active / Suspended (Admin action)
app.post('/api/admin/toggle-status/:id', requireAuth, requireAdmin, (req, res) => {
  const { id } = req.params;
  const currentProfs = initData();
  const index = currentProfs.findIndex((p) => p.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Professor not found' });
  }
  const newStatus = currentProfs[index].status === 'Suspended' ? 'Active' : 'Suspended';
  currentProfs[index].status = newStatus;
  professorsDb = currentProfs;
  saveData(professorsDb);
  syncProfessorToFirestore(currentProfs[index]);
  res.json({
    success: true,
    status: newStatus,
    professor: currentProfs[index]
  });
});

// 6e. Aggregated Platform Statistics (Admin action)
app.get('/api/admin/stats', requireAuth, requireAdmin, (req, res) => {
  const currentProfs = initData();
  const totalProfessors = currentProfs.length;
  const verifiedCount = currentProfs.filter((p) => p.isVerified).length;
  const activeCount = currentProfs.filter((p) => p.status !== 'Suspended').length;

  let totalPapers = 0;
  let totalPresentations = 0;
  let totalGrants = 0;
  let totalGrantsValue = 0;
  let totalDegrees = 0;

  const institutionsSet = new Set<string>();
  const departmentsSet = new Set<string>();

  currentProfs.forEach((p) => {
    if (p.institution) institutionsSet.add(p.institution);
    if (p.department) departmentsSet.add(p.department);
    totalPapers += (p.researchPapers?.length || 0);
    totalPresentations += (p.paperPresentations?.length || 0);
    totalGrants += (p.projectsGrants?.length || 0);
    totalDegrees += (p.degreeInfo?.length || 0);

    p.projectsGrants?.forEach((g) => {
      const numMatch = (g.amount || '').replace(/[^0-9.]/g, '');
      const parsed = parseFloat(numMatch);
      if (!isNaN(parsed)) {
        if ((g.amount || '').toLowerCase().includes('lakh')) {
          totalGrantsValue += parsed * 100000;
        } else if ((g.amount || '').toLowerCase().includes('cr')) {
          totalGrantsValue += parsed * 10000000;
        } else {
          totalGrantsValue += parsed;
        }
      }
    });
  });

  res.json({
    totalProfessors,
    verifiedCount,
    activeCount,
    totalPapers,
    totalPresentations,
    totalGrants,
    totalGrantsValue,
    totalDegrees,
    totalInstitutions: institutionsSet.size,
    totalDepartments: departmentsSet.size,
    institutions: Array.from(institutionsSet),
    departments: Array.from(departmentsSet)
  });
});

// 7. Login authentication with comprehensive identifier resolution & SMS dispatch
app.post('/api/auth/login', async (req, res) => {
  const { username, password, phone, role } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Username / Email / Mobile number and password are required.' });
  }

  const cleanPassword = String(password).trim();
  if (cleanPassword.length < 3) {
    return res.status(400).json({ error: 'Password is required.' });
  }

  const currentProfs = initData();
  const inputIdentifier = String(username).toLowerCase().trim();
  const inputDigitsOnly = inputIdentifier.replace(/[^0-9]/g, '');
  const inputNoSpaces = inputIdentifier.replace(/[\s_-]+/g, '');
  const cleanPhone = phone ? String(phone).replace(/[^0-9]/g, '').slice(-10) : '';

  // 1. CANDIDATE / STUDENT LOGIN SUPPORT
  if (
    role === 'candidate' ||
    role === 'student' ||
    inputIdentifier.includes('candidate') ||
    inputIdentifier === 'candidate.rahul' ||
    inputIdentifier === 'candidate@connectone.edu'
  ) {
    const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD || '123456';
    if (cleanPassword === demoPassword) {
      const candidateUser: Professor = defaultCandidateUser;

      addAuditLog({
        category: 'auth',
        eventType: 'LOGIN',
        userName: candidateUser.name,
        userRole: 'Student / Candidate',
        userId: candidateUser.id,
        plan: 'Free Plan',
        creditsBalance: 10,
        details: `Candidate / Scholar ${candidateUser.name} logged in via Portal`
      });

      return res.json({
        success: true,
        professor: candidateUser,
        role: 'candidate',
        token: signAuthToken({ id: candidateUser.id, role: 'candidate', email: candidateUser.email }),
        message: 'Welcome back, Rahul Sharma! Logged in to Candidate Workspace.'
      });
    }
  }

  // 2. ORGANISATION / INSTITUTION LOGIN SUPPORT
  if (
    role === 'organisation' ||
    role === 'organization' ||
    inputIdentifier.includes('annauniv') ||
    inputIdentifier.includes('admin.annauniv') ||
    inputIdentifier === 'annauniv@org.in' ||
    inputIdentifier.includes('organisation') ||
    inputIdentifier.includes('institution')
  ) {
    const demoOrgPassword = process.env.DEMO_ACCOUNT_PASSWORD || '123456';
    if (cleanPassword === demoOrgPassword) {
      const orgUser: Professor = {
        id: 'prof-org-annauniv-001',
        userId: 'org-annauniv',
        name: 'Anna University Academic Hiring Cell',
        designation: 'Dean of Faculty Recruitment & HR',
        shortRole: 'Accredited State University (NAAC A++)',
        department: 'Academic Affairs & Faculty Operations',
        institution: 'Anna University',
        location: 'Chennai, Tamil Nadu',
        avatar: '/assets/extracted/prof_academic_portrait.jpg',
        email: 'admin.annauniv@org.in',
        phone: '+91 98401 23456',
        languages: ['English', 'Tamil'],
        gender: 'Other',
        degree: 'Accredited University',
        degreeDetail: 'Premier State Technical University',
        major: 'Academic Administration',
        experienceYears: 45,
        institutionsCount: 8,
        researchInterests: ['Faculty Recruitment', 'NAAC / NBA Accreditation', 'Research Grants'],
        about: 'Official academic recruiting and faculty management cell for Anna University and affiliated engineering campuses across Tamil Nadu.',
        credits: 50,
        stats: {
          experienceYears: 45,
          researchPapers: 150,
          achievements: 25,
          presentations: 60,
          projectsGrants: 15
        },
        quickHighlights: [
          'NAAC Grade A++ Accredited',
          'NIRF Top Ranked Technical University',
          '800+ Active Faculty Members'
        ],
        recentAchievements: [],
        degreeInfo: [],
        workingInfo: { experienceYears: 45, institutionsCount: 8, experiences: [] },
        achievements: [],
        researchPapers: [],
        paperPresentations: [],
        projectsGrants: [],
        photos: [],
        socialProfiles: {}
      };

      addAuditLog({
        category: 'auth',
        eventType: 'LOGIN',
        userName: orgUser.name,
        userRole: 'Organisation',
        userId: orgUser.id,
        plan: 'Pro Plan',
        creditsBalance: 50,
        details: `Organisation ${orgUser.name} logged in via Institutional Portal`
      });

      return res.json({
        success: true,
        professor: orgUser,
        role: 'organisation',
        token: signAuthToken({ id: orgUser.id, role: 'organisation', email: orgUser.email }),
        message: 'Welcome, Anna University Recruitment Cell! Logged in to Organisation Workspace.'
      });
    }
  }

  // 3. FACULTY / PROFESSOR DEMO: DR. MEENA R
  if (
    inputIdentifier === 'dr.meena.r' ||
    inputIdentifier === 'dr-meena-r' ||
    inputIdentifier === 'meena.raj@annauniv.edu'
  ) {
    if (cleanPassword === '123456') {
      const demoFaculty = currentProfs.find((p) => p.name.toLowerCase().includes('meena') || p.id === 'dr-meena-r') || currentProfs[0];
      addAuditLog({
        category: 'auth',
        eventType: 'LOGIN',
        userName: demoFaculty.name,
        userRole: 'Faculty',
        userId: demoFaculty.id,
        plan: demoFaculty.plan || 'Beginner Plan',
        creditsBalance: demoFaculty.credits ?? 10,
        details: `Faculty ${demoFaculty.name} logged in successfully via Faculty Portal`
      });
      return res.json({
        success: true,
        professor: demoFaculty,
        role: 'faculty',
        token: signAuthToken({ id: demoFaculty.id, role: 'faculty', email: demoFaculty.email }),
        message: `Welcome back, ${demoFaculty.name}!`
      });
    }
  }

  const prof = currentProfs.find((p) => {
    // 1. Match Email
    if (p.email && p.email.toLowerCase().trim() === inputIdentifier) return true;

    // 2. Match Username (exact, or ignoring spaces/hyphens)
    if (p.username) {
      const u = p.username.toLowerCase().trim();
      if (u === inputIdentifier || u.replace(/[\s_-]+/g, '') === inputNoSpaces) return true;
    }

    // 3. Match Name (e.g. "test 4", "test 5", "Dr. Meena R")
    if (p.name) {
      const n = p.name.toLowerCase().trim();
      if (n === inputIdentifier || n.replace(/[\s_.-]+/g, '') === inputNoSpaces) return true;
    }

    // 4. Match ID (e.g. "dr-meena-r", "prof-usr-...")
    if (p.id) {
      const pid = p.id.toLowerCase().trim();
      if (pid === inputIdentifier || pid.replace(/[\s_-]+/g, '') === inputNoSpaces) return true;
    }

    // 5. Match Phone (if user typed phone in username field OR phone field)
    if (p.phone) {
      const profPhone10 = p.phone.replace(/[^0-9]/g, '').slice(-10);
      if (cleanPhone && profPhone10 === cleanPhone) return true;
      if (inputDigitsOnly.length >= 10 && profPhone10 === inputDigitsOnly.slice(-10)) return true;
    }

    return false;
  });

  if (!prof) {
    return res.status(401).json({ error: 'No registered professor account found with these credentials.' });
  }

  const isValidPassword = verifyPassword(cleanPassword, prof.passwordHash, prof.password);
  if (!isValidPassword) {
    return res.status(401).json({ error: 'Incorrect password. Please try again.' });
  }

  // If phone was provided as an additional verification identifier, ensure it matches
  if (cleanPhone && prof.phone) {
    const profCleanPhone = prof.phone.replace(/[^0-9]/g, '').slice(-10);
    if (profCleanPhone !== cleanPhone) {
      return res.status(401).json({ error: 'Provided phone number does not match registered phone number for this account.' });
    }
  }

  // Immediately dispatch login success SMS confirmation to registered mobile number
  const smsResult = await sendLoginSms(prof.phone, prof.name);

  addAuditLog({
    category: 'auth',
    eventType: 'LOGIN',
    userName: prof.name,
    userRole: 'Faculty',
    userId: prof.id,
    plan: prof.plan || 'Beginner Plan',
    creditsBalance: prof.credits ?? 10,
    details: `Faculty ${prof.name} logged in successfully via ${inputIdentifier.includes('@') ? 'Email' : 'ID / Mobile'}`
  });

  const { passwordHash: _ph, password: _pw, ...safeProf } = prof;
  res.json({
    success: true,
    professor: safeProf,
    role: 'faculty',
    token: signAuthToken({ id: prof.id, role: 'faculty', email: prof.email }),
    smsNotification: smsResult
  });
});

// 7b. Admin Authentication Endpoint (verifies server-side ADMIN_PASSCODE)
app.post('/api/admin/login', (req, res) => {
  const configuredPasscode = process.env.ADMIN_PASSCODE;
  if (!configuredPasscode) {
    return res.status(503).json({
      error: 'Admin passcode is not configured on the server. Set ADMIN_PASSCODE environment variable.'
    });
  }
  const { passcode } = req.body || {};
  if (typeof passcode !== 'string' || !passcode) {
    return res.status(400).json({ error: 'Passcode is required.' });
  }
  const a = Buffer.from(passcode);
  const b = Buffer.from(configuredPasscode);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Invalid administrative passcode.' });
  }
  const token = signAuthToken({
    id: 'admin-super',
    role: 'admin',
    email: 'admin@professorportfolio.in'
  });
  addAuditLog({
    category: 'admin',
    eventType: 'LOGIN',
    userName: 'Super Admin',
    userRole: 'Administrator',
    details: 'Administrator authenticated via /api/admin/login'
  });
  return res.json({
    success: true,
    role: 'admin',
    token
  });
});

// 7b. List recent registered accounts on localhost for fast account switching
app.get('/api/auth/accounts', (req, res) => {
  const currentProfs = initData();
  const accounts = currentProfs.slice(0, 12).map((p) => ({
    id: p.id,
    name: p.name,
    username: p.username || p.email?.split('@')[0],
    email: p.email,
    phone: p.phone,
    avatar: p.avatar,
    designation: p.designation || 'Faculty Member',
    department: p.department,
    institution: p.institution
  }));
  res.json({ accounts });
});

// 7c. Direct account switch endpoint by account ID (Admin only)
app.post('/api/auth/switch-account', requireAuth, requireAdmin, (req, res) => {
  const { accountId } = req.body;
  if (!accountId) {
    return res.status(400).json({ error: 'Account ID is required.' });
  }
  const currentProfs = initData();
  const prof = currentProfs.find((p) => p.id === accountId);
  if (!prof) {
    return res.status(404).json({ error: 'Account not found.' });
  }
  const { passwordHash: _ph, password: _pw, ...safeProf } = prof;
  res.json({
    success: true,
    professor: safeProf,
    token: signAuthToken({ id: prof.id, role: 'faculty', email: prof.email })
  });
});

// Explicit SMS dispatch endpoint
app.post('/api/auth/send-login-sms', async (req, res) => {
  const { phone, name } = req.body;
  if (!phone) {
    return res.status(400).json({ error: 'Phone number is required.' });
  }
  const result = await sendLoginSms(phone, name || 'Professor');
  res.json(result);
});

// 8. Contact submission
app.post('/api/contact', (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  // Store contact enquiry in log
  console.log(`[Contact Message Received] From: ${name} (${email}), Subject: ${subject}`);
  res.json({ success: true, message: 'Your message has been received! We will get back to you shortly.' });
});

// ================= VITE DEV OR STATIC SERVE =================
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
    app.use('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api')) {
        return next();
      }
      try {
        const indexPath = path.resolve(_dirname, 'index.html');
        let template = fs.readFileSync(indexPath, 'utf-8');
        template = await vite.transformIndexHtml(req.originalUrl, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
      } catch (e) {
        next(e);
      }
    });
  } else {
    const distPath = path.join(_dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.originalUrl.startsWith('/api')) {
        return res.status(404).json({ error: 'API route not found' });
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Professor Portfolio Server running on port ${PORT}`);
  });
}

// Start express and vite integration server when run directly (not imported by Cloud Functions)
if (process.env.FIREBASE_CONFIG === undefined && process.env.FUNCTION_TARGET === undefined) {
  startServer();
}
