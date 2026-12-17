import React, { useState, useRef, useEffect } from 'react';
import { Logo } from './Logo';
import { UserAvatar } from './UserAvatar';
import { logoutAuthSession } from '../utils/authService';
import {
  Users,
  User,
  LogIn,
  UserPlus,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  ChevronDown,
  Bell,
  Check,
  Coins,
  Building2,
  GraduationCap,
  MessageSquare,
  Shield
} from 'lucide-react';
import { Professor } from '../types';
import { isProfileUnfilled } from '../utils/profileUtils';
import { AppView } from '../utils/router';
import { CreditsPill } from './CreditsPill';
import { useCredits } from '../context/CreditsContext';

interface NavbarProps {
  currentView: AppView;
  onNavigate: (view: AppView, professorId?: string) => void;
  currentUser: Professor | null;
  onLogout: () => void;
  isViewingFromAdmin?: boolean;
  onExitAdminView?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  onNavigate,
  currentUser,
  onLogout,
  isViewingFromAdmin = false,
  onExitAdminView,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const profileDropdownRef = useRef<HTMLDivElement>(null);

  // Check if admin mode is active (explicitly passed or from authenticated admin session viewing a profile)
  const isAdminActive =
    isViewingFromAdmin ||
    (typeof window !== 'undefined' &&
      sessionStorage.getItem('admin_pp_auth') === 'true' &&
      (sessionStorage.getItem('viewing_from_admin') === 'true' ||
        currentView === 'profile' ||
        currentView === 'degree-info'));

  const [notificationDropdownOpen, setNotificationDropdownOpen] = useState(false);
  const notificationDropdownRef = useRef<HTMLDivElement>(null);

  const [loginDropdownOpen, setLoginDropdownOpen] = useState(false);
  const loginDropdownRef = useRef<HTMLDivElement>(null);
  const { credits } = useCredits();

