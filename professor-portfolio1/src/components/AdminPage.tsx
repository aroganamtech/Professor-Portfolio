import React, { useState } from 'react';
import { Lock, Eye, EyeOff, ArrowLeft, ShieldCheck, KeyRound } from 'lucide-react';
import { Logo } from './Logo';
import { AdminPortal, AdminSessionUser } from './admin/AdminPortal';
import { Button, Card } from '../design-system';

interface AdminPageProps {
  onNavigateHome: () => void;
  onNavigateProfile?: (professorId: string) => void;
}

export const AdminPage: React.FC<AdminPageProps> = ({ onNavigateHome }) => {
  const [adminToken, setAdminToken] = useState<string>(() => {
    try {
      return sessionStorage.getItem('admin_pp_token') || '';
    } catch {
      return '';
    }
  });

  const [adminUser, setAdminUser] = useState<AdminSessionUser | null>(() => {
    try {
      const raw = sessionStorage.getItem('admin_pp_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const [mustChangePassword, setMustChangePassword] = useState(false);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [requires2FA, setRequires2FA] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Password change state
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          email: email.trim(),
          password,
          totpCode: requires2FA ? totpCode.trim() : undefined
        })
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        if (
          import.meta.env.VITE_DEMO_MODE === 'true' &&
          email.trim().toLowerCase() === 'admin@professorportfolio.in' &&
          password === '123456'
        ) {
          const demoAdmin: AdminSessionUser = {
            id: 'admin-super',
            name: 'Super Admin',
            email: 'admin@professorportfolio.in',
            role: 'super_admin'
          };
          sessionStorage.setItem('admin_pp_auth', 'true');
          sessionStorage.setItem('admin_pp_token', 'demo-admin-static');
          sessionStorage.setItem('admin_pp_user', JSON.stringify(demoAdmin));
          setAdminToken('demo-admin-static');
          setAdminUser(demoAdmin);
          setMustChangePassword(false);
          return;
        }
        setError('Invalid credentials.');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        if (data.requires2FA) {
          setRequires2FA(true);
          setError('Enter the 6-digit code from your authenticator app.');
        } else {
          setError(data.error || 'Invalid credentials.');
        }
        return;
      }

      sessionStorage.setItem('admin_pp_auth', 'true');
      sessionStorage.setItem('admin_pp_token', data.token);
      sessionStorage.setItem('admin_pp_user', JSON.stringify(data.admin));
      setAdminToken(data.token);
      setAdminUser(data.admin);
      setMustChangePassword(Boolean(data.admin?.mustChangePassword));
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Passwords do not match.');
      return;
    }
    setChangingPwd(true);
    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-token': adminToken
        },
        credentials: 'include',
        body: JSON.stringify({ newPassword })
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to update password.');
        return;
      }
      setMustChangePassword(false);
      if (adminUser) {
        const updated = { ...adminUser };
        sessionStorage.setItem('admin_pp_user', JSON.stringify(updated));
        setAdminUser(updated);
      }
    } catch {
      setError('Network error while updating password.');
    } finally {
      setChangingPwd(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: adminToken ? { 'x-admin-token': adminToken } : {},
        credentials: 'include'
      });
    } catch {
      // ignore
    }
    try {
      sessionStorage.removeItem('admin_pp_auth');
      sessionStorage.removeItem('admin_pp_token');
      sessionStorage.removeItem('admin_pp_user');
    } catch {
      // ignore
    }
    setAdminToken('');
    setAdminUser(null);
    setMustChangePassword(false);
    setPassword('');
    setTotpCode('');
    setRequires2FA(false);
  };

  // Forced password change screen
  if (adminToken && adminUser && mustChangePassword) {
    return (
      <div className="min-h-screen bg-[#F7F5FB] flex items-center justify-center p-4">
        <Card padding="lg" className="w-full max-w-md space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[12px] bg-[#F3EDFB] text-[#52268A] flex items-center justify-center">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-[18px] font-bold text-[#2B1F3D]">Set a New Admin Password</h1>
              <p className="text-[13px] text-[#5B5570]">First-time sign-in requires changing the default password.</p>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-[12px] bg-[#FCEAEA] border border-[#F5C6CB] text-[13px] text-[#C0262D] font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleChangePassword} className="space-y-3">
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 px-3 rounded-[12px] border border-[#E4DAF2] text-[14px]"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-[#5B5570] mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full h-11 px-3 rounded-[12px] border border-[#E4DAF2] text-[14px]"
              />
            </div>
            <Button type="submit" variant="primary" loading={changingPwd} className="w-full !h-11">
              Update Password & Enter Portal
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // Authenticated Admin Portal
  if (adminToken && adminUser) {
    return (
      <AdminPortal
        adminToken={adminToken}
        adminUser={adminUser}
        onOpenPublicSite={onNavigateHome}
        onSignOut={handleSignOut}
      />
    );
  }

  // Admin Sign-In Gate
  return (
    <div className="min-h-screen bg-[#F7F5FB] flex flex-col justify-center items-center p-4 relative">
      <button
        type="button"
        onClick={onNavigateHome}
        aria-label="Return to Home"
        className="absolute top-5 left-5 inline-flex items-center gap-2 h-10 px-3.5 rounded-[12px] bg-white border border-[#E4DAF2] text-[13px] font-semibold text-[#2B1F3D] hover:bg-[#F3EDFB] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Site
      </button>

      <Card padding="lg" className="w-full max-w-[440px] space-y-5">
        <div className="flex flex-col items-center text-center gap-2">
          <Logo size="md" showText />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F3EDFB] text-[#52268A] text-[12px] font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Administration
          </div>
          <h1 className="text-[22px] font-bold text-[#2B1F3D] mt-1">Admin Sign In</h1>
          <p className="text-[13px] text-[#5B5570]">Sign in with your named administrator account.</p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-[12px] bg-[#FCEAEA] border border-[#F5C6CB] text-[13px] text-[#C0262D] font-medium"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="admin-email" className="block text-[12px] font-semibold text-[#5B5570] mb-1">
              Admin Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@professorportfolio.in"
              className="w-full h-11 px-3.5 rounded-[12px] border border-[#E4DAF2] text-[14px] text-[#2B1F3D] focus:outline-none focus:border-[#52268A]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-[12px] font-semibold text-[#5B5570] mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#5B5570] absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-10 pr-10 rounded-[12px] border border-[#E4DAF2] text-[14px] text-[#2B1F3D] focus:outline-none focus:border-[#52268A]"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5B5570] hover:text-[#2B1F3D] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {requires2FA && (
            <div>
              <label htmlFor="admin-totp" className="block text-[12px] font-semibold text-[#5B5570] mb-1">
                2FA Authenticator Code
              </label>
              <input
                id="admin-totp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit code"
                className="w-full h-11 px-3.5 rounded-[12px] border border-[#E4DAF2] text-[14px] tracking-widest font-mono"
              />
            </div>
          )}

          <Button type="submit" variant="primary" loading={loading} className="w-full !h-11">
            Sign in to Admin Portal
          </Button>
        </form>
      </Card>
    </div>
  );
};
