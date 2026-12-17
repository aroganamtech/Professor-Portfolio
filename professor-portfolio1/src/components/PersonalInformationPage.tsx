import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  User,
  Mail,
  Phone,
  Heart,
  Calendar,
  MapPin,
  AlertCircle,
  ArrowRight,
  ArrowLeft
} from 'lucide-react';
import { RegistrationStep1Data } from './RegistrationPage';
import { EducationData } from './EducationQualificationPage';

export interface PersonalInfoData {
  fullName: string;
  email: string;
  phone: string;
  maritalStatus?: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  linkedin?: string;
  officialAddress: string;
}

interface PersonalInformationPageProps {
  registrationData: RegistrationStep1Data;
  educationData: EducationData;
  initialPersonalInfo?: Partial<PersonalInfoData>;
  onNavigateHome: () => void;
  onBackToEducation: () => void;
  onSaveAndComplete: (data: PersonalInfoData) => void;
  isSaving?: boolean;
}

export const PersonalInformationPage: React.FC<PersonalInformationPageProps> = ({
  registrationData,
  educationData,
  initialPersonalInfo,
  onNavigateHome,
  onBackToEducation,
  onSaveAndComplete,
  isSaving = false
}) => {
  // Automatically retrieve actual registration details - no hardcoded names or sample numbers
  const [fullName, setFullName] = useState(
    initialPersonalInfo?.fullName || `${registrationData.firstName} ${registrationData.lastName}`.trim()
  );
  const email = registrationData.email;
  const phone = `${registrationData.countryCode} ${registrationData.phone}`;

  // Form Fields - clean defaults without hardcoded Kalpana or mock profiles
  const [dob, setDob] = useState(initialPersonalInfo?.dob || '');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>(initialPersonalInfo?.gender || 'Female');
  const [officialAddress, setOfficialAddress] = useState(
    initialPersonalInfo?.officialAddress || (educationData.ug?.college ? `${educationData.ug.college}` : '')
  );

  const [errors, setErrors] = useState<{
    fullName?: string;
    dob?: string;
    officialAddress?: string;
  }>({});

  const validate = (): boolean => {
    const errs: typeof errors = {};

    if (!fullName.trim()) {
      errs.fullName = 'Full Name is required.';
    }

    if (!dob) {
      errs.dob = 'Date of Birth is required.';
    }

    if (!officialAddress.trim()) {
      errs.officialAddress = 'Official Address is required.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const payload: PersonalInfoData = {
      fullName: fullName.trim(),
      email,
      phone,
      maritalStatus: initialPersonalInfo?.maritalStatus || 'Single',
      dob,
      gender,
      linkedin: initialPersonalInfo?.linkedin || undefined,
      officialAddress: officialAddress.trim()
    };

    onSaveAndComplete(payload);
  };

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-medium text-gray-500">
        <button
          onClick={onNavigateHome}
          className="flex items-center gap-1.5 text-gray-600 hover:text-[#54258A] transition-colors cursor-pointer"
        >
          <Home className="w-3.5 h-3.5 text-[#54258A]" />
          <span>Home</span>
        </button>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        <span className="text-gray-600">Register</span>
        <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
        <span className="font-bold text-[#54258A]">Personal Information</span>
      </nav>

      {/* Main Form Container - Simple, Clean, Neat */}
      <form onSubmit={handleNext} className="max-w-5xl mx-auto space-y-6">
        
        {/* Header Title */}
        <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 text-center space-y-1 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto mb-2 shadow-xs">
            <User className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
            Personal <span className="text-[#54258A]">Information</span>
          </h1>
          <p className="text-xs text-gray-500 font-medium">
            Contact information and personal profile details
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
          
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-[#403047] mb-1">
              Full Name <span className="text-[#54258A]">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  if (errors.fullName) setErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none ${
                  errors.fullName ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                }`}
              />
            </div>
            {errors.fullName && (
              <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                <span>{errors.fullName}</span>
              </p>
            )}
          </div>

          {/* Email ID & Phone Number (Automatically retrieved from actual registration) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#403047] mb-1">
                Email ID
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#54258A]" />
                <input
                  type="email"
                  value={email}
                  readOnly
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-700 font-semibold cursor-not-allowed select-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#403047] mb-1">
                Phone Number
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#54258A]" />
                <input
                  type="text"
                  value={phone}
                  readOnly
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm text-gray-700 font-semibold cursor-not-allowed select-none"
                />
              </div>
            </div>
          </div>

          {/* Gender */}
          <div>
            <label className="block text-xs font-bold text-[#403047] mb-1">
              Gender <span className="text-[#54258A]">*</span>
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as any)}
              className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {/* Date of Birth */}
          <div>
            <label className="block text-xs font-bold text-[#403047] mb-1">
              Date of Birth <span className="text-[#54258A]">*</span>
            </label>
            <div className="relative">
              <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="date"
                max="2005-12-31"
                min="1950-01-01"
                value={dob}
                onChange={(e) => {
                  setDob(e.target.value);
                  if (errors.dob) setErrors((prev) => ({ ...prev, dob: undefined }));
                }}
                className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none ${
                  errors.dob ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                }`}
              />
            </div>
            {errors.dob && (
              <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                <span>{errors.dob}</span>
              </p>
            )}
          </div>

          {/* Official Address */}
          <div>
            <label className="block text-xs font-bold text-[#403047] mb-1">
              Official Campus / Faculty Address <span className="text-[#54258A]">*</span>
            </label>
            <div className="relative">
              <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
              <textarea
                rows={3}
                placeholder="Enter official college / department address"
                value={officialAddress}
                onChange={(e) => {
                  setOfficialAddress(e.target.value);
                  if (errors.officialAddress) setErrors((prev) => ({ ...prev, officialAddress: undefined }));
                }}
                className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                  errors.officialAddress ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                }`}
              />
            </div>
            {errors.officialAddress && (
              <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                <AlertCircle className="w-3 h-3 flex-shrink-0" />
                <span>{errors.officialAddress}</span>
              </p>
            )}
          </div>

        </div>

        {/* Back and Save & Continue Buttons */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={onBackToEducation}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-[#403047] font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-8 py-3 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#54258A]/20 transition-all cursor-pointer disabled:opacity-50"
          >
            <span>{isSaving ? 'Saving Registration...' : 'Save & Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </form>

    </div>
  );
};
