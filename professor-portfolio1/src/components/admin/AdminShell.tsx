import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Wallet,
  Receipt,
  Coins,
  Image as ImageIcon,
  FileText,
  MousePointerClick,
  PanelBottom,
  ShieldCheck,
  Flag,
  Megaphone,
  ScrollText,
  Lock,
  UserCog,
  Settings,
  Search,
  Bell,
  ExternalLink,
  LogOut,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  KeyRound
} from 'lucide-react';
import { Logo } from '../Logo';
import { Avatar, Badge, Modal, SearchInput, Button } from '../../design-system';
import {
  AdminRole,
  ADMIN_ROLE_LABELS,
  hasAdminPermission
} from '../../config/adminPermissions';

export type AdminSectionId =
  | 'dashboard'
  | 'roles'
  | 'approvals'
  | 'payments'
  | 'credits'
  | 'hero'
  | 'pages'
  | 'buttons'
  | 'footer-contact'
  | 'policies-faqs'
  | 'reports'
  | 'announcements'
  | 'audit'
  | 'security'
  | 'admin-accounts'
  | 'settings';

export interface AdminShellProps {
  activeSection: AdminSectionId;
  onSelectSection: (sec: AdminSectionId) => void;
  adminName: string;
  adminEmail: string;
  adminRole: AdminRole;
  counts: {
    totalUsers: number;
    pendingApprovals: number;
    openReports: number;
    failedPayments24h: number;
    bellCount: number;
  };
  customPages?: Array<{ id: string; title: string; slug: string }>;
  onOpenPublicSite: () => void;
  onSignOut: () => void;
  onSignOutAll?: () => void;
  onSetup2FA?: () => void;
  onSelectUserFromSearch?: (userId: string) => void;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({
  activeSection,
  onSelectSection,
  adminName,
  adminEmail,
  adminRole,
  counts,
  onOpenPublicSite,
  onSignOut,
  onSignOutAll,
  onSetup2FA,
  children
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`pp_admin_sidebar_collapsed_${adminEmail}`) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [moneyDropdownOpen, setMoneyDropdownOpen] = useState(true);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [bellOpen, setBellOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // 30-minute inactivity timeout with 28-minute warning
  const [inactivityWarning, setInactivityWarning] = useState(false);

  useEffect(() => {
    let warnTimer = 0;
    let logoutTimer = 0;
    const resetTimers = () => {
      setInactivityWarning(false);
      window.clearTimeout(warnTimer);
      window.clearTimeout(logoutTimer);
      warnTimer = window.setTimeout(() => setInactivityWarning(true), 28 * 60 * 1000);
      logoutTimer = window.setTimeout(() => onSignOut(), 30 * 60 * 1000);
    };
    resetTimers();
    const events = ['mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((ev) => window.addEventListener(ev, resetTimers, { passive: true }));
    return () => {
      window.clearTimeout(warnTimer);
      window.clearTimeout(logoutTimer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimers));
    };
  }, [onSignOut]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleSidebarCollapse = () => {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    try {
      localStorage.setItem(`pp_admin_sidebar_collapsed_${adminEmail}`, String(next));
    } catch {
      // ignore
    }
  };

  const navGroups = [
    {
      id: 'overview',
      label: 'Overview',
      items: [
        {
          id: 'dashboard' as AdminSectionId,
          label: 'Dashboard',
          icon: LayoutDashboard,
          visible: hasAdminPermission(adminRole, 'dashboard')
        }
      ]
    },
    {
      id: 'people',
      label: 'People',
      items: [
        {
          id: 'roles' as AdminSectionId,
          label: 'Roles',
          icon: Users,
          badge: counts.totalUsers,
          visible: hasAdminPermission(adminRole, 'roles_read')
        },
        {
          id: 'approvals' as AdminSectionId,
          label: 'Approvals',
          icon: UserCheck,
          badge: counts.pendingApprovals > 0 ? counts.pendingApprovals : undefined,
          badgeTone: 'amber' as const,
          visible: hasAdminPermission(adminRole, 'approvals')
        }
      ]
    },
    {
      id: 'money',
      label: 'Money',
      isMoneyGroup: true,
      items: [
        {
          id: 'payments' as AdminSectionId,
          label: 'Payment History',
          icon: Receipt,
          visible: hasAdminPermission(adminRole, 'payments')
        },
        {
          id: 'credits' as AdminSectionId,
          label: 'Credit Usage',
          icon: Coins,
          visible: hasAdminPermission(adminRole, 'credits_read')
        }
      ]
    },
    {
      id: 'content',
      label: 'Content',
      items: [
        { id: 'hero' as AdminSectionId, label: 'Home Hero Image', icon: ImageIcon, visible: hasAdminPermission(adminRole, 'content') },
        { id: 'pages' as AdminSectionId, label: 'Pages', icon: FileText, visible: hasAdminPermission(adminRole, 'content') },
        { id: 'buttons' as AdminSectionId, label: 'Navigation Buttons', icon: MousePointerClick, visible: hasAdminPermission(adminRole, 'content') },
        { id: 'footer-contact' as AdminSectionId, label: 'Footer & Contact', icon: PanelBottom, visible: hasAdminPermission(adminRole, 'content') },
        { id: 'policies-faqs' as AdminSectionId, label: 'Policies & FAQs', icon: ShieldCheck, visible: hasAdminPermission(adminRole, 'content') }
      ]
    },
    {
      id: 'communication',
      label: 'Communication',
      items: [
        {
          id: 'reports' as AdminSectionId,
          label: 'Reports',
          icon: Flag,
          badge: counts.openReports > 0 ? counts.openReports : undefined,
          badgeTone: 'red' as const,
          visible: hasAdminPermission(adminRole, 'reports')
        },
        {
          id: 'announcements' as AdminSectionId,
          label: 'Announcements',
          icon: Megaphone,
          visible: hasAdminPermission(adminRole, 'announcements')
        }
      ]
    },
    {
      id: 'system',
      label: 'System',
      items: [
        { id: 'audit' as AdminSectionId, label: 'Audit & System Logs', icon: ScrollText, visible: hasAdminPermission(adminRole, 'audit') },
        { id: 'security' as AdminSectionId, label: 'Security Log', icon: Lock, visible: hasAdminPermission(adminRole, 'security') },
        { id: 'admin-accounts' as AdminSectionId, label: 'Admin Accounts', icon: UserCog, visible: hasAdminPermission(adminRole, 'admin_accounts') },
        { id: 'settings' as AdminSectionId, label: 'Settings', icon: Settings, visible: hasAdminPermission(adminRole, 'settings') }
      ]
    }
  ]
    .map((g) => ({ ...g, items: g.items.filter((i) => i.visible) }))
    .filter((g) => g.items.length > 0);

  const allAllowedItems = navGroups.flatMap((g) => g.items);
  const filteredCmdItems = allAllowedItems.filter((i) =>
    i.label.toLowerCase().includes(cmdQuery.trim().toLowerCase())
  );

  const selectItem = (id: AdminSectionId) => {
    onSelectSection(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F5FB] text-[#2B1F3D]">
      {/* 64px Top Bar */}
      <header className="sticky top-0 z-30 h-16 bg-white border-b border-[#E4DAF2] px-4 lg:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile drawer toggle + Logo + Title */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open admin navigation"
            className="lg:hidden p-2 rounded-[10px] border border-[#E4DAF2] text-[#2B1F3D] hover:bg-[#F3EDFB] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Logo size="sm" showText={false} onClick={() => selectItem(allAllowedItems[0]?.id || 'dashboard')} />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#2B1F3D] truncate leading-tight">
              Professor Portfolio Admin
            </p>
            <p className="text-[11px] font-medium text-[#5B5570] leading-tight">
              Administration
            </p>
          </div>
        </div>

        {/* Center: Global Search / Command Palette Trigger */}
        <button
          type="button"
          onClick={() => setCmdOpen(true)}
          aria-label="Open global search"
          className="hidden md:flex items-center justify-between w-full max-w-md h-10 px-3.5 rounded-[12px] bg-[#F7F5FB] border border-[#E4DAF2] hover:border-[#52268A] text-[13px] text-[#5B5570] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Search users, payments, pages...</span>
          </span>
          <kbd className="px-1.5 py-0.5 rounded bg-white border border-[#E4DAF2] text-[10px] font-bold text-[#5B5570]">
            Ctrl+K
          </kbd>
        </button>

        {/* Right: View Public Site, Notifications Bell, Account Menu */}
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={onOpenPublicSite}
            icon={<ExternalLink className="w-3.5 h-3.5" />}
            className="hidden sm:inline-flex"
          >
            View Public Site
          </Button>

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setBellOpen((o) => !o)}
              aria-label={`Notifications (${counts.bellCount})`}
              className="relative w-10 h-10 rounded-[12px] border border-[#E4DAF2] bg-white hover:bg-[#F3EDFB] text-[#2B1F3D] flex items-center justify-center cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {counts.bellCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C0262D] text-white text-[10px] font-bold flex items-center justify-center">
                  {counts.bellCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setBellOpen(false)} />
                <div className="absolute right-0 mt-2 w-72 z-40 bg-white rounded-[16px] border border-[#E4DAF2] shadow-xl p-3 space-y-2">
                  <p className="text-xs font-bold text-[#2B1F3D] px-1">Notifications</p>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      if (hasAdminPermission(adminRole, 'approvals')) selectItem('approvals');
                    }}
                    className="w-full text-left px-3 py-2 rounded-[10px] hover:bg-[#F7F5FB] text-xs flex items-center justify-between cursor-pointer"
                  >
                    <span>Pending Approvals</span>
                    <Badge tone={counts.pendingApprovals > 0 ? 'amber' : 'neutral'}>{counts.pendingApprovals}</Badge>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      if (hasAdminPermission(adminRole, 'payments')) selectItem('payments');
                    }}
                    className="w-full text-left px-3 py-2 rounded-[10px] hover:bg-[#F7F5FB] text-xs flex items-center justify-between cursor-pointer"
                  >
                    <span>Failed Payments (24h)</span>
                    <Badge tone={counts.failedPayments24h > 0 ? 'red' : 'neutral'}>{counts.failedPayments24h}</Badge>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      if (hasAdminPermission(adminRole, 'reports')) selectItem('reports');
                    }}
                    className="w-full text-left px-3 py-2 rounded-[10px] hover:bg-[#F7F5FB] text-xs flex items-center justify-between cursor-pointer"
                  >
                    <span>Open Reports</span>
                    <Badge tone={counts.openReports > 0 ? 'red' : 'neutral'}>{counts.openReports}</Badge>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Account Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setAccountMenuOpen((o) => !o)}
              aria-label="Admin account menu"
              className="h-10 pl-1.5 pr-3 rounded-[12px] border border-[#E4DAF2] bg-white hover:bg-[#F3EDFB] flex items-center gap-2 cursor-pointer"
            >
              <Avatar name={adminName} size="sm" />
              <div className="hidden sm:block text-left">
                <p className="text-xs font-bold text-[#2B1F3D] leading-none">{adminName}</p>
                <p className="text-[10px] text-[#5B5570] leading-none mt-0.5">{ADMIN_ROLE_LABELS[adminRole]}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#5B5570]" />
            </button>

            {accountMenuOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setAccountMenuOpen(false)} />
                <div className="absolute right-0 mt-2 w-60 z-40 bg-white rounded-[16px] border border-[#E4DAF2] shadow-xl p-2 space-y-1">
                  <div className="px-3 py-2 border-b border-[#E4DAF2]">
                    <p className="text-xs font-bold text-[#2B1F3D] truncate">{adminName}</p>
                    <p className="text-[11px] text-[#5B5570] truncate">{adminEmail}</p>
                    <Badge tone="purple" className="mt-1">{ADMIN_ROLE_LABELS[adminRole]}</Badge>
                  </div>
                  {onSetup2FA && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSetup2FA();
                      }}
                      className="w-full text-left px-3 py-2 rounded-[10px] hover:bg-[#F3EDFB] text-xs font-semibold text-[#2B1F3D] flex items-center gap-2 cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#52268A]" />
                      <span>2FA Security</span>
                    </button>
                  )}
                  {onSignOutAll && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        onSignOutAll();
                      }}
                      className="w-full text-left px-3 py-2 rounded-[10px] hover:bg-[#F3EDFB] text-xs font-semibold text-[#2B1F3D] flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 text-[#5B5570]" />
                      <span>Sign out of all devices</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-3 py-2 rounded-[10px] hover:bg-[#FEF2F2] text-xs font-bold text-[#C0262D] flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Inactivity warning */}
      {inactivityWarning && (
        <div className="bg-[#FFFBEB] border-b border-[#FDE68A] px-4 py-2 text-xs font-semibold text-[#92400E] flex items-center justify-between">
          <span>Your admin session will lock in 2 minutes due to inactivity.</span>
          <Button variant="outline" className="h-7 text-xs" onClick={() => setInactivityWarning(false)}>
            Stay signed in
          </Button>
        </div>
      )}

      <div className="flex-1 flex min-h-0">
        {/* Mobile Drawer Backdrop */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
        )}

        {/* Sidebar (260px desktop, icons-only on tablet md, collapsible) */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 w-[260px] flex' : 'hidden md:flex'
          } ${
            sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[260px]'
          } md:w-[76px] shrink-0 bg-white border-r border-[#E4DAF2] flex-col sticky top-16 h-[calc(100vh-64px)] transition-all duration-150`}
        >
          {mobileMenuOpen && (
            <div className="px-4 py-3 border-b border-[#E4DAF2] flex items-center justify-between lg:hidden">
              <span className="text-xs font-bold text-[#52268A] uppercase">Menu</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-[#5B5570] hover:bg-[#F3EDFB]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <nav aria-label="Admin sidebar" className="flex-1 overflow-y-auto p-3 space-y-4">
            {navGroups.map((group) => {
              const isGroupCollapsed = Boolean(collapsedGroups[group.id]);
              return (
                <div key={group.id} className="space-y-1">
                  {!sidebarCollapsed && (
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedGroups((prev) => ({ ...prev, [group.id]: !prev[group.id] }))
                      }
                      className="hidden lg:flex w-full items-center justify-between px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5B5570] hover:text-[#2B1F3D] cursor-pointer"
                    >
                      <span>{group.label}</span>
                      {isGroupCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </button>
                  )}

                  {!isGroupCollapsed &&
                    (group.isMoneyGroup && !sidebarCollapsed ? (
                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => setMoneyDropdownOpen((o) => !o)}
                          className="hidden lg:flex w-full items-center justify-between px-3 py-2 rounded-[12px] text-[13px] font-semibold text-[#2B1F3D] hover:bg-[#F3EDFB] cursor-pointer"
                        >
                          <span className="flex items-center gap-2.5">
                            <Wallet className="w-4 h-4 text-[#52268A]" />
                            <span>Payments &amp; Credits</span>
                          </span>
                          {moneyDropdownOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                        </button>
                        {(moneyDropdownOpen || mobileMenuOpen) &&
                          group.items.map((item) => {
                            const Icon = item.icon;
                            const active = activeSection === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => selectItem(item.id)}
                                title={item.label}
                                className={`w-full flex items-center justify-between px-3 lg:pl-8 py-2 rounded-[12px] text-[13px] font-semibold transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#52268A] text-white'
                                    : 'text-[#2B1F3D] hover:bg-[#F3EDFB]'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 truncate">
                                  <Icon className="w-4 h-4 shrink-0" />
                                  <span className="md:hidden lg:inline truncate">{item.label}</span>
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    ) : (
                      group.items.map((item: any) => {
                        const Icon = item.icon;
                        const active = activeSection === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => selectItem(item.id)}
                            title={item.label}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-[12px] text-[13px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#52268A] text-white'
                                : 'text-[#2B1F3D] hover:bg-[#F3EDFB]'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <Icon className="w-4 h-4 shrink-0" />
                              <span
                                className={`${
                                  sidebarCollapsed ? 'lg:hidden' : 'md:hidden lg:inline'
                                } truncate`}
                              >
                                {item.label}
                              </span>
                            </span>
                            {typeof item.badge === 'number' && !sidebarCollapsed && (
                              <span
                                className={`hidden lg:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  active
                                    ? 'bg-white/20 text-white'
                                    : item.badgeTone === 'amber'
                                    ? 'bg-[#FFFBEB] text-[#92400E]'
                                    : item.badgeTone === 'red'
                                    ? 'bg-[#FEF2F2] text-[#C0262D]'
                                    : 'bg-[#F3EDFB] text-[#52268A]'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })
                    ))}
                </div>
              );
            })}
          </nav>

          {/* Collapse-to-icons toggle (desktop) */}
          <div className="hidden lg:block p-3 border-t border-[#E4DAF2]">
            <button
              type="button"
              onClick={toggleSidebarCollapse}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="w-full h-9 px-3 rounded-[10px] text-xs font-semibold text-[#5B5570] hover:bg-[#F3EDFB] hover:text-[#2B1F3D] flex items-center justify-center gap-2 cursor-pointer"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              {!sidebarCollapsed && <span>Collapse sidebar</span>}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Command Palette Modal (Ctrl+K) */}
      <Modal open={cmdOpen} onClose={() => setCmdOpen(false)} title="Quick Jump" maxWidth="max-w-md">
        <div className="space-y-3">
          <SearchInput
            autoFocus
            value={cmdQuery}
            onChange={(e) => setCmdQuery(e.target.value)}
            onClear={() => setCmdQuery('')}
            placeholder="Jump to Dashboard, Roles, Payments, Pages..."
          />
          <div className="max-h-64 overflow-y-auto divide-y divide-[#F1ECF7]">
            {filteredCmdItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    setCmdQuery('');
                    selectItem(item.id);
                  }}
                  className="w-full px-3 py-2.5 flex items-center gap-2.5 text-left text-sm font-semibold text-[#2B1F3D] hover:bg-[#F3EDFB] rounded-[10px] cursor-pointer"
                >
                  <Icon className="w-4 h-4 text-[#52268A]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </Modal>
    </div>
  );
};
