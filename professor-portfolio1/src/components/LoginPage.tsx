import React, { useState, useEffect, useRef } from 'react';
import { Lock, User, GraduationCap, Building2, Eye, EyeOff, AlertCircle, Loader2, ChevronDown } from 'lucide-react';
import { Professor } from '../types';
import { setAuthToken } from '../utils/authService';
import { AuthPageBackground } from './AuthPageBackground';
import { DEMO_ACCOUNTS_DATA, toDemoProfessorProfile } from '../config/demoAccounts';

export type LoginRoleType = 'faculty' | 'candidate' | 'organisation';

interface DemoAccountOption {
  id: string;
  displayName: string;
  username: string;
  password: string;
  initials: string;
}

const ROLE_DISPLAY_NAMES: Record<LoginRoleType, string> = {
  candidate: 'Candidate',
  faculty: 'Faculty',
  organisation: 'Organisation'
};

interface LoginPageProps {
  initialRole?: LoginRoleType;
  onLoginSuccess: (user: Professor, smsMessage?: string) => void;
  onNavigateHome: () => void;
  onNavigateRegister: () => void;
  onNavigateContact?: () => void;
}

const ROLE_OPTIONS: Array<{
  id: LoginRoleType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'candidate', label: 'Candidate', icon: User },
  { id: 'faculty', label: 'Faculty', icon: GraduationCap },
  { id: 'organisation', label: 'Organisation', icon: Building2 }
];

