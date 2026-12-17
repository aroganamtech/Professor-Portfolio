import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  getDocs,
  addDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import { Professor } from '../types';

const firebaseConfig = {
  apiKey: 'AIzaSyBki_L5GjYEiQQJobnF-2Rskr1sa2mTA4U',
  authDomain: 'professor-portfolio-adrin.firebaseapp.com',
  projectId: 'professor-portfolio-adrin',
  storageBucket: 'professor-portfolio-adrin.firebasestorage.app',
  messagingSenderId: '614000657168',
  appId: '1:614000657168:web:fa5cbb157e1fbb61be9b95'
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

/**
 * Recursively strip undefined values so Cloud Firestore accepts any object cleanly.
 */
function sanitizeForFirestore<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (input && typeof input === 'object' && !(input instanceof Date)) {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(input as Record<string, any>)) {
      if (v !== undefined) {
        out[k] = sanitizeForFirestore(v);
      }
    }
    return out as T;
  }
  return input;
}

/**
 * Save or update a professor profile in Cloud Firestore (never writes password/hash)
 */
export async function syncProfessorToFirestore(prof: Professor): Promise<void> {
  try {
    const { passwordHash: _ph, password: _pw, ...safeProf } = prof as any;
    await setDoc(
      doc(db, 'professors', prof.id),
      {
        ...sanitizeForFirestore(safeProf),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore sync skipped (check Firestore rules/init):', err);
  }
}

/**
 * Fetch a single professor profile from Cloud Firestore
 */
export async function fetchProfessorByIdFromFirestore(profId: string): Promise<Professor | null> {
  try {
    const snap = await getDoc(doc(db, 'professors', profId));
    return snap.exists() ? (snap.data() as Professor) : null;
  } catch (err) {
    console.warn('Firestore single fetch skipped:', err);
    return null;
  }
}

/**
 * Delete a professor profile from Cloud Firestore
 */
export async function deleteProfessorFromFirestore(profId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'professors', profId));
  } catch (err) {
    console.warn('Firestore delete skipped:', err);
  }
}

/**
 * Update professor credits in Cloud Firestore
 */
