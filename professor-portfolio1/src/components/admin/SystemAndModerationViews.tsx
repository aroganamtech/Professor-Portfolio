import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  MessageSquare,
  Shield,
  Send,
  UserPlus,
  KeyRound,
  Save,
  AlertTriangle
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DataColumn,
  Modal,
  PageHeader,
  SearchInput
} from '../../design-system';
import {
  ADMIN_PERMISSION_MATRIX,
  ADMIN_ROLE_LABELS,
  AdminRole,
  hasAdminPermission
} from '../../config/adminPermissions';
import { formatIstDateTime } from '../../utils/receiptPdf';
import { getStaticSecurityLogs, isStaticAdminToken } from '../../utils/adminStaticDemo';

interface CommonViewProps {
  adminRole: AdminRole;
  adminHeaders: () => Record<string, string>;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  refreshSignal?: number;
}

// ============================================================================
// 1. APPROVALS QUEUE VIEW (Organisations)
// ============================================================================
export const ApprovalsView: React.FC<CommonViewProps> = ({
  adminHeaders,
  onToast,
  refreshSignal = 0
}) => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionItem, setActionItem] = useState<{ item: any; decision: 'approved' | 'rejected' | 'more_info' } | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchApprovals = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/approvals', {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load approvals');
      setItems(data.organisations || data.approvals || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminHeaders]);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals, refreshSignal]);

  const handleDecide = async () => {
    if (!actionItem) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/approvals/${encodeURIComponent(actionItem.item.id)}/decide`, {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ decision: actionItem.decision, reason })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      onToast('success', `${actionItem.item.name} marked as ${actionItem.decision}.`);
      setActionItem(null);
      setReason('');
      fetchApprovals();
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<any>[] = [
    {
      key: 'name',
      header: 'Organisation',
      render: (o) => (
        <div className="flex items-center gap-3">
          <Avatar name={o.name} src={o.photo || o.avatar} size="sm" />
          <div>
            <div className="font-semibold text-[#2B1F3D]">{o.name}</div>
            <div className="text-[12px] text-[#5B5570]">{o.email}</div>
          </div>
        </div>
      )
    },
    {
      key: 'organisationType',
      header: 'Type / Location',
      render: (o) => (
        <div className="text-[12px]">
          <div className="font-medium text-[#2B1F3D]">{o.organisationType || 'Organisation'}</div>
          <div className="text-[#5B5570]">{o.location || '—'}</div>
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (o) => (
        <Badge tone={o.status === 'pending' ? 'amber' : o.status === 'rejected' ? 'red' : 'blue'}>
          {String(o.status || 'pending').toUpperCase()}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: 'Decision',
      className: 'text-right',
      render: (o) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="primary"
            className="!h-8 !px-3 text-[12px]"
            icon={<CheckCircle2 className="w-3.5 h-3.5" />}
            onClick={() => {
              setActionItem({ item: o, decision: 'approved' });
              setReason('');
            }}
          >
            Approve
          </Button>
          <Button
            variant="outline"
            className="!h-8 !px-3 text-[12px]"
            icon={<MessageSquare className="w-3.5 h-3.5" />}
            onClick={() => {
              setActionItem({ item: o, decision: 'more_info' });
              setReason('');
            }}
          >
            Request Info
          </Button>
          <Button
            variant="danger"
            className="!h-8 !px-3 text-[12px]"
            icon={<XCircle className="w-3.5 h-3.5" />}
            onClick={() => {
              setActionItem({ item: o, decision: 'rejected' });
              setReason('');
            }}
          >
            Reject
          </Button>
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organisation Approvals"
        subtitle="Review pending organisation registrations before they appear in the Directory."
        breadcrumbs={[{ label: 'Admin' }, { label: 'People' }, { label: 'Approvals' }]}
      />

      <Card padding="md">
        <DataTable
          columns={columns}
          rows={items}
          rowKey={(o) => o.id}
          loading={loading}
          error={error}
          onRetry={fetchApprovals}
          emptyMessage="All organisation registrations have been reviewed."
        />
      </Card>

      <Modal
        open={Boolean(actionItem)}
        onClose={() => setActionItem(null)}
        title={
          actionItem?.decision === 'approved'
            ? `Approve ${actionItem.item.name}`
            : actionItem?.decision === 'rejected'
            ? `Reject ${actionItem.item.name}`
            : `Request More Info: ${actionItem?.item.name || ''}`
        }
      >
        <div className="space-y-3">
          <label className="block text-[12px] font-semibold text-[#5B5570]">
            {actionItem?.decision === 'approved' ? 'Optional note' : 'Reason / Requested details *'}
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Enter note for audit log and organisation..."
            className="w-full p-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setActionItem(null)}>Cancel</Button>
            <Button
              variant={actionItem?.decision === 'rejected' ? 'danger' : 'primary'}
              loading={submitting}
              disabled={actionItem?.decision !== 'approved' && !reason.trim()}
              onClick={handleDecide}
            >
              Confirm
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

// ============================================================================
// 2. PLATFORM SETTINGS VIEW (Super Admin)
// ============================================================================
export const SettingsView: React.FC<CommonViewProps> = ({ adminHeaders, onToast }) => {
  const [settings, setSettings] = useState<any>(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      setSettings({
        platformName: 'Professor Portfolio',
        supportEmail: 'support@professorportfolio.in',
        connectionCostCredits: 10,
        profileViewCostCredits: 1,
        gstin: '',
        defaultSignupCredits: 10
      });
      return;
    }
    fetch('/api/admin/settings', { headers: adminHeaders(), credentials: 'include' })
      .then((r) => r.json())
      .then((d) => setSettings(d.settings || d))
      .catch(() => {});
  }, [adminHeaders]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(settings)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save settings');
      setSettings(data.settings);
      setDirty(false);
      onToast('success', 'Platform settings saved and applied live.');
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return (
      <Card padding="lg">
        <div className="h-32 animate-pulse bg-[#F3EDFB] rounded-[12px]" />
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Platform Settings"
        subtitle="Configure live credit pricing, GST billing details, and platform defaults."
        breadcrumbs={[{ label: 'Admin' }, { label: 'System' }, { label: 'Settings' }]}
        actions={dirty ? <Badge tone="amber">Unsaved changes</Badge> : null}
      />

      <Card padding="lg">
        <form onSubmit={handleSave} className="space-y-4 max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Platform Name</label>
              <input
                value={settings.platformName || ''}
                onChange={(e) => {
                  setSettings({ ...settings, platformName: e.target.value });
                  setDirty(true);
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Support Email</label>
              <input
                type="email"
                value={settings.supportEmail || ''}
                onChange={(e) => {
                  setSettings({ ...settings, supportEmail: e.target.value });
                  setDirty(true);
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Connection Request Cost (Credits)</label>
              <input
                type="number"
                min={1}
                value={settings.connectionCostCredits ?? 10}
                onChange={(e) => {
                  setSettings({ ...settings, connectionCostCredits: Number(e.target.value) });
                  setDirty(true);
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Profile View Cost (Credits)</label>
              <input
                type="number"
                min={1}
                value={settings.profileViewCostCredits ?? 1}
                onChange={(e) => {
                  setSettings({ ...settings, profileViewCostCredits: Number(e.target.value) });
                  setDirty(true);
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">GSTIN (leave blank for Payment Receipt)</label>
              <input
                value={settings.gstin || ''}
                placeholder="e.g. 33AABCU9603R1ZM"
                onChange={(e) => {
                  setSettings({ ...settings, gstin: e.target.value });
                  setDirty(true);
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Default Credits on Sign-up</label>
              <input
                type="number"
                min={0}
                value={settings.defaultSignupCredits ?? 10}
                onChange={(e) => {
                  setSettings({ ...settings, defaultSignupCredits: Number(e.target.value) });
                  setDirty(true);
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
          </div>

          <div className="pt-2">
            <Button type="submit" variant="primary" loading={saving} icon={<Save className="w-4 h-4" />}>
              Save Settings
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

// ============================================================================
// 3. REPORTS & MODERATION VIEW
// ============================================================================
export const ReportsView: React.FC<CommonViewProps> = ({
  adminHeaders,
  onToast,
  refreshSignal = 0
}) => {
  const [reports, setReports] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmSuspend, setConfirmSuspend] = useState<any | null>(null);

  const fetchReports = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      setReports([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/reports', {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load reports');
      setReports(data.reports || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [adminHeaders]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports, refreshSignal]);

  const handleAction = async (id: string, status: 'resolved' | 'dismissed', suspendTarget = false) => {
    try {
      const res = await fetch(`/api/admin/reports/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status, suspendTarget })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      onToast('success', suspendTarget ? 'Profile suspended and report resolved.' : `Report ${status}.`);
      setConfirmSuspend(null);
      fetchReports();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const columns: DataColumn<any>[] = [
    {
      key: 'created_at',
      header: 'Reported (IST)',
      render: (r) => <span className="text-[12px] text-[#5B5570]">{formatIstDateTime(r.created_at)}</span>
    },
    {
      key: 'target_name',
      header: 'Reported Profile',
      render: (r) => (
        <div>
          <div className="font-semibold text-[#2B1F3D]">{r.target_name}</div>
          <div className="text-[11px] text-[#5B5570]">By: {r.reporter_name}</div>
        </div>
      )
    },
    {
      key: 'reason',
      header: 'Reason',
      render: (r) => (
        <div>
          <div className="font-medium text-[#2B1F3D]">{r.reason}</div>
          {r.details && <div className="text-[12px] text-[#5B5570] max-w-xs truncate">{r.details}</div>}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge tone={r.status === 'open' ? 'red' : r.status === 'resolved' ? 'green' : 'neutral'}>
          {String(r.status).toUpperCase()}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (r) =>
        r.status === 'open' ? (
          <div className="flex items-center justify-end gap-1.5">
            <Button variant="outline" className="!h-8 !px-2.5 text-[12px]" onClick={() => handleAction(r.id, 'dismissed')}>
              Dismiss
            </Button>
            <Button variant="secondary" className="!h-8 !px-2.5 text-[12px]" onClick={() => handleAction(r.id, 'resolved')}>
              Resolve
            </Button>
            <Button variant="danger" className="!h-8 !px-2.5 text-[12px]" onClick={() => setConfirmSuspend(r)}>
              Suspend User
            </Button>
          </div>
        ) : (
          <span className="text-[12px] text-[#5B5570]">Closed</span>
        )
    }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Moderation"
        subtitle="Review profile reports submitted by users and take moderation action."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Communication' }, { label: 'Reports' }]}
      />
      <Card padding="md">
        <DataTable
          columns={columns}
          rows={reports}
          rowKey={(r) => r.id}
          loading={loading}
          error={error}
          onRetry={fetchReports}
          emptyMessage="No profile reports have been submitted."
        />
      </Card>
      <ConfirmDialog
        open={Boolean(confirmSuspend)}
        onCancel={() => setConfirmSuspend(null)}
        onConfirm={() => confirmSuspend && handleAction(confirmSuspend.id, 'resolved', true)}
        title="Suspend Reported Profile"
        message={`Suspend ${confirmSuspend?.target_name} and resolve this report?`}
        confirmLabel="Suspend User"
        danger
      />
    </div>
  );
};