function getInitialSelectedRole(): { role: LoginRoleType | null; rememberMe: boolean } {
  if (typeof window === 'undefined') return { role: null, rememberMe: false };

  const params = new URLSearchParams(window.location.search);
  const urlRole = params.get('role')?.toLowerCase();
  if (urlRole === 'candidate' || urlRole === 'faculty' || urlRole === 'organisation') {
    return { role: urlRole, rememberMe: false };
  }
  if (urlRole === 'organization') {
    return { role: 'organisation', rememberMe: false };
  }

  try {
    const remembered = localStorage.getItem('pp_remember_me') === 'true';
    const savedRole = localStorage.getItem('pp_last_role');
    if (
      remembered &&
      (savedRole === 'candidate' || savedRole === 'faculty' || savedRole === 'organisation')
    ) {
      return { role: savedRole, rememberMe: true };
    }
  } catch {
    // ignore storage errors
  }

  return { role: null, rememberMe: false };
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onNavigateRegister,
  onNavigateContact
}) => {
  const initial = getInitialSelectedRole();
  const [selectedRole, setSelectedRole] = useState<LoginRoleType | null>(initial.role);
  const [rememberMe, setRememberMe] = useState<boolean>(initial.rememberMe);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Demo mode & dropdown state
  const [demoModeEnabled, setDemoModeEnabled] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccountOption[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeDemoIndex, setActiveDemoIndex] = useState(-1);
  const [keyboardNavigating, setKeyboardNavigating] = useState(false);
  const [hasTypedFilter, setHasTypedFilter] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);

  const usernameInputRef = useRef<HTMLInputElement>(null);
  const usernameWrapperRef = useRef<HTMLDivElement>(null);
  const roleButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const suppressNextSubmitRef = useRef(false);

  useEffect(() => {
    try {
      if (rememberMe && selectedRole) {
        localStorage.setItem('pp_remember_me', 'true');
        localStorage.setItem('pp_last_role', selectedRole);
      } else if (!rememberMe) {
        localStorage.removeItem('pp_remember_me');
        localStorage.removeItem('pp_last_role');
      }
    } catch {
      // ignore
    }
  }, [rememberMe, selectedRole]);

  useEffect(() => {
    let cancelled = false;
    const isStaticDemoEnabled = import.meta.env.VITE_DEMO_MODE === 'true';
    const roleToQuery: LoginRoleType = selectedRole || 'faculty';
    const applyStaticDemo = () => {
      if (cancelled) return;
      if (isStaticDemoEnabled) {
        setDemoModeEnabled(true);
        setDemoAccounts(
          selectedRole
            ? DEMO_ACCOUNTS_DATA.filter((a) => a.role === selectedRole).map((a) => ({
                id: a.id,
                displayName: a.displayName,
                username: a.username,
                password: a.password,
                initials: a.initials
              }))
            : []
        );
      } else {
        setDemoModeEnabled(false);
        setDemoAccounts([]);
        setDropdownOpen(false);
      }
    };

    fetch(`/api/auth/demo-accounts?role=${encodeURIComponent(roleToQuery)}`)
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) {
          applyStaticDemo();
          return;
        }
        if (!res.ok) {
          if (!cancelled) {
            setDemoModeEnabled(false);
            setDemoAccounts([]);
            setDropdownOpen(false);
          }
          return;
        }
        const data = await res.json();
        if (!cancelled && data?.demoMode && Array.isArray(data.accounts)) {
          setDemoModeEnabled(true);
          setDemoAccounts(selectedRole ? data.accounts : []);
        }
      })
      .catch(() => {
        applyStaticDemo();
      });
    return () => {
      cancelled = true;
    };
  }, [selectedRole]);

  const updatePopoverDirection = () => {
    if (typeof window === 'undefined' || !usernameInputRef.current) return;
    const rect = usernameInputRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    setOpenUpward(spaceBelow < 260 && spaceAbove > 260);
  };

  const openPopover = () => {
    if (!demoModeEnabled || !selectedRole) return;
    updatePopoverDirection();
    setDropdownOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = (event: PointerEvent) => {
      if (
        usernameWrapperRef.current &&
        !usernameWrapperRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
        setActiveDemoIndex(-1);
        setKeyboardNavigating(false);
      }
    };
    document.addEventListener('pointerdown', handleClickOutside);
    return () => document.removeEventListener('pointerdown', handleClickOutside);
  }, []);

  const filteredDemoAccounts = React.useMemo(() => {
    if (!demoModeEnabled || !selectedRole) return [];
    if (!hasTypedFilter) return demoAccounts;
    const q = username.trim().toLowerCase();
    if (!q) return demoAccounts;
    return demoAccounts.filter(
      (acc) =>
        acc.displayName.toLowerCase().includes(q) ||
        acc.username.toLowerCase().includes(q)
    );
  }, [demoModeEnabled, selectedRole, demoAccounts, username, hasTypedFilter]);

  const showDemoDropdown =
    demoModeEnabled && Boolean(selectedRole) && dropdownOpen && demoAccounts.length > 0;

  const selectDemoAccount = (acc: DemoAccountOption, fromKeyboard = false) => {
    if (fromKeyboard) {
      suppressNextSubmitRef.current = true;
      window.setTimeout(() => {
        suppressNextSubmitRef.current = false;
      }, 150);
    }
    setUsername(acc.username);
    setPassword(acc.password);
    setHasTypedFilter(false);
    setError(null);
    setDropdownOpen(false);
    setActiveDemoIndex(-1);
    setKeyboardNavigating(false);
  };

  const selectRole = (role: LoginRoleType) => {
    const roleChanged = selectedRole !== role;
    if (roleChanged) {
      setUsername('');
      setPassword('');
      setHasTypedFilter(false);
    }
    setDropdownOpen(false);
    setActiveDemoIndex(-1);
    setKeyboardNavigating(false);
    setSelectedRole(role);
    if (error) setError(null);
  };

  const handleRoleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const total = ROLE_OPTIONS.length;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (idx + 1) % total;
      selectRole(ROLE_OPTIONS[next].id);
      roleButtonRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      const prev = (idx - 1 + total) % total;
      selectRole(ROLE_OPTIONS[prev].id);
      roleButtonRefs.current[prev]?.focus();
    } else if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      selectRole(ROLE_OPTIONS[idx].id);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (suppressNextSubmitRef.current) {
      suppressNextSubmitRef.current = false;
      return;
    }
    if (loading || !selectedRole || !username.trim() || !password.trim()) return;

    setLoading(true);
    setError(null);
    setForgotNotice(null);
    setDropdownOpen(false);
    setActiveDemoIndex(-1);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: selectedRole,
          username: username.trim(),
          password: password.trim()
        })
      });

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        if (import.meta.env.VITE_DEMO_MODE === 'true') {
          const cleanId = username.trim().toLowerCase();
          const cleanPw = password.trim();
          const match = DEMO_ACCOUNTS_DATA.find(
            (a) =>
              a.role === selectedRole &&
              (a.username.toLowerCase() === cleanId || a.email.toLowerCase() === cleanId) &&
              a.password === cleanPw
          );
          if (!match) {
            setError('Incorrect username, password or role. Please check and try again.');
            return;
          }
          onLoginSuccess(toDemoProfessorProfile(match));
          return;
        }
        setError('Cannot reach server, try again');
        return;
      }

      const data = await res.json();
      if (res.status === 429) {
        setError(data.error || 'Too many failed login attempts. Locked for 15 minutes.');
        return;
      }

      if (!res.ok || !data.professor) {
        setError('Incorrect username, password or role. Please check and try again.');
        return;
      }

      if (data.token) {
        setAuthToken(data.token);
      }
      onLoginSuccess(data.professor);
    } catch {
      setError('Cannot reach server, try again');
    } finally {
      setLoading(false);
    }
  };

  const identifierLabel =
    selectedRole === 'organisation' ? 'Official email or username' : 'Username or Gmail';
  const identifierPlaceholder =
    selectedRole === 'organisation'
      ? demoModeEnabled
        ? 'Official email or username (Press ↓ for demo)'
        : 'Enter official email or username'
      : demoModeEnabled
        ? 'Username or Gmail (Press ↓ for demo)'
        : 'Enter username or Gmail';

  const canSubmit = !loading && Boolean(selectedRole) && Boolean(username.trim()) && Boolean(password.trim());

  return (
    <AuthPageBackground fullScreen className="px-4 py-4 sm:py-6">
      <style>{`
        @keyframes ppPopoverIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
      <div className="relative w-full max-w-[460px] mx-auto bg-white/95 backdrop-blur-[12px] rounded-3xl border border-[#D8C7E8] shadow-[0_24px_56px_rgba(60,20,110,0.22)] p-5 sm:p-[28px] overflow-visible">
        {/* Quiet Demo mode pill on top edge of card */}
        {demoModeEnabled && (
          <span
            className="absolute -top-3 right-6 z-10 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F4F0FA] text-[#5B5570] border border-[#E4DAF2] shadow-sm"
            aria-label="Demo mode active"
          >
            Demo mode
          </span>
        )}

        {/* Heading & Subtitle */}
        <div>
          <h1 className="text-[28px] font-black text-[#403047] tracking-tight leading-tight mb-1">
            Welcome back
          </h1>
          <p className="text-[14px] text-[#4B4352] font-medium mb-5">
            Log in to your Professor Portfolio account
          </p>
        </div>

        {/* Role Selection Segmented Control */}
        <div className="mb-4">
          <span id="login-role-label" className="block text-[12px] font-medium text-[#5B5570] mb-2">
            I am logging in as
          </span>
          <div
            role="radiogroup"
            aria-labelledby="login-role-label"
            className="bg-[#F4F0FA] rounded-[12px] p-1 grid grid-cols-3 gap-1"
          >
            {ROLE_OPTIONS.map((opt, idx) => {
              const Icon = opt.icon;
              const isSelected = selectedRole === opt.id;
              const tabIndex = selectedRole ? (isSelected ? 0 : -1) : idx === 0 ? 0 : -1;

              return (
                <button
                  key={opt.id}
                  ref={(el) => {
                    roleButtonRefs.current[idx] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  tabIndex={tabIndex}
                  onClick={() => selectRole(opt.id)}
                  onKeyDown={(e) => handleRoleKeyDown(e, idx)}
                  className={`min-h-[44px] px-2 py-1.5 rounded-[9px] text-[13px] sm:text-[14px] flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 text-center leading-tight transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
                    isSelected
                      ? 'bg-[#54258A] text-white font-bold shadow-sm'
                      : 'bg-transparent text-[#403047] font-semibold hover:bg-white/70'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" aria-hidden="true" />
                  <span className="break-words">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username or Gmail / Official email */}
          <div ref={usernameWrapperRef} className="relative">
            <label htmlFor="login-identifier" className="block text-[13px] font-semibold text-[#403047] mb-3">
              {identifierLabel}
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
              <input
                ref={usernameInputRef}
                id="login-identifier"
                type="text"
                autoComplete="username"
                disabled={!selectedRole}
                role={demoModeEnabled && selectedRole ? 'combobox' : undefined}
                aria-autocomplete={demoModeEnabled && selectedRole ? 'list' : undefined}
                aria-expanded={demoModeEnabled && selectedRole ? showDemoDropdown : undefined}
                aria-controls={demoModeEnabled && selectedRole ? 'demo-accounts-listbox' : undefined}
                aria-activedescendant={
                  showDemoDropdown && activeDemoIndex >= 0 && filteredDemoAccounts[activeDemoIndex]
                    ? `demo-option-${filteredDemoAccounts[activeDemoIndex].id}`
                    : undefined
                }
                placeholder={selectedRole ? identifierPlaceholder : 'Select a role above first'}
                value={username}
                onPointerDown={() => {
                  openPopover();
                }}
                onClick={() => {
                  openPopover();
                }}
                onBlur={(e) => {
                  if (
                    usernameWrapperRef.current &&
                    e.relatedTarget &&
                    usernameWrapperRef.current.contains(e.relatedTarget as Node)
                  ) {
                    return;
                  }
                  setDropdownOpen(false);
                  setActiveDemoIndex(-1);
                  setKeyboardNavigating(false);
                }}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setHasTypedFilter(true);
                  if (error) setError(null);
                  if (demoModeEnabled && selectedRole) {
                    updatePopoverDirection();
                    setDropdownOpen(true);
                    setActiveDemoIndex(-1);
                    setKeyboardNavigating(false);
                  }
                }}
                onKeyDown={(e) => {
                  if (!demoModeEnabled || !selectedRole) return;
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setKeyboardNavigating(true);
                    if (!dropdownOpen) {
                      updatePopoverDirection();
                      setDropdownOpen(true);
                      setActiveDemoIndex(filteredDemoAccounts.length > 0 ? 0 : -1);
                    } else if (filteredDemoAccounts.length > 0) {
                      setActiveDemoIndex((prev) => (prev + 1) % filteredDemoAccounts.length);
                    }
                  } else if (e.key === 'ArrowUp') {
                    if (!dropdownOpen || filteredDemoAccounts.length === 0) return;
                    e.preventDefault();
                    setKeyboardNavigating(true);
                    setActiveDemoIndex((prev) =>
                      prev <= 0 ? filteredDemoAccounts.length - 1 : prev - 1
                    );
                  } else if (e.key === 'Enter') {
                    if (
                      showDemoDropdown &&
                      activeDemoIndex >= 0 &&
                      filteredDemoAccounts[activeDemoIndex]
                    ) {
                      e.preventDefault();
                      e.stopPropagation();
                      selectDemoAccount(filteredDemoAccounts[activeDemoIndex], true);
                    }
                  } else if (e.key === 'Escape') {
                    if (dropdownOpen) {
                      e.preventDefault();
                      setDropdownOpen(false);
                      setActiveDemoIndex(-1);
                      setKeyboardNavigating(false);
                    }
                  } else if (e.key === 'Tab') {
                    setDropdownOpen(false);
                    setActiveDemoIndex(-1);
                    setKeyboardNavigating(false);
                  }
                }}
                className={`w-full h-[46px] pl-10 ${demoModeEnabled && selectedRole ? 'pr-10' : 'pr-3.5'} py-2 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-[12px] text-sm text-[#403047] placeholder-gray-500 disabled:bg-slate-100 disabled:text-gray-400 disabled:cursor-not-allowed focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all`}
              />
              {demoModeEnabled && selectedRole && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Toggle demo accounts"
                  onPointerDown={(e) => {
                    e.preventDefault();
                  }}
                  onClick={() => {
                    usernameInputRef.current?.focus();
                    if (dropdownOpen) {
                      setDropdownOpen(false);
                      setActiveDemoIndex(-1);
                    } else {
                      openPopover();
                    }
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#595160] hover:text-[#54258A] cursor-pointer rounded"
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform duration-150 ${showDemoDropdown ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              )}
            </div>

            {showDemoDropdown && selectedRole && (
              <div
                onPointerDown={(e) => {
                  e.preventDefault();
                }}
                style={{ animation: 'ppPopoverIn 120ms ease-out' }}
                className={`absolute left-0 right-0 ${
                  openUpward ? 'bottom-full mb-[6px]' : 'top-full mt-[6px]'
                } z-50 w-full bg-white border border-[#E4DAF2] rounded-[12px] shadow-[0_12px_32px_rgba(60,20,110,0.16)] p-[6px]`}
              >
                <div className="flex items-center justify-between p-2 border-b border-[#EFEAF5]">
                  <span className="text-[12px] font-medium text-[#5B5570] uppercase tracking-[0.04em]">
                    Demo accounts
                  </span>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3EDFB] text-[#54258A]">
                    {ROLE_DISPLAY_NAMES[selectedRole]}
                  </span>
                </div>
                <ul
                  id="demo-accounts-listbox"
                  role="listbox"
                  aria-label={`Demo accounts for ${ROLE_DISPLAY_NAMES[selectedRole]}`}
                  className="max-h-[200px] sm:max-h-[220px] overflow-y-auto pt-1 space-y-0.5"
                >
                  {filteredDemoAccounts.length === 0 ? (
                    <li className="px-3 py-3 text-center text-[13px] font-medium text-[#5B5570]">
                      No demo accounts match
                    </li>
                  ) : (
                    filteredDemoAccounts.map((acc, idx) => {
                      const isActive = idx === activeDemoIndex;
                      return (
                        <li
                          key={acc.id}
                          id={`demo-option-${acc.id}`}
                          role="option"
                          aria-selected={isActive}
                          onPointerDown={(e) => {
                            e.preventDefault();
                            selectDemoAccount(acc);
                          }}
                          onMouseEnter={() => {
                            setKeyboardNavigating(false);
                            setActiveDemoIndex(idx);
                          }}
                          className={`relative h-12 min-h-[48px] px-2.5 rounded-[8px] flex items-center gap-3 cursor-pointer overflow-hidden transition-colors ${
                            isActive
                              ? `bg-[#F3EDFB] shadow-[inset_3px_0_0_#54258A] ${
                                  keyboardNavigating ? 'ring-2 ring-inset ring-[#54258A]' : ''
                                }`
                              : 'hover:bg-[#F3EDFB]'
                          }`}
                        >
                          <span
                            className="w-8 h-8 rounded-full bg-[#54258A] text-white text-[12px] font-bold flex items-center justify-center shrink-0"
                            aria-hidden="true"
                          >
                            {acc.initials}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[14px] font-semibold text-[#403047] truncate leading-tight">
                              {acc.displayName}
                            </span>
                            <span className="block text-[12px] text-[#5B5570] truncate leading-tight mt-0.5">
                              {acc.username}
                            </span>
                          </span>
                        </li>
                      );
                    })
                  )}
                </ul>
              </div>
            )}
          </div>

          {/* Password field with single eye icon + Remember me & Forgot password? */}
          <div>
            <label htmlFor="login-password" className="block text-[13px] font-semibold text-[#403047] mb-3">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                disabled={!selectedRole}
                placeholder={selectedRole ? 'Enter your password' : 'Select a role above first'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (error) setError(null);
                }}
                className="w-full h-[46px] pl-10 pr-11 py-2 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-[12px] text-sm text-[#403047] placeholder-gray-500 disabled:bg-slate-100 disabled:text-gray-400 disabled:cursor-not-allowed focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all"
              />
              <button
                type="button"
                tabIndex={-1}
                disabled={!selectedRole}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595160] hover:text-[#54258A] disabled:opacity-40 p-1 cursor-pointer"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <div className="flex items-center justify-between mt-3">
              <label className="inline-flex items-center gap-1.5 text-[13px] text-[#4B4352] font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 accent-[#54258A] rounded cursor-pointer"
                />
                <span>Remember me</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  if (onNavigateContact) {
                    onNavigateContact();
                  } else {
                    setForgotNotice('Contact your administrator or academic desk to reset your password.');
                  }
                }}
                className="text-[13px] font-bold text-[#54258A] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
              >
                Forgot password?
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-xs font-semibold text-red-700 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </p>
          )}

          {forgotNotice && (
            <p role="status" className="text-xs font-medium text-[#4B4352] bg-[#F7F4FB] p-2.5 rounded-xl border border-[#EAE6ED]">
              {forgotNotice}
            </p>
          )}

          {/* Login Button */}
          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-[48px] py-2.5 px-4 rounded-[12px] bg-[#54258A] hover:bg-[#461E74] active:scale-[0.99] text-white font-semibold text-[16px] transition-all cursor-pointer disabled:opacity-45 disabled:hover:bg-[#54258A] disabled:active:scale-100 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{loading ? 'Logging in...' : 'Login'}</span>
          </button>
        </form>

        {/* "or" Divider */}
        <div className="relative flex items-center my-3">
          <div className="flex-grow border-t border-[#EAE6ED]" />
          <span className="px-3 text-[13px] font-medium text-[#5B5570]">or</span>
          <div className="flex-grow border-t border-[#EAE6ED]" />
        </div>

        {/* Secondary Create new account Button */}
        <button
          type="button"
          onClick={onNavigateRegister}
          style={{ border: '1.5px solid #54258A' }}
          className="w-full h-[46px] py-2.5 px-4 rounded-[12px] bg-white text-[#54258A] hover:bg-[#F5F0FA] font-bold text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
        >
          Create new account
        </button>
      </div>
    </AuthPageBackground>
  );
};

export default LoginPage;
