import React from 'react';
import {
  Users,
  UserPlus,
  Activity,
  Clock,
  IndianRupee,
  Coins,
  TrendingDown,
  Link2,
  Pause,
  Play,
  RefreshCw,
  AlertTriangle
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  DateRangePicker,
  DateRangeValue,
  PageHeader,
  StatCard,
  Avatar
} from '../../design-system';
import { AdminSectionId } from './AdminShell';

export type StreamStatus = 'live' | 'reconnecting' | 'offline';

interface DashboardViewProps {
  data: any;
  loading: boolean;
  dateRange: DateRangeValue;
  onDateRangeChange: (v: DateRangeValue) => void;
  streamStatus: StreamStatus;
  paused: boolean;
  pendingUpdates: number;
  onTogglePause: () => void;
  onRefresh: () => void;
  highlightedKpis: Record<string, boolean>;
  onNavigateSection: (sec: AdminSectionId) => void;
}

export const StreamStatusPill: React.FC<{ status: StreamStatus }> = ({ status }) => {
  if (status === 'live') {
    return (
      <Badge tone="green">
        <span className="w-2 h-2 rounded-full bg-[#12805C]" aria-hidden="true" />
        Live
      </Badge>
    );
  }
  if (status === 'reconnecting') {
    return (
      <Badge tone="amber">
        <span className="w-2 h-2 rounded-full bg-[#B26A00]" aria-hidden="true" />
        Reconnecting...
      </Badge>
    );
  }
  return (
    <Badge tone="red">
      <span className="w-2 h-2 rounded-full bg-[#C0262D]" aria-hidden="true" />
      Offline, polling
    </Badge>
  );
};

interface LineSeries {
  name: string;
  color: string;
  values: number[];
  fillOpacity?: number;
}

