import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { AdminRole } from '../config/adminPermissions';
import { CREDIT_PACKS, CREDITS_PER_CONNECTION } from '../config/creditPacks';
import { SITE_CONTACT } from '../config/siteContact';

export interface PaymentRecord {
  id: string;
  receipt_number: string;
  user_id: string;
  user_name: string;
  user_role: string;
  user_email: string;
  pack_id: string;
  pack_name: string;
  credits: number;
  base_amount: number; // paise
  gst_amount: number; // paise
  total: number; // paise
  refund_amount: number; // paise
  currency: 'INR';
  method: string;
  method_detail?: string;
  status: 'created' | 'success' | 'failed' | 'cancelled' | 'refunded';
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  failure_code?: string;
  failure_reason?: string;
  ledger_entry_id?: string;
  balance_after?: number;
  isDemo?: boolean;
  created_at: string;
  paid_at?: string;
  failed_at?: string;
  cancelled_at?: string;
  refunded_at?: string;
}

export type CreditLedgerType =
  | 'purchase'
  | 'connection_request'
  | 'profile_view'
  | 'refund'
  | 'admin_adjustment';

export interface CreditLedgerEntry {
  id: string;
  user_id: string;
  user_name: string;
  user_role: string;
  type: CreditLedgerType;
  amount: number; // positive or negative
  balance_after: number;
  related_id?: string;
  description: string;
  admin_name?: string;
  isDemo?: boolean;
  created_at: string;
}

export interface ConnectionRecord {
  id: string;
  from_user_id: string;
  to_user_id: string;
  credits_spent: number;
  status: 'active' | 'declined' | 'expired';
  created_at: string;
  isDemo?: boolean;
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: AdminRole;
  status: 'active' | 'inactive';
  mustChangePassword?: boolean;
  totpEnabled: boolean;
  totpSecret?: string;
  recoveryCodes?: string[];
  tokenVersion: number;
  lastLogin?: string;
  created_at: string;
}

