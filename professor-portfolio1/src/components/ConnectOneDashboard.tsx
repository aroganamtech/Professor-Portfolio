import React, { useState } from 'react';
import {
  Building2,
  GraduationCap,
  School,
  Briefcase,
  Users,
  Coins,
  Search,
  CheckCircle2,
  Clock,
  Send,
  ShieldCheck,
  Eye,
  Filter,
  ArrowRight,
  MapPin,
  Award,
  Plus,
  X,
  PhoneCall,
  Mail,
  ExternalLink,
  ChevronRight,
  Bookmark,
  Bell,
  RefreshCw,
  FileText
} from 'lucide-react';
import { Professor } from '../types';

interface ConnectOneDashboardProps {
  professor?: Professor;
  onClose?: () => void;
  onNavigateCredits?: () => void;
}

type ConnectOneRole = 'organisation' | 'professional' | 'student';

interface VacancyItem {
  id: number;
  title: string;
  orgName: string;
  orgType: string;
  subject: string;
  category: string;
  salary: string;
  location: string;
  qualification: string;
  experienceMin: number;
  deadline: string;
  description: string;
  applicantCount: number;
}

interface OrgItem {
  id: number;
  name: string;
  type: string;
  contactPerson: string;
  designation: string;
  city: string;
  email: string;
  phone: string;
  grades: string;
  accreditation: string;
}

interface FacultyItem {
  id: number;
  name: string;
  subjects: string;
  qualification: string;
  experienceYears: number;
  location: string;
  bio: string;
  email: string;
  phone: string;
  visibility: 'open_to_work' | 'hidden';
}

const INITIAL_VACANCIES: VacancyItem[] = [
  {
    id: 1,
    title: 'Senior Faculty in Artificial Intelligence & Machine Learning',
    orgName: 'St. Xavier’s College',
    orgType: 'College',
    subject: 'Computer Science',
    category: 'Full-Time Academic Faculty',
    salary: '₹14.5L - ₹18.0L P.A.',
    location: 'Mumbai, Maharashtra',
    qualification: 'Ph.D. / M.Tech in CSE / AI',
    experienceMin: 5,
    deadline: '2026-12-15',
    description: 'Leading advanced post-graduate courses in Machine Learning, Deep Neural Networks, and supervising doctoral dissertations.',
    applicantCount: 14
  },
  {
    id: 2,
    title: 'Professor of Pure Mathematics & Discrete Analysis',
    orgName: 'Loyola College of Arts & Sciences',
    orgType: 'College',
    subject: 'Mathematics',
    category: 'Dean-Appointed Faculty',
    salary: '₹12.0L - ₹16.0L P.A.',
    location: 'Chennai, Tamil Nadu',
    qualification: 'Ph.D. Mathematics, CSIR-NET',
    experienceMin: 6,
    deadline: '2026-12-20',
    description: 'Mentoring undergraduate and honors students in differential calculus, topology, and discrete algebraic structures.',
    applicantCount: 9
  },
  {
    id: 3,
    title: 'Lead Physics Researcher & Laboratory Director',
    orgName: 'Delhi Public School International',
    orgType: 'School',
    subject: 'Physics',
    category: 'Senior Department Faculty',
    salary: '₹10.5L - ₹13.0L P.A.',
    location: 'New Delhi, Delhi',
    qualification: 'M.Sc. Physics (1st Class), B.Ed',
    experienceMin: 4,
    deadline: '2026-11-30',
    description: 'Supervising high-school robotics lab, competitive physics Olympiad mentorship, and modern kinematics demonstrations.',
    applicantCount: 11
  },
  {
    id: 4,
    title: 'Assistant Professor of Data Engineering & Cloud Computing',
    orgName: 'Amity Institute of Technology & Sciences',
    orgType: 'Institute',
    subject: 'Computer Science',
    category: 'Full-Time Faculty',
    salary: '₹11.0L - ₹14.0L P.A.',
    location: 'Noida, Uttar Pradesh',
    qualification: 'M.Tech / Ph.D. in CSE or Data Science',
    experienceMin: 3,
    deadline: '2026-12-28',
    description: 'Instructing distributed computing, Apache Spark pipelines, and cloud backend engineering labs.',
    applicantCount: 19
  },
  {
    id: 5,
    title: 'Head of Biological Sciences & Genetics Program',
    orgName: 'Greenwood High International School',
    orgType: 'School',
    subject: 'Biology',
    category: 'Academic Coordinator',
    salary: '₹13.0L - ₹15.5L P.A.',
    location: 'Bengaluru, Karnataka',
    qualification: 'Ph.D. / M.Sc. Biotechnology & B.Ed',
    experienceMin: 7,
    deadline: '2026-12-10',
    description: 'Leading IGCSE/IB biology curriculum, cell culture labs, and environmental science symposiums.',
    applicantCount: 8
  },
  {
    id: 6,
    title: 'Senior Faculty in Organic Chemistry & Synthesis',
    orgName: 'National Public School (NPS)',
    orgType: 'School',
    subject: 'Chemistry',
    category: 'Senior Department Faculty',
    salary: '₹9.5L - ₹12.5L P.A.',
    location: 'Bengaluru, Karnataka',
    qualification: 'M.Sc. Organic Chemistry, CSIR-NET',
    experienceMin: 4,
    deadline: '2026-12-18',
    description: 'Mentoring competitive NEET / JEE Chemistry batches and modern analytical laboratory experiments.',
    applicantCount: 12
  }
];

