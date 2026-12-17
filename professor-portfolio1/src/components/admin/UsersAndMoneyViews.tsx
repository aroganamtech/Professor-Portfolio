import React, { useCallback, useEffect, useState } from 'react';
import {
  UserPlus,
  Download,
  Coins,
  IndianRupee,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
  KeyRound,
  Mail,
  Ban,
  Trash2,
  Eye,
  RotateCcw
} from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DataColumn,
  Drawer,
  Modal,
  PageHeader,
  SearchInput,
  StatCard
} from '../../design-system';
import { AdminRole, hasAdminPermission } from '../../config/adminPermissions';
import { formatInrFromPaise, formatIstDateTime, openPaymentReceiptPdf } from '../../utils/receiptPdf';
import {
  getStaticAdminUsers,
  getStaticCreditLedger,
  getStaticPayments,
  isStaticAdminToken
} from '../../utils/adminStaticDemo';

interface CommonViewProps {
  adminRole: AdminRole;
  adminHeaders: () => Record<string, string>;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  refreshSignal?: number;
}

const ROLE_BADGE_TONE: Record<string, 'purple' | 'blue' | 'green'> = {
  faculty: 'purple',
  candidate: 'blue',
  organisation: 'green'
};

const STATUS_BADGE_TONE: Record<string, 'green' | 'amber' | 'red' | 'neutral'> = {
  active: 'green',
  approved: 'green',
  pending: 'amber',
  suspended: 'red',
  rejected: 'red',
  success: 'green',
  failed: 'red',
  refunded: 'amber',
  created: 'neutral'
};

