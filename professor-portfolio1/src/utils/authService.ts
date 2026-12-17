import { Professor } from '../types';
import { INITIAL_PROFESSORS } from '../data/seedData';
import { auth, syncProfessorToFirestore, logAuditToFirestore } from './firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

const AUTH_TOKEN_KEY = 'pp_auth_token';

export function getAuthToken(): string | null {
  try {
    return sessionStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      sessionStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      sessionStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function authHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const token = getAuthToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

export async function logoutAuthSession(): Promise<void> {
  setAuthToken(null);
  try {
    await signOut(auth);
  } catch {
    // ignore Firebase signOut errors
  }
}

// Candidate Demo User
export const DEFAULT_CANDIDATE_USER: Professor = {
  id: 'cand-usr-rahul-001',
  userId: 'candidate-rahul',
  username: 'candidate.rahul',
  name: 'Rahul Sharma',
  designation: 'Doctoral Research Scholar & Candidate',
  shortRole: 'Doctoral Scholar (AI & Robotics)',
  department: 'Department of Computer Science & Engineering',
  institution: 'ConnectOne Research Academy',
  location: 'New Delhi, India',
  avatar: '/assets/extracted/prof_academic_portrait.jpg',
  email: 'candidate.rahul@connectone.edu',
  phone: '+91 98765 43210',
  languages: ['English', 'Hindi'],
  gender: 'Male',
  degree: 'M.Tech, PhD Scholar',
  degreeDetail: 'M.Tech in Artificial Intelligence',
  major: 'Autonomous Robotics & Deep Learning',
  experienceYears: 4,
  institutionsCount: 2,
  researchInterests: ['Robotics', 'Deep Learning', 'Computer Vision'],
  about: 'Doctoral research scholar working on collaborative multi-agent robotic systems and deep reinforcement learning.',
  credits: 10,
  plan: 'Free Plan',
  stats: {
    experienceYears: 4,
    researchPapers: 5,
    achievements: 3,
    presentations: 6,
    projectsGrants: 2
  },
  quickHighlights: ['UGC-NET Qualified JRF', 'Best Paper Award IEEE 2024'],
  recentAchievements: [],
  degreeInfo: [],
  workingInfo: { experienceYears: 4, institutionsCount: 2, experiences: [] },
  achievements: [],
  researchPapers: [],
  paperPresentations: [],
  projectsGrants: [],
  photos: [],
  socialProfiles: {}
};

// Organisation Demo User
export const DEFAULT_ORGANISATION_USER: Professor = {
  id: 'prof-org-annauniv-001',
  userId: 'org-annauniv',
  username: 'admin.annauniv',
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
  plan: 'Pro Plan',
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

/**
 * Get all registered professors (seed data + local storage registrations)
 */
export function getAllAvailableProfessors(): Professor[] {
  let list = [...INITIAL_PROFESSORS];
  try {
    const saved = localStorage.getItem('registered_professors');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        list = [...parsed, ...list];
      }
    }
  } catch (e) {
    console.warn('Could not read registered_professors from localStorage:', e);
  }
  return list;
}

/**
 * Persist a newly registered professor to localStorage
 */
export function saveRegisteredProfessor(newProf: Professor): void {
  try {
    const saved = localStorage.getItem('registered_professors');
    let current: Professor[] = [];
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        current = parsed;
      }
    }
    // Remove if existing id or username
    current = current.filter((p) => p.id !== newProf.id && p.username !== newProf.username);
    current.unshift(newProf);
    localStorage.setItem('registered_professors', JSON.stringify(current));
  } catch (e) {
    console.warn('Could not save registered professor to localStorage:', e);
  }
}

/**
 * Secure Login Handler:
 * 1. Authenticates against the backend `/api/auth/login` endpoint and stores the signed JWT.
 * 2. When the backend is unreachable (e.g. static hosting before API deployment),
 *    verifies credentials through Firebase Authentication (`signInWithEmailAndPassword`).
 *    Never bypasses password verification.
 */
