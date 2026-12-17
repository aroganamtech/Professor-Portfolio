import React from 'react';
import {
  Home,
  CheckCircle,
  GraduationCap,
  Mail,
  Phone,
  ArrowRight,
  Building2,
  ExternalLink,
  LayoutDashboard
} from 'lucide-react';
import { Professor } from '../types';

interface RegistrationCompletionPageProps {
  professor: Professor;
  onViewProfile: () => void;
  onExploreDirectory: () => void;
  onNavigateHome: () => void;
  onOpenDashboard?: () => void;
}

export const RegistrationCompletionPage: React.FC<RegistrationCompletionPageProps> = ({
  professor,
  onViewProfile,
  onExploreDirectory,
  onNavigateHome,
  onOpenDashboard
}) => {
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
        <span className="text-gray-400">/</span>
        <span className="font-bold text-[#54258A]">Registration Complete</span>
      </nav>

      {/* Main Congratulations Card - Simple, Clean, Neat */}
      <div className="w-full max-w-6xl mx-auto bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-12 shadow-xs text-center space-y-6">
        
        <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-300 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#fce5ee] text-[#54258A] text-xs font-bold uppercase tracking-wider">
            <CheckCircle className="w-3.5 h-3.5" /> Registration Completed Successfully
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
            Welcome, <span className="text-[#54258A]">{professor.name}</span>!
          </h1>
          <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto font-medium">
            Your Professor Portfolio registration has been completed successfully. Thank you for registering!
          </p>
        </div>

        {/* Clean Summary Card */}
        <div className="bg-[#fffbfc] rounded-2xl border border-[#f4bcd5] p-5 text-left space-y-3 max-w-lg mx-auto">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/80">
            <div>
              <div className="text-[11px] text-gray-500 font-medium">Faculty Member ID</div>
              <div className="text-sm font-black text-[#403047]">{professor.id}</div>
            </div>
            <div className="text-right">
              <div className="text-[11px] text-gray-500 font-medium">Status</div>
              <div className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                <CheckCircle className="w-3.5 h-3.5" /> Active & Verified
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="flex items-center gap-2 text-gray-700">
              <Mail className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
              <span className="truncate font-semibold">{professor.email}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700">
              <Phone className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
              <span className="font-semibold">{professor.phone}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-700 sm:col-span-2">
              <Building2 className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
              <span className="truncate font-semibold">{professor.institution}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            onClick={onViewProfile}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm shadow-md shadow-[#54258A]/25 transition-all cursor-pointer"
          >
            <span>View My Professor Profile</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {onOpenDashboard && (
            <button
              onClick={onOpenDashboard}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full neu-btn-secondary text-[#403047] hover:text-[#54258A] font-bold text-xs sm:text-sm shadow-md transition-all cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4 text-[#54258A]" />
              <span>Open Faculty Dashboard</span>
            </button>
          )}

          <button
            onClick={onExploreDirectory}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full border border-[#f4bcd5] bg-white hover:bg-slate-50 text-[#403047] font-bold text-xs sm:text-sm shadow-xs transition-colors cursor-pointer"
          >
            <span>Explore Professors Directory</span>
            <ExternalLink className="w-4 h-4 text-[#54258A]" />
          </button>
        </div>

      </div>

    </div>
  );
};