export async function updateProfessorCreditsInFirestore(profId: string, credits: number): Promise<void> {
  try {
    await setDoc(
      doc(db, 'professors', profId),
      {
        credits,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore credit update skipped:', err);
  }
}

/**
 * Fetch all professors stored in Cloud Firestore
 */
export async function fetchProfessorsFromFirestore(): Promise<Professor[]> {
  try {
    const snap = await getDocs(collection(db, 'professors'));
    const list: Professor[] = [];
    snap.forEach((d) => {
      list.push(d.data() as Professor);
    });
    return list;
  } catch (err) {
    console.warn('Firestore fetch skipped:', err);
    return [];
  }
}

/**
 * Non-destructive migration: seed professors into Firestore only if the collection is empty.
 */
export async function seedInitialProfessorsToFirestore(professors: Professor[]): Promise<number> {
  try {
    const existing = await getDocs(query(collection(db, 'professors'), limit(1)));
    if (!existing.empty) {
      return 0;
    }
    let count = 0;
    const chunkSize = 400;
    for (let i = 0; i < professors.length; i += chunkSize) {
      const batch = writeBatch(db);
      const slice = professors.slice(i, i + chunkSize);
      for (const prof of slice) {
        const { passwordHash: _ph, password: _pw, ...safeProf } = prof as any;
        batch.set(
          doc(db, 'professors', prof.id),
          {
            ...sanitizeForFirestore(safeProf),
            updatedAt: serverTimestamp()
          },
          { merge: true }
        );
        count++;
      }
      await batch.commit();
    }
    return count;
  } catch (err) {
    console.warn('Firestore seed migration skipped:', err);
    return 0;
  }
}

/**
 * Connections persistence in Cloud Firestore (`connections/{userId}`)
 */
export async function fetchConnectionsFromFirestore(userId: string): Promise<string[]> {
  try {
    const snap = await getDoc(doc(db, 'connections', userId));
    if (snap.exists()) {
      const data = snap.data();
      return Array.isArray(data?.connectedIds) ? data.connectedIds : [];
    }
    return [];
  } catch (err) {
    console.warn('Firestore connections fetch skipped:', err);
    return [];
  }
}

export async function saveConnectionsToFirestore(userId: string, connectedIds: string[]): Promise<void> {
  try {
    await setDoc(
      doc(db, 'connections', userId),
      {
        connectedIds,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore connections save skipped:', err);
  }
}

/**
 * Messages persistence in Cloud Firestore (`messages/{threadId}`)
 */
export function buildThreadId(userA: string, userB: string): string {
  return [userA, userB].sort().join('__');
}

export async function fetchMessagesFromFirestore(threadId: string): Promise<any[]> {
  try {
    const snap = await getDoc(doc(db, 'messages', threadId));
    if (snap.exists()) {
      const data = snap.data();
      return Array.isArray(data?.messages) ? data.messages : [];
    }
    return [];
  } catch (err) {
    console.warn('Firestore messages fetch skipped:', err);
    return [];
  }
}

export async function saveMessagesToFirestore(threadId: string, messages: any[]): Promise<void> {
  try {
    await setDoc(
      doc(db, 'messages', threadId),
      {
        messages: sanitizeForFirestore(messages),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore messages save skipped:', err);
  }
}

/**
 * Site settings persistence (`site_settings/{key}`) e.g. hero image, announcement
 */
export async function fetchSiteSettingFromFirestore(key: string): Promise<string | null> {
  try {
    const snap = await getDoc(doc(db, 'site_settings', key));
    if (snap.exists()) {
      return snap.data()?.value ?? null;
    }
    return null;
  } catch (err) {
    console.warn('Firestore site setting fetch skipped:', err);
    return null;
  }
}

export async function saveSiteSettingToFirestore(key: string, value: string): Promise<void> {
  try {
    await setDoc(
      doc(db, 'site_settings', key),
      {
        value,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore site setting save skipped:', err);
  }
}

/**
 * Custom pages persistence (`custom_pages/{pageId}`)
 */
export async function fetchCustomPagesFromFirestore(): Promise<any[]> {
  try {
    const snap = await getDocs(collection(db, 'custom_pages'));
    const pages: any[] = [];
    snap.forEach((d) => pages.push(d.data()));
    return pages;
  } catch (err) {
    console.warn('Firestore custom pages fetch skipped:', err);
    return [];
  }
}

export async function saveCustomPageToFirestore(page: any): Promise<void> {
  try {
    await setDoc(
      doc(db, 'custom_pages', page.id),
      {
        ...sanitizeForFirestore(page),
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore custom page save skipped:', err);
  }
}

export async function deleteCustomPageFromFirestore(pageId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'custom_pages', pageId));
  } catch (err) {
    console.warn('Firestore custom page delete skipped:', err);
  }
}

/**
 * Log an audit event to Cloud Firestore & fetch recent audit logs
 */
export async function logAuditToFirestore(entry: Record<string, any>): Promise<void> {
  try {
    await addDoc(collection(db, 'audit_logs'), {
      ...sanitizeForFirestore(entry),
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('Firestore audit log skipped:', err);
  }
}

export async function fetchAuditLogsFromFirestore(maxLogs = 100): Promise<any[]> {
  try {
    const q = query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(maxLogs));
    const snap = await getDocs(q);
    const logs: any[] = [];
    snap.forEach((d) => logs.push({ id: d.id, ...d.data() }));
    return logs;
  } catch (err) {
    console.warn('Firestore audit logs fetch skipped:', err);
    return [];
  }
}

export interface CreditHistoryEntry {
  id?: string;
  user_id: string;
  professor_id: string;
  amount: number;
  reason: string;
  timestamp: string;
}

export async function logCreditHistoryToFirestore(entry: CreditHistoryEntry): Promise<void> {
  try {
    await addDoc(collection(db, 'credit_history'), {
      ...sanitizeForFirestore(entry),
      createdAt: serverTimestamp()
    });
  } catch (err) {
    console.warn('Firestore credit history log skipped:', err);
  }
}

export async function saveConnectionRequestToFirestore(
  userId: string,
  professorId: string,
  status: 'pending' | 'accepted' | 'declined' | 'expired'
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'connections', `${userId}__${professorId}`),
      {
        user_id: userId,
        professor_id: professorId,
        status,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore connection request save skipped:', err);
  }
}

export async function fetchConnectionRequestStatusFromFirestore(
  userId: string,
  professorId: string
): Promise<'none' | 'pending' | 'accepted' | 'declined' | 'expired'> {
  try {
    const snap = await getDoc(doc(db, 'connections', `${userId}__${professorId}`));
    if (snap.exists()) {
      return (snap.data()?.status as any) || 'none';
    }
    return 'none';
  } catch {
    return 'none';
  }
}
