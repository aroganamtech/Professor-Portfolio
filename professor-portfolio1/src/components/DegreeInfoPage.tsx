import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  ArrowLeft,
  GraduationCap,
  Building2,
  Calendar,
  CheckCircle,
  Download,
  Mail,
  Users,
  Award,
  BookOpen,
  MapPin,
  FileCheck,
  Check,
  Shield
} from 'lucide-react';
import { Professor } from '../types';
import { generateProfessorCV } from '../utils/pdfGenerator';

interface DegreeInfoPageProps {
  professor: Professor;
  onBackToProfile: () => void;
  onNavigateHome: () => void;
  onNavigateDirectory: () => void;
  onNavigateMessage: (prof: Professor) => void;
  onToggleConnect: (profId: string) => void;
  isViewingFromAdmin?: boolean;
  onNavigateAdmin?: () => void;
}

export const DegreeInfoPage: React.FC<DegreeInfoPageProps> = ({
  professor,
  onBackToProfile,
  onNavigateHome,
  onNavigateDirectory,
  onNavigateMessage,
  onToggleConnect,
  isViewingFromAdmin,
  onNavigateAdmin
}) => {
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleDownloadCV = () => {
    try {
      generateProfessorCV(professor);
      showToast('CV downloaded successfully as PDF!');
    } catch (e) {
      console.error(e);
      showToast('Error generating PDF.');
    }
  };

  const handleConnectClick = () => {
    onToggleConnect(professor.id);
    showToast(professor.isConnected ? 'Connection removed' : 'Connected with professor successfully!');
  };

  const safeAvatar =
    professor.avatar && !professor.avatar.includes('1534528741775-53994a69daeb')
      ? professor.avatar
      : '/assets/extracted/prof_academic_portrait.jpg';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-6">
      
      {/* Toast Notification (Light Neumorphic) */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 neu-raised bg-white text-[#403047] px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-200 animate-fadeIn">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* 1. BREADCRUMB & BACK BUTTON */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <nav className="flex items-center gap-2 text-xs font-medium text-gray-500">
            <button
              onClick={onNavigateHome}
              className="flex items-center gap-1.5 text-gray-600 hover:text-[#54258A] transition-colors"
            >
              <Home className="w-3.5 h-3.5 text-[#54258A]" />
              <span>Home</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <button
              onClick={onNavigateDirectory}
              className="hover:text-[#54258A] transition-colors"
            >
              Professors
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <button
              onClick={onBackToProfile}
              className="hover:text-[#54258A] transition-colors"
            >
              {professor.name}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="font-bold text-[#54258A]">Degree Information</span>
          </nav>

          {isViewingFromAdmin && (
            <button
              type="button"
              onClick={onNavigateAdmin || onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/80 hover:bg-purple-200/80 text-[#54258A] border border-slate-200 text-xs font-bold transition-all cursor-pointer shadow-2xs"
              title="Return to Master Admin Console"
            >
              <Shield className="w-3 h-3 text-[#54258A]" />
              <span>Viewing from Admin Portal</span>
            </button>
          )}
        </div>

        {/* Prominent Back to Profile Button */}
        <button
          onClick={onBackToProfile}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full neu-btn-secondary text-xs sm:text-sm font-bold w-fit cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-[#54258A]" />
          <span>Back to Professor Profile</span>
        </button>
      </div>

      {/* 2. PROFESSOR MINI HERO BANNER */}
      <div className="relative neu-raised rounded-3xl overflow-hidden p-6 sm:p-7">
        <div className="absolute top-0 right-0 w-full sm:w-2/3 h-full bg-gradient-to-l from-[#fedbe9]/70 via-[#fef2f7]/40 to-transparent pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full overflow-hidden neu-raised-sm border-2 border-white">
                <img
                  src={safeAvatar}
                  alt={professor.name}
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).src = '/assets/extracted/prof_academic_portrait.jpg';
                  }}
                  className="w-full h-full object-cover object-top"
                />
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#403047] tracking-tight">
                  {professor.name}
                </h1>
                <span className="w-4 h-4 rounded-full bg-[#54258A] text-white flex items-center justify-center text-[10px] font-bold neu-raised-sm">
                  ✓
                </span>
              </div>
              <p className="text-sm font-bold text-[#403047]">{professor.designation}</p>
              <p className="text-xs sm:text-sm font-bold text-[#54258A]">{professor.department}</p>
              <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-gray-700">
                <span className="flex items-center gap-1 font-semibold text-[#403047]">
                  <Building2 className="w-3.5 h-3.5 text-[#54258A]" />
                  {professor.institution}
                </span>
                <span className="text-gray-300">|</span>
                <span className="flex items-center gap-1 text-gray-700">
                  <MapPin className="w-3.5 h-3.5 text-[#54258A]" />
                  {professor.location}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button
              onClick={handleConnectClick}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                professor.isConnected
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm shadow-emerald-600/30 border border-emerald-500/80 active:scale-95'
                  : 'neu-btn-primary'
              }`}
            >
              {professor.isConnected ? (
                <Check className="w-3.5 h-3.5 text-white stroke-[2.5]" />
              ) : (
                <Users className="w-3.5 h-3.5" />
              )}
              <span>{professor.isConnected ? 'Connected' : 'Connect'}</span>
            </button>

            <button
              onClick={() => onNavigateMessage(professor)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full neu-btn-secondary text-xs font-bold cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5 text-[#54258A]" />
              <span>Message</span>
            </button>

            <button
              onClick={handleDownloadCV}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full neu-btn-secondary text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#54258A]" />
              <span>Download CV</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. DEDICATED DEGREE INFORMATION SECTION (MATCHING REFERENCE THEME) */}
      <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-6">
        
        {/* Header Title with Mortarboard Icon */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200/80 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#ffffff] border border-slate-200 flex items-center justify-center text-[#54258A]">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[#403047]">
                Complete Educational Qualifications
              </h2>
              <p className="text-xs text-gray-500 font-medium">
                Verified academic credentials, degrees, and university records
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
              <FileCheck className="w-3.5 h-3.5" />
              Verified Credentials
            </span>
          </div>
        </div>

        {/* Main Degrees Table + Cap Illustration (Option B view) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-9 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b-2 border-slate-200 text-[#54258A] font-black uppercase text-[11px] tracking-wider">
                  <th className="py-3 px-4">S.No.</th>
                  <th className="py-3 px-4">Degree</th>
                  <th className="py-3 px-4">Specialization</th>
                  <th className="py-3 px-4">Institution / University</th>
                  <th className="py-3 px-4 text-center">Year of Passing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-100 font-medium text-gray-800">
                {professor.degreeInfo.map((deg) => (
                  <tr key={deg.sNo} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-4 font-black text-[#403047]">{deg.sNo}</td>
                    <td className="py-4 px-4">
                      <span className="inline-block px-2.5 py-1 rounded-lg bg-[#ffffff] font-black text-[#54258A] border border-slate-200">
                        {deg.degree}
                      </span>
                    </td>
                    <td className="py-4 px-4 font-semibold text-[#403047]">{deg.specialization}</td>
                    <td className="py-4 px-4 text-gray-700">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                        <span>{deg.institution}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center font-bold text-[#54258A]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {deg.year}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Academic Mortarboard Illustration */}
          <div className="lg:col-span-3 flex flex-col items-center justify-center p-4 bg-[#fff7fa] rounded-2xl border border-slate-200/80 text-center">
            <img
              src="/assets/extracted/degree_cap_books.png"
              alt="Academic Mortarboard and Books"
              className="h-28 w-auto object-contain select-none mb-2"
            />
            <p className="text-xs font-bold text-[#403047]">Academic Journey</p>
            <p className="text-[10px] text-gray-500 font-medium mt-0.5">
              {professor.degreeInfo.length} Completed Academic Degrees
            </p>
          </div>
        </div>

        {/* Individual Detailed Degree Cards */}
        <div className="space-y-4 pt-4">
          <h3 className="text-sm font-black text-[#403047] uppercase tracking-wide">
            Degree Details & Academic Milestones
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {professor.degreeInfo.map((deg, idx) => (
              <div
                key={idx}
                className="bg-[#fffbfc] rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between hover:border-[#54258A] hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-black text-white bg-[#54258A] px-2.5 py-1 rounded-full">
                      Level {deg.sNo}
                    </span>
                    <span className="text-xs font-bold text-[#54258A] flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Class of {deg.year}
                    </span>
                  </div>

                  <h4 className="text-base font-black text-[#403047] group-hover:text-[#54258A] transition-colors">
                    {deg.degree}
                  </h4>
                  <p className="text-xs font-bold text-gray-600 mt-0.5">
                    {deg.specialization}
                  </p>

                  <div className="mt-4 pt-3 border-t border-slate-200/80 space-y-2 text-xs text-gray-700">
                    <div className="flex items-start gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0 mt-0.5" />
                      <span className="font-semibold text-[#403047]">{deg.institution}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-gray-500 text-[11px]">
                      <Award className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                      <span>Conferred with Academic Honors</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/80">
                  <div className="text-[11px] text-[#54258A] font-bold flex items-center gap-1">
                    <BookOpen className="w-3 h-3" />
                    <span>Specialization: {deg.specialization}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Navigation & Actions */}
        <div className="pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <button
            onClick={onBackToProfile}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#54258A]/20 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Complete Professor Profile</span>
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadCV}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-[#f4b8d4] text-[#403047] hover:border-[#54258A] hover:text-[#54258A] text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#54258A]" />
              <span>Download Academic CV</span>
            </button>
            <button
              onClick={() => onNavigateMessage(professor)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white border border-[#f4b8d4] text-[#403047] hover:border-[#54258A] hover:text-[#54258A] text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer"
            >
              <Mail className="w-4 h-4 text-[#54258A]" />
              <span>Contact Professor</span>
            </button>
          </div>
        </div>

      </div>

    </div>
  );
};