const INITIAL_ORGS: OrgItem[] = [
  {
    id: 1,
    name: 'St. Xavier’s College',
    type: 'Autonomous College',
    contactPerson: 'Prof. Maria D’Souza',
    designation: 'Dean of Academic Appointments',
    city: 'Mumbai, Maharashtra',
    email: 'admissions@xaviers.ac.in',
    phone: '+91 98222 33344',
    grades: 'UG & PG Degrees, Doctoral Research',
    accreditation: 'NAAC A++ Grade'
  },
  {
    id: 2,
    name: 'Delhi Public School International',
    type: 'International School',
    contactPerson: 'Dr. Alok Verma',
    designation: 'Director of Human Resources',
    city: 'New Delhi, Delhi',
    email: 'hr@dpsintl.edu',
    phone: '+91 98111 22233',
    grades: 'Grades 1-12 (CBSE & IB World)',
    accreditation: 'CBSE & Cambridge Affiliated'
  },
  {
    id: 3,
    name: 'Loyola College of Arts & Sciences',
    type: 'College',
    contactPerson: 'Rev. Dr. Francis Xavier',
    designation: 'Principal & Vice-Chancellor',
    city: 'Chennai, Tamil Nadu',
    email: 'info@loyola.ac.in',
    phone: '+91 98888 55566',
    grades: 'Higher Education, M.Phil & Ph.D.',
    accreditation: 'NAAC A++ (Autonomous)'
  },
  {
    id: 4,
    name: 'Greenwood High International',
    type: 'International Campus',
    contactPerson: 'Rajesh K. Mehta',
    designation: 'Principal',
    city: 'Bengaluru, Karnataka',
    email: 'principal@greenwood.edu',
    phone: '+91 98333 44455',
    grades: 'ICSE, IGCSE & IB Diploma',
    accreditation: 'IB World School'
  },
  {
    id: 5,
    name: 'Amity Institute of Technology',
    type: 'Engineering Institute',
    contactPerson: 'Dr. Neeraj Bansal',
    designation: 'Director of Academic Affairs',
    city: 'Noida, Uttar Pradesh',
    email: 'careers@amityedu.org',
    phone: '+91 98999 66677',
    grades: 'B.Tech, M.Tech, M.Sc & Research',
    accreditation: 'UGC & AICTE Recognized'
  }
];