export async function authenticateUser(payload: {
  role: 'faculty' | 'candidate' | 'organisation';
  username: string;
  password: string;
  phone?: string;
}): Promise<{
  success: boolean;
  professor: Professor;
  role: string;
  token?: string;
  message?: string;
}> {
  const { role, username, password, phone } = payload;
  const inputId = username.trim().toLowerCase();
  const inputNoSpaces = inputId.replace(/[\s_.-]+/g, '');
  const inputDigits = phone?.trim()
    ? phone.replace(/[^0-9]/g, '').slice(-10)
    : inputId.replace(/[^0-9]/g, '').slice(-10);
  const cleanPassword = password.trim();

  if (!cleanPassword) {
    throw new Error('Password is required.');
  }

  // 1. Attempt backend API call
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role,
        username: username.trim(),
        password: cleanPassword,
        phone: inputDigits || undefined
      })
    });

    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }
      if (data && data.professor) {
        if (data.token) {
          setAuthToken(data.token);
        }
        return data;
      }
    }
  } catch (err: any) {
    // If backend explicitly rejected credentials with an error message, propagate it
    if (
      err?.message &&
      !err.message.includes('fetch') &&
      !err.message.includes('Failed to fetch') &&
      !err.message.includes('NetworkError') &&
      !err.message.includes('JSON') &&
      !err.message.includes('<')
    ) {
      throw err;
    }
  }

  // 2. Firebase Authentication Fallback (when Express backend is unavailable)
  const allFaculty = getAllAvailableProfessors();
  let targetProfile: Professor | undefined;

  if (role === 'candidate') {
    targetProfile = DEFAULT_CANDIDATE_USER;
  } else if (role === 'organisation') {
    targetProfile = DEFAULT_ORGANISATION_USER;
  } else {
    targetProfile = allFaculty.find((p) => {
      const pEmail = (p.email || '').toLowerCase().trim();
      const pId = (p.id || '').toLowerCase().trim();
      const pUsername = (p.username || '').toLowerCase().trim();
      const pName = (p.name || '').toLowerCase().trim();
      const pPhoneDigits = (p.phone || '').replace(/[^0-9]/g, '').slice(-10);

      if (pEmail && pEmail === inputId) return true;
      if (pId && (pId === inputId || pId.replace(/[\s_.-]+/g, '') === inputNoSpaces)) return true;
      if (pUsername && (pUsername === inputId || pUsername.replace(/[\s_.-]+/g, '') === inputNoSpaces)) return true;
      if (pName && (pName === inputId || pName.replace(/[\s_.-]+/g, '') === inputNoSpaces)) return true;
      if (inputDigits && inputDigits.length === 10 && pPhoneDigits === inputDigits) return true;
      return false;
    });
  }

  const emailToVerify = inputId.includes('@') ? inputId : targetProfile?.email;
  if (!emailToVerify) {
    throw new Error('No registered account found with these credentials.');
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, emailToVerify, cleanPassword);
    const idToken = await credential.user.getIdToken();
    setAuthToken(idToken);

    const profile =
      targetProfile ||
      allFaculty.find((p) => p.email?.toLowerCase().trim() === emailToVerify.toLowerCase()) ||
      (role === 'faculty' ? { ...allFaculty[0], email: emailToVerify } : DEFAULT_CANDIDATE_USER);

    return {
      success: true,
      professor: profile,
      role,
      token: idToken,
      message: `Welcome back, ${profile.name}!`
    };
  } catch (firebaseErr: any) {
    const code = firebaseErr?.code || '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found' ||
      code === 'auth/invalid-email'
    ) {
      throw new Error('Invalid email or password. Please check your credentials.');
    }
    if (code === 'auth/configuration-not-found' || code === 'auth/operation-not-allowed') {
      throw new Error('Firebase Email/Password Sign-In is not enabled yet in Firebase Console → Authentication.');
    }
    throw new Error('Authentication service unavailable. Please ensure you are connected and try again.');
  }
}

/**
 * Check if a username is available
 */
export async function checkUsername(username: string): Promise<{ exists: boolean; error?: string }> {
  const trimmed = username.trim().toLowerCase();
  try {
    const res = await fetch('/api/auth/check-username', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: trimmed })
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      return { exists: !!data.exists, error: data.error };
    }
  } catch {
    // fallback
  }

  // Client-side fallback check
  const all = getAllAvailableProfessors();
  const exists = all.some(
    (p) =>
      (p.username && p.username.toLowerCase() === trimmed) ||
      (p.id && p.id.toLowerCase() === trimmed) ||
      (p.userId && p.userId.toLowerCase() === trimmed)
  );
  return { exists };
}

/**
 * Send OTP (never exposes OTP secret in client response)
 */
export async function sendOtp(email: string, phone: string, role?: string): Promise<{ sessionId: string; message?: string }> {
  const res = await fetch('/api/auth/send-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email.trim(), phone: phone.trim(), ...(role ? { role } : {}) })
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error('Verification service is unavailable.');
  }
  const data = await res.json();
  if (!res.ok || !data.sessionId) {
    throw new Error(data.error || 'Failed to send verification code.');
  }
  return { sessionId: data.sessionId, message: data.message };
}

/**
 * Verify OTP against the server only
 */
