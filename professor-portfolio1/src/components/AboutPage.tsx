import React from 'react';
import {
  GraduationCap,
  ShieldCheck,
  BookOpen,
  Users,
  Award,
  ChevronRight,
  Home,
  CheckCircle2,
  ArrowRight,
  FileText,
  Lock,
  Globe2,
  School
} from 'lucide-react';
import { Professor } from '../types';

interface AboutPageProps {
  onNavigateHome: () => void;
  onNavigateDirectory: () => void;
  onNavigateRegister: () => void;
  onNavigateLogin: () => void;
  currentUser: Professor | null;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  onNavigateHome,
  onNavigateDirectory,
  onNavigateRegister,
  onNavigateLogin,
  currentUser
}) => {
  return (
    <div className="min-h-screen bg-[#ffffff] text-[#403047] flex flex-col font-sans">
      {/* Ambient background gradients */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#fbf5fd] via-[#fff8fb] to-[#ffffff] border-b border-slate-200/80">
        <div className="absolute top-0 right-0 w-[600px] h-[500px] bg-gradient-to-bl from-[#e9d5ff]/50 via-[#ffd8e7]/40 to-transparent rounded-full blur-3xl -z-10 pointer-events-none transform translate-x-1/4 -translate-y-12" />
        <div className="absolute bottom-0 left-0 w-[450px] h-[380px] bg-gradient-to-tr from-[#ffe3f0]/50 via-[#ffffff]/30 to-transparent rounded-full blur-2xl -z-10 pointer-events-none -translate-x-1/4" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
          {/* Breadcrumb Navigation */}
          <nav className="flex items-center gap-2 text-xs font-semibold text-gray-500 mb-6">
            <button
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1 hover:text-[#7928ca] transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047] font-bold">About Us</span>
          </nav>

          {/* Hero Header */}
          <div className="max-w-3xl space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#403047] tracking-tight leading-tight">
              Empowering India's <span className="bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] bg-clip-text text-transparent">Academic Leaders</span>
            </h1>

            <p className="text-base sm:text-lg text-[#554760] leading-relaxed font-normal">
              <strong>Professor Portfolio</strong> is India's dedicated academic networking and professional portfolio
              platform designed exclusively for university professors, researchers, heads of departments, and deans.
            </p>

            {/* Quick Hero Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onNavigateDirectory}
                className="btn-primary btn-md cursor-pointer"
              >
                <Users className="w-4 h-4" />
                <span>Explore Professor Directory</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {!currentUser ? (
                <button
                  type="button"
                  onClick={onNavigateRegister}
                  className="btn-secondary btn-md cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 text-[#54258A]" />
                  <span>Create Your Portfolio</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateDirectory}
                  className="btn-secondary btn-md cursor-pointer"
                >
                  <School className="w-4 h-4 text-[#54258A]" />
                  <span>Browse Peer Profiles</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12">
        {/* Statistics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          <div className="p-5 sm:p-6 rounded-3xl neu-raised text-center space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-[#54258A]">248+</div>
            <div className="text-xs sm:text-sm font-bold text-[#403047]">Verified Professors</div>
            <p className="text-[11px] text-gray-500">Across universities & research labs</p>
          </div>

          <div className="p-5 sm:p-6 rounded-3xl neu-raised text-center space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-[#403047]">50+</div>
            <div className="text-xs sm:text-sm font-bold text-[#403047]">Institutions & Universities</div>
            <p className="text-[11px] text-gray-500">NIRF & NAAC accredited campuses</p>
          </div>

          <div className="p-5 sm:p-6 rounded-3xl neu-raised text-center space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-[#54258A]">1,200+</div>
            <div className="text-xs sm:text-sm font-bold text-[#403047]">Research Publications</div>
            <p className="text-[11px] text-gray-500">SCOPUS, SCI & UGC CARE journals</p>
          </div>

          <div className="p-5 sm:p-6 rounded-3xl neu-raised text-center space-y-1">
            <div className="text-3xl sm:text-4xl font-black text-[#403047]">100%</div>
            <div className="text-xs sm:text-sm font-bold text-[#403047]">Privacy-Controlled</div>
            <p className="text-[11px] text-gray-500">Customizable contact blur settings</p>
          </div>
        </div>

        {/* 4 Core Pillars Section */}
        <div className="space-y-6">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-2xl sm:text-3xl font-black text-[#403047]">
              Designed Exclusively for Indian Academia
            </h2>
            <p className="text-xs sm:text-sm text-gray-600">
              Unlike generic social networks, Professor Portfolio addresses the specific accreditation, evaluation, and collaboration requirements of higher education in India.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pillar 1 */}
            <div className="p-6 rounded-3xl neu-raised neu-raised-hover space-y-3">
              <div className="w-12 h-12 rounded-2xl neu-icon-pink text-[#54258A] flex items-center justify-center font-bold">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#403047]">Verified Institutional Profiles</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Direct verification through academic credentials, NIRF-ranked universities, AICTE-approved colleges, and accredited research institutes ensures authentic faculty presence without social clutter.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#54258A]">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Accreditation-aligned credentials</span>
              </div>
            </div>

            {/* Pillar 2 */}
            <div className="p-6 rounded-3xl neu-raised neu-raised-hover space-y-3">
              <div className="w-12 h-12 rounded-2xl neu-icon-pink text-[#54258A] flex items-center justify-center font-bold">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#403047]">Research & Grant Recognition</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Transparently record AICTE, DST, UGC, CSIR, and ISRO grants alongside high-impact SCOPUS/SCI indexed journal publications, keynote addresses, and patents.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#54258A]">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Verified funding agencies and grant IDs</span>
              </div>
            </div>

            {/* Pillar 3 */}
            <div className="p-6 rounded-3xl bg-white border border-[#f7c2d9] shadow-xs hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#403047]">Academic Collaborations</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Facilitating interdisciplinary joint research, keynote guest lectures, external board examiners, and doctoral supervision partnerships across state and central universities.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#54258A]">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Inter-university networking & guest lectures</span>
              </div>
            </div>

            {/* Pillar 4 */}
            <div className="p-6 rounded-3xl bg-white border border-[#f7c2d9] shadow-xs hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                <Award className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#403047]">Automated NAAC / NBA Curriculum Vitae Export</h3>
              <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                Instant generation of standardized curriculum vitae formatted for board evaluations, NAAC inspections, NBA accreditations, and academic honors at the touch of a button.
              </p>
              <div className="pt-2 flex items-center gap-2 text-xs font-semibold text-[#54258A]">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>Instant PDF CV generation</span>
              </div>
            </div>
          </div>
        </div>

        {/* Platform Architecture & Values */}
        <div className="bg-white rounded-3xl border border-[#f7c2d9] p-6 sm:p-10 shadow-xs space-y-6">
          <div className="max-w-2xl">
            <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">Our Vision</span>
            <h3 className="text-2xl font-black text-[#403047] mt-1">
              Building a Unified Digital Gateway for Higher Education
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
              In an era of rapid technological advancement, Indian academic excellence deserves a dedicated, dignified platform. Professor Portfolio bridges the gap between individual faculty accomplishments and institutional transparency.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-purple-50">
            <div className="space-y-1.5 p-4 rounded-2xl bg-[#fffbfc] border border-slate-200/80">
              <div className="w-8 h-8 rounded-lg bg-[#54258A]/10 text-[#54258A] flex items-center justify-center font-bold">
                <Globe2 className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-[#403047]">Pan-India Coverage</h4>
              <p className="text-xs text-gray-500">
                Covers all 28 States and 8 Union Territories with comprehensive district mapping.
              </p>
            </div>

            <div className="space-y-1.5 p-4 rounded-2xl bg-[#fffbfc] border border-slate-200/80">
              <div className="w-8 h-8 rounded-lg bg-[#54258A]/10 text-[#54258A] flex items-center justify-center font-bold">
                <Lock className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-[#403047]">Granular Privacy</h4>
              <p className="text-xs text-gray-500">
                Staff can blur phone numbers and email addresses for non-connected visitors.
              </p>
            </div>

            <div className="space-y-1.5 p-4 rounded-2xl bg-[#fffbfc] border border-slate-200/80">
              <div className="w-8 h-8 rounded-lg bg-[#54258A]/10 text-[#54258A] flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <h4 className="font-bold text-sm text-[#403047]">Verified Dossiers</h4>
              <p className="text-xs text-gray-500">
                Multi-degree education tracking including 10th, 12th, Diploma, UG, PG, and PhD degrees.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Call to Action Card */}
        <div className="bg-gradient-to-r from-[#ffeef6] via-[#fff5f9] to-[#ffeef6] rounded-3xl border border-[#f5b8d4] p-8 sm:p-10 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center md:text-left">
            <h3 className="text-xl sm:text-2xl font-black text-[#403047]">
              Ready to Join India's Leading Academic Network?
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 max-w-xl">
              Showcase your research credentials, establish academic connections, and build an authoritative public portfolio in minutes.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            {!currentUser ? (
              <>
                <button
                  type="button"
                  onClick={onNavigateRegister}
                  className="btn-primary btn-md cursor-pointer"
                >
                  Register Now
                </button>
                <button
                  type="button"
                  onClick={onNavigateLogin}
                  className="btn-tertiary btn-md cursor-pointer"
                >
                  Log In
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onNavigateDirectory}
                className="btn-secondary btn-md cursor-pointer"
              >
                Browse Directory
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
