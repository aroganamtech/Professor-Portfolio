export type AccountRoleType = 'faculty' | 'candidate' | 'organisation';
export type ViewerRole = 'guest' | 'candidate' | 'faculty' | 'organisation' | 'admin';

export const DIRECTORY_ACCESS_TABLE: Record<ViewerRole, AccountRoleType[]> = {
  guest: ['faculty'],
  candidate: ['faculty', 'candidate'],
  faculty: ['faculty', 'organisation'],
  organisation: ['faculty', 'candidate', 'organisation'],
  admin: ['faculty', 'candidate', 'organisation']
};

export function normalizeViewerRole(role?: string | null, isAdmin?: boolean): ViewerRole {
  if (isAdmin) return 'admin';
  const r = String(role || '').toLowerCase().trim();
  if (r === 'candidate') return 'candidate';
  if (r === 'faculty') return 'faculty';
  if (r === 'organisation' || r === 'organization') return 'organisation';
  if (r === 'admin') return 'admin';
  return 'guest';
}

export function normalizeAccountType(raw?: string | null): AccountRoleType | null {
  const r = String(raw || '').toLowerCase().trim();
  if (r === 'faculty') return 'faculty';
  if (r === 'candidate' || r === 'candidates') return 'candidate';
  if (r === 'organisation' || r === 'organisations' || r === 'organization' || r === 'organizations') {
    return 'organisation';
  }
  return null;
}

export function getAllowedAccountTypes(viewerRole: ViewerRole): AccountRoleType[] {
  return DIRECTORY_ACCESS_TABLE[viewerRole] || ['faculty'];
}

export function canAccessAccountType(viewerRole: ViewerRole, accountType: AccountRoleType): boolean {
  return getAllowedAccountTypes(viewerRole).includes(accountType);
}
