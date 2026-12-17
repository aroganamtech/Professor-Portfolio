import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  Award,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Calendar,
  Building2,
  Tag,
  FastForward
} from 'lucide-react';
import { RegistrationStepTracker } from './RegistrationStepTracker';
import { AchievementRecord } from '../types';

export interface AchievementsData {
  achievements: AchievementRecord[];
}

interface AchievementsStepProps {
  initialData?: AchievementRecord[];
  defaultInstitution?: string;
  onNavigateHome: () => void;
  onBack: () => void;
  onProceed: (data: AchievementsData) => void;
  onSkip: () => void;
  onSkipToFinish: () => void;
  isSaving?: boolean;
}

const CATEGORY_OPTIONS = [
  'Academic Excellence',
  'Best Research Paper',
  'Faculty of the Year',
  'Distinguished Alumnus',
  'Patent Grant',
  'Teaching Innovation',
  'National Fellowship',
  'Institutional Honor',
  'Other'
];

export const AchievementsStep: React.FC<AchievementsStepProps> = ({
  initialData,
  defaultInstitution = 'Academic Institution',
  onNavigateHome,
  onBack,
  onProceed,
  onSkip,
  onSkipToFinish,
  isSaving = false
}) => {
  const [achievements, setAchievements] = useState<AchievementRecord[]>(
    initialData && initialData.length > 0
      ? initialData
      : [
          {
            title: 'Outstanding Academic Achievement Award',
            issuer: defaultInstitution,
            year: new Date().getFullYear().toString(),
            category: 'Academic Excellence'
          }
        ]
  );

  const handleAddAchievement = () => {
    setAchievements((prev) => [
      ...prev,
      {
        title: '',
        issuer: defaultInstitution,
        year: new Date().getFullYear().toString(),
        category: 'Best Research Paper'
      }
    ]);
  };

  const handleRemoveAchievement = (index: number) => {
    setAchievements((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateAchievement = (
    index: number,
    field: keyof AchievementRecord,
    value: string
  ) => {
    setAchievements((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const clean = achievements
      .filter((a) => a.title.trim())
      .map((a, i) => ({
        ...a,
        id: a.id || `ach-${Date.now()}-${i}`,
        title: a.title.trim(),
        issuer: a.issuer.trim() || defaultInstitution,
        year: String(a.year || '').trim() || new Date().getFullYear().toString(),
        category: a.category || 'Academic Excellence'
      }));

    onProceed({
      achievements: clean.length > 0 ? clean : achievements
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
        <span className="font-bold text-[#54258A]">Achievements</span>
      </nav>

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto space-y-6">
        {/* Step Tracker (Step 4 of 6) */}
        <RegistrationStepTracker currentStep={4} />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 text-center space-y-1 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto mb-2 shadow-xs">
              <Award className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
              Honors & <span className="text-[#54258A]">Achievements</span>
            </h1>
            <p className="text-xs text-gray-500 font-medium max-w-lg mx-auto">
              Add your recognitions, academic awards, fellowships, or teaching honors
            </p>
          </div>

          {/* Achievements List Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#403047]">
                    Awards & Honors ({achievements.length})
                  </h2>
                  <p className="text-xs text-gray-500">
                    Add recognitions that showcase your academic impact
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddAchievement}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] font-bold text-xs border border-[#f3bcd5] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Achievement</span>
              </button>
            </div>

            <div className="space-y-4">
              {achievements.map((item, index) => (
                <div
                  key={index}
                  className="p-4 sm:p-5 rounded-2xl bg-[#fffbfc] border border-[#f5c2d9] space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">
                      Achievement #{index + 1}
                    </span>
                    {achievements.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAchievement(index)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove achievement"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {/* Title */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Award / Achievement Title <span className="text-[#54258A]">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Outstanding Faculty of the Year Award"
                        value={item.title}
                        onChange={(e) =>
                          handleUpdateAchievement(index, 'title', e.target.value)
                        }
                        className="w-full px-3.5 py-2.5 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                      />
                    </div>

                    {/* Issuer */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Conferring Body / Institution
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="e.g. IEEE / Anna University"
                          value={item.issuer}
                          onChange={(e) =>
                            handleUpdateAchievement(index, 'issuer', e.target.value)
                          }
                          className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Year */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year Received
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="e.g. 2024"
                          value={item.year}
                          onChange={(e) =>
                            handleUpdateAchievement(index, 'year', e.target.value)
                          }
                          className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Category */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Achievement Category
                      </label>
                      <div className="relative">
                        <Tag className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                          value={item.category || 'Academic Excellence'}
                          onChange={(e) =>
                            handleUpdateAchievement(index, 'category', e.target.value)
                          }
                          className="w-full pl-10 pr-3.5 py-2.5 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                        >
                          {CATEGORY_OPTIONS.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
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
