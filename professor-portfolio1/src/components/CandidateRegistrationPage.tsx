import React, { useState, useEffect } from 'react';
import {
  Home,
  ChevronRight,
  User,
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
  Plus,
  X,
  Upload,
  Loader2
} from 'lucide-react';
import { Professor } from '../types';
import { RegistrationStepTracker, CANDIDATE_STEPS } from './RegistrationStepTracker';
import { checkUsername, sendOtp, verifyOtp, setAuthToken } from '../utils/authService';
import { AuthPageBackground } from './AuthPageBackground';

interface CandidateRegistrationPageProps {
  onNavigateHome: () => void;
  onNavigateLogin: () => void;
  onChangeRole: () => void;
  onRegisterSuccess: (user: Professor) => void;
}

export const CandidateRegistrationPage: React.FC<CandidateRegistrationPageProps> = ({
  onNavigateHome,
  onNavigateLogin,
  onChangeRole,
  onRegisterSuccess
}) => {
  const [draftId] = useState<string>(() => {
    try {
      const existing = sessionStorage.getItem('pp_cand_draft_id');
      if (existing) return existing;
      const id = `cand-draft-${Date.now()}`;
      sessionStorage.setItem('pp_cand_draft_id', id);
      return id;
    } catch {
      return `cand-draft-${Date.now()}`;
    }
  });

  const [step, setStep] = useState<number>(1);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Step 1: Personal Identity & Login
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameMsg, setUsernameMsg] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Female');
  const [dob, setDob] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Step 2: Education
  const [highestQualification, setHighestQualification] = useState('M.Tech / M.Sc');
  const [institution, setInstitution] = useState('');
  const [gradYear, setGradYear] = useState('');
  const [fieldOfStudy, setFieldOfStudy] = useState('');

  // Step 3: Skills & Experience
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [resumeName, setResumeName] = useState('');
  const [resumeDataUrl, setResumeDataUrl] = useState('');

  // Step 4: Preferences
  const [preferredRoles, setPreferredRoles] = useState('');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [availability, setAvailability] = useState('Immediate');

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`/api/register/draft/${encodeURIComponent(draftId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.draft?.data) {
          const d = res.draft.data;
          if (d.firstName) setFirstName(d.firstName);
          if (d.lastName) setLastName(d.lastName);
          if (d.username) setUsername(d.username);
          if (d.gender) setGender(d.gender);
          if (d.dob) setDob(d.dob);
          if (d.phone) setPhone(d.phone);
          if (d.email) setEmail(d.email);
          if (d.highestQualification) setHighestQualification(d.highestQualification);
          if (d.institution) setInstitution(d.institution);
          if (d.gradYear) setGradYear(d.gradYear);
          if (d.fieldOfStudy) setFieldOfStudy(d.fieldOfStudy);
          if (Array.isArray(d.skills)) setSkills(d.skills);
          if (d.experienceYears !== undefined) setExperienceYears(String(d.experienceYears));
          if (d.preferredRoles) setPreferredRoles(d.preferredRoles);
          if (d.preferredLocation) setPreferredLocation(d.preferredLocation);
          if (d.availability) setAvailability(d.availability);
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
          role: 'candidate',
          step: nextStep,
          data: {
            firstName,
            lastName,
            username,
            gender,
            dob,
            phone,
            email,
            highestQualification,
            institution,
            gradYear,
            fieldOfStudy,
            skills,
            experienceYears,
            preferredRoles,
            preferredLocation,
            availability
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
    if (!cleanEmail.endsWith('@gmail.com')) {
      setErrors((p) => ({ ...p, email: 'Please enter a valid @gmail.com address.' }));
      return;
    }
    setIsSendingOtp(true);
    setErrors((p) => ({ ...p, email: '' }));
    try {
      const res = await sendOtp(cleanEmail, phone);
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
    if (!firstName.trim()) next.firstName = 'First name is required.';
    if (!lastName.trim()) next.lastName = 'Last name is required.';
    if (!username.trim() || usernameStatus === 'taken' || usernameStatus === 'invalid') {
      next.username = usernameMsg || 'Valid unique username is required.';
    }
    if (!dob) next.dob = 'Date of birth is required.';
    if (phone.replace(/[^0-9]/g, '').length !== 10) next.phone = 'Enter a valid 10-digit phone number.';
    if (!email.trim().endsWith('@gmail.com')) next.email = 'Valid @gmail.com address is required.';
    if (!isEmailVerified) next.email = 'Verify your email with OTP before continuing.';
    if (!/^\d{6}$/.test(password)) next.password = 'Password must be exactly 6 numeric digits.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = (): boolean => {
    const next: Record<string, string> = {};
    if (!highestQualification.trim()) next.highestQualification = 'Highest qualification is required.';
    if (!institution.trim()) next.institution = 'Institution name is required.';
    if (!/^\d{4}$/.test(gradYear.trim())) next.gradYear = 'Enter a valid 4-digit year.';
    if (!fieldOfStudy.trim()) next.fieldOfStudy = 'Field of study is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep3 = (): boolean => {
    const next: Record<string, string> = {};
    if (skills.length === 0) next.skills = 'Add at least one skill.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep4 = (): boolean => {
    const next: Record<string, string> = {};
    if (!preferredRoles.trim()) next.preferredRoles = 'Preferred roles are required.';
    if (!preferredLocation.trim()) next.preferredLocation = 'Preferred location is required.';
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
          role: 'candidate',
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          username: username.trim().toLowerCase(),
          gender,
          dob,
          countryCode,
          phone: phone.replace(/[^0-9]/g, '').slice(-10),
          email: email.trim().toLowerCase(),
          password,
          education: {
            highestQualification,
            institution: institution.trim(),
            year: gradYear.trim(),
            fieldOfStudy: fieldOfStudy.trim()
          },
          skills,
          experienceYears: Number(experienceYears) || 0,
          resumeDataUrl: resumeDataUrl || undefined,
          preferences: {
            preferredRoles: preferredRoles.trim(),
            preferredLocation: preferredLocation.trim(),
            availability
          }
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Candidate registration failed.');
      }
      if (data.token) setAuthToken(data.token);
      try {
        sessionStorage.removeItem('pp_cand_draft_id');
      } catch {}
      onRegisterSuccess(data.professor);
    } catch (err: any) {
      setGlobalError(err?.message || 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const addSkill = () => {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) {
      setSkills((prev) => [...prev, s]);
      setErrors((p) => ({ ...p, skills: '' }));
    }
    setSkillInput('');
  };

  return (
    <AuthPageBackground className="min-[1200px]:h-[calc(100vh-80px)] min-[1200px]:overflow-hidden px-4 py-3 sm:py-4">
      <div className="w-full max-w-[1100px] mx-auto flex flex-col min-[1200px]:max-h-full">
        {/* Compact Breadcrumb + Heading + Subtitle */}
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 mb-3 shrink-0">
          <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs font-semibold text-[#4B4352] mb-0.5">
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1 hover:text-[#54258A] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
              >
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
            Create your Candidate account for academic roles and fellowships
          </p>
        </div>

        {/* Wide Frosted Glass Card */}
        <div className="bg-white/95 backdrop-blur-[12px] rounded-3xl border border-[#E4DAF2] shadow-[0_20px_50px_rgba(60,20,110,0.18)] p-4 sm:p-6 flex flex-col min-[1200px]:max-h-[calc(100vh-175px)]">
          {/* Card Header Row: Stepper + Registering As Pill */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100 shrink-0">
            <div className="flex-1 min-w-0">
              <RegistrationStepTracker
                currentStep={step}
                steps={CANDIDATE_STEPS}
                onStepClick={(s) => s < step && setStep(s)}
              />
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B4352] bg-[#F7F4FB] px-3 py-1.5 rounded-full border border-[#EAE6ED] shrink-0 self-start md:self-auto">
              <span>
                Registering as: <strong className="text-[#54258A]">Candidate</strong>
              </span>
              <button
                type="button"
                onClick={onChangeRole}
                className="text-[#54258A] font-bold hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
              >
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
                  {/* Row 1: First Name | Last Name | Username */}
                  <div>
                    <label htmlFor="cand-fn" className="block text-xs font-bold text-[#403047] mb-1">First Name *</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="cand-fn" type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First name" className="w-full h-[44px] pl-10 pr-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                    </div>
                    {errors.firstName && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.firstName}</p>}
                  </div>

                  <div>
                    <label htmlFor="cand-ln" className="block text-xs font-bold text-[#403047] mb-1">Last Name *</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="cand-ln" type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last name" className="w-full h-[44px] pl-10 pr-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                    </div>
                    {errors.lastName && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.lastName}</p>}
                  </div>

                  <div>
                    <label htmlFor="cand-un" className="block text-xs font-bold text-[#403047] mb-1">Username *</label>
                    <div className="relative">
                      <AtSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="cand-un" type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. rahul.sharma" className="w-full h-[44px] pl-10 pr-9 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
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

                  {/* Row 2: Gender | Date of Birth | Phone Number */}
                  <div>
                    <label htmlFor="cand-gender" className="block text-xs font-bold text-[#403047] mb-1">Gender *</label>
                    <select id="cand-gender" value={gender} onChange={(e) => setGender(e.target.value as any)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]">
                      <option value="Female">Female</option>
                      <option value="Male">Male</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="cand-dob" className="block text-xs font-bold text-[#403047] mb-1">Date of Birth *</label>
                    <input id="cand-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                    {errors.dob && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.dob}</p>}
                  </div>

                  <div>
                    <label htmlFor="cand-phone" className="block text-xs font-bold text-[#403047] mb-1">Phone Number (10 Digits) *</label>
                    <div className="flex gap-2">
                      <select aria-label="Country code" value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="w-20 h-[44px] px-2 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm text-[#403047]">
                        <option value="+91">+91</option>
                        <option value="+1">+1</option>
                        <option value="+44">+44</option>
                      </select>
                      <div className="relative flex-1">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                        <input id="cand-phone" type="tel" inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))} placeholder="10 digits" className="w-full h-[44px] pl-9 pr-3 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
                      </div>
                    </div>
                    {errors.phone && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.phone}</p>}
                  </div>

                  {/* Row 3: Email (with inline OTP) | Password | Confirm Password */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="cand-email" className="block text-xs font-bold text-[#403047]">Email (Gmail) *</label>
                      {isEmailVerified && (
                        <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Verified
                        </span>
                      )}
                    </div>
                    {otpSent && !isEmailVerified ? (
                      <div className="flex gap-1.5">
                        <div className="relative flex-1 min-w-0">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                          <input id="cand-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setOtpSent(false); }} className="w-full h-[44px] pl-9 pr-2 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm text-[#403047]" />
                        </div>
                        <input type="text" inputMode="numeric" maxLength={6} aria-label="Enter 6-digit OTP" value={enteredOtp} onChange={(e) => setEnteredOtp(e.target.value.replace(/[^0-9]/g, ''))} placeholder="OTP" className="w-20 h-[44px] px-2 bg-white border border-[#54258A] rounded-xl text-sm font-mono text-center" />
                        <button type="button" onClick={handleVerifyOtp} disabled={isVerifyingOtp || enteredOtp.length !== 6} className="h-[44px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50 shrink-0">
                          {isVerifyingOtp ? '...' : 'Verify'}
                        </button>
                      </div>
                    ) : (
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                        <input id="cand-email" type="email" value={email} disabled={isEmailVerified} onChange={(e) => setEmail(e.target.value)} placeholder="yourname@gmail.com" className="w-full h-[44px] pl-10 pr-24 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm text-[#403047] disabled:bg-slate-50 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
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
                    <label htmlFor="cand-pw" className="block text-xs font-bold text-[#403047] mb-1">Password (6 Digits) *</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="cand-pw" type={showPassword ? 'text' : 'password'} inputMode="numeric" maxLength={6} value={password} onFocus={() => setPasswordFocused(true)} onBlur={() => setPasswordFocused(false)} onChange={(e) => setPassword(e.target.value.replace(/[^0-9]/g, ''))} placeholder="6-digit password" className="w-full h-[44px] pl-10 pr-10 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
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
                    <label htmlFor="cand-cpw" className="block text-xs font-bold text-[#403047] mb-1">Confirm Password *</label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input id="cand-cpw" type={showConfirmPassword ? 'text' : 'password'} inputMode="numeric" maxLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Re-enter password" className="w-full h-[44px] pl-10 pr-10 bg-[#fffbfc] border border-[#EAE6ED] focus:border-[#54258A] rounded-xl text-sm focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]" />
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
                    <label htmlFor="cand-qual" className="block text-xs font-bold text-[#403047] mb-1">Highest Qualification *</label>
                    <select id="cand-qual" value={highestQualification} onChange={(e) => setHighestQualification(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm">
                      <option value="PhD">PhD</option>
                      <option value="M.Tech / M.Sc">M.Tech / M.Sc</option>
                      <option value="B.Tech / B.Sc">B.Tech / B.Sc</option>
                      <option value="MBA / MA">MBA / MA</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="md:col-span-1 min-[1200px]:col-span-2">
                    <label htmlFor="cand-inst" className="block text-xs font-bold text-[#403047] mb-1">Institution *</label>
                    <input id="cand-inst" type="text" value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="University or College name" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.institution && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.institution}</p>}
                  </div>
                  <div>
                    <label htmlFor="cand-year" className="block text-xs font-bold text-[#403047] mb-1">Graduation Year *</label>
                    <input id="cand-year" type="text" inputMode="numeric" maxLength={4} value={gradYear} onChange={(e) => setGradYear(e.target.value.replace(/[^0-9]/g, ''))} placeholder="e.g. 2024" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.gradYear && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.gradYear}</p>}
                  </div>
                  <div className="md:col-span-1 min-[1200px]:col-span-2">
                    <label htmlFor="cand-field" className="block text-xs font-bold text-[#403047] mb-1">Field of Study *</label>
                    <input id="cand-field" type="text" value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)} placeholder="e.g. Computer Science" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.fieldOfStudy && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.fieldOfStudy}</p>}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-4">
                  <div className="md:col-span-2 min-[1200px]:col-span-2">
                    <label htmlFor="cand-skill" className="block text-xs font-bold text-[#403047] mb-1">Skills (add as chips) *</label>
                    <div className="flex gap-2">
                      <input id="cand-skill" type="text" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }} placeholder="e.g. Python, Machine Learning" className="flex-1 h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                      <button type="button" onClick={addSkill} className="h-[44px] px-4 rounded-xl bg-[#54258A] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer">
                        <Plus className="w-4 h-4" /> Add
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {skills.map((s) => (
                        <span key={s} className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F5F0FA] border border-[#54258A]/30 text-xs font-bold text-[#54258A]">
                          {s}
                          <button type="button" onClick={() => setSkills((p) => p.filter((x) => x !== s))} aria-label={`Remove ${s}`} className="cursor-pointer">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                    {errors.skills && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.skills}</p>}
                  </div>

                  <div>
                    <label htmlFor="cand-exp" className="block text-xs font-bold text-[#403047] mb-1">Years of Experience</label>
                    <input id="cand-exp" type="number" min="0" max="60" value={experienceYears} onChange={(e) => setExperienceYears(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                  </div>

                  <div className="md:col-span-2 min-[1200px]:col-span-3">
                    <label className="block text-xs font-bold text-[#403047] mb-1">Optional Resume Upload (PDF, max 5 MB)</label>
                    <label className="flex items-center justify-center gap-2 h-[44px] px-4 border-2 border-dashed border-[#EAE6ED] rounded-xl cursor-pointer hover:bg-slate-50 text-xs font-bold text-[#403047]">
                      <Upload className="w-4 h-4 text-[#54258A]" />
                      <span>{resumeName || 'Choose PDF file'}</span>
                      <input type="file" accept="application/pdf" className="hidden" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        if (f.type !== 'application/pdf') {
                          setErrors((p) => ({ ...p, resume: 'Only PDF files are allowed.' }));
                          return;
                        }
                        if (f.size > 5 * 1024 * 1024) {
                          setErrors((p) => ({ ...p, resume: 'Resume must be 5 MB or less.' }));
                          return;
                        }
                        const r = new FileReader();
                        r.onload = () => {
                          if (typeof r.result === 'string') {
                            setResumeDataUrl(r.result);
                            setResumeName(f.name);
                            setErrors((p) => ({ ...p, resume: '' }));
                          }
                        };
                        r.readAsDataURL(f);
                      }} />
                    </label>
                    {errors.resume && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.resume}</p>}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="cand-roles" className="block text-xs font-bold text-[#403047] mb-1">Preferred Roles *</label>
                    <input id="cand-roles" type="text" value={preferredRoles} onChange={(e) => setPreferredRoles(e.target.value)} placeholder="e.g. Research Assistant" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.preferredRoles && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.preferredRoles}</p>}
                  </div>
                  <div>
                    <label htmlFor="cand-loc" className="block text-xs font-bold text-[#403047] mb-1">Preferred Location *</label>
                    <input id="cand-loc" type="text" value={preferredLocation} onChange={(e) => setPreferredLocation(e.target.value)} placeholder="e.g. Chennai, Remote" className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm" />
                    {errors.preferredLocation && <p role="alert" className="mt-1 text-xs text-red-700 font-semibold">{errors.preferredLocation}</p>}
                  </div>
                  <div>
                    <label htmlFor="cand-avail" className="block text-xs font-bold text-[#403047] mb-1">Availability</label>
                    <select id="cand-avail" value={availability} onChange={(e) => setAvailability(e.target.value)} className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#EAE6ED] rounded-xl text-sm">
                      <option value="Immediate">Immediate</option>
                      <option value="Within 1 month">Within 1 month</option>
                      <option value="Within 3 months">Within 3 months</option>
                    </select>
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F7F4FB] rounded-2xl p-4 border border-[#EAE6ED] text-xs sm:text-sm">
                  <p><strong>Name:</strong> {firstName} {lastName} (@{username})</p>
                  <p><strong>Email:</strong> {email} • <strong>Phone:</strong> {countryCode} {phone}</p>
                  <p><strong>Education:</strong> {highestQualification} in {fieldOfStudy}, {institution} ({gradYear})</p>
                  <p><strong>Skills:</strong> {skills.join(', ')} • <strong>Experience:</strong> {experienceYears} yrs</p>
                  <p className="md:col-span-2"><strong>Preferences:</strong> {preferredRoles} • {preferredLocation} ({availability})</p>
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
                    <span>{isSubmitting ? 'Creating...' : 'Submit Registration'}</span>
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
