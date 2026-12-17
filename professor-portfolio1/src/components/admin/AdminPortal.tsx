import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, RotateCcw, Save, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DateRangeValue,
  Modal,
  PageHeader,
  Toast
} from '../../design-system';
import { AdminRole } from '../../config/adminPermissions';
import {
  getStaticAdminDashboard,
  getStaticAuditLogs,
  isStaticAdminToken
} from '../../utils/adminStaticDemo';
import { AdminSectionId, AdminShell } from './AdminShell';
import { DashboardView, StreamStatus } from './DashboardView';
import { AuditLogsView } from './AuditLogsView';
import {
  FooterContactView,
  NavButtonsView,
  PagesContentView,
  PoliciesFaqsView
} from './ContentViews';
import {
  AllUsersView,
  CreditUsageView,
  PaymentHistoryView
} from './UsersAndMoneyViews';
import {
  AdminAccountsView,
  AnnouncementsView,
  ApprovalsView,
  ReportsView,
  SecurityLogView,
  SettingsView
} from './SystemAndModerationViews';

export interface AdminSessionUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  totpEnabled?: boolean;
}

interface AdminPortalProps {
  adminToken: string;
  adminUser: AdminSessionUser;
  onOpenPublicSite: () => void;
  onSignOut: () => void;
}