const INITIAL_FACULTY: FacultyItem[] = [
  {
    id: 1,
    name: 'Dr. Ramesh Sharma',
    subjects: 'Mathematics, Applied Calculus, Linear Algebra',
    qualification: 'Ph.D. IIT Delhi, B.Ed',
    experienceYears: 9,
    location: 'New Delhi',
    bio: 'Senior math faculty with 9+ years experience mentoring Olympiad scholars and university students.',
    email: 'ramesh.sharma.math@gmail.com',
    phone: '+91 98444 55566',
    visibility: 'open_to_work'
  },
  {
    id: 2,
    name: 'Suresh Kumar Reddy',
    subjects: 'Computer Science, Python, Data Structures & AI',
    qualification: 'M.Tech CSE, GATE Qualified',
    experienceYears: 7,
    location: 'Bengaluru',
    bio: 'Specialized in Python programming, algorithm analysis, artificial intelligence, and competitive coding.',
    email: 'suresh.cs.educator@gmail.com',
    phone: '+91 98444 55577',
    visibility: 'open_to_work'
  },
  {
    id: 3,
    name: 'Priya Nair',
    subjects: 'Physics, Robotics, STEM Laboratory',
    qualification: 'M.Sc. Physics (St. Stephen’s), CSIR-NET',
    experienceYears: 6,
    location: 'Bengaluru',
    bio: 'Dynamic physics educator focused on experiential mechanics, board prep, and state-of-the-art physics labs.',
    email: 'priya.physics@outlook.com',
    phone: '+91 98555 66677',
    visibility: 'open_to_work'
  },
  {
    id: 4,
    name: 'Neha Gupta',
    subjects: 'Computer Science, Java, Web Development & SQL',
    qualification: 'MCA, B.Ed',
    experienceYears: 5,
    location: 'Noida',
    bio: 'Experienced Computer Science mentor specialized in OOP, database management, and robotics fundamentals.',
    email: 'neha.compsci@gmail.com',
    phone: '+91 98555 66688',
    visibility: 'open_to_work'
  }
];

