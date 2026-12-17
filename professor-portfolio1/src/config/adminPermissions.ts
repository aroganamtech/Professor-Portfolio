export type AdminRole = 'super_admin' | 'finance' | 'support' | 'content_editor';

export type AdminPermission =
  | 'dashboard'
  | 'roles_read'
  | 'roles_write'
  | 'approvals'
  | 'payments'
  | 'credits_read'
  | 'credits_adjust'
  | 'refunds'
  | 'content'
  | 'reports'
  | 'announcements'
  | 'audit'
  | 'security'
  | 'admin_accounts'
  | 'settings';

export type AdminStreamEventType =
  | 'user_login'
  | 'user_logout'
  | 'user_registered'
  | 'connection_created'
  | 'credits_spent'
  | 'payment_success'
  | 'payment_failed'
  | 'refund_issued'
  | 'approval_requested'
  | 'approval_decided'
  | 'report_created'
  | 'audit';

export const ADMIN_PERMISSION_MATRIX: Record<AdminRole, AdminPermission[]> = {
  super_admin: [
    'dashboard',
    'roles_read',
    'roles_write',
    'approvals',
    'payments',
    'credits_read',
    'credits_adjust',
    'refunds',
    'content',
    'reports',
    'announcements',
    'audit',
    'security',
    'admin_accounts',
    'settings'
  ],
  finance: [
    'dashboard',
    'roles_read',
    'payments',
    'credits_read',
    'credits_adjust',
    'refunds',
    'audit'
  ],
  support: [
    'dashboard',
    'roles_read',
    'roles_write',
    'approvals',
    'reports',
    'announcements',
    'audit'
  ],
  content_editor: ['content']
};

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  super_admin: 'Super Admin',
  finance: 'Finance',
  support: 'Support',
  content_editor: 'Content Editor'
};

export function hasAdminPermission(role: AdminRole | undefined, perm: AdminPermission): boolean {
  if (!role) return false;
  return (ADMIN_PERMISSION_MATRIX[role] || []).includes(perm);
}

export function canAdminReceiveStreamEvent(role: AdminRole | undefined, eventType: AdminStreamEventType): boolean {
  if (!role) return false;
  if (role === 'super_admin') return true;
  if (role === 'content_editor') return false;
  if (role === 'support') {
    return (
      eventType !== 'payment_success' &&
      eventType !== 'payment_failed' &&
      eventType !== 'refund_issued'
    );
  }
  if (role === 'finance') {
    return (
      eventType === 'payment_success' ||
      eventType === 'payment_failed' ||
      eventType === 'refund_issued' ||
      eventType === 'credits_spent' ||
      eventType === 'audit'
    );
  }
  return false;
}