export interface PlatformSettings {
  connectionCost: number;
  profileViewCost: number;
  refundOnDeclineOrExpiry: boolean;
  requestExpiryDays: number;
  gstPercent: number;
  packs: Array<{
    id: string;
    name: string;
    credits: number;
    priceInr: number;
    badge?: string;
    active: boolean;
    description: string;
  }>;
  businessName: string;
  businessAddress: string;
  gstin: string; // TODO: Set verified GSTIN before issuing tax invoices
  allowSignups: {
    candidate: boolean;
    faculty: boolean;
    organisation: boolean;
  };
  organisationApprovalRequired: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface ModerationReport {
  id: string;
  reported_id: string;
  reported_name: string;
  reporter_id: string;
  reporter_name: string;
  reason: string;
  note?: string;
  status: 'Open' | 'Reviewing' | 'Resolved' | 'Dismissed';
  admin_action?: string;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementRecord {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'candidate' | 'faculty' | 'organisation';
  sendEmail: boolean;
  recipientCount: number;
  created_by: string;
  created_at: string;
}

export interface SecurityLogEntry {
  id: string;
  timestamp: string;
  eventType: string;
  adminName: string;
  adminEmail?: string;
  ip: string;
  device: string;
  details: string;
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  connectionCost: CREDITS_PER_CONNECTION,
  profileViewCost: 1,
  refundOnDeclineOrExpiry: true,
  requestExpiryDays: 14,
  gstPercent: 18,
  packs: CREDIT_PACKS.map((p) => ({
    id: p.id,
    name: p.name,
    credits: p.credits,
    priceInr: p.priceInr,
    badge: p.badge,
    active: true,
    description: p.description
  })),
  businessName: 'Professor Portfolio',
  businessAddress: SITE_CONTACT.address,
  gstin: '', // TODO: Fill in registered GSTIN to enable Tax Invoices
  allowSignups: {
    candidate: true,
    faculty: true,
    organisation: true
  },
  organisationApprovalRequired: true,
  maintenanceMode: false,
  maintenanceMessage: 'Platform maintenance is in progress. Please check back shortly.'
};

export function createJsonStore<T>(filePath: string, defaultValue: () => T) {
  let queue: Promise<void> = Promise.resolve();

  function read(): T {
    try {
      if (!fs.existsSync(filePath)) {
        const init = defaultValue();
        writeSync(init);
        return init;
      }
      const raw = fs.readFileSync(filePath, 'utf-8');
      if (!raw.trim()) return defaultValue();
      return JSON.parse(raw) as T;
    } catch {
      return defaultValue();
    }
  }

  function writeSync(data: T) {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  function write(data: T) {
    queue = queue
      .then(() => writeSync(data))
      .catch((err) => console.error(`Write error for ${path.basename(filePath)}:`, err));
  }

  return { read, write, writeSync };
}

// ============================================================================
// TOTP 2FA HELPERS (RFC 6238, zero external dependencies)
// ============================================================================
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function generateTotpSecret(bytes = 20): string {
  const buf = crypto.randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function decodeBase32(secret: string): Buffer {
  const cleaned = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function generateTotpCode(secret: string, counterOffset = 0): string {
  const key = decodeBase32(secret);
  const counter = Math.floor(Date.now() / 1000 / 30) + counterOffset;
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 1000000).padStart(6, '0');
}

export function verifyTotpCode(secret: string, code: string): boolean {
  const clean = String(code || '').trim();
  if (!/^\d{6}$/.test(clean)) return false;
  for (const offset of [-1, 0, 1]) {
    if (generateTotpCode(secret, offset) === clean) return true;
  }
  return false;
}

export function buildDemoPaymentsSeed(): PaymentRecord[] {
  const now = Date.now();
  const ago = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();
  return [
    {
      id: 'pay-demo-1',
      receipt_number: 'RCPT-2026-000101',
      user_id: 'demo-faculty-ramesh',
      user_name: 'Dr. Ramesh Kumar',
      user_role: 'faculty',
      user_email: 'ramesh.kumar@annauniv.edu',
      pack_id: 'pro',
      pack_name: 'Pro Pack',
      credits: 100,
      base_amount: 25339,
      gst_amount: 4561,
      total: 29900,
      refund_amount: 0,
      currency: 'INR',
      method: 'upi',
      method_detail: 'GPay (UPI)',
      status: 'success',
      razorpay_order_id: 'order_demo_101',
      razorpay_payment_id: 'pay_demo_101',
      ledger_entry_id: 'led-demo-1',
      balance_after: 50,
      isDemo: true,
      created_at: ago(72),
      paid_at: ago(72)
    },
    {
      id: 'pay-demo-2',
      receipt_number: 'RCPT-2026-000102',
      user_id: 'demo-candidate-arun',
      user_name: 'Arun Kumar',
      user_role: 'candidate',
      user_email: 'arun.kumar@research.edu',
      pack_id: 'popular',
      pack_name: 'Popular Pack',
      credits: 30,
      base_amount: 8390,
      gst_amount: 1510,
      total: 9900,
      refund_amount: 0,
      currency: 'INR',
      method: 'card',
      method_detail: 'Visa •••• 4242',
      status: 'success',
      razorpay_order_id: 'order_demo_102',
      razorpay_payment_id: 'pay_demo_102',
      ledger_entry_id: 'led-demo-2',
      balance_after: 30,
      isDemo: true,
      created_at: ago(26),
      paid_at: ago(26)
    },
    {
      id: 'pay-demo-3',
      receipt_number: 'RCPT-2026-000103',
      user_id: 'demo-org-srimurugan',
      user_name: 'Sri Murugan Engineering College',
      user_role: 'organisation',
      user_email: 'recruitment@srimurugan.edu.in',
      pack_id: 'pro',
      pack_name: 'Pro Pack',
      credits: 100,
      base_amount: 25339,
      gst_amount: 4561,
      total: 29900,
      refund_amount: 0,
      currency: 'INR',
      method: 'netbanking',
      method_detail: 'HDFC Bank',
      status: 'success',
      razorpay_order_id: 'order_demo_103',
      razorpay_payment_id: 'pay_demo_103',
      ledger_entry_id: 'led-demo-3',
      balance_after: 80,
      isDemo: true,
      created_at: ago(10),
      paid_at: ago(10)
    },
    {
      id: 'pay-demo-4',
      receipt_number: 'RCPT-2026-000104',
      user_id: 'demo-candidate-priya',
      user_name: 'Priya Lakshmi',
      user_role: 'candidate',
      user_email: 'priya.lakshmi@research.edu',
      pack_id: 'starter',
      pack_name: 'Starter Pack',
      credits: 10,
      base_amount: 3305,
      gst_amount: 595,
      total: 3900,
      refund_amount: 0,
      currency: 'INR',
      method: 'upi',
      method_detail: 'PhonePe',
      status: 'failed',
      razorpay_order_id: 'order_demo_104',
      failure_code: 'PAYMENT_DECLINED',
      failure_reason: 'Bank declined the UPI authorization request.',
      isDemo: true,
      created_at: ago(4),
      failed_at: ago(4)
    }
  ];
}

export function buildDemoLedgerSeed(): CreditLedgerEntry[] {
  const now = Date.now();
  const ago = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();
  return [
    {
      id: 'led-demo-1',
      user_id: 'demo-faculty-ramesh',
      user_name: 'Dr. Ramesh Kumar',
      user_role: 'faculty',
      type: 'purchase',
      amount: 100,
      balance_after: 100,
      related_id: 'pay-demo-1',
      description: 'Pro Pack purchase (100 credits)',
      isDemo: true,
      created_at: ago(72)
    },
    {
      id: 'led-demo-1b',
      user_id: 'demo-faculty-ramesh',
      user_name: 'Dr. Ramesh Kumar',
      user_role: 'faculty',
      type: 'connection_request',
      amount: -10,
      balance_after: 50,
      related_id: 'demo-org-srimurugan',
      description: 'Connection with Sri Murugan Engineering College',
      isDemo: true,
      created_at: ago(20)
    },
    {
      id: 'led-demo-2',
      user_id: 'demo-candidate-arun',
      user_name: 'Arun Kumar',
      user_role: 'candidate',
      type: 'purchase',
      amount: 30,
      balance_after: 30,
      related_id: 'pay-demo-2',
      description: 'Popular Pack purchase (30 credits)',
      isDemo: true,
      created_at: ago(26)
    },
    {
      id: 'led-demo-3',
      user_id: 'demo-org-srimurugan',
      user_name: 'Sri Murugan Engineering College',
      user_role: 'organisation',
      type: 'purchase',
      amount: 100,
      balance_after: 100,
      related_id: 'pay-demo-3',
      description: 'Pro Pack purchase (100 credits)',
      isDemo: true,
      created_at: ago(10)
    },
    {
      id: 'led-demo-3b',
      user_id: 'demo-org-srimurugan',
      user_name: 'Sri Murugan Engineering College',
      user_role: 'organisation',
      type: 'profile_view',
      amount: -1,
      balance_after: 80,
      related_id: 'demo-faculty-selvi',
      description: 'Profile view: Dr. Selvi Murugan',
      isDemo: true,
      created_at: ago(6)
    }
  ];
}

export function buildDemoConnectionsSeed(): ConnectionRecord[] {
  const now = Date.now();
  const ago = (hours: number) => new Date(now - hours * 3600 * 1000).toISOString();
  return [
    {
      id: 'conn-demo-1',
      from_user_id: 'demo-faculty-ramesh',
      to_user_id: 'demo-org-srimurugan',
      credits_spent: 10,
      status: 'active',
      created_at: ago(20),
      isDemo: true
    },
    {
      id: 'conn-demo-2',
      from_user_id: 'demo-org-srimurugan',
      to_user_id: 'demo-faculty-selvi',
      credits_spent: 10,
      status: 'active',
      created_at: ago(5),
      isDemo: true
    }
  ];
}