// ============================================================================
// HOME HERO IMAGE VIEW (Inside Shell)
// ============================================================================
const HomeHeroView: React.FC<{
  adminHeaders: () => Record<string, string>;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}> = ({ adminHeaders, onToast }) => {
  const [savedUrl, setSavedUrl] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [unsavedDraft, setUnsavedDraft] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const loadCurrentHero = useCallback(async () => {
    try {
      const res = await fetch('/api/site/hero');
      const data = await res.json();
      const url = data.heroImage || '/assets/hero-campus.jpg';
      setSavedUrl(url);
      setUrlInput(url);
      setPreviewUrl(url);
      setUnsavedDraft(false);
      setSelectedFile(null);
      setImgError(false);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadCurrentHero();
  }, [loadCurrentHero]);

  useEffect(() => {
    if (selectedFile) return;
    if (!urlInput || urlInput === savedUrl) {
      setPreviewUrl(savedUrl);
      setImgError(false);
      return;
    }
    const timer = setTimeout(() => {
      setPreviewUrl(urlInput);
      setUnsavedDraft(true);
      setImgError(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [urlInput, savedUrl, selectedFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setUnsavedDraft(true);
    setImgError(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let res: Response;
      if (selectedFile) {
        const fd = new FormData();
        fd.append('image', selectedFile);
        res = await fetch('/api/admin/hero', {
          method: 'PUT',
          headers: adminHeaders(),
          credentials: 'include',
          body: fd
        });
      } else {
        res = await fetch('/api/admin/hero', {
          method: 'PUT',
          headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ heroImage: urlInput.trim() })
        });
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update hero image');
      const nextUrl = data.heroImage || urlInput;
      setSavedUrl(nextUrl);
      setUrlInput(nextUrl);
      setPreviewUrl(nextUrl);
      setSelectedFile(null);
      setUnsavedDraft(false);
      onToast('success', 'Hero image updated. The Home page now shows the new image.');
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/hero', {
        method: 'PUT',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ reset: true })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reset failed');
      setSavedUrl(data.heroImage);
      setUrlInput(data.heroImage);
      setPreviewUrl(data.heroImage);
      setSelectedFile(null);
      setUnsavedDraft(false);
      setResetOpen(false);
      onToast('success', 'Original hero image restored.');
    } catch (err: any) {
      onToast('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Home Hero Image"
        subtitle="Manage the hero banner image displayed on the public Home page."
        breadcrumbs={[{ label: 'Admin' }, { label: 'Content' }, { label: 'Home Hero Image' }]}
        actions={
          <Button variant="outline" icon={<RotateCcw className="w-4 h-4" />} onClick={() => setResetOpen(true)}>
            Reset to Default
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card padding="lg" className="space-y-4">
          <h3 className="text-[15px] font-bold text-[#2B1F3D]">Upload or Paste Image URL</h3>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1.5">
              Upload PNG, JPG or WEBP (Max 5 MB)
            </label>
            <label className="flex items-center justify-center gap-2 h-11 px-4 rounded-[12px] border border-dashed border-[#52268A] bg-[#F3EDFB] text-[#52268A] text-[13px] font-semibold cursor-pointer hover:bg-[#E7DBF8]">
              <Upload className="w-4 h-4" />
              {selectedFile ? selectedFile.name : 'Choose Image File'}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleFileChange} />
            </label>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1.5">Paste Image URL</label>
            <input
              value={urlInput}
              onChange={(e) => {
                setSelectedFile(null);
                setUrlInput(e.target.value);
              }}
              placeholder="https://... or /assets/..."
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[13px]"
            />
            {imgError && <p className="text-[12px] text-[#C0262D] mt-1">This image could not be loaded.</p>}
          </div>

          <Button
            variant="primary"
            loading={saving}
            disabled={(!unsavedDraft && !selectedFile) || imgError}
            icon={<Save className="w-4 h-4" />}
            onClick={handleSave}
          >
            Save Image
          </Button>
        </Card>

        <Card padding="lg" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#2B1F3D]">Live Home Screen Preview</h3>
            {unsavedDraft && <Badge tone="amber">Unsaved preview</Badge>}
          </div>
          <div className="rounded-[12px] overflow-hidden border border-[#E4DAF2] bg-[#F7F5FB] aspect-video flex items-center justify-center">
            {previewUrl && !imgError ? (
              <img
                src={previewUrl}
                alt="Home hero preview"
                className="w-full h-full object-cover"
                onError={() => setImgError(true)}
              />
            ) : (
              <span className="text-[13px] text-[#5B5570]">No preview available</span>
            )}
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onCancel={() => setResetOpen(false)}
        onConfirm={handleReset}
        title="Restore Original Hero Image"
        message="Restore the original hero image on the Home page?"
        confirmLabel="Restore Default"
        loading={saving}
      />
    </div>
  );
};

// ============================================================================
// MAIN ADMIN PORTAL ORCHESTRATOR
// ============================================================================
export const AdminPortal: React.FC<AdminPortalProps> = ({
  adminToken,
  adminUser,
  onOpenPublicSite,
  onSignOut
}) => {
  const [activeSection, setActiveSection] = useState<AdminSectionId>('dashboard');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ preset: '30d' });
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditStats, setAuditStats] = useState<any>({});
  const [storageHealth, setStorageHealth] = useState<any>(null);
  const [pages, setPages] = useState<any[]>([]);

  const [streamStatus, setStreamStatus] = useState<StreamStatus>('reconnecting');
  const [streamPaused, setStreamPaused] = useState(false);
  const [pendingUpdates, setPendingUpdates] = useState(0);
  const [highlightedLogIds, setHighlightedLogIds] = useState<Record<string, boolean>>({});
  const [highlightedKpis, setHighlightedKpis] = useState<Record<string, boolean>>({});
  const [refreshSignal, setRefreshSignal] = useState(0);

  const [toast, setToast] = useState<{ message: string | null; tone: 'success' | 'error' | 'warning' | 'info' }>({
    message: null,
    tone: 'info'
  });
  const [twoFaOpen, setTwoFaOpen] = useState(false);
  const [twoFaSecret, setTwoFaSecret] = useState('');
  const [twoFaUri, setTwoFaUri] = useState('');
  const [twoFaCode, setTwoFaCode] = useState('');
  const [twoFaEnabled, setTwoFaEnabled] = useState(Boolean(adminUser.totpEnabled));

  const lastEventIdRef = useRef<string>('');
  const pausedRef = useRef(false);
  pausedRef.current = streamPaused;

  const pushToast = useCallback((type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    setToast({ message, tone: type });
    setTimeout(() => {
      setToast((prev) => (prev.message === message ? { message: null, tone: 'info' } : prev));
    }, 4500);
  }, []);

  const pushContentToast = useCallback((msg: string, tone: 'success' | 'error' | 'info' = 'info') => {
    pushToast(tone, msg);
  }, [pushToast]);

  const adminHeaders = useCallback(
    (): Record<string, string> => (adminToken ? { 'x-admin-token': adminToken } : {}),
    [adminToken]
  );

  // 30-minute inactivity timeout
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        pushToast('warning', 'Session locked after 30 minutes of inactivity.');
        onSignOut();
      }, 30 * 60 * 1000);
    };
    const events = ['mousemove', 'keydown', 'click', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [onSignOut, pushToast]);

  const fetchDashboard = useCallback(async () => {
    if (isStaticAdminToken(adminToken)) {
      setDashboardData(getStaticAdminDashboard());
      setDashboardLoading(false);
      return;
    }
    setDashboardLoading(true);
    try {
      const qs = new URLSearchParams({ range: dateRange.preset });
      if (dateRange.preset === 'custom' && dateRange.startDate && dateRange.endDate) {
        qs.set('from', dateRange.startDate);
        qs.set('to', dateRange.endDate);
      }
      const res = await fetch(`/api/admin/dashboard?${qs.toString()}`, {
        headers: adminHeaders(),
        credentials: 'include'
      });
      if (res.ok) {
        setDashboardData(await res.json());
      }
    } finally {
      setDashboardLoading(false);
    }
  }, [dateRange, adminHeaders]);

  const fetchAuditAndHealth = useCallback(async () => {
    if (isStaticAdminToken(adminToken)) {
      const staticLogs = getStaticAuditLogs();
      setAuditLogs(staticLogs);
      setAuditStats({ total: staticLogs.length, loginsToday: 1, logoutsToday: 0, adminActions: 1 });
      setStorageHealth({ ok: true, mode: 'Static Firebase Preview' });
      return;
    }
    try {
      const [logsRes, healthRes, pagesRes] = await Promise.all([
        fetch('/api/admin/audit-logs?limit=200', { headers: adminHeaders(), credentials: 'include' }),
        fetch('/api/admin/storage-health', { headers: adminHeaders(), credentials: 'include' }),
        fetch('/api/pages')
      ]);
      if (logsRes.ok) {
        const d = await logsRes.json();
        setAuditLogs(d.logs || []);
        setAuditStats(d.stats || {});
        if (d.logs?.[0]?.id) lastEventIdRef.current = d.logs[0].id;
      }
      if (healthRes.ok) {
        setStorageHealth(await healthRes.json());
      }
      if (pagesRes.ok) {
        const pd = await pagesRes.json();
        setPages(pd.pages || []);
      }
    } catch {
      // ignore
    }
  }, [adminHeaders]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useEffect(() => {
    fetchAuditAndHealth();
  }, [fetchAuditAndHealth]);

  // Unified SSE stream with 15s heartbeat, exponential backoff, 5s polling fallback & visibilitychange pause
  useEffect(() => {
    if (isStaticAdminToken(adminToken)) {
      setStreamStatus('live');
      return;
    }
    let es: EventSource | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let retryAttempt = 0;
    let closed = false;

    const startPollingFallback = () => {
      if (pollTimer) return;
      pollTimer = setInterval(() => {
        if (document.hidden || pausedRef.current) return;
        fetchDashboard();
        fetchAuditAndHealth();
      }, 5000);
    };

    const stopPollingFallback = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const connect = () => {
      if (closed || document.hidden) return;
      const qs = new URLSearchParams();
      if (adminToken) qs.set('token', adminToken);
      if (lastEventIdRef.current) qs.set('lastEventId', lastEventIdRef.current);
      const url = `/api/admin/events?${qs.toString()}`;

      setStreamStatus('reconnecting');
      es = new EventSource(url, { withCredentials: true });

      es.addEventListener('connected', () => {
        retryAttempt = 0;
        setStreamStatus('live');
        stopPollingFallback();
      });

      es.addEventListener('ping', () => {
        setStreamStatus('live');
      });

      es.addEventListener('audit_log', (ev: MessageEvent) => {
        try {
          const payload = JSON.parse(ev.data);
          const entry = payload.entry;
          if (entry?.id) lastEventIdRef.current = entry.id;
          if (pausedRef.current) {
            setPendingUpdates((c) => c + 1);
            return;
          }
          if (entry) {
            setAuditLogs((prev) => [entry, ...prev.filter((l) => l.id !== entry.id)].slice(0, 200));
            setHighlightedLogIds((prev) => ({ ...prev, [entry.id]: true }));
            setTimeout(() => {
              setHighlightedLogIds((prev) => {
                const next = { ...prev };
                delete next[entry.id];
                return next;
              });
            }, 2200);
          }
          if (payload.stats) setAuditStats(payload.stats);
          setHighlightedKpis({ totalUsers: true, newSignups: true, connectionsFormed: true });
          setTimeout(() => setHighlightedKpis({}), 1800);
          fetchDashboard();
          setRefreshSignal((s) => s + 1);
        } catch {
          // ignore
        }
      });

      const handleDomainUpdate = () => {
        if (pausedRef.current) {
          setPendingUpdates((c) => c + 1);
          return;
        }
        setHighlightedKpis({ revenue: true, creditsSold: true, creditsSpent: true, pendingApprovals: true });
        setTimeout(() => setHighlightedKpis({}), 1800);
        fetchDashboard();
        setRefreshSignal((s) => s + 1);
      };

      es.addEventListener('payment', handleDomainUpdate);
      es.addEventListener('approval', handleDomainUpdate);
      es.addEventListener('report', handleDomainUpdate);
      es.addEventListener('user', handleDomainUpdate);

      es.onerror = () => {
        if (es) {
          es.close();
          es = null;
        }
        if (closed) return;
        retryAttempt += 1;
        setStreamStatus(retryAttempt >= 3 ? 'offline' : 'reconnecting');
        startPollingFallback();
        const delay = Math.min(30000, 1000 * Math.pow(2, Math.min(retryAttempt, 4)));
        reconnectTimer = setTimeout(connect, delay);
      };
    };

    const handleVisibility = () => {
      if (document.hidden) {
        if (es) {
          es.close();
          es = null;
        }
        stopPollingFallback();
      } else {
        connect();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    connect();

    return () => {
      closed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (es) es.close();
      stopPollingFallback();
      if (reconnectTimer) clearTimeout(reconnectTimer);
    };
  }, [adminToken, fetchDashboard, fetchAuditAndHealth]);

  const handleTogglePause = () => {
    setStreamPaused((prev) => {
      const next = !prev;
      if (!next && pendingUpdates > 0) {
        setPendingUpdates(0);
        fetchDashboard();
        fetchAuditAndHealth();
        setRefreshSignal((s) => s + 1);
      }
      return next;
    });
  };

  const handleSetup2FA = async () => {
    try {
      const res = await fetch('/api/admin/auth/2fa/setup', {
        method: 'POST',
        headers: adminHeaders(),
        credentials: 'include'
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '2FA setup failed');
      setTwoFaSecret(data.secret);
      setTwoFaUri(data.otpauthUri);
      setTwoFaCode('');
      setTwoFaOpen(true);
    } catch (err: any) {
      pushToast('error', err.message);
    }
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/admin/auth/2fa/enable', {
        method: 'POST',
        headers: { ...adminHeaders(), 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code: twoFaCode })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      setTwoFaEnabled(true);
      setTwoFaOpen(false);
      pushToast('success', 'Two-factor authentication enabled for your admin account.');
    } catch (err: any) {
      pushToast('error', err.message);
    }
  };

  const handleSignOutAll = async () => {
    try {
      await fetch('/api/admin/auth/logout-all', {
        method: 'POST',
        headers: adminHeaders(),
        credentials: 'include'
      });
      pushToast('info', 'Signed out of all admin devices.');
      onSignOut();
    } catch {
      onSignOut();
    }
  };

  const handleDownloadBackup = () => {
    window.open(`/api/admin/backup?token=${encodeURIComponent(adminToken)}`, '_blank');
  };

  const handleExportAuditCsv = () => {
    const header = ['Timestamp (IST)', 'Event', 'Actor', 'Role', 'Details'];
    const rows = auditLogs.map((l) => [l.createdAt || l.timestamp, l.eventType || l.action, l.actorName, l.actorRole, l.details]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = dashboardData?.kpis || {};
  const attention = dashboardData?.needsAttention || {};
  const counts = {
    totalUsers: typeof kpis.totalUsers === 'number' ? kpis.totalUsers : (kpis.totalUsers?.value || 0),
    pendingApprovals: attention.pendingOrganisations ?? attention.pendingApprovals ?? 0,
    openReports: attention.openReports || 0,
    failedPayments24h: attention.failedPayments24h || 0,
    bellCount:
      (attention.pendingOrganisations ?? attention.pendingApprovals ?? 0) +
      (attention.failedPayments24h || 0) +
      (attention.openReports || 0)
  };

  return (
    <>
      <AdminShell
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        adminName={adminUser.name}
        adminEmail={adminUser.email}
        adminRole={adminUser.role}
        counts={counts}
        onOpenPublicSite={onOpenPublicSite}
        onSignOut={onSignOut}
        onSignOutAll={handleSignOutAll}
        onSetup2FA={!twoFaEnabled ? handleSetup2FA : undefined}
      >
        {activeSection === 'dashboard' && (
          <DashboardView
            data={dashboardData}
            loading={dashboardLoading}
            dateRange={dateRange}
            onDateRangeChange={setDateRange}
            streamStatus={streamStatus}
            paused={streamPaused}
            pendingUpdates={pendingUpdates}
            onTogglePause={handleTogglePause}
            onRefresh={() => {
              fetchDashboard();
              fetchAuditAndHealth();
            }}
            highlightedKpis={highlightedKpis}
            onNavigateSection={setActiveSection}
          />
        )}

        {activeSection === 'roles' && (
          <AllUsersView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
            refreshSignal={refreshSignal}
          />
        )}

        {activeSection === 'approvals' && (
          <ApprovalsView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
            refreshSignal={refreshSignal}
          />
        )}

        {activeSection === 'payments' && (
          <PaymentHistoryView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
            refreshSignal={refreshSignal}
          />
        )}

        {activeSection === 'credits' && (
          <CreditUsageView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
            refreshSignal={refreshSignal}
          />
        )}

        {activeSection === 'hero' && (
          <HomeHeroView adminHeaders={adminHeaders} onToast={pushToast} />
        )}

        {activeSection === 'pages' && (
          <PagesContentView
            pages={pages}
            onRefresh={fetchAuditAndHealth}
            onToast={pushContentToast}
          />
        )}

        {activeSection === 'buttons' && (
          <NavButtonsView
            pages={pages}
            onGoToCreatePage={() => setActiveSection('pages')}
            onToast={pushContentToast}
          />
        )}

        {activeSection === 'footer-contact' && (
          <FooterContactView onToast={pushContentToast} />
        )}

        {activeSection === 'policies-faqs' && (
          <PoliciesFaqsView onToast={pushContentToast} />
        )}

        {activeSection === 'reports' && (
          <ReportsView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
            refreshSignal={refreshSignal}
          />
        )}

        {activeSection === 'announcements' && (
          <AnnouncementsView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
          />
        )}

        {activeSection === 'audit' && (
          <AuditLogsView
            logs={auditLogs}
            stats={auditStats}
            storageHealth={storageHealth}
            streamStatus={streamStatus}
            highlightedIds={highlightedLogIds}
            onDownloadBackup={handleDownloadBackup}
            onExportCsv={handleExportAuditCsv}
          />
        )}

        {activeSection === 'admin-accounts' && (
          <AdminAccountsView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
          />
        )}

        {activeSection === 'security' && (
          <SecurityLogView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
            refreshSignal={refreshSignal}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            adminRole={adminUser.role}
            adminHeaders={adminHeaders}
            onToast={pushToast}
          />
        )}
      </AdminShell>

      <Modal open={twoFaOpen} onClose={() => setTwoFaOpen(false)} title="Enable Two-Factor Authentication (2FA)">
        <form onSubmit={handleEnable2FA} className="space-y-4">
          <div className="p-3 rounded-[12px] bg-[#F7F5FB] border border-[#E4DAF2] text-[13px] space-y-2">
            <div className="flex items-center gap-2 font-semibold text-[#52268A]">
              <ShieldCheck className="w-4 h-4" />
              Authenticator Secret Key
            </div>
            <p className="font-mono text-[13px] bg-white p-2 rounded border border-[#E4DAF2] select-all">
              {twoFaSecret}
            </p>
            <p className="text-[12px] text-[#5B5570] break-all">
              URI: {twoFaUri}
            </p>
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">
              Enter 6-digit code from your Authenticator App
            </label>
            <input
              required
              maxLength={6}
              value={twoFaCode}
              onChange={(e) => setTwoFaCode(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-[14px] tracking-widest font-mono"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTwoFaOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Verify & Enable 2FA</Button>
          </div>
        </form>
      </Modal>

      <Toast
        message={toast.message}
        tone={toast.tone}
        onDismiss={() => setToast({ message: null, tone: 'info' })}
      />
    </>
  );
};
