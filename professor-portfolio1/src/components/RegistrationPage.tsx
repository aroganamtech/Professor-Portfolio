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
  AlertCircle,
  Globe,
  Calendar,
  CheckCircle2,
  KeyRound,
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Award,
  Layers,
  FileCheck,
  AtSign,
  HelpCircle,
  Info,
  Check,
  X,
  Loader2
} from 'lucide-react';
import { Professor } from '../types';
import { RegistrationStepTracker, FACULTY_STEPS } from './RegistrationStepTracker';
import { AuthPageBackground } from './AuthPageBackground';
import {
  checkUsername,
  sendOtp,
  verifyOtp,
  checkUniqueRegistration,
  registerComplete
} from '../utils/authService';

export interface RegistrationStep1Data {
  userId: string;
  username?: string;
  firstName: string;
  lastName: string;
  maritalStatus?: string;
  gender?: 'Male' | 'Female' | 'Other';
  dob?: string;
  linkedin?: string;
  officialAddress?: string;
  countryCode: string;
  phone: string;
  email: string;
  password: string;
}

interface RegistrationPageProps {
  initialData?: Partial<RegistrationStep1Data>;
  onNavigateHome: () => void;
  onNavigateLogin: () => void;
  onChangeRole?: () => void;
  onRegisterSuccess: (professor: Professor) => void;
}

const COUNTRY_CODES = [
  { code: '+91', country: 'India' },
  { code: '+1', country: 'USA / Canada' },
  { code: '+44', country: 'United Kingdom' },
  { code: '+971', country: 'UAE' },
  { code: '+65', country: 'Singapore' },
  { code: '+60', country: 'Malaysia' },
  { code: '+61', country: 'Australia' },
  { code: '+49', country: 'Germany' },
  { code: '+966', country: 'Saudi Arabia' }
];

