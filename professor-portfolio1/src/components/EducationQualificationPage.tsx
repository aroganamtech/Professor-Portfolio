import React, { useState, useEffect } from 'react';
import {
  Home,
  ChevronRight,
  GraduationCap,
  BookOpen,
  Building2,
  Calendar,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  School,
  FastForward,
  Plus,
  Trash2,
  Check,
  Award,
  Layers
} from 'lucide-react';
import { RegistrationStep1Data } from './RegistrationPage';
import { RegistrationStepTracker } from './RegistrationStepTracker';
import { DEPARTMENT_MAJOR_OPTIONS, UG_DEGREE_OPTIONS } from './DashboardPage';
import { INDIAN_STATES, getDistrictsForState } from '../data/indiaLocationData';

export interface AdditionalDegreeData {
  id: string;
  degree: string;
  major: string;
  college: string;
  university: string;
  year: string;
  state?: string;
  district?: string;
}

export interface EducationData {
  tenth?: {
    school: string;
    board: string;
    year: string;
    percentage?: string;
    state?: string;
    district?: string;
  };
  twelfth?: {
    school: string;
    board: string;
    stream: string;
    year: string;
    percentage?: string;
    state?: string;
    district?: string;
  };
  diploma?: {
    diplomaName?: string;
    college?: string;
    stream?: string;
    year?: string;
    state?: string;
    district?: string;
  };
  ug: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  additionalUg?: AdditionalDegreeData[];
  secondUg?: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  pg: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  additionalPg?: AdditionalDegreeData[];
  secondPg?: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  doctorate: {
    status: 'Completed' | 'Pursuing' | 'Planning' | '';
    doctorateType?: string;
    otherDoctorateName?: string;
    major: string;
    college: string;
    university: string;
    year?: string;
    state?: string;
    district?: string;
  };
}

interface EducationQualificationPageProps {
  registrationData: RegistrationStep1Data;
  initialEducation?: Partial<EducationData>;
  onNavigateHome: () => void;
  onBackToRegistration: () => void;
  onProceedToWorking: (data: EducationData) => void;
  onSkip: () => void;
  onSkipToFinish: () => void;
  isSaving?: boolean;
}

const TENTH_BOARD_OPTIONS = [
  'State Board (SSLC)',
  'CBSE (Class X)',
  'ICSE (Class X)',
  'Matriculation',
  'Anglo-Indian Board',
  'International Baccalaureate (IB)',
  'Other Board'
];

const TWELFTH_BOARD_OPTIONS = [
  'State Board (HSC / +2)',
  'CBSE (Class XII)',
  'ISC (Class XII)',
  'State Board (Vocational)',
  'International Baccalaureate (IB)',
  'Other Board'
];

const TWELFTH_STREAM_OPTIONS = [
  'Computer Science & Mathematics',
  'Biology, Physics & Chemistry with Mathematics',
  'Pure Science (Biology, Physics, Chemistry)',
  'Commerce with Computer Applications',
  'Commerce with Business Mathematics',
  'Commerce with Economics & Accountancy',
  'Arts & Humanities',
  'Vocational / Technical Stream',
  'Other Stream'
];


const UG_MAJOR_MAP: Record<string, string[]> = {
  'B.E.': [
    'Computer Science & Engineering',
    'Information Technology',
    'Electronics & Communication Engineering',
    'Electrical & Electronics Engineering',
    'Mechanical Engineering',
    'Civil Engineering',
    'Artificial Intelligence & Data Science',
    'Biomedical Engineering'
  ],
  'B.Tech.': [
    'Information Technology',
    'Computer Science & Engineering',
    'Artificial Intelligence & Machine Learning',
    'Data Science & Analytics',
    'Biotechnology',
    'Chemical Engineering',
    'Food Technology'
  ],
  'B.Sc.': [
    'Computer Science',
    'Information Technology',
    'Mathematics',
    'Physics',
    'Chemistry',
    'Statistics',
    'Biotechnology',
    'Microbiology',
    'Electronics'
  ],
  'B.Com.': [
    'General Commerce',
    'Corporate Secretaryship',
    'Accounting & Finance',
    'Computer Applications',
    'Banking & Insurance',
    'Professional Accounting'
  ],
  'B.C.A.': [
    'Computer Applications',
    'Cloud Computing',
    'Data Science',
    'Cyber Security'
  ],
  'B.B.A.': [
    'General Management',
    'Finance',
    'Marketing',
    'Human Resource Management',
    'International Business'
  ],
  'B.A.': [
    'English Literature',
    'Tamil Literature',
    'Economics',
    'History',
    'Journalism & Mass Communication'
  ],
  'B.Ed.': [
    'Education & Teaching Pedagogy',
    'Physical Science Education',
    'Biological Science Education',
    'Mathematics Education',
    'English Education',
    'Computer Science Education'
  ],
  'Other': [
    'Engineering & Technology',
    'Science & Humanities',
    'Commerce & Management',
    'Applied Sciences'
  ]
};

const PG_DEGREE_OPTIONS = [
  'M.E.',
  'M.Tech.',
  'M.Sc.',
  'M.Com.',
  'M.B.A.',
  'M.C.A.',
  'M.A.',
  'M.Phil.',
  'M.Ed.',
  'Other'
];

const PG_MAJOR_MAP: Record<string, string[]> = {
  'M.E.': [
    'Computer Science & Engineering',
    'VLSI Design',
    'Communication Systems',
    'Power Systems Engineering',
    'Thermal Engineering',
    'Structural Engineering',
    'Software Engineering',
    'Embedded Systems'
  ],
  'M.Tech.': [
    'Data Science & AI',
    'Information Technology',
    'Cyber Security',
    'Biotechnology',
    'Nanotechnology',
    'Artificial Intelligence'
  ],
  'M.Sc.': [
    'Computer Science',
    'Information Technology',
    'Mathematics & Computing',
    'Applied Physics',
    'Applied Chemistry',
    'Data Analytics',
    'Biotechnology'
  ],
  'M.Com.': [
    'General Commerce',
    'Finance & Accounting',
    'Corporate Secretaryship',
    'International Business'
  ],
  'M.B.A.': [
    'Finance',
    'Marketing',
    'Human Resource Management',
    'Operations & Supply Chain',
    'Systems & IT',
    'Business Analytics'
  ],
  'M.C.A.': [
    'Computer Applications',
    'Cloud Computing & DevOps',
    'Artificial Intelligence',
    'Mobile Application Development'
  ],
  'M.A.': [
    'English Literature',
    'Tamil Literature',
    'Economics',
    'Public Administration'
  ],
  'M.Phil.': [
    'Computer Science',
    'Mathematics',
    'Physics',
    'Management Studies',
    'English'
  ],
  'M.Ed.': [
    'Educational Leadership & Administration',
    'Curriculum & Teaching Methodology',
    'Special Education',
    'Educational Technology',
    'Higher Education Administration'
  ],
  'Other': [
    'Advanced Postgraduate Studies',
    'Interdisciplinary Research'
  ]
};

