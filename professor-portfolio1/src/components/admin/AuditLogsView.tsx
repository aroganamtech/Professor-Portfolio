import React, { useState } from 'react';
import { Download, Database, LogIn, LogOut, Link2, Coins, Shield } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  PageHeader,
  SearchInput,
  StatCard,
  Tabs
} from '../../design-system';
import { StreamStatus, StreamStatusPill } from './DashboardView';

interface AuditLogsViewProps {
  logs: any[];
  stats: any;
  storageHealth: any;
  streamStatus: StreamStatus;
  highlightedIds: Record<string, boolean>;
  onDownloadBackup: () => void;
  onExportCsv: (filtered: any[]) => void;
}

export const AuditLogsView: React.FC<AuditLogsViewProps> = ({
  logs,
  stats,
  storageHealth,
  streamStatus,
  highlightedIds,
  onDownloadBackup,
  onExportCsv
}) => {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  const filtered = logs.filter((l) => {
    if (category !== 'all' && l.category !== category) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return `${l.userName || ''} ${l.userRole || ''} ${l.plan || ''} ${l.details || ''}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  const tabs = [
    { id: 'all', label: 'All Activity', count: logs.length },
    { id: 'auth', label: 'Logins & Logouts' },
    { id: 'connection', label: 'Connections' },
    { id: 'credit', label: 'Credit Spending' },
    { id: 'profile', label: 'Profile Changes' }
  ];

  const cols = storageHealth?.collections || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit & System Logs"
        subtitle="Real-time platform activity stream and storage health"
        breadcrumbs={[{ label: 'Admin' }, { label: 'System' }, { label: 'Audit & System Logs' }]}
        badge={<StreamStatusPill status={streamStatus} />}
      />

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Logins today" value={stats.loginsToday ?? 0} icon={<LogIn className="w-4 h-4" />} />
        <StatCard label="Logouts today" value={stats.logoutsToday ?? 0} icon={<LogOut className="w-4 h-4" />} />
        <StatCard label="Connections formed" value={stats.totalConnections ?? 0} icon={<Link2 className="w-4 h-4" />} />
        <StatCard label="Credits spent" value={stats.totalCreditsSpent ?? 0} icon={<Coins className="w-4 h-4" />} />
        <StatCard label="Admin actions" value={stats.adminActions ?? 0} icon={<Shield className="w-4 h-4" />} />
      </div>

      {/* Log Table Card */}
      <Card className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <Tabs tabs={tabs} activeId={category} onChange={setCategory} />
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onClear={() => setSearch('')}
              placeholder="Search user, role, details..."
              className="w-full sm:w-64"
            />
            <Button
              variant="outline"
              onClick={() => onExportCsv(filtered)}
              icon={<Download className="w-4 h-4" />}
            >
              Export CSV
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto max-h-[460px] border border-[#E4DAF2] rounded-[12px]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#F7F5FB] border-b border-[#E4DAF2]">
              <tr>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#5B5570]">Timestamp (IST)</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#5B5570]">Event</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#5B5570]">User</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#5B5570]">Role</th>
                <th className="px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-[#5B5570]">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECF7] text-[13px]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#5B5570]">
                    No activity logs match the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((l) => (
                  <tr
                    key={l.id}
                    className={`transition-colors duration-700 ${
                      highlightedIds[l.id] ? 'bg-[#F3EDFB]' : 'hover:bg-[#F7F5FB]'
                    }`}
                  >
                    <td className="px-4 py-2.5 text-xs text-[#5B5570] whitespace-nowrap">{l.timeFormatted || l.timestamp}</td>
                    <td className="px-4 py-2.5"><Badge tone="purple">{l.eventType}</Badge></td>
                    <td className="px-4 py-2.5 font-semibold text-[#2B1F3D] whitespace-nowrap">{l.userName}</td>
                    <td className="px-4 py-2.5 text-xs text-[#5B5570] whitespace-nowrap">{l.userRole}</td>
                    <td className="px-4 py-2.5 text-xs text-[#2B1F3D]">{l.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Database & Storage Health */}
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-[12px] bg-[#F3EDFB] text-[#52268A] flex items-center justify-center">
              <Database className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#2B1F3D]">Database &amp; Storage Health</h2>
              <p className="text-xs text-[#5B5570]">
                Storage size: {storageHealth ? `${(storageHealth.storageBytes / 1024).toFixed(1)} KB` : '—'} · Last backup:{' '}
                {storageHealth?.lastBackupAt
                  ? new Date(storageHealth.lastBackupAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })
                  : 'Not yet downloaded'}
              </p>
            </div>
          </div>
          <Button variant="primary" onClick={onDownloadBackup} icon={<Download className="w-4 h-4" />}>
            Download Backup
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          {Object.entries(cols).map(([k, v]) => (
            <div key={k} className="p-3 rounded-[12px] bg-[#F7F5FB] border border-[#E4DAF2]">
              <p className="text-[#5B5570] capitalize">{k}</p>
              <p className="text-base font-extrabold text-[#2B1F3D] mt-0.5">{String(v)}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