export const RegistrationPage: React.FC<RegistrationPageProps> = ({
  initialData,
  onNavigateHome,
  onNavigateLogin,
  onChangeRole,
  onRegisterSuccess
}) => {
  // Unique User ID
  const [userId] = useState<string>(() => {
    return initialData?.userId || `prof-usr-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  });

  // Form Fields Matching Image 1
  const [firstName, setFirstName] = useState(initialData?.firstName || '');
  const [lastName, setLastName] = useState(initialData?.lastName || '');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(initialData?.gender || 'Female');
  const [dob, setDob] = useState(initialData?.dob || '');
  const [countryCode, setCountryCode] = useState(initialData?.countryCode || '+91');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [password, setPassword] = useState(initialData?.password || '');

  // Username State & Rules (Instagram-Style Specifications)
  const [username, setUsername] = useState(initialData?.username || '');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle');
  const [usernameMessage, setUsernameMessage] = useState<string>('');
  const [showUsernameRules, setShowUsernameRules] = useState(false);

  // Toggle Password Visibility & Confirm Password
  const [confirmPassword, setConfirmPassword] = useState(initialData?.password || '');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [passwordFocused, setPasswordFocused] = useState(false);

  // Field Errors
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    username?: string;
    gender?: string;
    dob?: string;
    email?: string;
    phone?: string;
    password?: string;
    confirmPassword?: string;
    otp?: string;
  }>({});

  // Username Rules Validator Function
  const checkUsernameRules = (val: string): { valid: boolean; error?: string } => {
    const raw = (val || '').trim();
    if (!raw) {
      return { valid: false, error: 'Username is required.' };
    }
    if (raw.length < 1) {
      return { valid: false, error: 'Minimum length is 1 character.' };
    }
    if (raw.length > 30) {
      return { valid: false, error: 'Maximum length is 30 characters.' };
    }
    if (/\s/.test(val)) {
      return { valid: false, error: 'Spaces are not allowed in usernames.' };
    }
    if (/-/.test(val)) {
      return { valid: false, error: 'Hyphens (-) are not allowed in usernames.' };
    }
    if (!/^[a-zA-Z0-9_.]+$/.test(raw)) {
      return { valid: false, error: 'Only English letters (A–Z), numbers (0–9), underscores (_), and full stops (.) are allowed. Emojis and special characters are not allowed.' };
    }
    if (/\.\./.test(raw)) {
      return { valid: false, error: 'You cannot use two consecutive full stops (..).' };
    }
    if (raw.startsWith('.') || raw.endsWith('.')) {
      return { valid: false, error: 'A username cannot start or end with a full stop (.).' };
    }
    return { valid: true };
  };

  // Real-time debounced username availability check
  useEffect(() => {
    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus('idle');
      setUsernameMessage('');
      return;
    }

    const ruleResult = checkUsernameRules(trimmed);
    if (!ruleResult.valid) {
      setUsernameStatus('invalid');
      setUsernameMessage(ruleResult.error || 'Invalid username');
      return;
    }

    setUsernameStatus('checking');
    setUsernameMessage('Checking availability...');

    const timer = setTimeout(async () => {
      try {
        const data = await checkUsername(trimmed);
        if (data.error) {
          setUsernameStatus('invalid');
          setUsernameMessage(data.error);
        } else if (data.exists) {
          setUsernameStatus('taken');
          setUsernameMessage('This username is already taken. You cannot reserve an unavailable username.');
        } else {
          setUsernameStatus('available');
          setUsernameMessage('Username is available!');
        }
      } catch {
        setUsernameStatus('idle');
        setUsernameMessage('');
      }
    }, 380);

    return () => clearTimeout(timer);
  }, [username]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Email OTP Verification State
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [otpSessionId, setOtpSessionId] = useState<string | null>(null);
  const [enteredOtp, setEnteredOtp] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otpSuccessMessage, setOtpSuccessMessage] = useState<string | null>(null);

  // Helper to normalize and auto-append @gmail.com at the back
  const getNormalizedGmail = (val: string): string => {
    const trimmed = val.trim().toLowerCase();
    if (!trimmed) return '';
    if (!trimmed.includes('@')) {
      return `${trimmed}@gmail.com`;
    }
    if (trimmed.endsWith('@')) {
      return `${trimmed}gmail.com`;
    }
    return trimmed;
  };

  const autoFillGmail = (val: string) => {
    const normalized = getNormalizedGmail(val);
    if (normalized) {
      setEmail(normalized);
      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
    }
  };

  // Send Email OTP
  const handleSendEmailOtp = async () => {
    setErrors((prev) => ({ ...prev, email: undefined, otp: undefined }));
    setOtpSuccessMessage(null);

    let trimmedEmail = getNormalizedGmail(email);
    if (!trimmedEmail) {
      setErrors((prev) => ({ ...prev, email: 'Please enter your Gmail address first.' }));
      return;
    }
    // Automatically update the input state with @gmail.com filled at the back
    setEmail(trimmedEmail);

    const emailIssue = checkGmailSpelling(trimmedEmail);
    if (emailIssue) {
      setErrors((prev) => ({ ...prev, email: emailIssue }));
      return;
    }

    setIsSendingOtp(true);
    try {
      const data = await sendOtp(trimmedEmail, phone.trim());
      setOtpSessionId(data.sessionId);
      setOtpSent(true);
      setIsEmailVerified(false);
      setEnteredOtp('');
      setOtpSuccessMessage(data.message || 'Verification code sent to your email. Please enter the 6-digit code below.');
    } catch {
      setErrors((prev) => ({ ...prev, email: 'Error sending OTP. Please try again.' }));
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Verify Email OTP
  const handleVerifyEmailOtp = async () => {
    setErrors((prev) => ({ ...prev, otp: undefined }));

    const cleanOtp = enteredOtp.trim();
    if (!cleanOtp) {
      setErrors((prev) => ({ ...prev, otp: 'Please enter the 6-digit verification code.' }));
      return;
    }
    if (cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setErrors((prev) => ({ ...prev, otp: 'OTP must be exactly 6 numeric digits.' }));
      return;
    }

    setIsVerifyingOtp(true);
    try {
      const result = await verifyOtp(otpSessionId || '', cleanOtp);
      if (!result.success) {
        setErrors((prev) => ({ ...prev, otp: result.error || 'Invalid OTP code. Please check the code.' }));
        setIsVerifyingOtp(false);
        return;
      }

      setIsEmailVerified(true);
      setOtpSuccessMessage('Email ID verified successfully with OTP!');
      setErrors((prev) => ({ ...prev, email: undefined, otp: undefined }));
    } catch {
      setErrors((prev) => ({ ...prev, otp: 'Failed to verify OTP. Please try again.' }));
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Strict Gmail validation
  const checkGmailSpelling = (emailInput: string): string | null => {
    const trimmed = emailInput.trim().toLowerCase();
    const atIndex = trimmed.indexOf('@');
    if (atIndex === -1) {
      return 'Email address must contain an @ symbol.';
    }

    const domain = trimmed.slice(atIndex + 1);
    if (!domain) {
      return 'Please enter a domain after the @ symbol (e.g., gmail.com).';
    }

    const commonGmailTypos = [
      'gamil.com',
      'gmial.com',
      'gmail.co',
      'gmaill.com',
      'gmai.com',
      'gmal.com',
      'gmaik.com',
      'gmail.con',
      'gmail.cm',
      'gmaiil.com',
      'gimail.com',
      'gemail.com',
      'gmail.om',
      'gmail.in',
      'gmailcom',
      'g.mail.com'
    ];

    if (commonGmailTypos.includes(domain) || domain === 'gmailcom') {
      return `Invalid Gmail domain spelling (@${domain}). Please enter a valid address ending in @gmail.com.`;
    }

    if (domain !== 'gmail.com') {
      return 'Only correctly formatted Gmail addresses ending in @gmail.com are accepted.';
    }

    const localPart = trimmed.slice(0, atIndex);
    if (!localPart || localPart.length < 3) {
      return 'Please enter a valid Gmail username before @gmail.com.';
    }

    return null;
  };

  // Validate form fields
  const validateForm = (): boolean => {
    const newErrors: typeof errors = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First Name is required.';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'Last Name is required.';
    }

    // Username validation against all rules
    const userCheck = checkUsernameRules(username);
    if (!userCheck.valid) {
      newErrors.username = userCheck.error;
    } else if (usernameStatus === 'taken') {
      newErrors.username = 'This username is already taken. You cannot reserve an unavailable username.';
    } else if (usernameStatus === 'invalid') {
      newErrors.username = usernameMessage || 'Invalid username.';
    }

    if (!gender) {
      newErrors.gender = 'Gender is required.';
    }

    if (!dob) {
      newErrors.dob = 'Date of Birth is required.';
    }

    const effectiveEmail = getNormalizedGmail(email);
    if (effectiveEmail && effectiveEmail !== email) {
      setEmail(effectiveEmail);
    }

    if (!effectiveEmail) {
      newErrors.email = 'Email ID is required.';
    } else {
      const emailIssue = checkGmailSpelling(effectiveEmail);
      if (emailIssue) {
        newErrors.email = emailIssue;
      } else if (!isEmailVerified) {
        newErrors.email = 'Please verify your Email ID with the OTP before continuing.';
      }
    }

    // Phone: exactly 10 digits numeric
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (!cleanPhone) {
      newErrors.phone = 'Phone Number is required.';
    } else if (cleanPhone.length < 10) {
      newErrors.phone = `Phone Number has only ${cleanPhone.length} digits. Exactly 10 digits are required.`;
    } else if (cleanPhone.length > 10) {
      newErrors.phone = `Phone Number exceeds 10 digits. Exactly 10 digits are required.`;
    }

    // Password: exactly 6 numeric digits
    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (!/^\d+$/.test(password)) {
      newErrors.password = 'Password must accept numbers only (digits 0-9).';
    } else if (password.length < 6) {
      newErrors.password = `Password contains only ${password.length} digits. Exactly 6 numeric digits are required.`;
    } else if (password.length > 6) {
      newErrors.password = `Password exceeds 6 digits. Exactly 6 numeric digits are required.`;
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your 6-digit password.';
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Submit Registration Form -> Saves data immediately and redirects to professor portfolio
  const handleSubmitRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setGlobalError(null);

    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      // 1. Check Uniqueness (email, phone & username)
      const uniqueData = await checkUniqueRegistration(
        email.trim(),
        phone.trim(),
        username.trim().toLowerCase()
      );

      if (uniqueData.emailExists) {
        setErrors((prev) => ({
          ...prev,
          email: 'This email address is already registered.'
        }));
        setIsSubmitting(false);
        return;
      }

      if (uniqueData.phoneExists) {
        setErrors((prev) => ({
          ...prev,
          phone: 'This phone number is already registered.'
        }));
        setIsSubmitting(false);
        return;
      }

      if (uniqueData.usernameExists) {
        setErrors((prev) => ({
          ...prev,
          username: 'This username is already taken. You cannot reserve an unavailable username.'
        }));
        setUsernameStatus('taken');
        setIsSubmitting(false);
        return;
      }

      // 2. Save Registration Data Directly
      const payload = {
        userId,
        username: username.trim().toLowerCase(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        maritalStatus: initialData?.maritalStatus || 'Single',
        gender,
        dob,
        linkedin: initialData?.linkedin || '',
        officialAddress: initialData?.officialAddress || '',
        countryCode,
        phone: phone.replace(/[^0-9]/g, '').slice(-10),
        email: email.trim().toLowerCase(),
        password: password.trim()
      };

      const data = await registerComplete(payload);

      // Clear any temporary draft
      sessionStorage.removeItem('prof_reg_draft');
      try { localStorage.removeItem('prof_reg_draft'); } catch {}

      // Successful registration callback
      onRegisterSuccess(data.professor);
    } catch (err: any) {
      setGlobalError(err.message || 'An error occurred while saving registration. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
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
                className="inline-flex items-center gap-1 hover:text-[#54258A] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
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
            Enter your details to create your academic professor profile
          </p>
        </div>

        {/* Wide Centered Frosted Glass Card */}
        <div className="bg-white/95 backdrop-blur-[12px] rounded-3xl border border-[#E4DAF2] shadow-[0_20px_50px_rgba(60,20,110,0.18)] p-4 sm:p-6 flex flex-col min-[1200px]:max-h-[calc(100vh-175px)]">
          {/* Card Header Row: Stepper + Registering As Pill */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100 shrink-0">
            <div className="flex-1 min-w-0">
              <RegistrationStepTracker currentStep={1} steps={FACULTY_STEPS} />
            </div>
            {onChangeRole && (
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4B4352] bg-[#F7F4FB] px-3 py-1.5 rounded-full border border-[#EAE6ED] shrink-0 self-start md:self-auto">
                <span>
                  Registering as: <strong className="text-[#54258A]">Faculty</strong>
                </span>
                <button
                  type="button"
                  onClick={onChangeRole}
                  className="text-[#54258A] font-bold hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
                >
                  (change)
                </button>
              </div>
            )}
          </div>

          {globalError && (
            <div role="alert" className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs text-red-700 shrink-0">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{globalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitRegistration} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 overflow-y-auto pr-0.5">
              <div className="grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-3 gap-x-4 gap-y-4">
                {/* Row 1 Col 1: First Name */}
                <div>
                  <label htmlFor="faculty-fn" className="block text-xs font-bold text-[#403047] mb-1">
                    First Name <span className="text-[#54258A]">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                    <input
                      id="faculty-fn"
                      type="text"
                      placeholder="Enter first name"
                      value={firstName}
                      onChange={(e) => {
                        setFirstName(e.target.value);
                        if (errors.firstName) setErrors((prev) => ({ ...prev, firstName: undefined }));
                      }}
                      className={`w-full h-[44px] pl-10 pr-3.5 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                        errors.firstName ? 'border-red-500' : 'border-[#f3bcd5] focus:border-[#54258A]'
                      }`}
                    />
                  </div>
                  {errors.firstName && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.firstName}</span>
                    </p>
                  )}
                </div>

                {/* Row 1 Col 2: Last Name */}
                <div>
                  <label htmlFor="faculty-ln" className="block text-xs font-bold text-[#403047] mb-1">
                    Last Name <span className="text-[#54258A]">*</span>
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                    <input
                      id="faculty-ln"
                      type="text"
                      placeholder="Enter last name"
                      value={lastName}
                      onChange={(e) => {
                        setLastName(e.target.value);
                        if (errors.lastName) setErrors((prev) => ({ ...prev, lastName: undefined }));
                      }}
                      className={`w-full h-[44px] pl-10 pr-3.5 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                        errors.lastName ? 'border-red-500' : 'border-[#f3bcd5] focus:border-[#54258A]'
                      }`}
                    />
                  </div>
                  {errors.lastName && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.lastName}</span>
                    </p>
                  )}
                </div>

                {/* Row 1 Col 3: Username */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="faculty-un" className="block text-xs font-bold text-[#403047]">
                      Username <span className="text-[#54258A]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowUsernameRules(!showUsernameRules)}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#54258A] hover:underline cursor-pointer"
                    >
                      <HelpCircle className="w-3 h-3" aria-hidden="true" />
                      <span>Rules</span>
                    </button>
                  </div>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#595160] font-bold text-sm">@</span>
                    <input
                      id="faculty-un"
                      type="text"
                      maxLength={30}
                      placeholder="e.g. dr.meena_r"
                      value={username}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\s/g, '');
                        setUsername(val);
                        if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
                      }}
                      className={`w-full h-[44px] pl-8 pr-20 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                        errors.username || usernameStatus === 'taken' || usernameStatus === 'invalid'
                          ? 'border-red-500'
                          : usernameStatus === 'available'
                          ? 'border-emerald-500 bg-emerald-50/20'
                          : 'border-[#f3bcd5] focus:border-[#54258A]'
                      }`}
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1 select-none">
                      {usernameStatus === 'checking' && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#54258A]" />}
                      {usernameStatus === 'available' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />}
                      {(usernameStatus === 'taken' || usernameStatus === 'invalid') && <AlertCircle className="w-3.5 h-3.5 text-red-600" />}
                    </div>
                  </div>
                  {(errors.username || usernameMessage) && (
                    <p role="alert" className={`mt-1 text-xs font-semibold ${usernameStatus === 'available' ? 'text-emerald-700' : 'text-red-700'}`}>
                      {errors.username || usernameMessage}
                    </p>
                  )}
                  {showUsernameRules && (
                    <p className="mt-1 text-[11px] text-[#4B4352] bg-[#F7F4FB] p-2 rounded-lg border border-[#EAE6ED]">
                      1–30 chars: A–Z, 0–9, underscore (_), full stop (.). No spaces, hyphens, or consecutive dots.
                    </p>
                  )}
                </div>

                {/* Row 2 Col 1: Gender */}
                <div>
                  <label htmlFor="faculty-gender" className="block text-xs font-bold text-[#403047] mb-1">
                    Gender <span className="text-[#54258A]">*</span>
                  </label>
                  <select
                    id="faculty-gender"
                    value={gender}
                    onChange={(e) => {
                      setGender(e.target.value as 'Male' | 'Female' | 'Other');
                      if (errors.gender) setErrors((prev) => ({ ...prev, gender: undefined }));
                    }}
                    className="w-full h-[44px] px-3.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all cursor-pointer"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {/* Row 2 Col 2: Date of Birth */}
                <div>
                  <label htmlFor="faculty-dob" className="block text-xs font-bold text-[#403047] mb-1">
                    Date of Birth <span className="text-[#54258A]">*</span>
                  </label>
                  <input
                    id="faculty-dob"
                    type="date"
                    value={dob}
                    onChange={(e) => {
                      setDob(e.target.value);
                      if (errors.dob) setErrors((prev) => ({ ...prev, dob: undefined }));
                    }}
                    className={`w-full h-[44px] px-3.5 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all cursor-pointer ${
                      errors.dob ? 'border-red-500' : 'border-[#f3bcd5] focus:border-[#54258A]'
                    }`}
                  />
                  {errors.dob && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.dob}</span>
                    </p>
                  )}
                </div>

                {/* Row 2 Col 3: Phone Number */}
                <div>
                  <label htmlFor="faculty-phone" className="block text-xs font-bold text-[#403047] mb-1">
                    Phone Number (10 Digits) <span className="text-[#54258A]">*</span>
                  </label>
                  <div className="flex gap-2">
                    <select
                      aria-label="Country code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-24 h-[44px] px-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] cursor-pointer"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code}
                        </option>
                      ))}
                    </select>
                    <div className="relative flex-1">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input
                        id="faculty-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        placeholder="10 digits"
                        value={phone}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/[^0-9]/g, '');
                          setPhone(digits);
                          if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                        }}
                        className={`w-full h-[44px] pl-9 pr-3 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                          errors.phone ? 'border-red-500' : 'border-[#f3bcd5] focus:border-[#54258A]'
                        }`}
                      />
                    </div>
                  </div>
                  {errors.phone && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.phone}</span>
                    </p>
                  )}
                </div>

                {/* Row 3 Col 1: Email + Inline OTP */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="faculty-email" className="block text-xs font-bold text-[#403047]">
                      Email (Gmail) <span className="text-[#54258A]">*</span>
                    </label>
                    {isEmailVerified && (
                      <span className="text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        Verified
                      </span>
                    )}
                  </div>

                  {otpSent && !isEmailVerified ? (
                    <div className="flex gap-1.5">
                      <div className="relative flex-1 min-w-0">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                        <input
                          id="faculty-email"
                          type="text"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setOtpSent(false);
                          }}
                          className="w-full h-[44px] pl-9 pr-2 bg-[#fffbfc] border border-[#f3bcd5] rounded-xl text-sm text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]"
                        />
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        aria-label="Enter 6-digit OTP"
                        placeholder="OTP"
                        value={enteredOtp}
                        onChange={(e) => {
                          setEnteredOtp(e.target.value.replace(/[^0-9]/g, ''));
                          if (errors.otp) setErrors((prev) => ({ ...prev, otp: undefined }));
                        }}
                        className="w-20 h-[44px] px-2 bg-white border border-[#54258A] rounded-xl text-sm font-mono text-center text-[#403047] focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyEmailOtp}
                        disabled={isVerifyingOtp || enteredOtp.length !== 6}
                        className="h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer shrink-0"
                      >
                        {isVerifyingOtp ? '...' : 'Verify'}
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                      <input
                        id="faculty-email"
                        type="text"
                        disabled={isEmailVerified}
                        placeholder="yourname@gmail.com"
                        value={email}
                        onChange={(e) => {
                          let val = e.target.value;
                          if (val.endsWith('@') && !val.slice(0, -1).includes('@')) {
                            val = `${val}gmail.com`;
                          }
                          setEmail(val);
                          setIsEmailVerified(false);
                          setOtpSent(false);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        onBlur={(e) => autoFillGmail(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Tab') {
                            autoFillGmail(email);
                          }
                        }}
                        className={`w-full h-[44px] pl-10 pr-24 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                          errors.email ? 'border-red-500' : isEmailVerified ? 'border-emerald-500 bg-emerald-50/20' : 'border-[#f3bcd5] focus:border-[#54258A]'
                        }`}
                      />
                      <div className="absolute right-1.5 top-1/2 -translate-y-1/2">
                        {isEmailVerified ? (
                          <button
                            type="button"
                            onClick={() => {
                              setIsEmailVerified(false);
                              setOtpSent(false);
                              setOtpSessionId(null);
                              setEnteredOtp('');
                              setOtpSuccessMessage(null);
                            }}
                            className="px-2.5 py-1 text-xs font-bold text-[#54258A] hover:bg-slate-100 rounded-lg cursor-pointer"
                          >
                            Change
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSendEmailOtp}
                            disabled={isSendingOtp || !email.trim() || Boolean(checkGmailSpelling(getNormalizedGmail(email)))}
                            className="h-8 px-3 rounded-lg bg-[#54258A] hover:bg-[#431d70] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
                          >
                            {isSendingOtp ? '...' : 'Send OTP'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                  {(errors.email || errors.otp) && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.email || errors.otp}</span>
                    </p>
                  )}
                </div>

                {/* Row 3 Col 2: Password */}
                <div>
                  <label htmlFor="faculty-password" className="block text-xs font-bold text-[#403047] mb-1">
                    Password (6 Digits) <span className="text-[#54258A]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                    <input
                      id="faculty-password"
                      type={showPassword ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="6-digit password"
                      value={password}
                      onFocus={() => setPasswordFocused(true)}
                      onBlur={() => setPasswordFocused(false)}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '');
                        setPassword(digits);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                      }}
                      className={`w-full h-[44px] pl-10 pr-10 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                        errors.password ? 'border-red-500' : 'border-[#f3bcd5] focus:border-[#54258A]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595160] hover:text-[#54258A] p-1 cursor-pointer"
                      aria-label={showPassword ? 'Hide Password' : 'Show Password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.password ? (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.password}</span>
                    </p>
                  ) : passwordFocused ? (
                    <p className="mt-1 text-[11px] text-[#4B4352]">
                      {password.length}/6 digits entered (numbers only)
                    </p>
                  ) : null}
                </div>

                {/* Row 3 Col 3: Confirm Password */}
                <div>
                  <label htmlFor="faculty-confirm-password" className="block text-xs font-bold text-[#403047] mb-1">
                    Confirm Password <span className="text-[#54258A]">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
                    <input
                      id="faculty-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Re-enter 6-digit password"
                      value={confirmPassword}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '');
                        setConfirmPassword(digits);
                        if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                      }}
                      className={`w-full h-[44px] pl-10 pr-10 bg-[#fffbfc] border rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A] transition-all ${
                        errors.confirmPassword ? 'border-red-500' : 'border-[#f3bcd5] focus:border-[#54258A]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#595160] hover:text-[#54258A] p-1 cursor-pointer"
                      aria-label={showConfirmPassword ? 'Hide Confirm Password' : 'Show Confirm Password'}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-red-700 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{errors.confirmPassword}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Row: Sign In link on left, Save & Continue on right */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="text-xs sm:text-sm text-[#4B4352] text-center sm:text-left">
                <span>Already have an account? </span>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="font-bold text-[#54258A] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
                >
                  Sign In
                </button>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !isEmailVerified}
                className="min-h-[44px] px-7 py-2.5 rounded-full bg-[#54258A] hover:bg-[#431d70] text-white font-bold text-sm shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
              >
                <span>{isSubmitting ? 'Saving...' : 'Save & Continue'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </AuthPageBackground>
  );
};