  const handlePerformLogout = () => {
    if (currentUser) {
      try {
        fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userName: currentUser.name,
            userRole: currentUser.shortRole || 'Faculty',
            userId: currentUser.id,
            plan: currentUser.plan || 'Beginner Plan'
          })
        }).catch(() => { });
      } catch { }
    }
    logoutAuthSession();
    onLogout();
  };

  const isUnfilled = isProfileUnfilled(currentUser);

  // Close dropdowns on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        profileDropdownRef.current &&
        !profileDropdownRef.current.contains(target)
      ) {
        setProfileDropdownOpen(false);
      }
      if (
        notificationDropdownRef.current &&
        !notificationDropdownRef.current.contains(target)
      ) {
        setNotificationDropdownOpen(false);
      }
      if (
        loginDropdownRef.current &&
        !loginDropdownRef.current.contains(target)
      ) {
        setLoginDropdownOpen(false);
      }
    };

    if (profileDropdownOpen || notificationDropdownOpen || loginDropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [profileDropdownOpen, notificationDropdownOpen, loginDropdownOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 neu-navbar bg-white">
      <div className="w-full px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Logo onClick={() => onNavigate('home')} />

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-7 font-medium text-[15px]">
          {/* Home Link */}
          <button
            onClick={() => onNavigate('home')}
            className={`relative py-2 font-bold transition-colors cursor-pointer ${currentView === 'home'
              ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]'
              : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            <span>Home</span>
            {currentView === 'home' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] rounded-full animate-fadeIn shadow-xs shadow-purple-400/40" />
            )}
          </button>

          {/* About Us Link */}
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('about');
            }}
            className={`relative py-2 font-bold transition-colors cursor-pointer ${currentView === 'about'
              ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]'
              : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            <span>About Us</span>
            {currentView === 'about' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] rounded-full animate-fadeIn shadow-xs shadow-purple-400/40" />
            )}
          </a>

          {/* Professors Link */}
          <button
            onClick={() => onNavigate('directory')}
            className={`relative py-2 font-bold transition-colors cursor-pointer ${currentView === 'directory' || currentView === 'profile' || currentView === 'degree-info'
              ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]'
              : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            <span>Professors</span>
            {(currentView === 'directory' || currentView === 'profile' || currentView === 'degree-info') && (
              <span className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] rounded-full animate-fadeIn shadow-xs shadow-purple-400/40" />
            )}
          </button>

          {/* Contact Us Link */}
          <button
            onClick={() => onNavigate('contact')}
            className={`relative py-2 font-bold transition-colors cursor-pointer ${currentView === 'contact'
              ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]'
              : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            <span>Contact Us</span>
            {currentView === 'contact' && (
              <span className="absolute bottom-0 left-0 right-0 h-[3.5px] bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] rounded-full animate-fadeIn shadow-xs shadow-purple-400/40" />
            )}
          </button>
        </nav>

        {/* Right Action Buttons */}
        <div className="hidden md:flex items-center gap-3">
          {isAdminActive ? (
            <div className="flex items-center gap-2.5">
              {/* Back to Admin Console button */}
              <button
                type="button"
                onClick={() => onNavigate('admin-pp')}
                className="neu-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white shadow-md shadow-purple-500/25 hover:scale-105 active:scale-95 transition-all cursor-pointer"
                title="Return to Master Admin Console"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Admin Console</span>
              </button>

              {/* Chat / Messages Button */}
              <button
                type="button"
                onClick={() => {
                  onNavigate('message');
                  setProfileDropdownOpen(false);
                }}
                className={`relative p-2.5 rounded-full transition-all cursor-pointer ${
                  currentView === 'message'
                    ? 'neu-inset text-[#54258A]'
                    : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                }`}
                title="Chat & Messages"
                aria-label="Chat & Messages"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              {/* Admin Profile Pill Trigger Button */}
              <div className="relative" ref={profileDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileDropdownOpen((prev) => !prev);
                    setNotificationDropdownOpen(false);
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full transition-all cursor-pointer select-none ${
                    profileDropdownOpen
                      ? 'neu-inset text-[#54258A]'
                      : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                  }`}
                  title="Admin Account Menu"
                  aria-expanded={profileDropdownOpen}
                >
                  <div className="w-7 h-7 rounded-full neu-btn-primary flex items-center justify-center text-white shrink-0 shadow-xs">
                    <Shield className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-extrabold text-[#403047] text-sm">Admin</span>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A] border border-slate-200/60">
                    Master
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      profileDropdownOpen ? 'rotate-180 text-[#54258A]' : 'text-gray-400'
                    }`}
                  />
                </button>

                {/* Admin Dropdown Card */}
                {profileDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl neu-raised-lg py-2 z-50 animate-fadeIn overflow-hidden">
                    {/* Admin Header Card */}
                    <div className="px-4 py-3 border-b border-slate-200/80 flex items-center gap-3 bg-gradient-to-r from-purple-50/70 to-purple-50/40">
                      <div className="w-10 h-10 rounded-full neu-btn-primary flex items-center justify-center text-white shrink-0 shadow-md shadow-purple-500/25">
                        <Shield className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-extrabold text-[#403047]">Administrator</p>
                          <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-[#54258A]">
                            Active
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">Master Administration Portal</p>
                        <p className="text-[11px] text-[#54258A] font-semibold">Viewing Faculty Profile</p>
                      </div>
                    </div>

                    {/* Dropdown Options */}
                    <div className="p-2 space-y-1">
                      {/* Back to Admin Console option */}
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onNavigate('admin-pp');
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-bold text-white neu-btn-primary cursor-pointer shadow-sm transition-all"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-white/20 text-white">
                          <Shield className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold leading-tight">Admin Console</div>
                          <div className="text-[11px] text-purple-100 leading-tight mt-0.5 truncate">
                            Manage all faculty profiles & records
                          </div>
                        </div>
                      </button>

                      {/* Faculty Directory option */}
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          onNavigate('directory');
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold text-[#403047] hover:bg-slate-50 hover:text-[#54258A] transition-all cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 text-[#54258A]">
                          <Users className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold leading-tight">Faculty Directory</div>
                          <div className="text-[11px] text-gray-400 leading-tight mt-0.5 truncate">
                            Browse all registered professors
                          </div>
                        </div>
                      </button>

                      {/* Exit Admin View option */}
                      <div className="pt-1 border-t border-slate-200/80/70">
                        <button
                          onClick={() => {
                            setProfileDropdownOpen(false);
                            if (onExitAdminView) {
                              onExitAdminView();
                            } else {
                              if (typeof window !== 'undefined') {
                                sessionStorage.removeItem('viewing_from_admin');
                                sessionStorage.removeItem('admin_pp_auth');
                                window.location.reload();
                              }
                            }
                          }}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-xs font-bold text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                        >
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-red-50 text-red-600">
                            <LogOut className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold leading-tight">Exit Admin View</div>
                            <div className="text-[10px] text-gray-400 leading-tight">
                              Switch back to standard mode
                            </div>
                          </div>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : currentUser ? (
            <div className="flex items-center gap-2.5">
              {/* Credits Pill (Clickable -> Opens Full-Page Credits & Purchase Portal) */}
              <CreditsPill onClick={() => onNavigate('credits')} />

              {/* Notification Icon (Bell) near the profile pill */}
              <div className="relative" ref={notificationDropdownRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotificationDropdownOpen((prev) => !prev);
                    setProfileDropdownOpen(false);
                  }}
                  className={`relative p-2.5 rounded-full transition-all cursor-pointer ${notificationDropdownOpen
                    ? 'neu-inset text-[#54258A]'
                    : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                    }`}
                  title="Notifications"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {isUnfilled && (
                    <span className="absolute -top-1 -right-1 flex h-4 w-4">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-4 w-4 bg-[#54258A] text-white text-[10px] font-bold items-center justify-center shadow-xs">
                        1
                      </span>
                    </span>
                  )}
                </button>

                {/* Notification Dropdown Card */}
                {notificationDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 rounded-2xl neu-raised-lg py-3 z-50 animate-fadeIn overflow-hidden">
                    <div className="px-4 pb-2.5 border-b border-slate-200/80 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bell className="w-4 h-4 text-[#54258A]" />
                        <h4 className="font-bold text-sm text-[#403047]">Notifications</h4>
                      </div>
                      {isUnfilled && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-[#54258A] neu-inset-sm">
                          1 Unread
                        </span>
                      )}
                    </div>

                    <div className="p-3">
                      {isUnfilled ? (
                        <div className="p-3.5 rounded-2xl neu-inset space-y-2.5">
                          <div className="flex items-start gap-3">
                            <div className="w-9 h-9 rounded-xl neu-btn-primary flex items-center justify-center shrink-0">
                              <Bell className="w-5 h-5" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-[#403047]">
                                Welcome, {currentUser.name}!
                              </p>
                              <p className="text-[11px] text-gray-600 font-medium mt-0.5 leading-snug">
                                Your portfolio is currently empty. Please fill in your Degrees, Working Info, Achievements, Papers & Presentations, and Photos.
                              </p>
                            </div>
                          </div>

                          <div className="pt-1">
                            <button
                              onClick={() => {
                                setNotificationDropdownOpen(false);
                                onNavigate('dashboard');
                              }}
                              className="w-full py-2 px-3 rounded-xl neu-btn-primary text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <LayoutDashboard className="w-3.5 h-3.5" />
                              <span>Fill Details in Dashboard →</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="py-6 px-4 text-center">
                          <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                            <Check className="w-5 h-5" />
                          </div>
                          <p className="text-xs font-bold text-[#403047]">All Caught Up!</p>
                          <p className="text-[11px] text-gray-500 mt-0.5">Your academic portfolio is complete and up to date.</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Chat / Messages Button */}
              <button
                type="button"
                onClick={() => {
                  onNavigate('message');
                  setNotificationDropdownOpen(false);
                  setProfileDropdownOpen(false);
                }}
                className={`relative p-2.5 rounded-full transition-all cursor-pointer ${currentView === 'message'
                  ? 'neu-inset text-[#54258A]'
                  : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                  }`}
                title="Chat & Messages"
                aria-label="Chat & Messages"
              >
                <MessageSquare className="w-4 h-4" />
              </button>

              {/* Profile Pill Trigger Button */}
              <div className="relative" ref={profileDropdownRef}>
                <button
                  onClick={() => {
                    setProfileDropdownOpen((prev) => !prev);
                    setNotificationDropdownOpen(false);
                  }}
                  className={`inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full transition-all cursor-pointer select-none ${profileDropdownOpen || currentView === 'dashboard'
                    ? 'neu-inset text-[#54258A]'
                    : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                    }`}
                  title="Account Menu"
                  aria-expanded={profileDropdownOpen}
                >
                  <UserAvatar
                    src={currentUser.photo || currentUser.avatar}
                    name={currentUser.name}
                    alt={`Portrait of ${currentUser.name}`}
                    className="w-7 h-7 rounded-full border border-[#54258A] neu-raised-sm"
                    textClassName="text-[10px]"
                  />
                  <span className="max-w-[130px] truncate">{currentUser.name}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${profileDropdownOpen ? 'rotate-180 text-[#54258A]' : 'text-gray-400'
                      }`}
                  />
                </button>

                {/* Profile Dropdown Card */}
                {profileDropdownOpen && (
                  <div className="absolute right-0 top-full mt-2 w-72 rounded-2xl neu-raised-lg py-2 z-50 animate-fadeIn overflow-hidden">
                    {/* Faculty Header Card */}
                    <div className="px-4 py-3 border-b border-slate-200/80 flex items-center gap-3 bg-gradient-to-r from-purple-50/70 to-purple-50/40">
                      <UserAvatar
                        src={currentUser.photo || currentUser.avatar}
                        name={currentUser.name}
                        alt={`Portrait of ${currentUser.name}`}
                        className="w-10 h-10 rounded-full border-2 border-[#54258A] neu-raised-sm"
                        textClassName="text-xs"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-[#403047] truncate">{currentUser.name}</p>
                        <p className="text-xs text-gray-500 truncate">{currentUser.designation || 'Faculty Member'}</p>
                        <p className="text-[11px] text-[#54258A] truncate">{currentUser.email || currentUser.department}</p>
                      </div>
                    </div>

                    {/* Dropdown Options */}
                    <div className="p-2 space-y-1">
                      {/* Dashboard option */}
                      <button
                        onClick={() => {
                          onNavigate('dashboard');
                          setProfileDropdownOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition-all cursor-pointer ${currentView === 'dashboard'
                          ? 'bg-[#54258A] text-white shadow-sm shadow-[#54258A]/20'
                          : 'text-[#403047] hover:bg-slate-50 hover:text-[#54258A]'
                          }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${currentView === 'dashboard' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
                            }`}
                        >
                          <LayoutDashboard className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold leading-tight">Dashboard</div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 truncate ${currentView === 'dashboard' ? 'text-purple-100' : 'text-gray-400'
                              }`}
                          >
                            Edit Info, Degrees, Papers & Photos
                          </div>
                        </div>
                      </button>

                      {/* View Profile option */}
                      <button
                        onClick={() => {
                          onNavigate('profile', currentUser.username || currentUser.userId || currentUser.id);
                          setProfileDropdownOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition-all cursor-pointer ${currentView === 'profile'
                          ? 'bg-[#54258A] text-white shadow-sm shadow-[#54258A]/20'
                          : 'text-[#403047] hover:bg-slate-50 hover:text-[#54258A]'
                          }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${currentView === 'profile' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
                            }`}
                        >
                          <User className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold leading-tight">View Profile</div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 truncate ${currentView === 'profile' ? 'text-purple-100' : 'text-gray-400'
                              }`}
                          >
                            See public portfolio view
                          </div>
                        </div>
                      </button>

                      {/* Credits & Wallet option */}
                      <button
                        onClick={() => {
                          onNavigate('credits');
                          setProfileDropdownOpen(false);
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left text-sm font-semibold transition-all cursor-pointer ${currentView === 'credits'
                          ? 'bg-[#54258A] text-white shadow-sm shadow-[#54258A]/20'
                          : 'text-[#403047] hover:bg-slate-50 hover:text-[#54258A]'
                          }`}
                      >
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${currentView === 'credits' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
                            }`}
                        >
                          <Coins className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold leading-tight">Credits & Wallet</span>
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#54258A] text-white">
                              {credits} Credits
                            </span>
                          </div>
                          <div
                            className={`text-[11px] leading-tight mt-0.5 truncate ${currentView === 'credits' ? 'text-purple-100' : 'text-gray-400'
                              }`}
                          >
                            Buy & Manage Credits
                          </div>
                        </div>
                      </button>
                    </div>

                    {/* Sign Out Option */}
                    <div className="pt-1.5 mt-1 border-t border-slate-200/80 px-2">
                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          handlePerformLogout();
                        }}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-left text-sm font-semibold text-red-600 hover:bg-red-50 transition-all cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-red-50 text-red-600 shrink-0">
                          <LogOut className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-bold leading-tight">Log Out</div>
                          <div className="text-[11px] text-red-400 leading-tight mt-0.5">
                            Sign out of your account
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Direct Login Button (Primary) */}
              <button
                type="button"
                onClick={() => onNavigate('login', 'faculty')}
                className="btn-primary btn-md cursor-pointer"
              >
                <User className="w-4 h-4" aria-hidden="true" />
                <span>Login</span>
              </button>
            </>
          )}
        </div>

        {/* Mobile menu button & quick status */}
        <div className="md:hidden flex items-center gap-2">
          {isAdminActive && (
            <button
              type="button"
              onClick={() => onNavigate('admin-pp')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black neu-btn-primary text-white shadow-xs"
            >
              <Shield className="w-3 h-3" />
              <span>Admin</span>
            </button>
          )}

          {currentUser && !isAdminActive && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold neu-btn-secondary text-[#403047]"
            >
              <UserAvatar
                src={currentUser.photo || currentUser.avatar}
                name={currentUser.name}
                alt={`Portrait of ${currentUser.name}`}
                className="w-5 h-5 rounded-full border border-[#54258A]"
                textClassName="text-[9px]"
              />
              <span className="max-w-[75px] truncate">{currentUser.name.split(' ')[0]}</span>
            </button>
          )}

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            className="p-2 rounded-xl neu-btn-secondary text-[#403047] hover:text-[#54258A] focus:outline-none cursor-pointer active:scale-95 transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden px-4 pt-2 pb-6 bg-white border-b border-slate-200/80 space-y-3 animate-fadeIn">
          <button
            onClick={() => {
              onNavigate('home');
              setMobileMenuOpen(false);
            }}
            className={`w-full text-left py-2 font-bold transition-colors ${currentView === 'home' ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]' : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            Home
          </button>
          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('about');
              setMobileMenuOpen(false);
            }}
            className={`w-full text-left py-2 font-bold cursor-pointer transition-colors block ${currentView === 'about' ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]' : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            About Us
          </a>
          <button
            onClick={() => {
              onNavigate('directory');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2 py-2 font-bold transition-colors ${currentView === 'directory' || currentView === 'profile' || currentView === 'degree-info' ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]' : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            <Users className="w-4 h-4 text-[#403047]" />
            Professors Directory
          </button>

          <button
            onClick={() => {
              onNavigate('contact');
              setMobileMenuOpen(false);
            }}
            className={`w-full text-left py-2 font-bold transition-colors ${currentView === 'contact' ? 'text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047]' : 'text-[#403047] hover:text-[#403047]'
              }`}
          >
            Contact Us
          </button>

          {/* Mobile notification badge if unfilled */}
          {currentUser && isUnfilled && (
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#54258A]" />
                <span className="text-xs font-bold text-[#403047]">Portfolio Incomplete</span>
              </div>
              <p className="text-[11px] text-gray-600">
                Please fill your Degrees, Working Info, Achievements, Papers & Presentations, and Photos.
              </p>
              <button
                onClick={() => {
                  onNavigate('dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2 rounded-xl bg-[#54258A] text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Fill Details in Dashboard</span>
              </button>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200/80 flex flex-col gap-2">
            {isAdminActive ? (
              <>
                <button
                  onClick={() => {
                    onNavigate('admin-pp');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full btn-primary btn-md cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                  <span>Return to Admin Console</span>
                </button>
                <button
                  onClick={() => {
                    onNavigate('directory');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full btn-tertiary btn-md cursor-pointer"
                >
                  <Users className="w-4 h-4 text-[#54258A]" />
                  <span>Faculty Directory</span>
                </button>
                <button
                  onClick={() => {
                    if (onExitAdminView) {
                      onExitAdminView();
                    } else {
                      if (typeof window !== 'undefined') {
                        sessionStorage.removeItem('viewing_from_admin');
                        sessionStorage.removeItem('admin_pp_auth');
                        window.location.reload();
                      }
                    }
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 text-center text-sm text-red-600 font-semibold cursor-pointer"
                >
                  Exit Admin View
                </button>
              </>
            ) : currentUser ? (
              <>
                <button
                  onClick={() => {
                    onNavigate('dashboard');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-full border transition-colors font-bold ${currentView === 'dashboard'
                    ? 'border-[#54258A] bg-slate-50 text-[#54258A]'
                    : 'border-purple-300 text-[#403047]'
                    }`}
                >
                  <LayoutDashboard className="w-4 h-4 text-[#54258A]" />
                  Faculty Dashboard ({currentUser.name})
                </button>
                <button
                  onClick={() => {
                    onNavigate('profile', currentUser.username || currentUser.userId || currentUser.id);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-700"
                >
                  <User className="w-4 h-4 text-[#54258A]" />
                  View Public Profile
                </button>
                <button
                  onClick={() => {
                    onNavigate('message');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-center gap-2 py-2 rounded-full border border-gray-200 text-sm font-semibold text-gray-700 ${currentView === 'message' ? 'border-[#54258A] bg-slate-50 text-[#54258A]' : ''}`}
                >
                  <MessageSquare className="w-4 h-4 text-[#54258A]" />
                  Chat & Messages
                </button>
                <button
                  onClick={() => {
                    onNavigate('credits');
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-5 py-2.5 rounded-full border transition-colors font-bold ${currentView === 'credits'
                    ? 'border-[#54258A] bg-slate-50 text-[#54258A]'
                    : 'border-purple-300 text-[#403047]'
                    }`}
                >
                  <div className="flex items-center gap-2 text-sm">
                    <Coins className="w-4 h-4 text-[#54258A]" />
                    <span>Credits & Wallet</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#54258A] text-white text-xs font-black">
                    {credits}
                  </span>
                </button>
                <button
                  onClick={() => {
                    handlePerformLogout();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full py-2 text-center text-sm text-red-600 font-semibold"
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider px-1">
                    Select Sign In Portal:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      onClick={() => {
                        onNavigate('login', 'faculty');
                        setMobileMenuOpen(false);
                      }}
                      className="flex flex-col items-center justify-center p-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-[11px] font-black text-[#403047] active:scale-95"
                    >
                      <GraduationCap className="w-4 h-4 text-[#54258A] mb-1" />
                      Faculty
                    </button>
                    <button
                      onClick={() => {
                        onNavigate('login', 'candidate');
                        setMobileMenuOpen(false);
                      }}
                      className="flex flex-col items-center justify-center p-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-[11px] font-black text-[#403047] active:scale-95"
                    >
                      <User className="w-4 h-4 text-[#54258A] mb-1" />
                      Candidate
                    </button>
                    <button
                      onClick={() => {
                        onNavigate('login', 'organisation');
                        setMobileMenuOpen(false);
                      }}
                      className="flex flex-col items-center justify-center p-2.5 rounded-2xl border border-slate-200 bg-slate-50/50 text-[11px] font-black text-[#403047] active:scale-95"
                    >
                      <Building2 className="w-4 h-4 text-[#54258A] mb-1" />
                      Organisation
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('login', 'faculty');
                    setMobileMenuOpen(false);
                  }}
                  className="btn-primary btn-md w-full justify-center cursor-pointer"
                >
                  <User className="w-4 h-4" aria-hidden="true" />
                  <span>Login</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
