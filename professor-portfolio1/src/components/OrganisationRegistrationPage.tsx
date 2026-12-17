import React, { useState, useEffect } from 'react';
import {
  Home,
  ChevronRight,
  Building2,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  AtSign,
  Upload,
  Loader2
} from 'lucide-react';
import { Professor } from '../types';
import { RegistrationStepTracker, ORGANISATION_STEPS } from './RegistrationStepTracker';
import { checkUsername, sendOtp, verifyOtp, setAuthToken } from '../utils/authService';
import { AuthPageBackground } from './AuthPageBackground';

interface OrganisationRegistrationPageProps {
  onNavigateHome: () => void;
  onNavigateLogin: () => void;
  onChangeRole: () => void;
  onRegisterSuccess: (user: Professor) => void;
}

export const OrganisationRegistrationPage: React.FC<OrganisationRegistrationPageProps> = ({
  onNavigateHome,
  onNavigateLogin,
  onChangeRole,
  onRegisterSuccess
}) => {
  const [draftId] = useState<string>(() => {
    try {
      const existing = sessionStorage.getItem('pp_org_draft_id');
      if (existing) return existing;
      const id = `org-draft-${Date.now()}`;
      sessionStorage.setItem('pp_org_draft_id', id);
      return id;
    } catch {
      return `org-draft-${Date.now()}`;
    }
  });

  const [step, setStep] = useState<number>(1);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [createdOrgUser, setCreatedOrgUser] = useState<Professor | null>(null);

  // Step 1: Organisation Account
  const [organisationName, setOrganisationName] = useState('');
  const [organisationType, setOrganisationType] = useState<'College' | 'University' | 'School' | 'Company' | 'Other'>('University');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameMsg, setUsernameMsg] = useState('');
  const [email, setEmail] = useState('');
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Step 2: Registration Details
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [yearEstablished, setYearEstablished] = useState('');
  const [website, setWebsite] = useState('');
  const [logoName, setLogoName] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');

  // Step 3: Address
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');

  // Step 4: Contact Person
  const [contactName, setContactName] = useState('');
  const [contactDesignation, setContactDesignation] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`/api/register/draft/${encodeURIComponent(draftId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.draft?.data) {
          const d = res.draft.data;
          if (d.organisationName) setOrganisationName(d.organisationName);
          if (d.organisationType) setOrganisationType(d.organisationType);
          if (d.username) setUsername(d.username);
          if (d.email) setEmail(d.email);
          if (d.phone) setPhone(d.phone);
          if (d.registrationNumber) setRegistrationNumber(d.registrationNumber);
          if (d.yearEstablished) setYearEstablished(d.yearEstablished);
          if (d.website) setWebsite(d.website);
          if (d.street) setStreet(d.street);
          if (d.city) setCity(d.city);
          if (d.stateName) setStateName(d.stateName);
          if (d.pinCode) setPinCode(d.pinCode);
          if (d.contactName) setContactName(d.contactName);
          if (d.contactDesignation) setContactDesignation(d.contactDesignation);
          if (d.contactPhone) setContactPhone(d.contactPhone);
          if (d.contactEmail) setContactEmail(d.contactEmail);
          if (res.draft.step && res.draft.step > 1 && res.draft.step <= 5) {
            setStep(res.draft.step);
          }
        }
      })
      .catch(() => {});
  }, [draftId]);

  const saveDraftToServer = async (nextStep: number) => {
    try {
      await fetch('/api/register/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draftId,
          role: 'organisation',
          step: nextStep,
          data: {
            organisationName,
            organisationType,
            username,
            email,
            phone,
            registrationNumber,
            yearEstablished,
            website,
            street,
            city,
            stateName,
            pinCode,
            contactName,
            contactDesignation,
            contactPhone,
            contactEmail
          }
        })
      });
    } catch {}
  };

  useEffect(() => {
    const trimmed = username.trim().toLowerCase();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameMsg('');
      return;
    }
    if (!/^[a-z0-9_.]{1,30}$/.test(trimmed) || /\.\./.test(trimmed) || trimmed.startsWith('.') || trimmed.endsWith('.')) {
      setUsernameStatus('invalid');
      setUsernameMsg('Use 1-30 letters, numbers, underscores or dots.');
      return;
    }
    setUsernameStatus('checking');
    const timer = window.setTimeout(async () => {
      const res = await checkUsername(trimmed);
      if (res.exists) {
        setUsernameStatus('taken');
        setUsernameMsg('This username is already taken.');
      } else if (res.error) {
        setUsernameStatus('invalid');
        setUsernameMsg(res.error);
      } else {
        setUsernameStatus('available');
        setUsernameMsg('Username is available!');
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [username]);

  const handleSendOtp = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrors((p) => ({ ...p, email: 'Please enter a valid official email address.' }));
      return;
    }
    setIsSendingOtp(true);
    setErrors((p) => ({ ...p, email: '' }));
    try {
      const res = await sendOtp(cleanEmail, phone, 'organisation');
      setOtpSessionId(res.sessionId);
      setOtpSent(true);
    } catch (err: any) {
      setErrors((p) => ({ ...p, email: err?.message || 'Failed to send OTP.' }));
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (enteredOtp.length !== 6) return;
    setIsVerifyingOtp(true);
    setErrors((p) => ({ ...p, otp: '' }));
    try {
      await verifyOtp(otpSessionId || '', enteredOtp);
      setIsEmailVerified(true);
    } catch (err: any) {
      setErrors((p) => ({ ...p, otp: err?.message || 'Invalid OTP.' }));
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const validateStep1 = (): boolean => {
    const next: Record<string, string> = {};
    if (!organisationName.trim()) next.organisationName = 'Organisation name is required.';
    if (!username.trim() || usernameStatus === 'taken' || usernameStatus === 'invalid') {
      next.username = usernameMsg || 'Valid unique username is required.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Valid official email is required.';
    if (!isEmailVerified) next.email = 'Verify official email with OTP before continuing.';
    if (phone.replace(/[^0-9]/g, '').length !== 10) next.phone = 'Enter a valid 10-digit contact phone.';
    if (!/^\d{6}$/.test(password)) next.password = 'Password must be exactly 6 numeric digits.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = (): boolean => {
    const next: Record<string, string> = {};
    if (!registrationNumber.trim()) next.registrationNumber = 'Registration or affiliation number is required.';
    if (!/^\d{4}$/.test(yearEstablished.trim())) next.yearEstablished = 'Enter a valid 4-digit year.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep3 = (): boolean => {
    const next: Record<string, string> = {};
    if (!street.trim()) next.street = 'Street address is required.';
    if (!city.trim()) next.city = 'City is required.';
    if (!stateName.trim()) next.stateName = 'State is required.';
    if (!/^\d{6}$/.test(pinCode.trim())) next.pinCode = 'Enter a valid 6-digit PIN code.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep4 = (): boolean => {
    const next: Record<string, string> = {};
    if (!contactName.trim()) next.contactName = 'Contact person name is required.';
    if (!contactDesignation.trim()) next.contactDesignation = 'Designation is required.';
    if (contactPhone.replace(/[^0-9]/g, '').length !== 10) next.contactPhone = 'Enter a valid 10-digit direct phone.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) next.contactEmail = 'Enter a valid contact email.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleNext = async () => {
    setGlobalError(null);
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    if (step === 3 && !validateStep3()) return;
    if (step === 4 && !validateStep4()) return;
    const nextStep = Math.min(5, step + 1);
    await saveDraftToServer(nextStep);
    setStep(nextStep);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setGlobalError(null);
    try {
      const res = await fetch('/api/register/role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: 'organisation',
          organisationName: organisationName.trim(),
          organisationType,
          username: username.trim().toLowerCase(),
          email: email.trim().toLowerCase(),
          phone: phone.replace(/[^0-9]/g, '').slice(-10),
          password,
          registrationNumber: registrationNumber.trim(),
          yearEstablished: yearEstablished.trim(),
          website: website.trim(),
          logoDataUrl: logoDataUrl || undefined,
          address: {
            street: street.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pinCode: pinCode.trim()
          },
          contactPerson: {
            name: contactName.trim(),
            designation: contactDesignation.trim(),
            phone: contactPhone.replace(/[^0-9]/g, '').slice(-10),
            email: contactEmail.trim().toLowerCase()
          }
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Organisation registration failed.');
      }
      if (data.token) setAuthToken(data.token);
      try {
        sessionStorage.removeItem('pp_org_draft_id');
      } catch {}
      setCreatedOrgUser(data.professor);
      setSubmittedNotice(data.message || 'Your organisation is under review. You will be notified once approved.');
    } catch (err: any) {
      setGlobalError(err?.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedNotice && createdOrgUser) {
    return (
      <AuthPageBackground className="px-4 py-12">
        <div className="w-full max-w-[680px] mx-auto bg-white/95 backdrop-blur-[12px] rounded-3xl border border-[#E4DAF2] shadow-[0_20px_50px_rgba(60,20,110,0.18)] p-6 sm:p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-[#403047]">Organisation Submitted</h1>
          <p className="text-sm font-semibold text-[#4B4352]">{submittedNotice}</p>
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-black">
            Status: Pending approval
          </div>
          <div className="pt-3 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => onRegisterSuccess(createdOrgUser)}
              className="h-[44px] px-6 rounded-full bg-[#54258A] text-white text-sm font-bold cursor-pointer"
            >
              Continue to Dashboard
            </button>
          </div>
        </div>
      </AuthPageBackground>
    );
  }

  return (
    <AuthPageBackground className="min-[1200px]:h-[calc(100vh-80px)] min-[1200px]:overflow-hidden px-4 py-3 sm:py-4">
      <div className="w-full max-w-[1100px] mx-auto flex flex-col min-[1200px]:max-h-full">
        {/* Compact Breadcrumb + Heading + Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3 shrink-0">
          <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-[#4B4352] mb-0.5">
              <button type="button" onClick={onNavigateHome} className="inline-flex items-center gap-1 hover:text-[#54258A] cursor-pointer rounded">
                <Home className="w-3.5 h-3.5 text-[#54258A]" aria-hidden="true" />
                <span>Home</span>
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-[#4B4352]" aria-hidden="true" />
              <span className="text-[#54258A] font-bold">Register Your Portfolio</span>
            </nav>
            <h1 className="text-[24px] sm:text-[28px] font-black text-[#403047] tracking-tight leading-tight">
              Register Your <span className="text-[#54258A]">Portfolio</span>
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-[#4B4352] font-medium">
            Create an institutional Organisation account for colleges, universities, and companies
          </p>
        </div>

        {/* Wide Frosted Glass Card */}
        <div className="bg-white/95 backdrop-blur-[12px] rounded-3xl border border-[#E4DAF2] shadow-[0_20px_50px_rgba(60,20,110,0.18)] p-4 sm:p-6 flex flex-col min-[1200px]:max-h-[calc(100vh-175px)]">
          {/* Card Header Row: Stepper + Registering As Pill */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100 shrink-0">
            <div className="flex-1 min-w-0">
              <RegistrationStepTracker
                currentStep={step}
                steps={ORGANISATION_STEPS}
                onStepClick={(s) => s < step && setStep(s)}
              />
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B4352] bg-[#F7F4FB] px-3 py-1.5 rounded-full border border-[#EAE6ED] shrink-0 self-start md:self-auto">
              <span>
                Registering as: <strong className="text-[#54258A]">Organisation</strong>
              </span>
              <button type="button" onClick={onChangeRole} className="text-[#54258A] font-bold hover:underline cursor-pointer rounded">
                (change)
              </button>
            </div>
          </div>

          {globalError && (
            <div role="alert" className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 shrink-0">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{globalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 overflow-y-auto pr-0.5">
              {step === 1 && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-x-4 gap-y-4">
                  {/* Row 1: Organisation Name | Organisation Type | Username */}
                  <div>
                    <label htmlFor="org-name" className="block text-xs font-bold text-[#403047] mb-1">Organisation Name *</label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="org-name" type="text" value={organisationName} onChange={(e) => setOrganisationName(e.target.value)} placeholder="e.g. Anna University" className="w-full h-[44px] pl-10 pr-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                    </div>
                    {errors.organisationName && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.organisationName}</p>}
                  </div>

                  <div>
                    <label htmlFor="org-type" className="block text-xs font-bold text-[#403047] mb-1">Organisation Type *</label>
                    <select id="org-type" value={organisationType} onChange={(e) => setOrganisationType(e.target.value as any)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]">
                      <option value="College">College</option>
                      <option value="University">University</option>
                      <option value="School">School</option>
                      <option value="Company">Company</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="org-un" className="block text-xs font-bold text-[#403047] mb-1">Username *</label>
                    <div className="relative">
                      <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="org-un" type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. annauniv.cell" className="w-full h-[44px] pl-10 pr-9 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {usernameStatus === 'checking' && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#54258A]" />}
                        {usernameStatus === 'available' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                        {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <AlertCircle className="w-3.5 h-3.5 text-red-600" />}
                      </div>
                    </div>
                    {(errors.username || usernameMsg) && (
                      <p role="alert" className={`mt-1 text-xs font-semibold ${usernameStatus === 'available' ? 'text-emerald-700' : 'text-red-700'}`}>
                        {errors.username || usernameMsg}
                      </p>
                    )}
                  </div>

                  {/* Row 2: Official Email (with inline OTP) | Contact Phone | Spacer/Password? -> Email (2 cols on tablet, 1 on desktop) | Phone | Password | Confirm Password */}
                  <div className="min-[1200px]:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="org-email" className="block text-xs font-bold text-[#403047]">Official Email *</label>
                      {isEmailVerified && (
                        <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    {otpSent && !isEmailVerified ? (
                      <div className="flex gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                          <input id="org-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setOtpSent(false); }} className="w-full h-[44px] pl-10 pr-2 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                        </div>
                        <input type="text" inputMode="numeric" maxLength={6} aria-label="Enter 6-digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value.replace(/[^0-9]/g, ''))} placeholder="6-digit OTP" className="w-28 h-[44px] px-2 bg-white border border-[#54258A] rounded-xl text-sm font-mono text-center" />
                        <button type="button" onClick={handleVerifyOtp} disabled={isVerifyingOtp || enteredOtp.length !== 6} className="h-[44px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0">
                          {isVerifyingOtp ? '...' : 'Verify'}
                        </button>
                      </div>
                    ) : (
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                        <input id="org-email" type="email" value={email} disabled={isEmailVerified} onChange={(e) => setEmail(e.target.value)} placeholder="hr@institution.edu" className="w-full h-[44px] pl-10 pr-24 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm disabled:bg-slate-50 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                        {!isEmailVerified && (
                          <button type="button" onClick={handleSendOtp} disabled={isSendingOtp || !email.trim()} className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 px-3 rounded-lg bg-[#54258A] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                            {isSendingOtp ? '...' : 'Send OTP'}
                          </button>
                        )}
                      </div>
                    )}
                    {(errors.email || errors.otp) && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.email || errors.otp}</p>}
                  </div>

                  <div>
                    <label htmlFor="org-phone" className="block text-xs font-bold text-[#403047] mb-1">Contact Phone (10 Digits) *</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="org-phone" type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))} placeholder="10-digit phone" className="w-full h-[44px] pl-10 pr-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                    </div>
                    {errors.phone && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.phone}</p>}
                  </div>

                  {/* Row 3: Password | Confirm Password */}
                  <div>
                    <label htmlFor="org-pw" className="block text-xs font-bold text-[#403047] mb-1">Password (6 Digits) *</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="org-pw" type={showPassword ? 'text' : 'password'} inputMode="numeric" maxLength={6} value={password} onFocus={() => setPasswordFocused(true)} onBlur={() => setPasswordFocused(false)} onChange={(e) => setPassword(e.target.value.replace(/[^0-9]/g, ''))} placeholder="6-digit password" className="w-full h-[44px] pl-10 pr-10 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595160] p-1 cursor-pointer" aria-label="Toggle password">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {errors.password ? (
                      <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.password}</p>
                    ) : passwordFocused ? (
                      <p className="mt-1 text-[11px] text-[#4B4352]">{password.length}/6 digits entered</p>
                    ) : null}
                  </div>

                  <div>
                    <label htmlFor="org-cpw" className="block text-xs font-bold text-[#403047] mb-1">Confirm Password *</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="org-cpw" type={showConfirmPassword ? 'text' : 'password'} inputMode="numeric" maxLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Re-enter password" className="w-full h-[44px] pl-10 pr-10 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595160] p-1 cursor-pointer" aria-label="Toggle confirm password">
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {errors.confirmPassword && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.confirmPassword}</p>}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="org-regno" className="block text-xs font-bold text-[#403047] mb-1">Registration / Affiliation Number *</label>
                    <input id="org-regno" type="text" value={registrationNumber} onChange={(e) => setRegistrationNumber(e.target.value)} placeholder="e.g. AICTE-12345" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.registrationNumber && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.registrationNumber}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-yr" className="block text-xs font-bold text-[#403047] mb-1">Year Established *</label>
                    <input id="org-yr" type="text" inputMode="numeric" maxLength={4} value={yearEstablished} onChange={(e) => setYearEstablished(e.target.value.replace(/[^0-9]/g, ''))} placeholder="e.g. 1978" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.yearEstablished && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.yearEstablished}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-web" className="block text-xs font-bold text-[#403047] mb-1">Website</label>
                    <input id="org-web" type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                  </div>
                  <div className="md:col-span-2 min-[1200px]:col-span-3">
                    <label className="block text-xs font-bold text-[#403047] mb-1">Logo Upload (PNG/JPG, max 2 MB)</label>
                    <label className="flex items-center justify-center gap-2 h-[44px] px-4 border-2 border-dashed border-[#EAE6ED] rounded-xl cursor-pointer hover:bg-slate-50 text-xs font-bold text-[#403047]">
                      <Upload className="w-4 h-4 text-[#54258A]" />
                      <span>{logoName || 'Choose PNG or JPG logo'}</span>
                      <input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (f.type !== 'image/png' && f.type !== 'image/jpeg') {
                          setErrors((p) => ({ ...p, logo: 'Only PNG and JPG images are allowed.' }));
                          return;
                        }
                        if (f.size > 2 * 1024 * 1024) {
                          setErrors((p) => ({ ...p, logo: 'Logo must be 2 MB or less.' }));
                          return;
                        }
                        const r = new FileReader();
                        r.onload = () => {
                          if (typeof r.result === 'string') {
                            setLogoDataUrl(r.result);
                            setLogoName(f.name);
                            setErrors((p) => ({ ...p, logo: '' }));
                          }
                        };
                        r.readAsDataURL(f);
                      }} />
                    </label>
                    {errors.logo && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.logo}</p>}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-4">
                  <div className="md:col-span-2 min-[1200px]:col-span-3">
                    <label htmlFor="org-street" className="block text-xs font-bold text-[#403047] mb-1">Street Address *</label>
                    <input id="org-street" type="text" value={street} onChange={(e) => setStreet(e.target.value)} placeholder="Campus / Street address" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.street && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.street}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-city" className="block text-xs font-bold text-[#403047] mb-1">City *</label>
                    <input id="org-city" type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.city && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.city}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-state" className="block text-xs font-bold text-[#403047] mb-1">State *</label>
                    <input id="org-state" type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.stateName && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.stateName}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-pin" className="block text-xs font-bold text-[#403047] mb-1">PIN Code *</label>
                    <input id="org-pin" type="text" inputMode="numeric" maxLength={6} value={pinCode} onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, ''))} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.pinCode && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.pinCode}</p>}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="org-cname" className="block text-xs font-bold text-[#403047] mb-1">Contact Person Name *</label>
                    <input id="org-cname" type="text" value={contactName} onChange={(e) => setContactName(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.contactName && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.contactName}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-cdesig" className="block text-xs font-bold text-[#403047] mb-1">Designation *</label>
                    <input id="org-cdesig" type="text" value={contactDesignation} onChange={(e) => setContactDesignation(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.contactDesignation && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.contactDesignation}</p>}
                  </div>
                  <div>
                    <label htmlFor="org-cphone" className="block text-xs font-bold text-[#403047] mb-1">Direct Phone *</label>
                    <input id="org-cphone" type="tel" inputMode="numeric" maxLength={10} value={contactPhone} onChange={(e) => setContactPhone(e.target.value.replace(/[^0-9]/g, ''))} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.contactPhone && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.contactPhone}</p>}
                  </div>
                  <div className="md:col-span-2 min-[1200px]:col-span-3">
                    <label htmlFor="org-cemail" className="block text-xs font-bold text-[#403047] mb-1">Contact Email *</label>
                    <input id="org-cemail" type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.contactEmail && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.contactEmail}</p>}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F7F4FB] rounded-2xl p-4 border border-[#EAE6ED] text-xs sm:text-sm">
                  <p><strong>Organisation:</strong> {organisationName} ({organisationType})</p>
                  <p><strong>Official Email:</strong> {email} • <strong>Phone:</strong> {phone}</p>
                  <p><strong>Registration No:</strong> {registrationNumber} • <strong>Est.:</strong> {yearEstablished}</p>
                  <p><strong>Address:</strong> {street}, {city}, {stateName} - {pinCode}</p>
                  <p className="md:col-span-2"><strong>Contact Person:</strong> {contactName} ({contactDesignation}) • {contactPhone}</p>
                </div>
              )}
            </div>

            {/* Bottom Row: Sign In link on left, Back + Save & Continue right-aligned */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="text-xs sm:text-sm text-[#4B4352] text-center sm:text-left">
                <span>Already have an account? </span>
                <button type="button" onClick={onNavigateLogin} className="font-bold text-[#54258A] hover:underline cursor-pointer rounded">
                  Sign In
                </button>
              </div>

              <div className="flex items-center justify-end gap-2.5">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                    className="h-[44px] px-5 rounded-full border border-[#EAE6ED] bg-white text-[#403047] font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer hover:border-[#54258A]"
                  >
                    <ArrowLeft className="w-4 h-4" /> Back
                  </button>
                )}

                {step < 5 ? (
                  <button
                    type="button"
                    disabled={step === 1 && !isEmailVerified}
                    onClick={handleNext}
                    className="h-[44px] px-7 rounded-full bg-[#54258A] hover:bg-[#431d70] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span>Save & Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="h-[44px] px-7 rounded-full bg-[#54258A] hover:bg-[#431d70] text-white font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>{isSubmitting ? 'Submitting...' : 'Submit for Approval'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </AuthPageBackground>
  );
};