export async function verifyOtp(
  sessionId: string,
  enteredOtp: string
): Promise<{ success: boolean; error?: string }> {
  const clean = enteredOtp.trim();
  if (!clean || clean.length !== 6 || !/^\d{6}$/.test(clean)) {
    return { success: false, error: 'OTP must be exactly 6 numeric digits.' };
  }

  try {
    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, otp: clean })
    });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { success: false, error: 'Verification service is unavailable.' };
    }
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || 'Invalid OTP code.' };
    }
    return { success: true };
  } catch {
    return { success: false, error: 'Unable to reach verification server.' };
  }
}

/**
 * Check unique registration fields
 */
export async function checkUniqueRegistration(
  email: string,
  phone: string,
  username: string
): Promise<{ emailExists: boolean; phoneExists: boolean; usernameExists: boolean }> {
  try {
    const res = await fetch('/api/auth/check-unique', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), phone: phone.trim(), username: username.trim().toLowerCase() })
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      return {
        emailExists: !!data.emailExists,
        phoneExists: !!data.phoneExists,
        usernameExists: !!data.usernameExists
      };
    }
  } catch {
    // fallback
  }

  const all = getAllAvailableProfessors();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = phone.replace(/[^0-9]/g, '').slice(-10);
  const cleanUsername = username.trim().toLowerCase();

  return {
    emailExists: all.some((p) => p.email && p.email.toLowerCase().trim() === cleanEmail),
    phoneExists: all.some((p) => p.phone && p.phone.replace(/[^0-9]/g, '').slice(-10) === cleanPhone),
    usernameExists: all.some(
      (p) =>
        (p.username && p.username.toLowerCase().trim() === cleanUsername) ||
        (p.id && p.id.toLowerCase().trim() === cleanUsername)
    )
  };
}

/**
 * Complete registration
 */
export async function registerComplete(payload: any): Promise<{ success: boolean; professor: Professor }> {
  try {
    const res = await fetch('/api/professors/register-complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to complete registration.');
      }
      if (data.professor) {
        if (data.token) {
          setAuthToken(data.token);
        }
        saveRegisteredProfessor(data.professor);
        return data;
      }
    }
  } catch (err: any) {
    if (err?.message && !err.message.includes('fetch') && !err.message.includes('JSON') && !err.message.includes('<')) {
      throw err;
    }
  }

  // Firebase Auth fallback registration when backend API is unavailable
  if (!payload.email || !payload.password) {
    throw new Error('Email and password are required to register.');
  }
  const credential = await createUserWithEmailAndPassword(auth, payload.email.trim(), payload.password);
  const idToken = await credential.user.getIdToken();
  setAuthToken(idToken);

  const newProf: Professor = {
    id: `prof-${payload.username || 'usr'}-${Date.now().toString(36)}`,
    userId: payload.username || 'faculty',
    username: payload.username || 'faculty',
    name: payload.name || 'Faculty Member',
    email: payload.email,
    phone: payload.phone ? `+91 ${payload.phone}` : '+91 98765 43210',
    gender: payload.gender || 'Female',
    designation: payload.designation || 'Assistant Professor',
    shortRole: payload.designation || 'Academic Faculty',
    department: payload.department || 'Department of Computer Science & Engineering',
    institution: payload.institution || 'Anna University',
    location: payload.location || 'Chennai, Tamil Nadu',
    avatar: payload.avatar || '/assets/extracted/prof_academic_portrait.jpg',
    degree: payload.degree || 'PhD',
    degreeDetail: payload.degreeDetail || 'PhD in Engineering',
    major: payload.major || 'Computer Science',
    experienceYears: Number(payload.experienceYears) || 5,
    institutionsCount: 1,
    about: payload.about || 'Academic faculty dedicated to research, teaching, and academic leadership.',
    plan: 'Beginner Plan',
    credits: 10,
    languages: ['English', 'Tamil'],
    researchInterests: ['Computer Science', 'Machine Learning', 'Engineering'],
    quickHighlights: ['Verified Academic Faculty', 'Registered Scholar'],
    stats: {
      experienceYears: Number(payload.experienceYears) || 5,
      researchPapers: 0,
      achievements: 0,
      presentations: 0,
      projectsGrants: 0
    },
    recentAchievements: [],
    degreeInfo: [],
    workingInfo: { experienceYears: Number(payload.experienceYears) || 5, institutionsCount: 1, experiences: [] },
    achievements: [],
    researchPapers: [],
    paperPresentations: [],
    projectsGrants: [],
    photos: [],
    socialProfiles: {}
  };

  saveRegisteredProfessor(newProf);
  syncProfessorToFirestore(newProf);
  logAuditToFirestore({ category: 'auth', eventType: 'REGISTER', userName: newProf.name, userId: newProf.id });
  return { success: true, professor: newProf };
}