const DOCTORATE_TYPE_OPTIONS = [
  'Ph.D. (Doctor of Philosophy)',
  'D.Sc. (Doctor of Science)',
  'D.Litt. (Doctor of Letters)',
  'Post-Doctoral Fellow (PDF)',
  'Other Doctorate'
];

export const EducationQualificationPage: React.FC<EducationQualificationPageProps> = ({
  registrationData,
  initialEducation,
  onNavigateHome,
  onBackToRegistration,
  onProceedToWorking,
  onSkip,
  onSkipToFinish,
  isSaving = false
}) => {
  // 1. 10th Standard (SSLC)
  const [includeTenth, setIncludeTenth] = useState<boolean>(
    Boolean(initialEducation?.tenth?.school || initialEducation?.tenth?.year)
  );
  const [tenthSchool, setTenthSchool] = useState(initialEducation?.tenth?.school || '');
  const [tenthBoard, setTenthBoard] = useState(initialEducation?.tenth?.board || 'State Board (SSLC)');
  const [tenthYear, setTenthYear] = useState(initialEducation?.tenth?.year || '2010');
  const [tenthPercentage, setTenthPercentage] = useState(initialEducation?.tenth?.percentage || '');
  const [tenthState, setTenthState] = useState(initialEducation?.tenth?.state || 'Tamil Nadu');
  const [tenthDistrict, setTenthDistrict] = useState(initialEducation?.tenth?.district || '');

  // 2. 12th Standard (HSC)
  const [includeTwelfth, setIncludeTwelfth] = useState<boolean>(
    Boolean(initialEducation?.twelfth?.school || initialEducation?.twelfth?.year)
  );
  const [twelfthSchool, setTwelfthSchool] = useState(initialEducation?.twelfth?.school || '');
  const [twelfthBoard, setTwelfthBoard] = useState(initialEducation?.twelfth?.board || 'State Board (HSC / +2)');
  const [twelfthStream, setTwelfthStream] = useState(initialEducation?.twelfth?.stream || 'Computer Science & Mathematics');
  const [twelfthYear, setTwelfthYear] = useState(initialEducation?.twelfth?.year || '2012');
  const [twelfthPercentage, setTwelfthPercentage] = useState(initialEducation?.twelfth?.percentage || '');
  const [twelfthState, setTwelfthState] = useState(initialEducation?.twelfth?.state || 'Tamil Nadu');
  const [twelfthDistrict, setTwelfthDistrict] = useState(initialEducation?.twelfth?.district || '');

  // 3. Undergraduate (UG)
  const [ugDegree, setUgDegree] = useState(initialEducation?.ug?.degree || 'B.E.');
  const [ugMajor, setUgMajor] = useState(initialEducation?.ug?.major || 'Computer Science & Engineering');
  const [ugCollege, setUgCollege] = useState(initialEducation?.ug?.college || '');
  const [ugUniversity, setUgUniversity] = useState(initialEducation?.ug?.university || '');
  const [ugYear, setUgYear] = useState(initialEducation?.ug?.year || '2016');
  const [ugState, setUgState] = useState(initialEducation?.ug?.state || 'Tamil Nadu');
  const [ugDistrict, setUgDistrict] = useState(initialEducation?.ug?.district || '');

  // 3b. Additional Undergraduate (UG) Degrees - Supports N number of degrees
  const [additionalUg, setAdditionalUg] = useState<AdditionalDegreeData[]>(() => {
    if (initialEducation?.additionalUg && Array.isArray(initialEducation.additionalUg)) {
      return initialEducation.additionalUg;
    }
    if (initialEducation?.secondUg?.college || initialEducation?.secondUg?.degree) {
      return [{
        id: 'ug-extra-1',
        degree: initialEducation.secondUg.degree || 'B.Sc.',
        major: initialEducation.secondUg.major || 'Mathematics',
        college: initialEducation.secondUg.college || '',
        university: initialEducation.secondUg.university || '',
        year: initialEducation.secondUg.year || '2014',
        state: initialEducation.secondUg.state || 'Tamil Nadu',
        district: initialEducation.secondUg.district || ''
      }];
    }
    return [];
  });

  // 4. Postgraduate (PG)
  const [pgDegree, setPgDegree] = useState(initialEducation?.pg?.degree || 'M.E.');
  const [pgMajor, setPgMajor] = useState(initialEducation?.pg?.major || 'Computer Science & Engineering');
  const [pgCollege, setPgCollege] = useState(initialEducation?.pg?.college || '');
  const [pgUniversity, setPgUniversity] = useState(initialEducation?.pg?.university || '');
  const [pgYear, setPgYear] = useState(initialEducation?.pg?.year || '2019');
  const [pgState, setPgState] = useState(initialEducation?.pg?.state || 'Tamil Nadu');
  const [pgDistrict, setPgDistrict] = useState(initialEducation?.pg?.district || '');

  // 4b. Additional Postgraduate (PG) Degrees - Supports N number of degrees
  const [additionalPg, setAdditionalPg] = useState<AdditionalDegreeData[]>(() => {
    if (initialEducation?.additionalPg && Array.isArray(initialEducation.additionalPg)) {
      return initialEducation.additionalPg;
    }
    if (initialEducation?.secondPg?.college || initialEducation?.secondPg?.degree) {
      return [{
        id: 'pg-extra-1',
        degree: initialEducation.secondPg.degree || 'M.B.A.',
        major: initialEducation.secondPg.major || 'Finance',
        college: initialEducation.secondPg.college || '',
        university: initialEducation.secondPg.university || '',
        year: initialEducation.secondPg.year || '2021',
        state: initialEducation.secondPg.state || 'Tamil Nadu',
        district: initialEducation.secondPg.district || ''
      }];
    }
    return [];
  });

  // 5. Doctorate - Not selected by default
  const [docStatus, setDocStatus] = useState<'Completed' | 'Pursuing' | 'Planning' | ''>(
    initialEducation?.doctorate?.status !== undefined ? initialEducation.doctorate.status : ''
  );
  const [doctorateType, setDoctorateType] = useState(
    initialEducation?.doctorate?.doctorateType || ''
  );
  const [otherDoctorateName, setOtherDoctorateName] = useState(
    initialEducation?.doctorate?.otherDoctorateName || ''
  );
  const [docMajor, setDocMajor] = useState(
    initialEducation?.doctorate?.major || ''
  );
  const [docCollege, setDocCollege] = useState(initialEducation?.doctorate?.college || '');
  const [docUniversity, setDocUniversity] = useState(initialEducation?.doctorate?.university || '');
  const [docYear, setDocYear] = useState(initialEducation?.doctorate?.year || '2023');
  const [docState, setDocState] = useState(initialEducation?.doctorate?.state || 'Tamil Nadu');
  const [docDistrict, setDocDistrict] = useState(initialEducation?.doctorate?.district || '');

  // Errors map
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});

  // Dynamic handlers for N degrees
  const handleAddUgDegree = () => {
    const newId = `ug_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    setAdditionalUg((prev) => [
      ...prev,
      {
        id: newId,
        degree: 'B.Sc.',
        major: 'Mathematics',
        college: '',
        university: '',
        year: '2014',
        state: 'Tamil Nadu',
        district: ''
      }
    ]);
    setTimeout(() => scrollToSection(`section-extra-ug-${newId}`), 60);
  };

  const handleRemoveUgDegree = (id: string) => {
    setAdditionalUg((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdateUgDegree = (id: string, field: keyof AdditionalDegreeData, value: string) => {
    setAdditionalUg((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const updated = { ...d, [field]: value };
        if (field === 'degree') {
          const available = UG_MAJOR_MAP[value] || UG_MAJOR_MAP['B.Sc.'] || UG_MAJOR_MAP['B.E.'];
          if (!available.includes(updated.major)) {
            updated.major = available[0];
          }
        }
        if (field === 'state') {
          updated.district = '';
        }
        return updated;
      })
    );
  };

  const handleAddPgDegree = () => {
    const newId = `pg_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    setAdditionalPg((prev) => [
      ...prev,
      {
        id: newId,
        degree: 'M.B.A.',
        major: 'Finance',
        college: '',
        university: '',
        year: '2021',
        state: 'Tamil Nadu',
        district: ''
      }
    ]);
    setTimeout(() => scrollToSection(`section-extra-pg-${newId}`), 60);
  };

  const handleRemovePgDegree = (id: string) => {
    setAdditionalPg((prev) => prev.filter((d) => d.id !== id));
  };

  const handleUpdatePgDegree = (id: string, field: keyof AdditionalDegreeData, value: string) => {
    setAdditionalPg((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d;
        const updated = { ...d, [field]: value };
        if (field === 'degree') {
          const available = PG_MAJOR_MAP[value] || PG_MAJOR_MAP['M.B.A.'] || PG_MAJOR_MAP['M.E.'];
          if (!available.includes(updated.major)) {
            updated.major = available[0];
          }
        }
        if (field === 'state') {
          updated.district = '';
        }
        return updated;
      })
    );
  };

  // Dynamic Add Qualification Dropdown selection state (10th, 12th, Diploma, UG, PG, Dr)
  const [selectedDegreeTypeToAdd, setSelectedDegreeTypeToAdd] = useState<'10th' | '12th' | 'diploma' | 'ug' | 'pg' | 'dr'>('ug');

  const handleAddSelectedQualification = (overrideType?: '10th' | '12th' | 'diploma' | 'ug' | 'pg' | 'dr') => {
    const type = overrideType || selectedDegreeTypeToAdd;
    if (type === '10th') {
      setIncludeTenth(true);
      setTimeout(() => scrollToSection('section-tenth'), 60);
    } else if (type === '12th') {
      setIncludeTwelfth(true);
      setTimeout(() => scrollToSection('section-twelfth'), 60);
    } else if (type === 'diploma') {
      handleAddUgDegree();
    } else if (type === 'ug') {
      handleAddUgDegree();
    } else if (type === 'pg') {
      handleAddPgDegree();
    } else if (type === 'dr') {
      if (!docStatus) {
        setDocStatus('Completed');
      }
      setTimeout(() => scrollToSection('section-doctorate'), 60);
    }
  };

  // Sync UG Majors when primary UG Degree changes
  useEffect(() => {
    if (!ugMajor) {
      setUgMajor(DEPARTMENT_MAJOR_OPTIONS[0]);
    }
  }, [ugDegree]);

  // Sync PG Majors when primary PG Degree changes
  useEffect(() => {
    if (!pgMajor) {
      setPgMajor(DEPARTMENT_MAJOR_OPTIONS[0]);
    }
  }, [pgDegree]);

  const currentYear = 2026;
  const years = Array.from({ length: 47 }, (_, i) => (currentYear - i).toString());

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const validate = (): boolean => {
    const errs: typeof errors = {};

    // 10th Validation (if included)
    if (includeTenth && !tenthSchool.trim()) {
      errs.tenthSchool = '10th School Name is required.';
    }

    // 12th Validation (if included)
    if (includeTwelfth && !twelfthSchool.trim()) {
      errs.twelfthSchool = '12th School / Junior College Name is required.';
    }

    // UG Validation
    if (!ugCollege.trim()) {
      errs.ugCollege = 'UG College Name is required.';
    }
    if (!ugUniversity.trim()) {
      errs.ugUniversity = 'UG University Name is required.';
    }

    // Additional UG Validation (supports N degrees)
    additionalUg.forEach((deg, idx) => {
      if (!deg.college.trim()) {
        errs[`extraUg_college_${deg.id}`] = `College Name is required for UG Degree #${idx + 2}.`;
      }
      if (!deg.university.trim()) {
        errs[`extraUg_university_${deg.id}`] = `University Name is required for UG Degree #${idx + 2}.`;
      }
    });

    // PG Validation
    if (!pgCollege.trim()) {
      errs.pgCollege = 'PG College Name is required.';
    }
    if (!pgUniversity.trim()) {
      errs.pgUniversity = 'PG University Name is required.';
    }

    // Additional PG Validation (supports N degrees)
    additionalPg.forEach((deg, idx) => {
      if (!deg.college.trim()) {
        errs[`extraPg_college_${deg.id}`] = `College Name is required for PG Degree #${idx + 2}.`;
      }
      if (!deg.university.trim()) {
        errs[`extraPg_university_${deg.id}`] = `University Name is required for PG Degree #${idx + 2}.`;
      }
    });

    // Doctorate Validation
    if (docStatus === 'Completed') {
      if (!doctorateType) {
        errs.doctorateType = 'Doctorate Type / Degree Name is required when status is Completed.';
      } else if (doctorateType === 'Other Doctorate' && !otherDoctorateName.trim()) {
        errs.otherDoctorateName = 'Please enter your Doctorate Degree Name.';
      }
      if (!docYear) {
        errs.docYear = 'Year of passing is required for completed doctorate.';
      }
    } else if (doctorateType === 'Other Doctorate' && !otherDoctorateName.trim()) {
      errs.otherDoctorateName = 'Please enter your Doctorate Degree Name.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const validExtraUg = additionalUg.filter((d) => d.college.trim());
    const validExtraPg = additionalPg.filter((d) => d.college.trim());

    const payload: EducationData = {
      tenth: includeTenth && tenthSchool.trim() ? {
        school: tenthSchool.trim(),
        board: tenthBoard,
        year: tenthYear,
        percentage: tenthPercentage.trim() || undefined,
        state: tenthState,
        district: tenthDistrict
      } : undefined,
      twelfth: includeTwelfth && twelfthSchool.trim() ? {
        school: twelfthSchool.trim(),
        board: twelfthBoard,
        stream: twelfthStream,
        year: twelfthYear,
        percentage: twelfthPercentage.trim() || undefined,
        state: twelfthState,
        district: twelfthDistrict
      } : undefined,
      ug: {
        degree: ugDegree,
        major: ugMajor,
        college: ugCollege.trim(),
        university: ugUniversity.trim(),
        year: ugYear,
        state: ugState,
        district: ugDistrict
      },
      additionalUg: validExtraUg,
      secondUg: validExtraUg[0] ? {
        degree: validExtraUg[0].degree,
        major: validExtraUg[0].major,
        college: validExtraUg[0].college.trim(),
        university: validExtraUg[0].university.trim(),
        year: validExtraUg[0].year,
        state: validExtraUg[0].state,
        district: validExtraUg[0].district
      } : undefined,
      pg: {
        degree: pgDegree,
        major: pgMajor,
        college: pgCollege.trim(),
        university: pgUniversity.trim(),
        year: pgYear,
        state: pgState,
        district: pgDistrict
      },
      additionalPg: validExtraPg,
      secondPg: validExtraPg[0] ? {
        degree: validExtraPg[0].degree,
        major: validExtraPg[0].major,
        college: validExtraPg[0].college.trim(),
        university: validExtraPg[0].university.trim(),
        year: validExtraPg[0].year,
        state: validExtraPg[0].state,
        district: validExtraPg[0].district
      } : undefined,
      doctorate: {
        status: docStatus,
        doctorateType: doctorateType || undefined,
        otherDoctorateName: doctorateType === 'Other Doctorate' ? otherDoctorateName.trim() : undefined,
        major: docMajor || 'Computer Science & Engineering',
        college: docCollege.trim(),
        university: docUniversity.trim(),
        year: docStatus === 'Completed' ? docYear : undefined,
        state: docState,
        district: docDistrict
      }
    };

    onProceedToWorking(payload);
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
        <span className="font-bold text-[#54258A]">Education Qualifications</span>
      </nav>

      {/* Main Form Container */}
      <div className="w-full max-w-7xl mx-auto space-y-6">
        <RegistrationStepTracker currentStep={2} />

        <form onSubmit={handleNext} className="space-y-6">
          
          {/* Header Title Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 text-center space-y-1 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto mb-2 shadow-xs">
              <GraduationCap className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
              Academic <span className="text-[#54258A]">Qualifications</span>
            </h1>
            <p className="text-xs text-gray-500 font-medium max-w-xl mx-auto">
              Add schooling (10th & 12th), Undergraduate, Postgraduate, and Doctoral research qualifications
            </p>
          </div>

          {/* TWO-COLUMN LAYOUT: Left Side Quick Add & Level Selector + Right Side Form Sections */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            
            {/* ================= LEFT SIDE: ADD OPTION & LEVEL NAVIGATOR ================= */}
            <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
              <div className="bg-white rounded-3xl border border-[#f5c2d9] p-5 sm:p-6 shadow-xs space-y-4">
                <div className="border-b border-slate-200/80 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#54258A] animate-pulse" />
                    <span className="text-[11px] font-black uppercase tracking-wider text-[#54258A]">
                      Add Qualifications
                    </span>
                  </div>
                  <h3 className="text-base font-black text-[#403047] mt-1">
                    Academic Milestones
                  </h3>
                  <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                    Click below to add 10th or 12th schooling, or jump to college degrees
                  </p>
                </div>

                {/* Qualification Level Interactive List */}
                <div className="space-y-2.5">
                  
                  {/* 1. 10th Standard (SSLC) */}
                  <div
                    className={`p-3 rounded-2xl border transition-all ${
                      includeTenth
                        ? 'bg-[#fffbfc] border-[#f3bcd5] shadow-xs'
                        : 'bg-white border-dashed border-gray-300 hover:border-[#f3bcd5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition-colors ${
                            includeTenth
                              ? 'bg-emerald-500 text-white shadow-xs'
                              : 'bg-[#ffffff] text-[#54258A]'
                          }`}
                        >
                          {includeTenth ? '✓' : '10'}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#403047]">
                            10th Standard
                          </div>
                          <div className="text-[10px] text-gray-400 font-medium">
                            SSLC / Secondary School
                          </div>
                        </div>
                      </div>

                      {includeTenth ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollToSection('section-tenth')}
                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[#54258A] text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setIncludeTenth(false)}
                            className="p-1 rounded-lg text-gray-400 hover:text-red-500 cursor-pointer transition-colors"
                            title="Remove 10th qualification"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setIncludeTenth(true);
                            setTimeout(() => scrollToSection('section-tenth'), 50);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                          <span>Add 10th</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 2. 12th Standard (HSC) */}
                  <div
                    className={`p-3 rounded-2xl border transition-all ${
                      includeTwelfth
                        ? 'bg-[#fffbfc] border-[#f3bcd5] shadow-xs'
                        : 'bg-white border-dashed border-gray-300 hover:border-[#f3bcd5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black transition-colors ${
                            includeTwelfth
                              ? 'bg-emerald-500 text-white shadow-xs'
                              : 'bg-[#ffffff] text-[#54258A]'
                          }`}
                        >
                          {includeTwelfth ? '✓' : '12'}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#403047]">
                            12th Standard
                          </div>
                          <div className="text-[10px] text-gray-400 font-medium">
                            HSC / Higher Secondary
                          </div>
                        </div>
                      </div>

                      {includeTwelfth ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollToSection('section-twelfth')}
                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[#54258A] text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => setIncludeTwelfth(false)}
                            className="p-1 rounded-lg text-gray-400 hover:text-red-500 cursor-pointer transition-colors"
                            title="Remove 12th qualification"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setIncludeTwelfth(true);
                            setTimeout(() => scrollToSection('section-twelfth'), 50);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#54258A] hover:bg-[#54258A] text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 stroke-[3]" />
                          <span>Add 12th</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3. Undergraduate (UG) Degree */}
                  <div
                    onClick={() => scrollToSection('section-ug')}
                    className="p-3 rounded-2xl border border-[#f3bcd5] bg-[#fffbfc] shadow-xs cursor-pointer hover:border-[#54258A] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs group-hover:bg-[#54258A] group-hover:text-white transition-colors">
                          UG
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#403047]">
                            Undergraduate (UG)
                          </div>
                          <div className="text-[10px] text-[#54258A] font-semibold">
                            {ugDegree} ({ugMajor.split(' ')[0]})
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A]">
                        Required *
                      </span>
                    </div>
                  </div>

                  {/* 3b. Additional UG Degrees (supports N degrees) */}
                  {additionalUg.map((deg, idx) => (
                    <div
                      key={deg.id}
                      className="p-3 rounded-2xl border border-[#f3bcd5] bg-[#fffbfc] shadow-xs transition-all animate-fadeIn"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-[11px] shadow-xs">
                            UG {idx + 2}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#403047]">
                              UG Degree #{idx + 2}
                            </div>
                            <div className="text-[10px] text-[#54258A] font-semibold">
                              {deg.degree} ({deg.major.split(' ')[0]})
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollToSection(`section-extra-ug-${deg.id}`)}
                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[#54258A] text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveUgDegree(deg.id)}
                            className="p-1 rounded-lg text-gray-400 hover:text-red-500 cursor-pointer transition-colors"
                            title={`Remove UG Degree #${idx + 2}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* 4. Postgraduate (PG) Degree */}
                  <div
                    onClick={() => scrollToSection('section-pg')}
                    className="p-3 rounded-2xl border border-[#f3bcd5] bg-[#fffbfc] shadow-xs cursor-pointer hover:border-[#54258A] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs group-hover:bg-[#54258A] group-hover:text-white transition-colors">
                          PG
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#403047]">
                            Postgraduate (PG)
                          </div>
                          <div className="text-[10px] text-[#54258A] font-semibold">
                            {pgDegree} ({pgMajor.split(' ')[0]})
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A]">
                        Required *
                      </span>
                    </div>
                  </div>

                  {/* 4b. Additional PG Degrees (supports N degrees) */}
                  {additionalPg.map((deg, idx) => (
                    <div
                      key={deg.id}
                      className="p-3 rounded-2xl border border-[#f3bcd5] bg-[#fffbfc] shadow-xs transition-all animate-fadeIn"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-[11px] shadow-xs">
                            PG {idx + 2}
                          </div>
                          <div>
                            <div className="text-xs font-bold text-[#403047]">
                              PG Degree #{idx + 2}
                            </div>
                            <div className="text-[10px] text-[#54258A] font-semibold">
                              {deg.degree} ({deg.major.split(' ')[0]})
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollToSection(`section-extra-pg-${deg.id}`)}
                            className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-[#54258A] text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePgDegree(deg.id)}
                            className="p-1 rounded-lg text-gray-400 hover:text-red-500 cursor-pointer transition-colors"
                            title={`Remove PG Degree #${idx + 2}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* 5. Doctorate / PhD */}
                  <div
                    onClick={() => scrollToSection('section-doctorate')}
                    className="p-3 rounded-2xl border border-[#f3bcd5] bg-[#fffbfc] shadow-xs cursor-pointer hover:border-[#54258A] transition-all group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs group-hover:bg-[#54258A] group-hover:text-white transition-colors">
                          PhD
                        </div>
                        <div>
                          <div className="text-xs font-bold text-[#403047]">
                            Doctorate
                          </div>
                          <div className="text-[10px] text-gray-500 font-medium">
                            {docStatus ? `${docStatus} Research` : 'Doctoral Qualification'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          docStatus === 'Completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : docStatus
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {docStatus || 'Optional'}
                      </span>
                    </div>
                  </div>

                </div>

                {/* Progress helper */}
                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between text-[11px] text-gray-500 font-semibold">
                  <span>Selected Qualifications</span>
                  <span className="text-[#54258A] font-bold">
                    {[includeTenth, includeTwelfth, true, ...additionalUg.map(() => true), true, ...additionalPg.map(() => true), Boolean(docStatus)].filter(Boolean).length} Active
                  </span>
                </div>
              </div>
            </div>

            {/* ================= RIGHT SIDE: ALL FORM SECTIONS ================= */}
            <div className="lg:col-span-8 space-y-6">

              {/* Quick Add Banner if 10th or 12th not yet added */}
              {(!includeTenth || !includeTwelfth) && (
                <div className="p-4 rounded-3xl border-2 border-dashed border-[#f4b8d4] bg-[#fffbfc] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#ffffff] text-[#54258A] border border-slate-200 flex items-center justify-center font-black text-sm flex-shrink-0">
                      +
                    </div>
                    <div>
                      <div className="text-xs sm:text-sm font-bold text-[#403047]">
                        Add Schooling Records (10th / 12th)
                      </div>
                      <div className="text-[11px] text-gray-500">
                        Include your high school and secondary education records in your profile
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {!includeTenth && (
                      <button
                        type="button"
                        onClick={() => {
                          setIncludeTenth(true);
                          setTimeout(() => scrollToSection('section-tenth'), 50);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] border border-[#f3bcd5] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add 10th</span>
                      </button>
                    )}
                    {!includeTwelfth && (
                      <button
                        type="button"
                        onClick={() => {
                          setIncludeTwelfth(true);
                          setTimeout(() => scrollToSection('section-twelfth'), 50);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] border border-[#f3bcd5] text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add 12th</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 1. SECTION: 10TH STANDARD (SSLC) */}
              {includeTenth && (
                <div id="section-tenth" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                        10th
                      </div>
                      <div>
                        <h2 className="text-base font-black text-[#403047]">
                          10th Standard (SSLC / Secondary School)
                        </h2>
                        <p className="text-xs text-gray-500">Secondary school certificate and examination board</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIncludeTenth(false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* School Name */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        School Name <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter 10th school name"
                          value={tenthSchool}
                          onChange={(e) => {
                            setTenthSchool(e.target.value);
                            if (errors.tenthSchool) setErrors((prev) => ({ ...prev, tenthSchool: undefined }));
                          }}
                          className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                            errors.tenthSchool ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                      </div>
                      {errors.tenthSchool && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors.tenthSchool}</span>
                        </p>
                      )}
                    </div>

                    {/* Board */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Board of Examination
                      </label>
                      <select
                        value={tenthBoard}
                        onChange={(e) => setTenthBoard(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {TENTH_BOARD_OPTIONS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year of Passing
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                          value={tenthYear}
                          onChange={(e) => setTenthYear(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                        >
                          {years.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        State
                      </label>
                      <select
                        value={tenthState}
                        onChange={(e) => {
                          setTenthState(e.target.value);
                          setTenthDistrict('');
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* District */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        District
                      </label>
                      <select
                        value={tenthDistrict}
                        onChange={(e) => setTenthDistrict(e.target.value)}
                        disabled={!tenthState}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="">{tenthState ? 'Select District' : 'Select State first'}</option>
                        {getDistrictsForState(tenthState).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    {/* Percentage / CGPA */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Percentage / CGPA / Marks (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 92.4% or 9.4 CGPA"
                        value={tenthPercentage}
                        onChange={(e) => setTenthPercentage(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* 2. SECTION: 12TH STANDARD (HSC) */}
              {includeTwelfth && (
                <div id="section-twelfth" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                        12th
                      </div>
                      <div>
                        <h2 className="text-base font-black text-[#403047]">
                          12th Standard (HSC / Higher Secondary)
                        </h2>
                        <p className="text-xs text-gray-500">Higher secondary qualification, stream, and examination board</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIncludeTwelfth(false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* School Name */}
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        School / Junior College Name <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter 12th school / junior college name"
                          value={twelfthSchool}
                          onChange={(e) => {
                            setTwelfthSchool(e.target.value);
                            if (errors.twelfthSchool) setErrors((prev) => ({ ...prev, twelfthSchool: undefined }));
                          }}
                          className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                            errors.twelfthSchool ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                      </div>
                      {errors.twelfthSchool && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors.twelfthSchool}</span>
                        </p>
                      )}
                    </div>

                    {/* Board */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Board of Examination
                      </label>
                      <select
                        value={twelfthBoard}
                        onChange={(e) => setTwelfthBoard(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {TWELFTH_BOARD_OPTIONS.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>
                    </div>

                    {/* Stream / Major */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Stream / Subject Group
                      </label>
                      <select
                        value={twelfthStream}
                        onChange={(e) => setTwelfthStream(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {TWELFTH_STREAM_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        State
                      </label>
                      <select
                        value={twelfthState}
                        onChange={(e) => {
                          setTwelfthState(e.target.value);
                          setTwelfthDistrict('');
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* District */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        District
                      </label>
                      <select
                        value={twelfthDistrict}
                        onChange={(e) => setTwelfthDistrict(e.target.value)}
                        disabled={!twelfthState}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="">{twelfthState ? 'Select District' : 'Select State first'}</option>
                        {getDistrictsForState(twelfthState).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year of Passing
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                          value={twelfthYear}
                          onChange={(e) => setTwelfthYear(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                        >
                          {years.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Percentage */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Percentage / Marks (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 88.5%"
                        value={twelfthPercentage}
                        onChange={(e) => setTwelfthPercentage(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* SECTION: UNDERGRADUATE (UG) */}
              <div id="section-ug" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80">
                  <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#403047]">
                      Undergraduate (UG) Degree
                    </h2>
                    <p className="text-xs text-gray-500">Bachelor's qualification and institution details</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* UG Degree Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      UG Degree <span className="text-[#54258A]">*</span>
                    </label>
                    <select
                      value={ugDegree}
                      onChange={(e) => setUgDegree(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                    >
                      {UG_DEGREE_OPTIONS.map((deg) => (
                        <option key={deg} value={deg}>{deg}</option>
                      ))}
                    </select>
                  </div>

                  {/* Department / Major Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Department / Major <span className="text-[#54258A]">*</span>
                    </label>
                    <select
                      value={ugMajor}
                      onChange={(e) => setUgMajor(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                    >
                      {DEPARTMENT_MAJOR_OPTIONS.map((maj) => (
                        <option key={maj} value={maj}>{maj}</option>
                      ))}
                    </select>
                  </div>

                  {/* College Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      College Name <span className="text-[#54258A]">*</span>
                    </label>
                    <div className="relative">
                      <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter college name"
                        value={ugCollege}
                        onChange={(e) => {
                          setUgCollege(e.target.value);
                          if (errors.ugCollege) setErrors((prev) => ({ ...prev, ugCollege: undefined }));
                        }}
                        className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                          errors.ugCollege ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                        }`}
                      />
                    </div>
                    {errors.ugCollege && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{errors.ugCollege}</span>
                      </p>
                    )}
                  </div>

                  {/* University Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      University Name <span className="text-[#54258A]">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter university name"
                        value={ugUniversity}
                        onChange={(e) => {
                          setUgUniversity(e.target.value);
                          if (errors.ugUniversity) setErrors((prev) => ({ ...prev, ugUniversity: undefined }));
                        }}
                        className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                          errors.ugUniversity ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                        }`}
                      />
                    </div>
                    {errors.ugUniversity && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{errors.ugUniversity}</span>
                      </p>
                    )}
                  </div>

                  {/* State */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      State
                    </label>
                    <select
                      value={ugState}
                      onChange={(e) => {
                        setUgState(e.target.value);
                        setUgDistrict('');
                      }}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                    >
                      <option value="">Select State</option>
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  {/* District */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      District
                    </label>
                    <select
                      value={ugDistrict}
                      onChange={(e) => setUgDistrict(e.target.value)}
                      disabled={!ugState}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <option value="">{ugState ? 'Select District' : 'Select State first'}</option>
                      {getDistrictsForState(ugState).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  {/* Year of Passing (Left Column) */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Year of Passing <span className="text-[#54258A]">*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <select
                        value={ugYear}
                        onChange={(e) => setUgYear(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {years.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Dynamic Dropdown & Add Option for 10th, 12th, UG, PG, Dr */}
                  <div className="flex flex-col justify-end">
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Add Qualification / Degree
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedDegreeTypeToAdd}
                        onChange={(e) => setSelectedDegreeTypeToAdd(e.target.value as any)}
                        className="flex-1 px-3 py-2.5 bg-white border-2 border-[#f4b8d4] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-bold text-[#403047] cursor-pointer focus:outline-none"
                      >
                        <option value="10th">10th Standard</option>
                        <option value="12th">12th Standard</option>
                        <option value="diploma">Diploma</option>
                        <option value="ug">UG Degree</option>
                        <option value="pg">PG Degree</option>
                        <option value="dr">Dr / Ph.D</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAddSelectedQualification()}
                        className="py-2.5 px-3.5 sm:px-4 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                        title="Add selected qualification"
                      >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ADDITIONAL UNDERGRADUATE (UG) DEGREES (Supports N Degrees) */}
              {additionalUg.map((deg, idx) => (
                <div
                  key={deg.id}
                  id={`section-extra-ug-${deg.id}`}
                  className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-black text-[#403047]">
                            Undergraduate (UG) Degree #{idx + 2}
                          </h2>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A]">
                            Additional Degree #{idx + 2}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">Additional Bachelor's qualification and institution details</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveUgDegree(deg.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Degree Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        UG Degree <span className="text-[#54258A]">*</span>
                      </label>
                      <select
                        value={deg.degree}
                        onChange={(e) => handleUpdateUgDegree(deg.id, 'degree', e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {UG_DEGREE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    {/* Department / Major Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Department / Major <span className="text-[#54258A]">*</span>
                      </label>
                      <select
                        value={deg.major}
                        onChange={(e) => handleUpdateUgDegree(deg.id, 'major', e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {DEPARTMENT_MAJOR_OPTIONS.map((maj) => (
                          <option key={maj} value={maj}>{maj}</option>
                        ))}
                      </select>
                    </div>

                    {/* College Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        College Name <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter college name"
                          value={deg.college}
                          onChange={(e) => {
                            handleUpdateUgDegree(deg.id, 'college', e.target.value);
                            if (errors[`extraUg_college_${deg.id}`]) {
                              setErrors((prev) => ({ ...prev, [`extraUg_college_${deg.id}`]: undefined }));
                            }
                          }}
                          className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                            errors[`extraUg_college_${deg.id}`] ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                      </div>
                      {errors[`extraUg_college_${deg.id}`] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors[`extraUg_college_${deg.id}`]}</span>
                        </p>
                      )}
                    </div>

                    {/* University Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        University Name <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter university name"
                          value={deg.university}
                          onChange={(e) => {
                            handleUpdateUgDegree(deg.id, 'university', e.target.value);
                            if (errors[`extraUg_university_${deg.id}`]) {
                              setErrors((prev) => ({ ...prev, [`extraUg_university_${deg.id}`]: undefined }));
                            }
                          }}
                          className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                            errors[`extraUg_university_${deg.id}`] ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                      </div>
                      {errors[`extraUg_university_${deg.id}`] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors[`extraUg_university_${deg.id}`]}</span>
                        </p>
                      )}
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        State
                      </label>
                      <select
                        value={deg.state || ''}
                        onChange={(e) => handleUpdateUgDegree(deg.id, 'state', e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* District */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        District
                      </label>
                      <select
                        value={deg.district || ''}
                        onChange={(e) => handleUpdateUgDegree(deg.id, 'district', e.target.value)}
                        disabled={!deg.state}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="">{deg.state ? 'Select District' : 'Select State first'}</option>
                        {getDistrictsForState(deg.state).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year of Passing (Left Column) */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year of Passing <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                          value={deg.year}
                          onChange={(e) => handleUpdateUgDegree(deg.id, 'year', e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                        >
                          {years.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Dynamic Dropdown & Add Option for 10th, 12th, UG, PG, Dr */}
                    <div className="flex flex-col justify-end">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Add Qualification / Degree
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedDegreeTypeToAdd}
                          onChange={(e) => setSelectedDegreeTypeToAdd(e.target.value as any)}
                          className="flex-1 px-3 py-2.5 bg-white border-2 border-[#f4b8d4] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-bold text-[#403047] cursor-pointer focus:outline-none"
                        >
                          <option value="10th">10th Standard</option>
                          <option value="12th">12th Standard</option>
                          <option value="diploma">Diploma</option>
                          <option value="ug">UG Degree</option>
                          <option value="pg">PG Degree</option>
                          <option value="dr">Dr / Ph.D</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAddSelectedQualification()}
                          className="py-2.5 px-3.5 sm:px-4 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                          title="Add selected qualification"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* SECTION: POSTGRADUATE (PG) */}
              <div id="section-pg" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80">
                  <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#403047]">
                      Postgraduate (PG) Degree
                    </h2>
                    <p className="text-xs text-gray-500">Master's qualification and institution details</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* PG Degree Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      PG Degree <span className="text-[#54258A]">*</span>
                    </label>
                    <select
                      value={pgDegree}
                      onChange={(e) => setPgDegree(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                    >
                      {PG_DEGREE_OPTIONS.map((deg) => (
                        <option key={deg} value={deg}>{deg}</option>
                      ))}
                    </select>
                  </div>

                  {/* Department / Major Dropdown */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Department / Major <span className="text-[#54258A]">*</span>
                    </label>
                    <select
                      value={pgMajor}
                      onChange={(e) => setPgMajor(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                    >
                      {DEPARTMENT_MAJOR_OPTIONS.map((maj) => (
                        <option key={maj} value={maj}>{maj}</option>
                      ))}
                    </select>
                  </div>

                  {/* College Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      College Name <span className="text-[#54258A]">*</span>
                    </label>
                    <div className="relative">
                      <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter college name"
                        value={pgCollege}
                        onChange={(e) => {
                          setPgCollege(e.target.value);
                          if (errors.pgCollege) setErrors((prev) => ({ ...prev, pgCollege: undefined }));
                        }}
                        className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                          errors.pgCollege ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                        }`}
                      />
                    </div>
                    {errors.pgCollege && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{errors.pgCollege}</span>
                      </p>
                    )}
                  </div>

                  {/* University Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      University Name <span className="text-[#54258A]">*</span>
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Enter university name"
                        value={pgUniversity}
                        onChange={(e) => {
                          setPgUniversity(e.target.value);
                          if (errors.pgUniversity) setErrors((prev) => ({ ...prev, pgUniversity: undefined }));
                        }}
                        className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                          errors.pgUniversity ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                        }`}
                      />
                    </div>
                    {errors.pgUniversity && (
                      <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" />
                        <span>{errors.pgUniversity}</span>
                      </p>
                    )}
                  </div>

                  {/* State */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      State
                    </label>
                    <select
                      value={pgState}
                      onChange={(e) => {
                        setPgState(e.target.value);
                        setPgDistrict('');
                      }}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                    >
                      <option value="">Select State</option>
                      {INDIAN_STATES.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  {/* District */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      District
                    </label>
                    <select
                      value={pgDistrict}
                      onChange={(e) => setPgDistrict(e.target.value)}
                      disabled={!pgState}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                    >
                      <option value="">{pgState ? 'Select District' : 'Select State first'}</option>
                      {getDistrictsForState(pgState).map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  {/* Year of Passing (Left Column) */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Year of Passing <span className="text-[#54258A]">*</span>
                    </label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <select
                        value={pgYear}
                        onChange={(e) => setPgYear(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {years.map((y) => (
                          <option key={y} value={y}>{y}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Dynamic Dropdown & Add Option for 10th, 12th, UG, PG, Dr */}
                  <div className="flex flex-col justify-end">
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Add Qualification / Degree
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={selectedDegreeTypeToAdd}
                        onChange={(e) => setSelectedDegreeTypeToAdd(e.target.value as any)}
                        className="flex-1 px-3 py-2.5 bg-white border-2 border-[#f4b8d4] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-bold text-[#403047] cursor-pointer focus:outline-none"
                      >
                        <option value="10th">10th Standard</option>
                        <option value="12th">12th Standard</option>
                        <option value="diploma">Diploma</option>
                        <option value="ug">UG Degree</option>
                        <option value="pg">PG Degree</option>
                        <option value="dr">Dr / Ph.D</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleAddSelectedQualification()}
                        className="py-2.5 px-3.5 sm:px-4 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                        title="Add selected qualification"
                      >
                        <Plus className="w-4 h-4 stroke-[3]" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* ADDITIONAL POSTGRADUATE (PG) DEGREES (Supports N Degrees) */}
              {additionalPg.map((deg, idx) => (
                <div
                  key={deg.id}
                  id={`section-extra-pg-${deg.id}`}
                  className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                        <GraduationCap className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-black text-[#403047]">
                            Postgraduate (PG) Degree #{idx + 2}
                          </h2>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A]">
                            Additional Degree #{idx + 2}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">Additional Master's qualification (e.g. M.E. + M.B.A., M.Sc. + M.Ed.)</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemovePgDegree(deg.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gray-200 hover:border-red-300 text-gray-500 hover:text-red-600 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* PG Degree Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        PG Degree <span className="text-[#54258A]">*</span>
                      </label>
                      <select
                        value={deg.degree}
                        onChange={(e) => handleUpdatePgDegree(deg.id, 'degree', e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {PG_DEGREE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    {/* Department / Major Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Department / Major <span className="text-[#54258A]">*</span>
                      </label>
                      <select
                        value={deg.major}
                        onChange={(e) => handleUpdatePgDegree(deg.id, 'major', e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        {DEPARTMENT_MAJOR_OPTIONS.map((maj) => (
                          <option key={maj} value={maj}>{maj}</option>
                        ))}
                      </select>
                    </div>

                    {/* College Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        College Name <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter college name"
                          value={deg.college}
                          onChange={(e) => {
                            handleUpdatePgDegree(deg.id, 'college', e.target.value);
                            if (errors[`extraPg_college_${deg.id}`]) {
                              setErrors((prev) => ({ ...prev, [`extraPg_college_${deg.id}`]: undefined }));
                            }
                          }}
                          className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                            errors[`extraPg_college_${deg.id}`] ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                      </div>
                      {errors[`extraPg_college_${deg.id}`] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors[`extraPg_college_${deg.id}`]}</span>
                        </p>
                      )}
                    </div>

                    {/* University Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        University Name <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter university name"
                          value={deg.university}
                          onChange={(e) => {
                            handleUpdatePgDegree(deg.id, 'university', e.target.value);
                            if (errors[`extraPg_university_${deg.id}`]) {
                              setErrors((prev) => ({ ...prev, [`extraPg_university_${deg.id}`]: undefined }));
                            }
                          }}
                          className={`w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none ${
                            errors[`extraPg_university_${deg.id}`] ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                      </div>
                      {errors[`extraPg_university_${deg.id}`] && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors[`extraPg_university_${deg.id}`]}</span>
                        </p>
                      )}
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        State
                      </label>
                      <select
                        value={deg.state || ''}
                        onChange={(e) => handleUpdatePgDegree(deg.id, 'state', e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* District */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        District
                      </label>
                      <select
                        value={deg.district || ''}
                        onChange={(e) => handleUpdatePgDegree(deg.id, 'district', e.target.value)}
                        disabled={!deg.state}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="">{deg.state ? 'Select District' : 'Select State first'}</option>
                        {getDistrictsForState(deg.state).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year of Passing (Left Column) */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year of Passing <span className="text-[#54258A]">*</span>
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <select
                          value={deg.year}
                          onChange={(e) => handleUpdatePgDegree(deg.id, 'year', e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                        >
                          {years.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Dynamic Dropdown & Add Option for 10th, 12th, UG, PG, Dr */}
                    <div className="flex flex-col justify-end">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Add Qualification / Degree
                      </label>
                      <div className="flex items-center gap-2">
                        <select
                          value={selectedDegreeTypeToAdd}
                          onChange={(e) => setSelectedDegreeTypeToAdd(e.target.value as any)}
                          className="flex-1 px-3 py-2.5 bg-white border-2 border-[#f4b8d4] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-bold text-[#403047] cursor-pointer focus:outline-none"
                        >
                          <option value="10th">10th Standard</option>
                          <option value="12th">12th Standard</option>
                          <option value="diploma">Diploma</option>
                          <option value="ug">UG Degree</option>
                          <option value="pg">PG Degree</option>
                          <option value="dr">Dr / Ph.D</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAddSelectedQualification()}
                          className="py-2.5 px-3.5 sm:px-4 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                          title="Add selected qualification"
                        >
                          <Plus className="w-4 h-4 stroke-[3]" />
                          <span>Add</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              {/* SECTION: DOCTORATE / PHD */}
              <div id="section-doctorate" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4 scroll-mt-24">
                <div className="flex items-center gap-3 pb-3 border-b border-slate-200/80">
                  <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                    <GraduationCap className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-black text-[#403047]">
                      Doctorate / PhD Qualification
                    </h2>
                    <p className="text-xs text-gray-500">Doctoral degree status, institution, and specialization</p>
                  </div>
                </div>

                {/* Doctorate Status Dropdown */}
                <div>
                  <label className="block text-xs font-bold text-[#403047] mb-1">
                    Doctorate Status
                  </label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <select
                      value={docStatus}
                      onChange={(e) => {
                        setDocStatus(e.target.value as any);
                        if (errors.docStatus) setErrors((prev) => ({ ...prev, docStatus: undefined }));
                      }}
                      className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                    >
                      <option value="">None</option>
                      <option value="Completed">Completed</option>
                      <option value="Pursuing">Pursuing</option>
                      <option value="Planning">Planning</option>
                    </select>
                  </div>
                  {errors.docStatus && (
                    <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 flex-shrink-0" />
                      <span>{errors.docStatus}</span>
                    </p>
                  )}
                </div>

                {/* Conditional Fields: Only show when status is Completed, Pursuing, or Planning */}
                {docStatus && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-purple-50">
                    {/* Doctorate Type Dropdown */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Doctorate Degree Type {docStatus === 'Completed' && <span className="text-[#54258A]">*</span>}
                      </label>
                      <select
                        value={doctorateType}
                        onChange={(e) => {
                          setDoctorateType(e.target.value);
                          if (errors.doctorateType) setErrors((prev) => ({ ...prev, doctorateType: undefined }));
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                      >
                        <option value="">Select Doctorate Type</option>
                        {DOCTORATE_TYPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                      {errors.doctorateType && (
                        <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3 flex-shrink-0" />
                          <span>{errors.doctorateType}</span>
                        </p>
                      )}
                    </div>

                    {/* Other Doctorate Name input */}
                    {doctorateType === 'Other Doctorate' && (
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">
                          Specify Degree Name <span className="text-[#54258A]">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Doctor of Science / Honoris Causa"
                          value={otherDoctorateName}
                          onChange={(e) => {
                            setOtherDoctorateName(e.target.value);
                            if (errors.otherDoctorateName) setErrors((prev) => ({ ...prev, otherDoctorateName: undefined }));
                          }}
                          className={`w-full px-3.5 py-2.5 bg-[#fffbfc] border rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none ${
                            errors.otherDoctorateName ? 'border-red-400' : 'border-[#f3bcd5] focus:border-[#54258A]'
                          }`}
                        />
                        {errors.otherDoctorateName && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 flex-shrink-0" />
                            <span>{errors.otherDoctorateName}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {/* Department / Major */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Specialization / Research Discipline
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Distributed Computing & Artificial Intelligence"
                        value={docMajor}
                        onChange={(e) => setDocMajor(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                      />
                    </div>

                    {/* College / Institution Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        College / Research Institute
                      </label>
                      <div className="relative">
                        <School className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter college or research institution"
                          value={docCollege}
                          onChange={(e) => setDocCollege(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* University Name */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        University Name
                      </label>
                      <div className="relative">
                        <Building2 className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                          type="text"
                          placeholder="Enter university name"
                          value={docUniversity}
                          onChange={(e) => setDocUniversity(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] placeholder-gray-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* State */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        State
                      </label>
                      <select
                        value={docState}
                        onChange={(e) => {
                          setDocState(e.target.value);
                          setDocDistrict('');
                        }}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="">Select State</option>
                        {INDIAN_STATES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </div>

                    {/* District */}
                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        District
                      </label>
                      <select
                        value={docDistrict}
                        onChange={(e) => setDocDistrict(e.target.value)}
                        disabled={!docState}
                        className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                      >
                        <option value="">{docState ? 'Select District' : 'Select State first'}</option>
                        {getDistrictsForState(docState).map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>

                    {/* Year of Passing: Show ONLY when status is Completed */}
                    {docStatus === 'Completed' && (
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">
                          Year of Passing <span className="text-[#54258A]">*</span>
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <select
                            value={docYear}
                            onChange={(e) => setDocYear(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] font-semibold focus:outline-none"
                          >
                            {years.map((y) => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                        </div>
                        {errors.docYear && (
                          <p className="mt-1 text-[11px] font-semibold text-red-600 flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 flex-shrink-0" />
                            <span>{errors.docYear}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* Navigation Action Buttons with Clear Skip Options */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBackToRegistration}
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
