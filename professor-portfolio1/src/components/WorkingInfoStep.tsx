import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  FastForward,
  CheckCircle2
} from 'lucide-react';
import { RegistrationStepTracker } from './RegistrationStepTracker';
import { WorkRecord } from '../types';

export interface WorkingInfoData {
  designation: string;
  department: string;
  institution: string;
  experienceYears: number;
  institutionsCount: number;
  hodSince?: string;
  experiences: WorkRecord[];
}

interface WorkingInfoStepProps {
  initialData?: Partial<WorkingInfoData>;
  defaultInstitution?: string;
  defaultDepartment?: string;
  onNavigateHome: () => void;
  onBack: () => void;
  onProceed: (data: WorkingInfoData) => void;
  onSkip: () => void;
  onSkipToFinish: () => void;
  isSaving?: boolean;
}

const DESIGNATION_OPTIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor (Senior Grade)',
  'Assistant Professor',
  'Head of the Department (HOD)',
  'Dean of Academic Affairs',
  'Dean of Research & Development',
  'Principal / Director',
  'Visiting Professor',
  'Lecturer',
  'Senior Research Fellow'
];

export const WorkingInfoStep: React.FC<WorkingInfoStepProps> = ({
  initialData,
  defaultInstitution = '',
  defaultDepartment = '',
  onNavigateHome,
  onBack,
  onProceed,
  onSkip,
  onSkipToFinish,
  isSaving = false
}) => {
  const [designation, setDesignation] = useState(
    initialData?.designation || 'Assistant Professor'
  );
  const [department, setDepartment] = useState(
    initialData?.department || defaultDepartment || 'Department of Computer Science & Engineering'
  );
  const [institution, setInstitution] = useState(
    initialData?.institution || defaultInstitution || ''
  );
  const [experienceYears, setExperienceYears] = useState<number>(
    initialData?.experienceYears !== undefined ? initialData.experienceYears : 5
  );
  const [institutionsCount, setInstitutionsCount] = useState<number>(
    initialData?.institutionsCount !== undefined ? initialData.institutionsCount : 1
  );
  const [hodSince, setHodSince] = useState(initialData?.hodSince || '');

  // Experience history list
  const [experiences, setExperiences] = useState<WorkRecord[]>(
    initialData?.experiences && initialData.experiences.length > 0
      ? initialData.experiences
      : [
          {
            title: designation,
            institution: institution || defaultInstitution || 'Academic Institution',
            duration: '2021 – Present',
            isCurrent: true
          }
        ]
  );

  const handleAddExperience = () => {
    setExperiences((prev) => [
      ...prev,
      {
        title: 'Assistant Professor',
        institution: '',
        duration: '2018 – 2021',
        isCurrent: false
      }
    ]);
  };

  const handleRemoveExperience = (index: number) => {
    setExperiences((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateExperience = (index: number, field: keyof WorkRecord, value: any) => {
    setExperiences((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const formatDateForInput = (val?: string): string => {
    if (!val) return '';
    const trimmed = val.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    if (/^\d{4}$/.test(trimmed)) return `${trimmed}-01-01`;
    const parsed = Date.parse(trimmed);
    if (!isNaN(parsed)) {
      const d = new Date(parsed);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return '';
  };

  const formatExperienceDate = (dateStr?: string): string => {
    if (!dateStr) return '';
    const trimmed = dateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      const [y, m, d] = trimmed.split('-');
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const monthName = months[parseInt(m, 10) - 1] || m;
      return `${parseInt(d, 10)} ${monthName} ${y}`;
    }
    return trimmed;
  };

  const getExperienceStart = (exp: WorkRecord): string => {
    if (exp.startYear !== undefined && exp.startYear !== null && exp.startYear !== '') {
      return exp.startYear;
    }
    if (!exp.duration) return '';
    const parts = exp.duration.split(/\s*(?:–|-|to)\s*/i);
    return (parts[0] || '').trim();
  };

  const getExperienceEnd = (exp: WorkRecord): string => {
    if (exp.endYear !== undefined && exp.endYear !== null && exp.endYear !== '') {
      return exp.endYear;
    }
    if (!exp.duration) return '';
    const parts = exp.duration.split(/\s*(?:–|-|to)\s*/i);
    if (parts.length > 1) {
      const end = parts[1].trim();
      if (end.toLowerCase() === 'present') return '';
      return end;
    }
    return '';
  };

  const handleUpdateExperienceStart = (index: number, startVal: string) => {
    setExperiences((prev) =>
      prev.map((exp, i) => {
        if (i !== index) return exp;
        const current = Boolean(exp.isCurrent);
        const endVal = getExperienceEnd(exp);
        const startDisplay = formatExperienceDate(startVal);
        const endDisplay = formatExperienceDate(endVal);
        let dur = '';
        if (current) {
          dur = startDisplay ? `${startDisplay} – Present` : 'Present';
        } else {
          dur = startDisplay && endDisplay ? `${startDisplay} – ${endDisplay}` : (startDisplay || endDisplay || '');
        }
        return {
          ...exp,
          startYear: startVal,
          duration: dur
        };
      })
    );
  };

  const handleUpdateExperienceEnd = (index: number, endVal: string) => {
    setExperiences((prev) =>
      prev.map((exp, i) => {
        if (i !== index) return exp;
        const startVal = getExperienceStart(exp);
        const startDisplay = formatExperienceDate(startVal);
        const endDisplay = formatExperienceDate(endVal);
        const dur = startDisplay && endDisplay ? `${startDisplay} – ${endDisplay}` : (startDisplay || endDisplay || '');
        return {
          ...exp,
          endYear: endVal,
          duration: dur
        };
      })
    );
  };

  const handleToggleExperienceCurrent = (index: number, isCurrent: boolean) => {
    setExperiences((prev) =>
      prev.map((exp, i) => {
        if (i !== index) return exp;
        const startVal = getExperienceStart(exp);
        const endVal = getExperienceEnd(exp);
        const startDisplay = formatExperienceDate(startVal);
        const endDisplay = formatExperienceDate(endVal);
        let dur = '';
        if (isCurrent) {
          dur = startDisplay ? `${startDisplay} – Present` : 'Present';
        } else {
          dur = startDisplay && endDisplay ? `${startDisplay} – ${endDisplay}` : (startDisplay || endDisplay || '');
        }
        return {
          ...exp,
          isCurrent,
          duration: dur
        };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanExperiences = experiences
      .filter((exp) => (exp.title || '').trim() || exp.institution.trim())
      .map((exp) => ({
        ...exp,
        title: (exp.title || '').trim() || designation,
        institution: exp.institution.trim() || institution || 'Academic Institution',
        duration: (exp.duration || '').trim() || '2021 – Present'
      }));

    const finalExperiences =
      cleanExperiences.length > 0
        ? cleanExperiences
        : [
            {
              title: designation,
              institution: institution.trim() || 'Academic Institution',
              duration: '2021 – Present',
              isCurrent: true
            }
          ];

    onProceed({
      designation,
      department: department.trim(),
      institution: institution.trim(),
      experienceYears: Number(experienceYears) || 0,
      institutionsCount: Number(institutionsCount) || 1,
      hodSince: designation.includes('HOD') || designation.includes('Head') ? hodSince.trim() : undefined,
      experiences: finalExperiences
    });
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
        <span className="font-bold text-[#54258A]">Working Information</span>
      </nav>

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto space-y-6">
        {/* Step Tracker (Step 3 of 6) */}
        <RegistrationStepTracker currentStep={3} />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 text-center space-y-1 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto mb-2 shadow-xs">
              <Briefcase className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
              Working <span className="text-[#54258A]">Information</span>
            </h1>
            <p className="text-xs text-gray-500 font-medium max-w-lg mx-auto">
              Add your current academic designation, teaching experience, and institution records
            </p>
          </div>

          {/* SECTION: Current Academic Appointment */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-5">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80">
              <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-[#403047]">
                  Current Academic Appointment
                </h2>
                <p className="text-xs text-gray-500">
                  Your primary faculty role and current working university or college
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Designation */}
              <div>
                <label className="block text-xs font-bold text-[#403047] mb-1">
                  Designation <span className="text-[#54258A]">*</span>
                </label>
                <select
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                >
                  {DESIGNATION_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              {/* Department */}
              <div>
                <label className="block text-xs font-bold text-[#403047] mb-1">
                  Department Name <span className="text-[#54258A]">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Department of Computer Science & Engineering"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                />
              </div>

              {/* Current Institution */}
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-[#403047] mb-1">
                  Current Institution / University <span className="text-[#54258A]">*</span>
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Enter university or college name"
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Total Experience in Years */}
              <div>
                <label className="block text-xs font-bold text-[#403047] mb-1">
                  Total Teaching / Academic Experience (Years)
                </label>
                <div className="relative">
                  <Clock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {/* Institutions Count */}
              <div>
                <label className="block text-xs font-bold text-[#403047] mb-1">
                  Institutions Served Count
                </label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={institutionsCount}
                    onChange={(e) => setInstitutionsCount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                  />
                </div>
              </div>

              {/* HOD Since (Only relevant if HOD) */}
              {(designation.includes('HOD') || designation.includes('Head')) && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-[#403047] mb-1">
                    Serving as HOD Since (Year)
                  </label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="e.g. 2021"
                      value={hodSince}
                      onChange={(e) => setHodSince(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* SECTION: Experience Timeline / History */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#403047]">
                    Experience History Records
                  </h2>
                  <p className="text-xs text-gray-500">
                    Add prior academic roles or research positions
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddExperience}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] font-bold text-xs border border-[#f3bcd5] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Position</span>
              </button>
            </div>

            <div className="space-y-3">
              {experiences.map((exp, index) => (
                <div
                  key={index}
                  className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f5c2d9] space-y-3 relative group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">
                      Position #{index + 1} {exp.isCurrent ? '(Current)' : ''}
                    </span>
                    {experiences.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveExperience(index)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove position"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-[#403047] mb-1">
                        Designation / Role
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Associate Professor"
                        value={exp.title}
                        onChange={(e) => handleUpdateExperience(index, 'title', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-[#403047] mb-1">
                        Institution / College
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. MIT Campus, Anna University"
                        value={exp.institution}
                        onChange={(e) => handleUpdateExperience(index, 'institution', e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] font-bold text-[#403047]">
                          Duration (Calendar Selection)
                        </label>
                        <label className="flex items-center gap-1.5 text-xs font-bold text-[#54258A] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.isCurrent)}
                            onChange={(e) => handleToggleExperienceCurrent(index, e.target.checked)}
                            className="accent-[#54258A] w-3.5 h-3.5 rounded cursor-pointer"
                          />
                          <span>Current</span>
                        </label>
                      </div>

                      {Boolean(exp.isCurrent) ? (
                        <div>
                          <div className="flex items-center justify-between mb-0.5">
                            <label className="text-[10px] font-bold text-gray-500">Start Date</label>
                            <span className="text-[10px] font-bold text-[#54258A] bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md select-none">
                              Currently Working (Present)
                            </span>
                          </div>
                          <input
                            type="date"
                            value={formatDateForInput(getExperienceStart(exp))}
                            onChange={(e) => handleUpdateExperienceStart(index, e.target.value)}
                            onClick={(e) => {
                              try {
                                (e.target as any).showPicker?.();
                              } catch {}
                            }}
                            className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none cursor-pointer"
                            title="Click to pick Start Date from Calendar"
                          />
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Start Date</label>
                            <input
                              type="date"
                              value={formatDateForInput(getExperienceStart(exp))}
                              onChange={(e) => handleUpdateExperienceStart(index, e.target.value)}
                              onClick={(e) => {
                                try {
                                  (e.target as any).showPicker?.();
                                } catch {}
                              }}
                              className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none cursor-pointer"
                              title="Click to pick Start Date from Calendar"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Ending Date</label>
                            <input
                              type="date"
                              value={formatDateForInput(getExperienceEnd(exp))}
                              onChange={(e) => handleUpdateExperienceEnd(index, e.target.value)}
                              onClick={(e) => {
                                try {
                                  (e.target as any).showPicker?.();
                                } catch {}
                              }}
                              className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none cursor-pointer"
                              title="Click to pick Ending Date from Calendar"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Action Buttons with Clear Skip Options */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-[#403047] font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <div className="w-full sm:w-auto flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onSkip}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#f3bcd5] bg-[#ffffff] hover:bg-[#ffe8f1] text-[#54258A] font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                <span>Skip this step</span>
              </button>

              <button
                type="button"
                onClick={onSkipToFinish}
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 font-semibold text-xs sm:text-sm transition-colors cursor-pointer disabled:opacity-50"
              >
                <FastForward className="w-4 h-4 text-gray-500" />
                <span>Skip to Finish</span>
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#54258A]/20 transition-all cursor-pointer disabled:opacity-60"
              >
                <span>Save & Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