// ============================================================================
// 1. ALL USERS VIEW (Roles)
// ============================================================================
export const AllUsersView: React.FC<CommonViewProps> = ({
  adminRole,
  adminHeaders,
  onToast,
  refreshSignal = 0
}) => {
  const canWrite = hasAdminPermission(adminRole, 'roles_write');
  const canAdjustCredits = hasAdminPermission(adminRole, 'credits_adjust');

  const [users, setUsers] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    username: '',
    role: 'faculty',
    designation: '',
    department: '',
    institution: '',
    location: ''
  });
  const [savingUser, setSavingUser] = useState(false);

  const [viewDrawerUser, setViewDrawerUser] = useState<any | null>(null);
  const [creditModalUser, setCreditModalUser] = useState<any | null>(null);
  const [creditAmount, setCreditAmount] = useState('10');
  const [creditReason, setCreditReason] = useState('');
  const [confirmSuspendUser, setConfirmSuspendUser] = useState<any | null>(null);
  const [confirmBulkSuspend, setConfirmBulkSuspend] = useState(false);

  const fetchUsers = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      const all = getStaticAdminUsers().filter((u) => {
        if (roleFilter !== 'all' && u.role !== roleFilter) return false;
        if (search && !`${u.name} ${u.email} ${u.institution}`.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      });
      setUsers(all);
      setTotalCount(all.length);
      setTotalPages(1);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        role: roleFilter,
        search,
        sortBy,
        sortDir,
        page: String(page),
        limit: '20'
      });
      const res = await fetch(`/api/admin/users?${qs.toString()}`, {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load users');
      setUsers(data.users || []);
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err: any) {
      setError(err.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search, sortBy, sortDir, page, adminHeaders]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers, refreshSignal]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newUser)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create user');
      onToast('success', `User ${newUser.name} added.`);
      setAddModalOpen(false);
      setNewUser({
        name: '',
        email: '',
        username: '',
        role: 'faculty',
        designation: '',
        department: '',
        institution: '',
        location: ''
      });
      fetchUsers();
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSavingUser(false);
    }
  };

  const handleChangeRole = async (userId: string, role: string) => {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PATCH',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Role update failed');
      onToast('success', `Role updated to ${role}`);
      fetchUsers();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const handleToggleSuspend = async (user: any) => {
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/status`, {
        method: 'PATCH',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status update failed');
      onToast('success', `${user.name} marked as ${nextStatus}.`);
      setConfirmSuspendUser(null);
      fetchUsers();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const handleResetPassword = async (user: any) => {
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}/reset-password`, {
        method: 'POST',
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      onToast('success', `Temporary password for ${user.name}: ${data.tempPassword}`);
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const handleAdjustCredits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditModalUser) return;
    try {
      const res = await fetch('/api/admin/credits/adjust', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          userId: creditModalUser.id,
          amount: Number(creditAmount),
          reason: creditReason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Adjustment failed');
      onToast('success', `Credits adjusted. New balance: ${data.newBalance}`);
      setCreditModalUser(null);
      setCreditReason('');
      fetchUsers();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const handleBulkSuspend = async () => {
    try {
      const res = await fetch('/api/admin/users/bulk-suspend', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ ids: selectedIds })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk suspend failed');
      onToast('success', `${data.updated} user(s) suspended.`);
      setSelectedIds([]);
      setConfirmBulkSuspend(false);
      fetchUsers();
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const columns: DataColumn<any>[] = [
    {
      key: 'select',
      header: '',
      render: (u) => (
        <input
          type="checkbox"
          aria-label={`Select ${u.name}`}
          checked={selectedIds.includes(u.id)}
          onChange={(e) => {
            e.stopPropagation();
            setSelectedIds((prev) =>
              e.target.checked ? [...prev, u.id] : prev.filter((id) => id !== u.id)
            );
          }}
        />
      )
    },
    {
      key: 'name',
      header: 'User',
      sortable: true,
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.name} src={u.photo || u.avatar} size="sm" />
          <div className="min-w-0">
            <div className="font-semibold text-[#2B1F3D] truncate">{u.name}</div>
            <div className="text-[12px] text-[#5B5570] truncate">{u.email}</div>
          </div>
        </div>
      )
    },
    {
      key: 'role',
      header: 'Role',
      sortable: true,
      render: (u) => (
        <Badge tone={ROLE_BADGE_TONE[u.role] || 'purple'}>
          {String(u.role || 'faculty').replace(/^\w/, (c) => c.toUpperCase())}
        </Badge>
      )
    },
    {
      key: 'department',
      header: 'Dept / Institution',
      render: (u) => (
        <div className="text-[12px]">
          <div className="font-medium text-[#2B1F3D]">{u.designation || u.highestQualification || u.organisationType || '—'}</div>
          <div className="text-[#5B5570] truncate max-w-[200px]">{u.institution || u.location || '—'}</div>
        </div>
      )
    },
    {
      key: 'credits',
      header: 'Credits',
      sortable: true,
      render: (u) => <span className="font-bold text-[#52268A]">{u.credits ?? 0}</span>
    },
    {
      key: 'lastPurchase',
      header: 'Last Purchase',
      render: (u) =>
        u.lastPurchase ? (
          <div className="text-[12px]">
            <div className="font-medium text-[#2B1F3D]">{u.lastPurchase.packName}</div>
            <div className="text-[#5B5570]">{formatIstDateTime(u.lastPurchase.date)}</div>
          </div>
        ) : (
          <span className="text-[12px] text-[#5B5570]">None</span>
        )
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => (
        <Badge tone={STATUS_BADGE_TONE[u.status || 'active'] || 'green'}>
          {String(u.status || 'active').toUpperCase()}
        </Badge>
      )
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'text-right',
      render: (u) => (
        <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            className="!h-8 !px-2"
            aria-label={`View ${u.name}`}
            onClick={() => setViewDrawerUser(u)}
          >
            <Eye className="w-4 h-4" />
          </Button>
          {canAdjustCredits && (
            <Button
              variant="ghost"
              className="!h-8 !px-2"
              aria-label={`Adjust credits for ${u.name}`}
              onClick={() => {
                setCreditModalUser(u);
                setCreditAmount('10');
                setCreditReason('');
              }}
            >
              <Coins className="w-4 h-4 text-[#52268A]" />
            </Button>
          )}
          {canWrite && (
            <>
              <Button
                variant="ghost"
                className="!h-8 !px-2"
                aria-label={`Reset password for ${u.name}`}
                onClick={() => handleResetPassword(u)}
              >
                <KeyRound className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost"
                className="!h-8 !px-2"
                aria-label={u.status === 'suspended' ? `Activate ${u.name}` : `Suspend ${u.name}`}
                onClick={() => setConfirmSuspendUser(u)}
              >
                <Ban className={`w-4 h-4 ${u.status === 'suspended' ? 'text-[#12805C]' : 'text-[#C0262D]'}`} />
              </Button>
            </>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="All Users"
        subtitle="Manage Candidate, Faculty, and Organisation accounts across the platform."
        breadcrumbs={[{ label: 'Admin' }, { label: 'People' }, { label: 'All Users' }]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {selectedIds.length > 0 && canWrite && (
              <Button variant="danger" onClick={() => setConfirmBulkSuspend(true)}>
                Suspend Selected ({selectedIds.length})
              </Button>
            )}
            {canWrite && (
              <Button variant="primary" icon={<UserPlus className="w-4 h-4" />} onClick={() => setAddModalOpen(true)}>
                + Add User
              </Button>
            )}
          </div>
        }
      />

      <Card padding="md">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 flex-wrap" role="group" aria-label="Filter users by role">
            {[
              { id: 'all', label: 'All Roles' },
              { id: 'candidate', label: 'Candidate' },
              { id: 'faculty', label: 'Faculty' },
              { id: 'organisation', label: 'Organisation' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setRoleFilter(tab.id);
                  setPage(1);
                }}
                className={`h-9 px-3.5 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer ${
                  roleFilter === tab.id
                    ? 'bg-[#52268A] text-white'
                    : 'bg-[#F3EDFB] text-[#52268A] hover:bg-[#E4DAF2]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <SearchInput
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, institution..."
            className="w-full sm:w-72"
          />
        </div>

        <DataTable
          columns={columns}
          rows={users}
          rowKey={(u) => u.id}
          loading={loading}
          error={error}
          onRetry={fetchUsers}
          emptyMessage="No users found. Adjust your role filter or search query."
          sortBy={sortBy}
          sortDir={sortDir}
          onSort={(col) => {
            if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
            else {
              setSortBy(col);
              setSortDir('asc');
            }
          }}
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
          onRowClick={(u) => setViewDrawerUser(u)}
        />
      </Card>

      <Drawer
        open={Boolean(viewDrawerUser)}
        onClose={() => setViewDrawerUser(null)}
        title={viewDrawerUser ? viewDrawerUser.name : 'User Details'}
        subtitle={viewDrawerUser?.email}
      >
        {viewDrawerUser && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Avatar name={viewDrawerUser.name} src={viewDrawerUser.photo || viewDrawerUser.avatar} size="lg" />
              <div>
                <Badge tone={ROLE_BADGE_TONE[viewDrawerUser.role] || 'purple'}>
                  {viewDrawerUser.role}
                </Badge>
                <div className="text-[13px] text-[#5B5570] mt-1">
                  Credits: <strong className="text-[#52268A]">{viewDrawerUser.credits ?? 0}</strong>
                </div>
              </div>
            </div>

            {canWrite && (
              <div>
                <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Change Role</label>
                <select
                  value={viewDrawerUser.role || 'faculty'}
                  onChange={(e) => {
                    handleChangeRole(viewDrawerUser.id, e.target.value);
                    setViewDrawerUser({ ...viewDrawerUser, role: e.target.value });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
                >
                  <option value="candidate">Candidate</option>
                  <option value="faculty">Faculty</option>
                  <option value="organisation">Organisation</option>
                </select>
              </div>
            )}

            <div className="bg-[#F7F5FB] rounded-[12px] p-4 space-y-2 text-[13px]">
              <div><span className="text-[#5B5570]">Username:</span> <strong>{viewDrawerUser.username || '—'}</strong></div>
              <div><span className="text-[#5B5570]">Institution:</span> <strong>{viewDrawerUser.institution || '—'}</strong></div>
              <div><span className="text-[#5B5570]">Location:</span> <strong>{viewDrawerUser.location || '—'}</strong></div>
              <div><span className="text-[#5B5570]">Status:</span> <strong>{viewDrawerUser.status || 'active'}</strong></div>
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={addModalOpen} onClose={() => setAddModalOpen(false)} title="Add New User">
        <form onSubmit={handleCreateUser} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Full Name *</label>
              <input
                required
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Email *</label>
              <input
                required
                type="email"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Role</label>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              >
                <option value="candidate">Candidate</option>
                <option value="faculty">Faculty</option>
                <option value="organisation">Organisation</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Institution</label>
              <input
                value={newUser.institution}
                onChange={(e) => setNewUser({ ...newUser, institution: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={savingUser}>Create User</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(creditModalUser)}
        onClose={() => setCreditModalUser(null)}
        title={`Adjust Credits: ${creditModalUser?.name || ''}`}
      >
        <form onSubmit={handleAdjustCredits} className="space-y-3">
          <p className="text-[13px] text-[#5B5570]">
            Current balance: <strong>{creditModalUser?.credits ?? 0}</strong> credits. Use a positive number to add or negative to deduct.
          </p>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Amount *</label>
            <input
              type="number"
              required
              value={creditAmount}
              onChange={(e) => setCreditAmount(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Reason *</label>
            <input
              required
              placeholder="e.g., Support compensation"
              value={creditReason}
              onChange={(e) => setCreditReason(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreditModalUser(null)}>Cancel</Button>
            <Button type="submit" variant="primary">Apply Adjustment</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmSuspendUser)}
        onCancel={() => setConfirmSuspendUser(null)}
        onConfirm={() => confirmSuspendUser && handleToggleSuspend(confirmSuspendUser)}
        title={confirmSuspendUser?.status === 'suspended' ? 'Reactivate User' : 'Suspend User'}
        message={`Are you sure you want to ${confirmSuspendUser?.status === 'suspended' ? 'reactivate' : 'suspend'} ${confirmSuspendUser?.name}?`}
        confirmLabel={confirmSuspendUser?.status === 'suspended' ? 'Reactivate' : 'Suspend'}
        danger={confirmSuspendUser?.status !== 'suspended'}
      />

      <ConfirmDialog
        open={confirmBulkSuspend}
        onCancel={() => setConfirmBulkSuspend(false)}
        onConfirm={handleBulkSuspend}
        title="Suspend Selected Users"
        message={`Suspend ${selectedIds.length} selected account(s)? They will not be able to sign in.`}
        confirmLabel="Suspend All"
        danger
      />
    </div>
  );
};

// ============================================================================
// 2. PAYMENT HISTORY VIEW
// ============================================================================
export const PaymentHistoryView: React.FC<CommonViewProps> = ({
  adminRole,
  adminHeaders,
  onToast,
  refreshSignal = 0
}) => {
  const canRefund = hasAdminPermission(adminRole, 'refunds');
  const [payments, setPayments] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [packFilter, setPackFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [activePayment, setActivePayment] = useState<any | null>(null);
  const [refundModalOpen, setRefundModalOpen] = useState(false);
  const [refundReason, setRefundReason] = useState('');
  const [deductCredits, setDeductCredits] = useState(true);
  const [refunding, setRefunding] = useState(false);

  const fetchPayments = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      const list = getStaticPayments();
      setPayments(list);
      setSummary({
        totalRevenueInr: 398,
        paymentsTodayInr: 398,
        successCount: list.length,
        failedCount: 0,
        averageOrderInr: 199,
        creditsSold: 130
      });
      setTotalCount(list.length);
      setTotalPages(1);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        status: statusFilter,
        pack: packFilter,
        role: roleFilter,
        search,
        page: String(page),
        limit: '20'
      });
      const res = await fetch(`/api/admin/payments?${qs.toString()}`, {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load payments');
      setPayments(data.payments || []);
      setSummary(data.summary || {});
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, packFilter, roleFilter, search, page, adminHeaders]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments, refreshSignal]);

  const handleExportCsv = () => {
    const header = ['Receipt', 'Date (IST)', 'User', 'Email', 'Role', 'Pack', 'Credits', 'Total (INR)', 'Method', 'Status', 'Razorpay Payment ID'];
    const rows = payments.map((p) => [
      p.receipt_number,
      formatIstDateTime(p.paid_at || p.created_at),
      p.user_name,
      p.user_email,
      p.user_role,
      p.pack_name,
      p.credits,
      (p.total / 100).toFixed(2),
      p.method,
      p.status,
      p.razorpay_payment_id || ''
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleIssueRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePayment) return;
    setRefunding(true);
    try {
      const res = await fetch(`/api/admin/payments/${encodeURIComponent(activePayment.id)}/refund`, {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reason: refundReason, deductCredits })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Refund failed');
      onToast('success', `Refund issued for ${activePayment.receipt_number}.`);
      setRefundModalOpen(false);
      setRefundReason('');
      setActivePayment(data.payment);
      fetchPayments();
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setRefunding(false);
    }
  };

  const handleResendReceipt = async (payment: any) => {
    try {
      const res = await fetch(`/api/admin/payments/${encodeURIComponent(payment.id)}/resend-receipt`, {
        method: 'POST',
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resend receipt');
      onToast('success', data.message || `Receipt queued for ${payment.user_email}`);
    } catch (err: any) {
      onToast('error', err.message);
    }
  };

  const columns: DataColumn<any>[] = [
    {
      key: 'receipt_number',
      header: 'Receipt / Date',
      render: (p) => (
        <div>
          <div className="font-semibold text-[#52268A]">{p.receipt_number}</div>
          <div className="text-[11px] text-[#5B5570]">{formatIstDateTime(p.paid_at || p.created_at)}</div>
        </div>
      )
    },
    {
      key: 'user_name',
      header: 'User',
      render: (p) => (
        <div>
          <div className="font-semibold text-[#2B1F3D]">{p.user_name}</div>
          <div className="text-[11px] text-[#5B5570]">{p.user_email}</div>
        </div>
      )
    },
    {
      key: 'pack_name',
      header: 'Pack',
      render: (p) => (
        <div>
          <div className="font-medium text-[#2B1F3D]">{p.pack_name}</div>
          <div className="text-[11px] text-[#5B5570]">{p.credits} credits</div>
        </div>
      )
    },
    {
      key: 'total',
      header: 'Amount',
      render: (p) => <span className="font-bold text-[#2B1F3D]">{formatInrFromPaise(p.total)}</span>
    },
    {
      key: 'method',
      header: 'Method',
      render: (p) => <span className="uppercase text-[12px] font-semibold text-[#5B5570]">{p.method}</span>
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <Badge tone={STATUS_BADGE_TONE[p.status] || 'neutral'}>
          {String(p.status).toUpperCase()}
        </Badge>
      )
    }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payment History"
        subtitle="Track Razorpay orders, GST breakdowns, receipts, and refunds."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Money' }, { label: 'Payment History' }]}
        actions={
          <Button variant="outline" icon={<Download className="w-4 h-4" />} onClick={handleExportCsv}>
            Export CSV
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={`₹${Number(summary.totalRevenueInr || 0).toLocaleString('en-IN')}`}
          subtext={`${summary.successCount || 0} successful orders`}
          icon={<IndianRupee className="w-5 h-5" />}
        />
        <StatCard
          label="Payments Today"
          value={`₹${Number(summary.paymentsTodayInr || 0).toLocaleString('en-IN')}`}
          subtext="Asia/Kolkata today"
          icon={<TrendingUp className="w-5 h-5" />}
        />
        <StatCard
          label="Failed Payments"
          value={summary.failedCount || 0}
          subtext="Requires follow-up"
          icon={<AlertTriangle className="w-5 h-5" />}
        />
        <StatCard
          label="Average Order"
          value={`₹${Number(summary.averageOrderInr || 0).toLocaleString('en-IN')}`}
          subtext={`${summary.creditsSold || 0} credits sold`}
          icon={<Coins className="w-5 h-5" />}
        />
      </div>

      <Card padding="md">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
          <select
            aria-label="Filter by pack"
            value={packFilter}
            onChange={(e) => {
              setPackFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
          >
            <option value="all">All Packs</option>
            <option value="starter">Starter Pack</option>
            <option value="popular">Popular Pack</option>
            <option value="pro">Pro Pack</option>
          </select>
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
          >
            <option value="all">All Roles</option>
            <option value="candidate">Candidate</option>
            <option value="faculty">Faculty</option>
            <option value="organisation">Organisation</option>
          </select>
          <SearchInput
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search receipt, user, payment ID..."
            className="flex-1 min-w-[220px]"
          />
        </div>

        <DataTable
          columns={columns}
          rows={payments}
          rowKey={(p) => p.id}
          loading={loading}
          error={error}
          onRetry={fetchPayments}
          emptyMessage="No transactions match the selected filters."
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
          onRowClick={(p) => setActivePayment(p)}
        />
      </Card>

      <Drawer
        open={Boolean(activePayment)}
        onClose={() => setActivePayment(null)}
        title={activePayment ? `Payment ${activePayment.receipt_number}` : 'Payment Details'}
        subtitle={activePayment?.user_email}
      >
        {activePayment && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge tone={STATUS_BADGE_TONE[activePayment.status] || 'neutral'}>
                {String(activePayment.status).toUpperCase()}
              </Badge>
              <span className="text-[18px] font-bold text-[#52268A]">
                {formatInrFromPaise(activePayment.total)}
              </span>
            </div>

            <div className="bg-[#F7F5FB] rounded-[12px] p-4 space-y-2 text-[13px]">
              <div className="flex justify-between"><span className="text-[#5B5570]">User</span><strong>{activePayment.user_name} ({activePayment.user_role})</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">Pack</span><strong>{activePayment.pack_name} ({activePayment.credits} credits)</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">Taxable Value</span><strong>{formatInrFromPaise(activePayment.amount)}</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">GST (18%)</span><strong>{formatInrFromPaise(activePayment.gst_amount)}</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">Method</span><strong className="uppercase">{activePayment.method}</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">Razorpay Order ID</span><strong className="font-mono text-[12px]">{activePayment.razorpay_order_id || '—'}</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">Razorpay Payment ID</span><strong className="font-mono text-[12px]">{activePayment.razorpay_payment_id || '—'}</strong></div>
              <div className="flex justify-between"><span className="text-[#5B5570]">Timestamp (IST)</span><strong>{formatIstDateTime(activePayment.paid_at || activePayment.created_at)}</strong></div>
              {activePayment.refunded_at && (
                <div className="pt-2 border-t border-[#E4DAF2] text-[#C0262D]">
                  Refunded on {formatIstDateTime(activePayment.refunded_at)}: {activePayment.refund_reason}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {activePayment.status === 'success' && (
                <>
                  <Button
                    variant="primary"
                    icon={<Download className="w-4 h-4" />}
                    onClick={() => openPaymentReceiptPdf(activePayment)}
                  >
                    Download Receipt
                  </Button>
                  <Button
                    variant="outline"
                    icon={<Mail className="w-4 h-4" />}
                    onClick={() => handleResendReceipt(activePayment)}
                  >
                    Resend Receipt
                  </Button>
                  {canRefund && (
                    <Button
                      variant="danger"
                      icon={<RotateCcw className="w-4 h-4" />}
                      onClick={() => setRefundModalOpen(true)}
                    >
                      Issue Refund
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </Drawer>

      <Modal open={refundModalOpen} onClose={() => setRefundModalOpen(false)} title="Issue Payment Refund">
        <form onSubmit={handleIssueRefund} className="space-y-3">
          <p className="text-[13px] text-[#5B5570]">
            Refunding <strong>{activePayment?.receipt_number}</strong> ({formatInrFromPaise(activePayment?.total || 0)}).
          </p>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Refund Reason *</label>
            <input
              required
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="e.g., Duplicate payment"
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <label className="flex items-center gap-2 text-[13px] text-[#2B1F3D] cursor-pointer">
            <input
              type="checkbox"
              checked={deductCredits}
              onChange={(e) => setDeductCredits(e.target.checked)}
            />
            Deduct {activePayment?.credits} credits from user balance
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setRefundModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" loading={refunding}>Confirm Refund</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

// ============================================================================
// 3. CREDIT USAGE & LEDGER VIEW
// ============================================================================
export const CreditUsageView: React.FC<CommonViewProps> = ({
  adminRole,
  adminHeaders,
  onToast,
  refreshSignal = 0
}) => {
  const canAdjust = hasAdminPermission(adminRole, 'credits_adjust');
  const [entries, setEntries] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');

  const [adjustOpen, setAdjustOpen] = useState(false);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [targetUserId, setTargetUserId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState('10');
  const [adjustReason, setAdjustReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchLedger = useCallback(async () => {
    if (isStaticAdminToken(adminHeaders()['x-admin-token'])) {
      const list = getStaticCreditLedger();
      setEntries(list);
      setSummary({ sold: 230, spent: 21, refunded: 0, outstanding: 310, topSpendingRole: 'candidate' });
      setTotalCount(list.length);
      setTotalPages(1);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        type: typeFilter,
        role: roleFilter,
        search,
        page: String(page),
        limit: '25'
      });
      const res = await fetch(`/api/admin/credit-ledger?${qs.toString()}`, {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load credit ledger');
      setEntries(data.entries || []);
      setSummary(data.summary || {});
      setTotalCount(data.totalCount || 0);
      setTotalPages(data.totalPages || 1);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, roleFilter, search, page, adminHeaders]);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger, refreshSignal]);

  const openAdjustModal = async () => {
    setAdjustOpen(true);
    try {
      const res = await fetch('/api/admin/users?limit=100', {
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      const list = data.users || [];
      setUsersList(list);
      if (list[0] && !targetUserId) setTargetUserId(list[0].id);
    } catch {
      // ignore
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/credits/adjust', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          userId: targetUserId,
          amount: Number(adjustAmount),
          reason: adjustReason
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Adjustment failed');
      onToast('success', `Ledger updated. New user balance: ${data.newBalance}`);
      setAdjustOpen(false);
      setAdjustReason('');
      fetchLedger();
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const columns: DataColumn<any>[] = [
    {
      key: 'created_at',
      header: 'Timestamp (IST)',
      render: (l) => <span className="text-[12px] text-[#5B5570]">{formatIstDateTime(l.created_at)}</span>
    },
    {
      key: 'user_name',
      header: 'User',
      render: (l) => (
        <div>
          <div className="font-semibold text-[#2B1F3D]">{l.user_name}</div>
          <div className="text-[11px] text-[#5B5570] capitalize">{l.user_role}</div>
        </div>
      )
    },
    {
      key: 'type',
      header: 'Type',
      render: (l) => <Badge tone={l.amount >= 0 ? 'green' : 'amber'}>{l.type}</Badge>
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (l) => (
        <span className={`font-bold ${l.amount >= 0 ? 'text-[#12805C]' : 'text-[#C0262D]'}`}>
          {l.amount >= 0 ? `+${l.amount}` : l.amount}
        </span>
      )
    },
    {
      key: 'balance_after',
      header: 'Balance After',
      render: (l) => <span className="font-semibold text-[#2B1F3D]">{l.balance_after}</span>
    },
    {
      key: 'description',
      header: 'Reason / Description',
      render: (l) => <span className="text-[13px] text-[#2B1F3D]">{l.description}</span>
    }
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Credit Usage & Ledger"
        subtitle="Append-only credit ledger across purchases, profile views, connections, and admin adjustments."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Money' }, { label: 'Credit Usage' }]}
        actions={
          canAdjust ? (
            <Button variant="primary" icon={<Coins className="w-4 h-4" />} onClick={openAdjustModal}>
              Adjust Credits
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Credits Sold" value={summary.sold || 0} icon={<TrendingUp className="w-5 h-5" />} />
        <StatCard label="Credits Spent" value={summary.spent || 0} icon={<Coins className="w-5 h-5" />} />
        <StatCard label="Credits Refunded" value={summary.refunded || 0} icon={<RotateCcw className="w-5 h-5" />} />
        <StatCard
          label="Outstanding Balance"
          value={summary.outstanding || 0}
          subtext={`Top spender: ${summary.topSpendingRole || 'faculty'}`}
          icon={<CheckCircle2 className="w-5 h-5" />}
        />
      </div>

      <Card padding="md">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <select
            aria-label="Filter by ledger type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
          >
            <option value="all">All Types</option>
            <option value="purchase">Purchase</option>
            <option value="profile_view">Profile View</option>
            <option value="connection">Connection</option>
            <option value="admin_adjust">Admin Adjust</option>
            <option value="refund">Refund</option>
          </select>
          <select
            aria-label="Filter by user role"
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
          >
            <option value="all">All Roles</option>
            <option value="candidate">Candidate</option>
            <option value="faculty">Faculty</option>
            <option value="organisation">Organisation</option>
          </select>
          <SearchInput
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search user or reason..."
            className="flex-1 min-w-[220px]"
          />
        </div>

        <DataTable
          columns={columns}
          rows={entries}
          rowKey={(l) => l.id}
          loading={loading}
          error={error}
          onRetry={fetchLedger}
          emptyMessage="No credit movements match the selected filters."
          page={page}
          totalPages={totalPages}
          totalCount={totalCount}
          onPageChange={setPage}
        />
      </Card>

      <Modal open={adjustOpen} onClose={() => setAdjustOpen(false)} title="Adjust User Credits">
        <form onSubmit={handleAdjust} className="space-y-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Select User *</label>
            <select
              required
              value={targetUserId}
              onChange={(e) => setTargetUserId(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            >
              {usersList.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role}) — {u.credits ?? 0} credits
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Credit Delta (+/-) *</label>
            <input
              type="number"
              required
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Reason *</label>
            <input
              required
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g., Bonus grant or correction"
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAdjustOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" loading={submitting}>Save Adjustment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