const SvgLineChart: React.FC<{
  labels: string[];
  series: LineSeries[];
  maxVal: number;
  formatValue?: (v: number) => string;
  height?: number;
}> = ({ labels, series, maxVal, formatValue = (v) => String(v), height = 148 }) => {
  if (!labels.length) {
    return (
      <div className="h-40 flex items-center justify-center text-xs text-[#5B5570]">
        No data available for this period.
      </div>
    );
  }

  const w = 420;
  const h = height;
  const padL = 14;
  const padR = 14;
  const padT = 14;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const safeMax = Math.max(1, maxVal);
  const stepX = labels.length > 1 ? plotW / (labels.length - 1) : 0;

  const getX = (i: number) => (labels.length === 1 ? padL + plotW / 2 : padL + i * stepX);
  const getY = (v: number) => padT + plotH - (Math.max(0, v) / safeMax) * plotH;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-40 overflow-visible"
        role="img"
        aria-label={series.map((s) => s.name).join(' and ')}
      >
        {[0, 0.5, 1].map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <line
              key={t}
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke="#E4DAF2"
              strokeWidth="1"
              strokeDasharray={t === 0 ? undefined : '3 3'}
            />
          );
        })}

        {series.map((s, sIdx) => {
          const pts = labels.map((_, i) => ({ x: getX(i), y: getY(s.values[i] || 0), v: s.values[i] || 0 }));
          const polylineStr = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
          const areaStr =
            pts.length > 1
              ? `${pts[0].x.toFixed(1)},${(padT + plotH).toFixed(1)} ${polylineStr} ${pts[pts.length - 1].x.toFixed(1)},${(padT + plotH).toFixed(1)}`
              : '';
          return (
            <g key={sIdx}>
              {areaStr && (
                <polygon
                  points={areaStr}
                  fill={s.color}
                  fillOpacity={s.fillOpacity ?? (series.length === 1 ? 0.1 : 0.05)}
                />
              )}
              {pts.length > 1 && (
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />
              )}
              {pts.map((p, i) => (
                <circle
                  key={i}
                  cx={p.x}
                  cy={p.y}
                  r="4"
                  fill="#FFFFFF"
                  stroke={s.color}
                  strokeWidth="2.5"
                >
                  <title>{`${labels[i]} · ${s.name}: ${formatValue(p.v)}`}</title>
                </circle>
              ))}
            </g>
          );
        })}

        {labels.map((lbl, i) => (
          <text
            key={i}
            x={getX(i)}
            y={h - 6}
            textAnchor="middle"
            fontSize="10"
            fill="#5B5570"
            fontFamily="inherit"
          >
            {lbl}
          </text>
        ))}
      </svg>
    </div>
  );
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  loading,
  dateRange,
  onDateRangeChange,
  streamStatus,
  paused,
  pendingUpdates,
  onTogglePause,
  onRefresh,
  highlightedKpis,
  onNavigateSection
}) => {
  const kpis = data?.kpis || {};
  const charts = data?.charts || {};
  const needs = data?.needsAttention || {};
  const recentActivity = data?.recentActivity || [];
  const recentPayments = data?.recentPayments || [];

  const maxSignup = Math.max(
    1,
    ...(charts.signupsOverTime || []).map((d: any) => (d.candidate || 0) + (d.faculty || 0) + (d.organisation || 0))
  );
  const maxRev = Math.max(1, ...(charts.revenueOverTime || []).map((d: any) => d.revenueInr || 0));
  const maxCred = Math.max(
    1,
    ...(charts.creditsPurchasedVsSpent || []).map((d: any) => Math.max(d.purchased || 0, d.spent || 0))
  );
  const maxAct = Math.max(1, ...(charts.activityLast60Mins || []).map((d: any) => d.count || 0));
  const totalRoleCount = Math.max(
    1,
    (charts.usersByRole || []).reduce((acc: number, r: any) => acc + (r.count || 0), 0)
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle="Platform overview"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Overview' }, { label: 'Dashboard' }]}
        badge={
          <div className="flex items-center gap-2">
            <StreamStatusPill status={streamStatus} />
            {data?.demoMode && <Badge tone="purple">Demo data</Badge>}
          </div>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
            <Button
              variant="outline"
              onClick={onTogglePause}
              icon={paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            >
              {paused ? `Resume (${pendingUpdates} new)` : 'Pause live updates'}
            </Button>
            {paused && pendingUpdates > 0 && (
              <Button variant="secondary" onClick={onRefresh} icon={<RefreshCw className="w-3.5 h-3.5" />}>
                Refresh
              </Button>
            )}
          </div>
        }
      />

      {/* KPI Row 1 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={kpis.totalUsers ?? 0}
          numericTarget={kpis.totalUsers ?? 0}
          subtext={`Candidate ${kpis.roleSplit?.candidate ?? 0} · Faculty ${kpis.roleSplit?.faculty ?? 0} · Org ${kpis.roleSplit?.organisation ?? 0}`}
          icon={<Users className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.totalUsers)}
          onClick={() => onNavigateSection('roles')}
        />
        <StatCard
          label="New Sign-ups"
          value={kpis.newSignups ?? 0}
          numericTarget={kpis.newSignups ?? 0}
          deltaPercent={kpis.newSignupsDelta}
          subtext="vs previous period"
          icon={<UserPlus className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.newSignups)}
        />
        <StatCard
          label="Active Users"
          value={kpis.activeUsers ?? 0}
          numericTarget={kpis.activeUsers ?? 0}
          deltaPercent={kpis.activeUsersDelta}
          subtext={`${kpis.activeNow ?? 0} Active now`}
          badge={
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#12805C]">
              <span className="w-2 h-2 rounded-full bg-[#12805C]" aria-hidden="true" />
              {kpis.activeNow ?? 0} now
            </span>
          }
          icon={<Activity className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.activeUsers)}
        />
        <StatCard
          label="Pending Approvals"
          value={kpis.pendingApprovals ?? 0}
          numericTarget={kpis.pendingApprovals ?? 0}
          subtext="Organisations awaiting review"
          icon={<Clock className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.pendingApprovals)}
          onClick={() => onNavigateSection('approvals')}
        />
      </div>

      {/* KPI Row 2 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Revenue (₹)"
          value={`₹${(kpis.revenueInr ?? 0).toLocaleString('en-IN')}`}
          numericTarget={kpis.revenueInr ?? 0}
          deltaPercent={kpis.revenueDelta}
          subtext="GST inclusive"
          icon={<IndianRupee className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.revenue)}
          onClick={() => onNavigateSection('payments')}
        />
        <StatCard
          label="Credits Sold"
          value={kpis.creditsSold ?? 0}
          numericTarget={kpis.creditsSold ?? 0}
          deltaPercent={kpis.creditsSoldDelta}
          subtext="Purchased in period"
          icon={<Coins className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.creditsSold)}
          onClick={() => onNavigateSection('credits')}
        />
        <StatCard
          label="Credits Spent"
          value={kpis.creditsSpent ?? 0}
          numericTarget={kpis.creditsSpent ?? 0}
          deltaPercent={kpis.creditsSpentDelta}
          subtext="Connections & profile views"
          icon={<TrendingDown className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.creditsSpent)}
          onClick={() => onNavigateSection('credits')}
        />
        <StatCard
          label="Connections Formed"
          value={kpis.connectionsFormed ?? 0}
          numericTarget={kpis.connectionsFormed ?? 0}
          deltaPercent={kpis.connectionsDelta}
          subtext="Verified connection records"
          icon={<Link2 className="w-4 h-4" />}
          highlight={Boolean(highlightedKpis.connections)}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Sign-ups over time */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#2B1F3D]">Sign-ups over time</h2>
              <p className="text-xs text-[#5B5570]">Stacked by role (Candidate, Faculty, Organisation)</p>
            </div>
            <Badge tone={streamStatus === 'live' && !paused ? 'green' : 'neutral'}>
              {streamStatus === 'live' && !paused ? 'Live' : 'Paused'}
            </Badge>
          </div>
          {loading ? (
            <div className="h-40 bg-[#F7F5FB] rounded-xl animate-pulse" />
          ) : (
            <SvgLineChart
              labels={(charts.signupsOverTime || []).map((b: any) => b.label)}
              maxVal={maxSignup}
              series={[
                {
                  name: 'Total Sign-ups',
                  color: '#52268A',
                  values: (charts.signupsOverTime || []).map(
                    (b: any) => (b.candidate || 0) + (b.faculty || 0) + (b.organisation || 0)
                  )
                }
              ]}
            />
          )}
        </Card>

        {/* Revenue over time */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#2B1F3D]">Revenue over time</h2>
              <p className="text-xs text-[#5B5570]">Paid orders in INR</p>
            </div>
            <Badge tone={streamStatus === 'live' && !paused ? 'green' : 'neutral'}>
              {streamStatus === 'live' && !paused ? 'Live' : 'Paused'}
            </Badge>
          </div>
          {loading ? (
            <div className="h-40 bg-[#F7F5FB] rounded-xl animate-pulse" />
          ) : (
            <SvgLineChart
              labels={(charts.revenueOverTime || []).map((b: any) => b.label)}
              maxVal={maxRev}
              formatValue={(v) => `₹${v.toLocaleString('en-IN')}`}
              series={[
                {
                  name: 'Revenue',
                  color: '#12805C',
                  values: (charts.revenueOverTime || []).map((b: any) => b.revenueInr || 0)
                }
              ]}
            />
          )}
        </Card>

        {/* Credits purchased vs spent */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#2B1F3D]">Credits purchased vs spent</h2>
              <p className="text-xs text-[#5B5570]">Purple = purchased · Amber = spent</p>
            </div>
            <Badge tone={streamStatus === 'live' && !paused ? 'green' : 'neutral'}>
              {streamStatus === 'live' && !paused ? 'Live' : 'Paused'}
            </Badge>
          </div>
          <SvgLineChart
            labels={(charts.creditsPurchasedVsSpent || []).map((b: any) => b.label)}
            maxVal={maxCred}
            series={[
              {
                name: 'Purchased',
                color: '#52268A',
                values: (charts.creditsPurchasedVsSpent || []).map((b: any) => b.purchased || 0)
              },
              {
                name: 'Spent',
                color: '#B26A00',
                values: (charts.creditsPurchasedVsSpent || []).map((b: any) => b.spent || 0)
              }
            ]}
          />
        </Card>

        {/* Users by role (Donut) + Activity last 60 mins */}
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-bold text-[#2B1F3D]">Users by role &amp; Activity (60m)</h2>
              <p className="text-xs text-[#5B5570]">Role distribution and rolling 5-min event pulse</p>
            </div>
            <Badge tone={streamStatus === 'live' && !paused ? 'green' : 'neutral'}>
              {streamStatus === 'live' && !paused ? 'Live' : 'Paused'}
            </Badge>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="space-y-2">
              {(charts.usersByRole || []).map((r: any) => (
                <div key={r.role} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{r.role}</span>
                    <span>{r.count} ({Math.round((r.count / totalRoleCount) * 100)}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F7F5FB] overflow-hidden">
                    <div
                      style={{ width: `${Math.round((r.count / totalRoleCount) * 100)}%`, backgroundColor: r.color }}
                      className="h-full rounded-full transition-all duration-300"
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="h-24 flex items-end gap-1 pt-2">
              {(charts.activityLast60Mins || []).map((b: any, i: number) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1" title={`${b.label}: ${b.count} events`}>
                  <div
                    style={{ height: `${Math.max(8, Math.round(((b.count || 0) / maxAct) * 100))}%` }}
                    className="w-full bg-[#2557B7] rounded-t transition-all duration-300"
                  />
                  <span className="text-[9px] text-[#5B5570]">{i % 3 === 0 ? b.label : ''}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Needs Attention */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="w-4 h-4 text-[#B26A00]" aria-hidden="true" />
          <h2 className="text-sm font-bold text-[#2B1F3D]">Needs attention</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigateSection('approvals')}
            className="p-3 rounded-[12px] bg-[#F7F5FB] hover:bg-[#F3EDFB] text-left cursor-pointer"
          >
            <p className="text-xs text-[#5B5570]">Awaiting Approval</p>
            <p className="text-lg font-extrabold text-[#2B1F3D]">{needs.pendingOrganisations ?? 0}</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('payments')}
            className="p-3 rounded-[12px] bg-[#F7F5FB] hover:bg-[#F3EDFB] text-left cursor-pointer"
          >
            <p className="text-xs text-[#5B5570]">Failed Payments (24h)</p>
            <p className="text-lg font-extrabold text-[#C0262D]">{needs.failedPayments24h ?? 0}</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('roles')}
            className="p-3 rounded-[12px] bg-[#F7F5FB] hover:bg-[#F3EDFB] text-left cursor-pointer"
          >
            <p className="text-xs text-[#5B5570]">Suspended Accounts</p>
            <p className="text-lg font-extrabold text-[#2B1F3D]">{needs.suspendedAccounts ?? 0}</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigateSection('audit')}
            className="p-3 rounded-[12px] bg-[#F7F5FB] hover:bg-[#F3EDFB] text-left cursor-pointer"
          >
            <p className="text-xs text-[#5B5570]">0-Credit Connect Attempts</p>
            <p className="text-lg font-extrabold text-[#2B1F3D]">{needs.zeroCreditConnectAttempts ?? 0}</p>
          </button>
        </div>
      </Card>

      {/* Recent Activity & Recent Payments side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#2B1F3D]">Recent Activity</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('audit')}
              className="text-xs font-bold text-[#52268A] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-[#F1ECF7]">
            {recentActivity.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5B5570]">No recent activity.</p>
            ) : (
              recentActivity.map((log: any) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#2B1F3D] truncate">{log.details}</p>
                    <p className="text-[11px] text-[#5B5570]">{log.timeFormatted || log.timestamp}</p>
                  </div>
                  <Badge tone="purple">{log.eventType}</Badge>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-[#2B1F3D]">Recent Payments</h2>
            <button
              type="button"
              onClick={() => onNavigateSection('payments')}
              className="text-xs font-bold text-[#52268A] hover:underline cursor-pointer"
            >
              View all
            </button>
          </div>
          <div className="divide-y divide-[#F1ECF7]">
            {recentPayments.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5B5570]">No recent payments.</p>
            ) : (
              recentPayments.map((p: any) => (
                <div key={p.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={p.user_name} size="sm" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#2B1F3D] truncate">{p.user_name}</p>
                      <p className="text-[11px] text-[#5B5570] truncate">{p.pack_name} · ₹{Math.round((p.total || 0) / 100)}</p>
                    </div>
                  </div>
                  <Badge tone={p.status === 'success' ? 'green' : p.status === 'failed' ? 'red' : 'amber'}>
                    {p.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
