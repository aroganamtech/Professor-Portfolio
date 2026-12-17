import React from 'react';
import { Home, ChevronRight, User, GraduationCap, Building2, ArrowRight } from 'lucide-react';
import { AuthPageBackground } from './AuthPageBackground';

interface RoleChooserPageProps {
  onSelectRole: (role: 'candidate' | 'faculty' | 'organisation') => void;
  onNavigateHome: () => void;
  onNavigateLogin: () => void;
}

export const RoleChooserPage: React.FC<RoleChooserPageProps> = ({
  onSelectRole,
  onNavigateHome,
  onNavigateLogin
}) => {
  const roles = [
    {
      id: 'candidate' as const,
      title: 'Candidate',
      subtitle: 'For job seekers and students',
      icon: User,
      buttonLabel: 'Register as Candidate'
    },
    {
      id: 'faculty' as const,
      title: 'Faculty',
      subtitle: 'For professors and teachers',
      icon: GraduationCap,
      buttonLabel: 'Register as Faculty'
    },
    {
      id: 'organisation' as const,
      title: 'Organisation',
      subtitle: 'For colleges, universities and companies',
      icon: Building2,
      buttonLabel: 'Register as Organisation'
    }
  ];

  return (
    <AuthPageBackground fullScreen className="px-4 py-6 sm:py-8">
      <div className="max-w-[1000px] w-full mx-auto space-y-5">
        {/* Breadcrumb (dark on light overlay) */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-[#4B4352]">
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

        {/* Heading in dark plum */}
        <div className="text-center space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-[#403047] tracking-tight">
            Register Your <span className="text-[#54258A]">Portfolio</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#4B4352] font-medium">
            Choose your account type to get started
          </p>
        </div>

        {/* Three frosted glass cards in a row (stacked on mobile) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {roles.map((r) => {
            const Icon = r.icon;
            return (
              <div
                key={r.id}
                onClick={() => onSelectRole(r.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectRole(r.id);
                  }
                }}
                className="bg-white/95 backdrop-blur-[12px] rounded-3xl border border-[#E4DAF2] p-6 flex flex-col justify-between gap-5 shadow-[0_20px_50px_rgba(60,20,110,0.18)] hover:bg-white hover:border-[#54258A]/50 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
              >
                <div className="space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#F5F0FA] border border-[#54258A]/20 text-[#54258A] flex items-center justify-center">
                    <Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-[#403047]">{r.title}</h2>
                    <p className="text-xs sm:text-sm text-[#4B4352] font-medium mt-1">
                      {r.subtitle}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectRole(r.id);
                  }}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#54258A] hover:bg-[#431d70] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
                >
                  <span>{r.buttonLabel}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Already have an account (dark on light overlay) */}
        <div className="text-center text-xs sm:text-sm text-[#403047] font-medium pt-1">
          <span>Already have an account? </span>
          <button
            type="button"
            onClick={onNavigateLogin}
            className="font-bold text-[#54258A] underline hover:text-[#431d70] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
          >
            Sign In
          </button>
        </div>
      </div>
    </AuthPageBackground>
  );
};