// ============================================================================
// 4. ANNOUNCEMENTS VIEW
// ============================================================================
export const AnnouncementsView: React.FC<CommonViewProps> = ({
  adminHeaders,
  onToast
}) => {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetRole, setTargetRole] = useState<'all' | 'candidate' | 'faculty' | 'organisation'>('all');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/announcements', { headers: adminHeaders(), credentials: 'include' });
      const data = await res.json();
      setAnnouncements(data.announcements || []);
    } catch {
      // ignore
    }
  }, [adminHeaders]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch('/api/admin/announcements', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ title, message, targetRole })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send announcement');
      onToast('success', 'Announcement broadcast sent.');
      setTitle('');
      setMessage('');
      load();
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Announcements"
        subtitle="Send targeted notices to Candidate, Faculty, or Organisation users."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Communication' }, { label: 'Announcements' }]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card padding="lg">
          <h3 className="text-[15px] font-bold text-[#2B1F3D] mb-3">New Announcement</h3>
          <form onSubmit={handleSend} className="space-y-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Target Audience</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value as any)}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              >
                <option value="all">All Users</option>
                <option value="candidate">Candidates Only</option>
                <option value="faculty">Faculty Only</option>
                <option value="organisation">Organisations Only</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Title *</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Scheduled Maintenance Notice"
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Message *</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write the announcement body..."
                className="w-full p-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <Button type="submit" variant="primary" loading={sending} icon={<Send className="w-4 h-4" />}>
              Publish Announcement
            </Button>
          </form>
        </Card>

        <Card padding="lg">
          <h3 className="text-[15px] font-bold text-[#2B1F3D] mb-3">Recent Broadcasts</h3>
          {announcements.length === 0 ? (
            <p className="text-[13px] text-[#5B5570]">No announcements sent yet.</p>
          ) : (
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {announcements.map((a) => (
                <div key={a.id} className="p-3 rounded-[12px] border border-[#E4DAF2] bg-[#F7F5FB]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold text-[13px] text-[#2B1F3D]">{a.title}</span>
                    <Badge tone="purple">{a.targetRole}</Badge>
                  </div>
                  <p className="text-[12px] text-[#5B5570]">{a.message}</p>
                  <div className="text-[11px] text-[#5B5570] mt-1.5">
                    By {a.createdByName} • {formatIstDateTime(a.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

// ============================================================================
// 5. ADMIN ACCOUNTS & PERMISSIONS VIEW
// ============================================================================
export const AdminAccountsView: React.FC<CommonViewProps> = ({
  adminHeaders,
  onToast
}) => {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'support' as AdminRole });

  const load = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      setAccounts([
        {
          id: 'admin-super',
          name: 'Super Admin',
          email: 'admin@professorportfolio.in',
          role: 'super_admin',
          totpEnabled: false,
          active: true
        }
      ]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/admin/accounts', { headers: adminHeaders(), credentials: 'include' });
      const data = await res.json();
      setAccounts(data.accounts || []);
    } finally {
      setLoading(false);
    }
  }, [adminHeaders]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/accounts', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create admin');
      onToast('success', `Admin account ${form.email} created.`);
      setCreateOpen(false);
      setForm({ name: '', email: '', password: '', role: 'support' });
      load();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const handleToggleActive = async (acc: any) => {
    try {
      const res = await fetch(`/api/admin/accounts/${encodeURIComponent(acc.id)}`, {
        method: 'PATCH',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ active: !acc.active })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Update failed');
      onToast('success', `${acc.name} ${acc.active ? 'disabled' : 'enabled'}.`);
      load();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin Accounts & Roles"
        subtitle="Manage named administrators and inspect the role-based permission matrix."
        breadcrumbs={[{ label: 'Admin' }, { label: 'System' }, { label: 'Admin Accounts' }]}
        actions={
          <Button variant="primary" icon={<UserPlus className="w-4 h-4" />} onClick={() => setCreateOpen(true)}>
            Add Admin Account
          </Button>
        }
      />

      <Card padding="md">
        <DataTable
          columns={[
            {
              key: 'name',
              header: 'Administrator',
              render: (a) => (
                <div>
                  <div className="font-semibold text-[#2B1F3D]">{a.name}</div>
                  <div className="text-[12px] text-[#5B5570]">{a.email}</div>
                </div>
              )
            },
            {
              key: 'role',
              header: 'Role',
              render: (a) => <Badge tone="purple">{ADMIN_ROLE_LABELS[a.role as AdminRole] || a.role}</Badge>
            },
            {
              key: 'totpEnabled',
              header: '2FA',
              render: (a) => <Badge tone={a.totpEnabled ? 'green' : 'neutral'}>{a.totpEnabled ? 'Enabled' : 'Off'}</Badge>
            },
            {
              key: 'active',
              header: 'Status',
              render: (a) => <Badge tone={a.active ? 'green' : 'red'}>{a.active ? 'ACTIVE' : 'DISABLED'}</Badge>
            },
            {
              key: 'actions',
              header: 'Actions',
              className: 'text-right',
              render: (a) => (
                <Button variant="outline" className="!h-8 !px-3 text-[12px]" onClick={() => handleToggleActive(a)}>
                  {a.active ? 'Disable' : 'Enable'}
                </Button>
              )
            }
          ]}
          rows={accounts}
          rowKey={(a) => a.id}
          loading={loading}
          emptyMessage="No admin accounts"
        />
      </Card>

      <Card padding="md">
        <h3 className="text-[15px] font-bold text-[#2B1F3D] mb-3">Role Permission Matrix</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-[#E4DAF2] text-[#5B5570] text-left">
                <th className="py-2 pr-4">Role</th>
                <th className="py-2 pr-4">Permissions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4DAF2]">
              {(Object.keys(ADMIN_PERMISSION_MATRIX) as AdminRole[]).map((role) => (
                <tr key={role}>
                  <td className="py-2.5 pr-4 font-semibold text-[#2B1F3D] whitespace-nowrap">
                    {ADMIN_ROLE_LABELS[role]}
                  </td>
                  <td className="py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {ADMIN_PERMISSION_MATRIX[role].map((perm) => (
                        <Badge key={perm} tone="neutral">{perm}</Badge>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Named Admin Account">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Email *</label>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Role *</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value as AdminRole })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            >
              <option value="super_admin">Super Admin</option>
              <option value="finance">Finance</option>
              <option value="support">Support</option>
              <option value="content_editor">Content Editor</option>
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Temporary Password (min 8 chars) *</label>
            <input
              required
              type="password"
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create Admin</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 6. READ-ONLY SECURITY LOG VIEW
// ============================================================================
export const SecurityLogView: React.FC<CommonViewProps> = ({ adminHeaders, refreshSignal = 0 }) => {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const load = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      setLogs(getStaticSecurityLogs());
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams({ search, limit: '50' });
      const res = await fetch(`/api/admin/security-logs?${qs.toString()}`, {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      setLogs(data.logs || []);
    } finally {
      setLoading(false);
    }
  }, [search, adminHeaders]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Security Log"
        subtitle="Read-only record of admin logins, failed attempts, lockouts, 2FA changes, refunds, and settings updates."
        breadcrumbs={[{ label: 'Admin' }, { label: 'System' }, { label: 'Security Log' }]}
      />
      <Card padding="md">
        <div className="flex justify-between items-center mb-4">
          <Badge tone="purple">Read-only immutable stream</Badge>
          <SearchInput value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search actor, event, IP..." className="w-64" />
        </div>
        <DataTable
          columns={[
            {
              key: 'timestamp',
              header: 'Timestamp (IST)',
              render: (l) => (
                <span className="text-[12px] text-[#5B5570]">
                  {formatIstDateTime(l.timestamp || l.created_at)}
                </span>
              )
            },
            {
              key: 'eventType',
              header: 'Event',
              render: (l) => {
                const ev = String(l.eventType || l.event || 'EVENT');
                const lower = ev.toLowerCase();
                return (
                  <Badge tone={lower.includes('fail') || lower.includes('lock') || lower.includes('denied') ? 'red' : 'purple'}>
                    {ev}
                  </Badge>
                );
              }
            },
            {
              key: 'adminEmail',
              header: 'Actor',
              render: (l) => <span className="font-medium text-[#2B1F3D]">{l.adminEmail || l.actor_email || '—'}</span>
            },
            {
              key: 'details',
              header: 'Details',
              render: (l) => <span className="text-[13px] text-[#2B1F3D]">{l.details}</span>
            },
            {
              key: 'ip',
              header: 'IP',
              render: (l) => <span className="font-mono text-[12px] text-[#5B5570]">{l.ip || '—'}</span>
            }
          ]}
          rows={logs}
          rowKey={(l) => l.id}
          loading={loading}
          emptyMessage="No security events"
        />
      </Card>
    </div>
  );
};