export const ConnectOneDashboard: React.FC<ConnectOneDashboardProps> = ({
  professor,
  onClose,
  onNavigateCredits
}) => {
  // Current active login / workspace persona (All 3 have the common dashboard structure)
  const [currentRole, setCurrentRole] = useState<ConnectOneRole>('professional');

  // Sub-tab inside dashboard
  const [subTab, setSubTab] = useState<'vacancies' | 'organisations' | 'faculty' | 'applications'>('vacancies');

  // Subject filtering
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Wallet / Credits
  const [credits, setCredits] = useState<number>(5);

  // Applied vacancies state
  const [appliedIds, setAppliedIds] = useState<number[]>([1]);
  const [applyModalVacancy, setApplyModalVacancy] = useState<VacancyItem | null>(null);
  const [coverNote, setCoverNote] = useState<string>(
    professor
      ? `Respected Committee, I am ${professor.name}, ${professor.designation} at ${professor.institution}. I would like to explore this academic opening.`
      : 'Respected Committee, I am an experienced faculty member eager to contribute to your academic excellence.'
  );

  // Success toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const subjects = ['All', 'Computer Science', 'Mathematics', 'Physics', 'Biology', 'Chemistry'];

  // Filtered vacancies
  const filteredVacancies = INITIAL_VACANCIES.filter((v) => {
    const matchesSub = selectedSubject === 'All' || v.subject.toLowerCase() === selectedSubject.toLowerCase();
    const matchesSearch =
      !searchTerm ||
      v.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.orgName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.location.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSub && matchesSearch;
  });

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyModalVacancy) return;

    if (!appliedIds.includes(applyModalVacancy.id)) {
      setAppliedIds([...appliedIds, applyModalVacancy.id]);
    }
    showNotification(`Application submitted successfully to ${applyModalVacancy.orgName}!`);
    setApplyModalVacancy(null);
  };

  return (
    <div className="w-full space-y-6 animate-fadeIn text-[#403047]">
      
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 neu-raised bg-white text-[#403047] px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-200 animate-slideUp">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span className="text-xs font-bold">{toastMsg}</span>
        </div>
      )}

      {/* DASHBOARD HERO BANNER & 3-LOGIN SWITCHER (Light Neumorphic Aesthetic - No Dark Colors) */}
      <div className="neu-raised-lg rounded-3xl p-6 sm:p-8 bg-gradient-to-br from-[#ffffff] via-[#ffffff] to-[#ffffff] text-[#403047] border border-slate-200/80 relative overflow-hidden">
        {/* Ambient Soft Glow Orbs */}
        <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-[#54258A]/8 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-[#403047]/6 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          
          {/* Identity & Heading */}
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="px-3.5 py-1.5 rounded-full bg-slate-100/80 border border-slate-200 text-[#54258A] text-xs font-black uppercase tracking-wider flex items-center gap-1.5 neu-raised-sm">
                <GraduationCap className="w-3.5 h-3.5 text-[#54258A]" />
                Connect One Common Dashboard
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[11px] font-bold">
                Live Gateway
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-[#403047] tracking-tight">
              Connect <span className="text-[#54258A]">One</span> Educational Portal
            </h2>

            <p className="text-xs sm:text-sm text-gray-600 max-w-2xl leading-relaxed">
              Unified institutional ecosystem connecting accredited colleges, distinguished professors, and aspiring scholars across India.
            </p>
          </div>

          {/* Credits & Status */}
          <div className="flex items-center gap-3 neu-inset bg-white/80 border border-slate-200 rounded-2xl p-3 px-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl neu-btn-primary flex items-center justify-center text-white">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-gray-500 font-bold uppercase tracking-wider">Available Credits</div>
              <div className="text-lg font-black text-[#54258A] flex items-center gap-1.5">
                <span>{credits}</span>
                <span className="text-[10px] font-semibold text-gray-400">Daily Balance</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (onNavigateCredits) {
                  onNavigateCredits();
                } else {
                  setCredits(credits + 5);
                  showNotification('Top-up bonus of 5 credits added to your workspace!');
                }
              }}
              title="Buy Credits"
              className="ml-2 px-3.5 py-1.5 rounded-xl neu-btn-primary text-white text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95"
            >
              Top Up
            </button>
          </div>

        </div>

        {/* 3 LOGIN ROLE SELECTOR BAR (The 3 Logins sharing the Common Dashboard structure) */}
        <div className="relative z-10 mt-8 pt-6 border-t border-slate-200/60">
          <div className="text-xs font-black text-[#403047] mb-3 flex items-center gap-2">
            <span>Select Active Workspace Role:</span>
            <span className="text-[11px] text-gray-500 font-normal">(All 3 logins access this common dashboard)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* 1. Organisation Login */}
            <button
              type="button"
              onClick={() => {
                setCurrentRole('organisation');
                showNotification('Switched to Organisation Workspace (Colleges & Schools)');
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                currentRole === 'organisation'
                  ? 'neu-btn-primary text-white border-transparent shadow-md font-bold scale-[1.01]'
                  : 'neu-card bg-white/70 text-[#403047] hover:text-[#54258A] border-slate-200/80'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                currentRole === 'organisation' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
              }`}>
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black">Organisation Login</div>
                <div className={`text-[11px] font-medium ${currentRole === 'organisation' ? 'text-purple-100' : 'text-gray-500'}`}>
                  Colleges & Schools
                </div>
              </div>
            </button>

            {/* 2. Professional / Faculty Login */}
            <button
              type="button"
              onClick={() => {
                setCurrentRole('professional');
                showNotification('Switched to Faculty Workspace (Professors & Educators)');
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                currentRole === 'professional'
                  ? 'neu-btn-primary text-white border-transparent shadow-md font-bold scale-[1.01]'
                  : 'neu-card bg-white/70 text-[#403047] hover:text-[#54258A] border-slate-200/80'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                currentRole === 'professional' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
              }`}>
                <GraduationCap className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black">Faculty / Professional</div>
                <div className={`text-[11px] font-medium ${currentRole === 'professional' ? 'text-purple-100' : 'text-gray-500'}`}>
                  Professors & Researchers
                </div>
              </div>
            </button>

            {/* 3. Student / Candidate Login */}
            <button
              type="button"
              onClick={() => {
                setCurrentRole('student');
                showNotification('Switched to Candidate Workspace (Students & Scholars)');
              }}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                currentRole === 'student'
                  ? 'neu-btn-primary text-white border-transparent shadow-md font-bold scale-[1.01]'
                  : 'neu-card bg-white/70 text-[#403047] hover:text-[#54258A] border-slate-200/80'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                currentRole === 'student' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
              }`}>
                <School className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-black">Candidate / Student</div>
                <div className={`text-[11px] font-medium ${currentRole === 'student' ? 'text-purple-100' : 'text-gray-500'}`}>
                  Admissions & Openings
                </div>
              </div>
            </button>
          </div>
        </div>

      </div>

      {/* DASHBOARD NAVIGATION BAR (Vacancies, Organisations, Faculty, Applications) */}
      <div className="neu-raised rounded-2xl p-2.5 flex flex-wrap items-center justify-between gap-3 bg-[#ffffff]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setSubTab('vacancies')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'vacancies'
                ? 'neu-btn-primary'
                : 'text-[#403047] hover:text-[#54258A] neu-btn-secondary'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>Academic Vacancies ({filteredVacancies.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('organisations')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'organisations'
                ? 'neu-btn-primary'
                : 'text-[#403047] hover:text-[#54258A] neu-btn-secondary'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>Institutions ({INITIAL_ORGS.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('faculty')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'faculty'
                ? 'neu-btn-primary'
                : 'text-[#403047] hover:text-[#54258A] neu-btn-secondary'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Faculty Talent ({INITIAL_FACULTY.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('applications')}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer ${
              subTab === 'applications'
                ? 'neu-btn-primary'
                : 'text-[#403047] hover:text-[#54258A] neu-btn-secondary'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>My Applications ({appliedIds.length})</span>
          </button>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 text-[#403047] hover:text-[#54258A] text-xs font-bold transition-all cursor-pointer"
          >
            Return to Profile
          </button>
        )}
      </div>

      {/* ================= TAB 1: ACADEMIC VACANCIES ================= */}
      {subTab === 'vacancies' && (
        <div className="space-y-4">
          
          {/* Search & Subject Chips */}
          <div className="neu-raised rounded-2xl p-4 bg-white/60 space-y-3">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search positions, institutions, or locations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#f5c2d9] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none focus:border-[#54258A]"
                />
              </div>

              {/* Subject Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {subjects.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setSelectedSubject(sub)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                      selectedSubject === sub
                        ? 'bg-[#54258A] text-white shadow-xs'
                        : 'bg-slate-50 hover:bg-slate-100 text-[#403047]'
                    }`}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Vacancies Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredVacancies.map((vacancy) => {
              const isApplied = appliedIds.includes(vacancy.id);
              return (
                <div
                  key={vacancy.id}
                  className="neu-raised rounded-3xl p-5 sm:p-6 bg-white border border-[#f5c2d9] space-y-4 hover:border-[#54258A] transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[#54258A] text-[11px] font-bold">
                        {vacancy.subject} &bull; {vacancy.category}
                      </span>
                      <h3 className="text-base font-bold text-[#403047] mt-1.5 leading-snug">
                        {vacancy.title}
                      </h3>
                      <div className="text-xs text-gray-600 font-semibold flex items-center gap-1 mt-1">
                        <Building2 className="w-3.5 h-3.5 text-[#54258A]" />
                        <span>{vacancy.orgName}</span>
                        <span className="text-gray-400">&bull;</span>
                        <span className="text-gray-500">{vacancy.orgType}</span>
                      </div>
                    </div>

                    <div className="px-2.5 py-1 rounded-xl bg-slate-100/60 text-[#54258A] font-mono font-bold text-xs shrink-0">
                      {vacancy.salary}
                    </div>
                  </div>

                  <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                    {vacancy.description}
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-[11px] text-gray-600 pt-2 border-t border-slate-200/80/60">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{vacancy.location}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <GraduationCap className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{vacancy.qualification}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-[11px] text-gray-400 font-medium">
                      Deadline: {vacancy.deadline} &bull; {vacancy.applicantCount} applied
                    </span>

                    <button
                      type="button"
                      disabled={isApplied}
                      onClick={() => setApplyModalVacancy(vacancy)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        isApplied
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 cursor-default'
                          : 'neu-btn-primary'
                      }`}
                    >
                      {isApplied ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Applied</span>
                        </>
                      ) : (
                        <>
                          <span>Apply Now</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* ================= TAB 2: ORGANISATIONS ================= */}
      {subTab === 'organisations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {INITIAL_ORGS.map((org) => (
            <div
              key={org.id}
              className="neu-raised rounded-3xl p-5 bg-white border border-[#f5c2d9] space-y-3"
            >
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                  {org.accreditation}
                </span>
              </div>

              <div>
                <h4 className="text-base font-bold text-[#403047]">{org.name}</h4>
                <div className="text-xs text-gray-500 font-medium">{org.type} &bull; {org.city}</div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/50 text-[11px] text-[#403047] space-y-1">
                <div><strong>Contact:</strong> {org.contactPerson} ({org.designation})</div>
                <div><strong>Programs:</strong> {org.grades}</div>
              </div>

              <div className="pt-2 flex items-center justify-between text-xs">
                <span className="text-[11px] text-gray-400 font-mono">{org.phone}</span>
                <button
                  type="button"
                  onClick={() => showNotification(`Inquiry sent to ${org.name} Admissions & Hiring Office!`)}
                  className="px-3 py-1.5 rounded-xl neu-btn-primary text-xs font-bold cursor-pointer"
                >
                  Direct Inquiry
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= TAB 3: FACULTY TALENT DIRECTORY ================= */}
      {subTab === 'faculty' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {INITIAL_FACULTY.map((f) => (
            <div
              key={f.id}
              className="neu-raised rounded-3xl p-5 bg-white border border-[#f5c2d9] space-y-3.5"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#403047] to-[#54258A] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-md">
                  {f.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#403047] truncate">{f.name}</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                      Open to Work
                    </span>
                  </div>
                  <div className="text-xs text-[#54258A] font-semibold">{f.qualification}</div>
                  <div className="text-[11px] text-gray-500">{f.location} &bull; {f.experienceYears} Years Exp</div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50/50 text-xs text-[#403047]">
                <span className="font-bold text-[#54258A]">Subjects: </span>
                <span>{f.subjects}</span>
              </div>

              <p className="text-xs text-gray-600 line-clamp-2">
                {f.bio}
              </p>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200/80">
                <span className="text-[11px] text-gray-400 font-mono">{f.email}</span>
                <button
                  type="button"
                  onClick={() => showNotification(`Contact invitation sent to ${f.name}!`)}
                  className="px-3 py-1.5 rounded-xl neu-btn-primary text-xs font-bold cursor-pointer"
                >
                  Send Invitation
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ================= TAB 4: APPLICATIONS TRACKER ================= */}
      {subTab === 'applications' && (
        <div className="neu-raised rounded-3xl p-6 bg-white border border-[#f5c2d9] space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#403047]">Tracked Vacancy Applications</h3>
            <span className="text-xs text-gray-500">Updated in real-time</span>
          </div>

          <div className="divide-y divide-purple-100">
            {appliedIds.map((vId) => {
              const vacancy = INITIAL_VACANCIES.find((v) => v.id === vId);
              if (!vacancy) return null;
              return (
                <div key={vId} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-[#54258A] uppercase">{vacancy.orgName}</span>
                    <h4 className="text-sm font-bold text-[#403047]">{vacancy.title}</h4>
                    <div className="text-xs text-gray-500">{vacancy.location} &bull; Deadline: {vacancy.deadline}</div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                      Application Shortlisted
                    </span>
                    <button
                      type="button"
                      onClick={() => showNotification(`Official docket downloaded for application to ${vacancy.orgName}`)}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-[#403047] font-bold text-xs border border-slate-200 cursor-pointer"
                    >
                      View Docket
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* MODAL: APPLY TO VACANCY */}
      {applyModalVacancy && (
        <div className="w-full neu-raised-lg rounded-3xl p-6 bg-white border-2 border-[#54258A] space-y-4">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <div>
              <span className="text-xs font-bold text-[#54258A]">Direct Academic Application</span>
              <h3 className="text-base font-bold text-[#403047]">{applyModalVacancy.title}</h3>
              <p className="text-xs text-gray-500">{applyModalVacancy.orgName} &bull; {applyModalVacancy.location}</p>
            </div>
            <button
              type="button"
              onClick={() => setApplyModalVacancy(null)}
              className="p-1 rounded-xl hover:bg-slate-100 text-gray-400 hover:text-[#403047]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleApply} className="space-y-3.5 text-xs">
            <div>
              <label className="block font-bold text-[#403047] mb-1">
                Applicant Statement / Cover Note <span className="text-[#54258A]">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                className="w-full p-3 bg-[#fffbfc] border border-[#f5c2d9] rounded-xl text-xs text-[#403047] focus:outline-none focus:border-[#54258A]"
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-gray-600 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#54258A] shrink-0" />
              <span>Your verified academic profile records will be securely bundled and dispatched to the institution review board.</span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setApplyModalVacancy(null)}
                className="px-4 py-2 rounded-xl bg-gray-100 text-gray-700 font-bold text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl neu-btn-primary font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-md shadow-[#54258A]/25"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Official Application</span>
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
};

