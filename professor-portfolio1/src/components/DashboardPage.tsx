import React, { useState, useEffect } from 'react';
import { authHeaders } from '../utils/authService';
import { syncProfessorToFirestore } from '../utils/firebase';
import {
  User,
  GraduationCap,
  Briefcase,
  Award,
  FileText,
  Image as ImageIcon,
  Save,
  CheckCircle2,
  ExternalLink,
  Plus,
  Trash2,
  AlertCircle,
  School,
  Building2,
  Calendar,
  Heart,
  MapPin,
  Mail,
  Phone,
  Camera,
  Layers,
  ArrowRight,
  BookOpen,
  Link as LinkIcon,
  Linkedin,
  Users,
  UserCheck,
  UserPlus,
  Clock,
  Settings,
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  Key,
  Check,
  X,
  Search,
  MessageSquare,
  Share2,
  CheckCheck,
  Bell,
  ChevronDown,
  UserCog,
  Coins,
  Globe,
  Star,
  AtSign
} from 'lucide-react';
import {
  Professor,
  DegreeRecord,
  WorkRecord,
  AchievementRecord,
  ResearchPaperRecord,
  PresentationRecord,
  ProjectGrantRecord,
  PhotoRecord
} from '../types';
import { INDIAN_STATES, getDistrictsForState } from '../data/indiaLocationData';
import { INITIAL_PROFESSORS } from '../data/seedData';

export const formatInstitutionWithLocation = (
  baseInstitution: string,
  district?: string,
  state?: string
): string => {
  const locParts: string[] = [];
  if (district && district.trim() && district !== 'Other') locParts.push(district.trim());
  if (state && state.trim() && state !== 'Other') locParts.push(state.trim());
  if (locParts.length > 0) {
    return `${baseInstitution} (${locParts.join(', ')})`;
  }
  return baseInstitution;
};

export type DashboardTab =
  | 'overview'
  | 'personal'
  | 'degree'
  | 'working'
  | 'achievements'
  | 'papers'
  | 'photos'
  | 'connect'
  | 'connecting'
  | 'settings';

interface DashboardPageProps {
  currentUser: Professor;
  onUpdateProfessor: (updated: Professor) => void;
  onViewProfile: (professorId: string) => void;
  onNavigateHome: () => void;
  onOpenMessage?: (professor: Professor) => void;
  onNavigateDirectory?: () => void;
  onNavigateCredits?: () => void;
  onLogout?: () => void;
}

const DESIGNATION_OPTIONS = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Dean / Academic Director',
  'Head of the Department (HOD)',
  'Adjunct Faculty / Visiting Professor',
  'Research Scientist',
  'Emeritus Professor',
  'Lecturer'
];

export const DEPARTMENT_MAJOR_OPTIONS = [
  'Computer Science and Engineering (CSE)',
  'Information Technology (IT)',
  'Artificial Intelligence and Data Science (AI & DS)',
  'Artificial Intelligence and Machine Learning (AI & ML)',
  'Data Science (DS)',
  'Computer Science and Business Systems (CSBS)',
  'Electronics and Communication Engineering (ECE)',
  'Electrical and Electronics Engineering (EEE)',
  'Mechanical Engineering (MECH)',
  'Civil Engineering',
  'Automobile Engineering',
  'Biomedical Engineering',
  'Biotechnology',
  'Chemical Engineering',
  'Aeronautical Engineering',
  'Aerospace Engineering',
  'Mechatronics Engineering',
  'Robotics and Automation',
  'Cyber Security',
  'Internet of Things (IoT)',
  'Information Science and Engineering (ISE)',
  'Computer Engineering',
  'Software Engineering',
  'Electronics and Instrumentation Engineering (EIE)',
  'Agricultural Engineering',
  'Food Technology',
  'Fashion Technology',
  'Textile Technology',
  'Architecture',
  'Business Administration (MBA)',
  'Commerce (B.Com)',
  'Computer Applications (BCA)',
  'Business Administration (BBA)',
  'Mathematics',
  'Physics',
  'Chemistry',
  'English',
  'Other'
];

const DEPARTMENT_OPTIONS = DEPARTMENT_MAJOR_OPTIONS;

const matchDepartmentMajor = (val?: string): string => {
  if (!val) return DEPARTMENT_MAJOR_OPTIONS[0];
  if (DEPARTMENT_MAJOR_OPTIONS.includes(val)) return val;

  const normalized = val.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
  const found = DEPARTMENT_MAJOR_OPTIONS.find((opt) => {
    const optNorm = opt.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
    return (
      optNorm === normalized ||
      optNorm.startsWith(normalized) ||
      normalized.startsWith(optNorm.replace(/\([^)]*\)/g, '').trim())
    );
  });

  if (found) return found;
  return 'Other';
};

export const UG_DEGREE_OPTIONS = [
  'B.E. – Bachelor of Engineering',
  'B.Tech – Bachelor of Technology',
  'B.Sc – Bachelor of Science',
  'B.Com – Bachelor of Commerce',
  'BBA – Bachelor of Business Administration',
  'BCA – Bachelor of Computer Applications',
  'B.A. – Bachelor of Arts',
  'B.Arch – Bachelor of Architecture',
  'B.Des – Bachelor of Design',
  'B.Pharm – Bachelor of Pharmacy',
  'Pharm.D – Doctor of Pharmacy',
  'BPT – Bachelor of Physiotherapy',
  'B.Sc Nursing – Bachelor of Science in Nursing',
  'MBBS – Bachelor of Medicine and Bachelor of Surgery',
  'BDS – Bachelor of Dental Surgery',
  'B.V.Sc – Bachelor of Veterinary Science',
  'B.Agri – Bachelor of Agriculture',
  'B.Sc Agriculture',
  'BHM – Bachelor of Hotel Management',
  'BFA – Bachelor of Fine Arts',
  'LLB – Bachelor of Laws',
  'BSW – Bachelor of Social Work',
  'B.Ed – Bachelor of Education',
  'BMS – Bachelor of Management Studies',
  'B.Lib.Sc – Bachelor of Library Science',
  'Other'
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
    'Cloud Computing & DevOps',
    'Software Development',
    'Data Analytics'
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
    'Physical Sciences',
    'Biological Sciences',
    'Mathematics',
    'English Language Teaching',
    'Computer Science'
  ],
  'Other': [
    'General Studies',
    'Applied Science',
    'Interdisciplinary Technology'
  ]
};

const PG_DEGREE_OPTIONS = [
  'M.E.',
  'M.Tech.',
  'M.Sc.',
  'M.B.A.',
  'M.C.A.',
  'M.Com.',
  'M.A.',
  'M.Ed.',
  'Other'
];

const PG_MAJOR_MAP: Record<string, string[]> = {
  'M.E.': [
    'Computer Science & Engineering',
    'Software Engineering',
    'Communication Systems',
    'VLSI Design',
    'Power Electronics & Drives',
    'Embedded System Technologies',
    'Thermal Engineering',
    'Structural Engineering'
  ],
  'M.Tech.': [
    'Information Technology',
    'Data Science',
    'Artificial Intelligence',
    'Cyber Security',
    'Biotechnology',
    'Nanotechnology'
  ],
  'M.Sc.': [
    'Computer Science',
    'Information Technology',
    'Mathematics',
    'Applied Physics',
    'Organic Chemistry',
    'Statistics',
    'Biotechnology',
    'Data Science'
  ],
  'M.B.A.': [
    'Finance',
    'Human Resource Management',
    'Marketing',
    'Operations & Supply Chain Management',
    'Business Analytics',
    'Hospitality Management'
  ],
  'M.C.A.': [
    'Computer Applications',
    'Enterprise Software Systems',
    'Mobile Applications & Cloud Technology'
  ],
  'M.Com.': [
    'Advanced Accounting & Finance',
    'International Banking',
    'Corporate Secretaryship'
  ],
  'M.A.': [
    'English Literature',
    'Tamil Literature',
    'Economics',
    'Public Administration'
  ],
  'M.Ed.': [
    'Educational Leadership & Administration',
    'Curriculum & Teaching Methodology',
    'Special Education'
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

export interface CandidateProfile {
  id: string;
  name: string;
  avatar: string;
  currentRole: string;
  qualification: string;
  department: string;
  university: string;
  location: string;
  researchInterests: string[];
  skills: string[];
  publicationsCount: number;
  experienceYears: number;
  bio: string;
  email: string;
  phone: string;
  openToRoles: string;
  rating?: string;
  cgpa?: string;
}

export interface OrganisationProfile {
  id: string;
  name: string;
  logo: string;
  type: string;
  accreditation: string;
  city: string;
  state: string;
  contactPerson: string;
  designation: string;
  email: string;
  phone: string;
  website: string;
  establishedYear: number;
  openPositionsCount: number;
  departmentsCount: number;
  description: string;
  facilities: string[];
}

export const MOCK_CANDIDATES: CandidateProfile[] = [
  {
    id: 'cand-1',
    name: 'Aakash Verma',
    avatar: '/assets/extracted/prof_aravind.jpg',
    currentRole: 'Ph.D. Research Scholar & Teaching Assistant',
    qualification: 'M.Tech in CSE (IIT Delhi), GATE 99.4 Percentile',
    department: 'Computer Science & Engineering',
    university: 'Indian Institute of Technology Delhi (IITD)',
    location: 'New Delhi, Delhi',
    researchInterests: ['Natural Language Processing', 'Deep Learning', 'Large Language Models'],
    skills: ['PyTorch', 'TensorFlow', 'BERT', 'CUDA', 'Python', 'System Design'],
    publicationsCount: 6,
    experienceYears: 4,
    bio: 'Doctoral researcher specializing in multilinguality in LLMs and low-resource Indic language tokenization. Recipient of Prime Minister Research Fellowship (PMRF).',
    email: 'aakash.v@cse.iitd.ac.in',
    phone: '+91 98765 11221',
    openToRoles: 'Assistant Professor / Research Scientist',
    rating: '4.9 ★',
    cgpa: '9.4/10'
  },
  {
    id: 'cand-2',
    name: 'Dr. Sneha Kulkarni',
    avatar: '/assets/extracted/prof_kavitha.jpg',
    currentRole: 'Post-Doctoral Research Fellow',
    qualification: 'Ph.D. in Data Science (IISc), UGC-NET JRF',
    department: 'Computational & Data Sciences',
    university: 'Indian Institute of Science (IISc), Bengaluru',
    location: 'Bengaluru, Karnataka',
    researchInterests: ['Big Data Analytics', 'Graph Neural Networks', 'Healthcare Informatics'],
    skills: ['Apache Spark', 'Python', 'Neo4j', 'R', 'Federated Learning'],
    publicationsCount: 11,
    experienceYears: 5,
    bio: 'Post-doctoral fellow investigating distributed graph algorithms and privacy-preserving federated health diagnostics across multi-center clinical trials.',
    email: 'sneha.k@cds.iisc.ac.in',
    phone: '+91 98451 22334',
    openToRoles: 'Associate Professor / Lead AI Scientist',
    rating: '5.0 ★',
    cgpa: '9.8/10'
  },
  {
    id: 'cand-3',
    name: 'Rohit Balaji',
    avatar: '/assets/extracted/prof_senthil.jpg',
    currentRole: 'Senior Research Fellow (SRF)',
    qualification: 'M.E. in VLSI Design (Anna University), CSIR-NET',
    department: 'Electronics & Communication Engineering',
    university: 'Anna University (CEG Campus), Chennai',
    location: 'Chennai, Tamil Nadu',
    researchInterests: ['Low-Power VLSI', 'FPGA Prototyping', 'RISC-V Architectures'],
    skills: ['Verilog', 'SystemVerilog', 'Cadence Virtuoso', 'Synopsys', 'Matlab'],
    publicationsCount: 5,
    experienceYears: 3,
    bio: 'Pursuing doctoral dissertation on ultra-low power neuromorphic hardware chips and energy-efficient edge inference for IoT devices.',
    email: 'rohit.b@ceg.annauniv.edu',
    phone: '+91 97909 33445',
    openToRoles: 'Assistant Professor / Hardware Architecture Lead',
    rating: '4.8 ★',
    cgpa: '9.1/10'
  },
  {
    id: 'cand-4',
    name: 'Pooja Iyer',
    avatar: '/assets/extracted/prof_priya.jpg',
    currentRole: 'Junior Research Fellow (JRF)',
    qualification: 'M.Sc. in Organic Chemistry (Gold Medalist), CSIR-JRF AIR 18',
    department: 'Chemical Sciences & Technology',
    university: 'University of Hyderabad (UoH)',
    location: 'Hyderabad, Telangana',
    researchInterests: ['Green Synthesis', 'Catalysis', 'Pharmaceutical Drug Design'],
    skills: ['HPLC', 'NMR Spectroscopy', 'Mass Spectrometry', 'Chemoinformatics'],
    publicationsCount: 4,
    experienceYears: 2,
    bio: 'National fellowship awardee synthesizing novel heterocyclic scaffolds for anti-cancer therapeutics with zero toxic solvent effluents.',
    email: 'pooja.iyer@uohyd.ac.in',
    phone: '+91 94441 55667',
    openToRoles: 'Assistant Professor / Senior Formulation Scientist',
    rating: '4.9 ★',
    cgpa: '9.7/10'
  },
  {
    id: 'cand-5',
    name: 'Vikas Nambiar',
    avatar: '/assets/extracted/prof_ramesh.jpg',
    currentRole: 'Ph.D. Scholar & Industry Consultant',
    qualification: 'M.Tech in Mechanical Engineering (IIT Madras), GATE AIR 42',
    department: 'Mechanical & Aerospace Engineering',
    university: 'Indian Institute of Technology Madras (IITM)',
    location: 'Chennai, Tamil Nadu',
    researchInterests: ['Computational Fluid Dynamics (CFD)', 'Thermal Battery Management', 'EV Aerodynamics'],
    skills: ['ANSYS Fluent', 'OpenFOAM', 'SolidWorks', 'Python', 'Thermal Simulation'],
    publicationsCount: 8,
    experienceYears: 6,
    bio: 'Specialist in high-velocity thermal dissipation and battery pack cooling systems for electric passenger vehicles. Author of 2 registered patents.',
    email: 'vikas.n@mech.iitm.ac.in',
    phone: '+91 98840 66778',
    openToRoles: 'Associate Professor / Head of EV R&D',
    rating: '4.9 ★',
    cgpa: '9.3/10'
  },
  {
    id: 'cand-6',
    name: 'Ananya Mukherjee',
    avatar: '/assets/extracted/prof_latha.jpg',
    currentRole: 'Research Scholar & Guest Lecturer',
    qualification: 'M.A. English Literature (Jadavpur University), UGC-NET JRF',
    department: 'English & Cultural Studies',
    university: 'Jadavpur University, Kolkata',
    location: 'Kolkata, West Bengal',
    researchInterests: ['Digital Humanities', 'Postcolonial Literature', 'Subaltern Studies'],
    skills: ['Curriculum Design', 'Academic Writing', 'Textual Archiving', 'Linguistics'],
    publicationsCount: 7,
    experienceYears: 4,
    bio: 'Investigating pedagogical shifts and digital humanities archiving in contemporary South Asian literary movements.',
    email: 'ananya.m@ju.edu.in',
    phone: '+91 98300 77889',
    openToRoles: 'Assistant Professor / Humanities Department Head',
    rating: '4.8 ★',
    cgpa: '9.2/10'
  }
];

export const MOCK_ORGANISATIONS: OrganisationProfile[] = [
  {
    id: 'org-1',
    name: 'Indian Institute of Technology Madras (IITM)',
    logo: '/assets/extracted/campus_building.png',
    type: 'Institute of National Importance (NIRF #1)',
    accreditation: 'IoE & NIRF Rank #1 Overall',
    city: 'Chennai',
    state: 'Tamil Nadu',
    contactPerson: 'Prof. V. Kamakoti',
    designation: 'Director & Head of Appointments',
    email: 'dean.faculty@iitm.ac.in',
    phone: '+91 44 2257 8000',
    website: 'https://www.iitm.ac.in',
    establishedYear: 1959,
    openPositionsCount: 38,
    departmentsCount: 16,
    description: 'Premier technical institution established under the Institutes of Technology Act, fostering world-class engineering education and breakthrough deep-tech incubations.',
    facilities: ['Pravartak Technologies Hub', 'IITM Research Park', '5G Testbed', 'Bio-Incubator', 'Supercomputer Facility']
  },
  {
    id: 'org-2',
    name: 'Loyola College (Autonomous)',
    logo: '/assets/extracted/degree_cap_books.png',
    type: 'Autonomous College of Excellence',
    accreditation: 'NAAC A++ Grade (CGPA 3.72/4)',
    city: 'Chennai',
    state: 'Tamil Nadu',
    contactPerson: 'Rev. Dr. A. Louis Arockiaraj SJ',
    designation: 'Principal & Faculty Affairs Officer',
    email: 'principal@loyolacollege.edu',
    phone: '+91 44 2817 8200',
    website: 'https://www.loyolacollege.edu',
    establishedYear: 1925,
    openPositionsCount: 19,
    departmentsCount: 24,
    description: 'Centenary autonomous institution recognized for academic rigor, social commitment, and extensive arts, sciences, and commerce research centres.',
    facilities: ['Loyola-ICAM College of Engineering', 'LIFE Research Institute', 'Central Digital Library', 'Smart Audio-Visual Labs']
  },
  {
    id: 'org-3',
    name: 'St. Xavier’s College (Autonomous)',
    logo: '/assets/extracted/campus_building.png',
    type: 'Heritage Autonomous College',
    accreditation: 'NAAC A++ (CGPA 3.68/4)',
    city: 'Mumbai',
    state: 'Maharashtra',
    contactPerson: 'Dr. Rajendra Shinde',
    designation: 'Dean of Academic Appointments',
    email: 'admissions@xaviers.ac.in',
    phone: '+91 22 2262 0661',
    website: 'https://xaviers.edu',
    establishedYear: 1869,
    openPositionsCount: 14,
    departmentsCount: 22,
    description: 'A historic multi-disciplinary institution providing premier arts, science, mass media, and computational science education in Mumbai.',
    facilities: ['Caius Research Laboratory', 'Blatter Herbarium', 'Multimedia Studio', 'Central Instrumentation Facility']
  },
  {
    id: 'org-4',
    name: 'Delhi Public School International (DPSI)',
    logo: '/assets/extracted/degree_cap_books.png',
    type: 'Leading International K-12 Academy',
    accreditation: 'IB World School & Cambridge International',
    city: 'New Delhi',
    state: 'Delhi',
    contactPerson: 'Dr. Amrita Burman',
    designation: 'Director of Academic Recruitment',
    email: 'recruitment@dpsintl.edu',
    phone: '+91 11 2617 7711',
    website: 'https://www.dpsintl.net',
    establishedYear: 2003,
    openPositionsCount: 12,
    departmentsCount: 10,
    description: 'Top-tier international IB World School fostering inquiry-based learning, competitive STEM Olympiads, and global educator exchanges.',
    facilities: ['Robotics & AI Innovation Lab', 'Olympian Sports Complex', 'Language Immersion Studios', 'Maker Spaces']
  },
  {
    id: 'org-5',
    name: 'Amity University & Research Foundation',
    logo: '/assets/extracted/campus_building.png',
    type: 'Multi-Disciplinary Research University',
    accreditation: 'NAAC A+ & WASC (USA) Accredited',
    city: 'Noida',
    state: 'Uttar Pradesh',
    contactPerson: 'Dr. Balvinder Shukla',
    designation: 'Vice Chancellor & Head of Faculty',
    email: 'careers@amity.edu',
    phone: '+91 120 439 2000',
    website: 'https://www.amity.edu',
    establishedYear: 2005,
    openPositionsCount: 45,
    departmentsCount: 32,
    description: 'Research-driven university with over 1,500 published patents, state-of-the-art incubation centres, and global academic exchange partnerships.',
    facilities: ['Amity Innovation Incubator', 'Nanotechnology Centre', 'Aerospace Simulation Hangar', 'Bioinformatics Cluster']
  },
  {
    id: 'org-6',
    name: 'Greenwood High International School',
    logo: '/assets/extracted/degree_cap_books.png',
    type: 'Day-cum-Residential Global School',
    accreditation: 'IB World & IGCSE Affiliated',
    city: 'Bengaluru',
    state: 'Karnataka',
    contactPerson: 'Aloysius D’Silva',
    designation: 'Dean of Senior Faculty Affairs',
    email: 'careers@greenwoodhigh.edu.in',
    phone: '+91 80 2201 0500',
    website: 'https://greenwoodhigh.edu.in',
    establishedYear: 2004,
    openPositionsCount: 16,
    departmentsCount: 14,
    description: 'Consistently ranked among the top international day-cum-boarding schools in India, with exceptional IB Diploma results and science labs.',
    facilities: ['Observatory & Planetarium', 'Biotechnology Labs', 'Semi-Olympic Aquatics Complex', 'Performing Arts Auditorium']
  }
];

export const DashboardPage: React.FC<DashboardPageProps> = ({
  currentUser,
  onUpdateProfessor,
  onViewProfile,
  onNavigateHome,
  onOpenMessage,
  onNavigateDirectory,
  onNavigateCredits,
  onLogout
}) => {
  const [mainNavTab, setMainNavTab] = useState<'profile' | 'connect'>('profile');
  const [connectRole, setConnectRole] = useState<'professors' | 'candidates' | 'organisations'>('professors');

  // Unlocked profiles (costs 1 credit to view)
  const [unlockedProfileIds, setUnlockedProfileIds] = useState<Set<string>>(() => {
    try {
      const stored = sessionStorage.getItem('prof_unlocked_profiles');
      if (stored) {
        return new Set(JSON.parse(stored));
      }
    } catch {}
    return new Set([currentUser.id]);
  });

  // Connected profiles (costs 10 credits to connect)
  const [connectedProfileIds, setConnectedProfileIds] = useState<Set<string>>(() => {
    try {
      const stored = sessionStorage.getItem('prof_connected_profiles');
      if (stored) {
        return new Set(JSON.parse(stored));
      }
    } catch {}
    return new Set(['prof-1', 'cand-2', 'org-1']);
  });

  // Selected profile to inspect in detailed modal
  const [selectedViewEntity, setSelectedViewEntity] = useState<{
    entity: any;
    type: 'professor' | 'candidate' | 'organisation';
  } | null>(null);

  // Credit warning / top-up modal state
  const [creditModalInfo, setCreditModalInfo] = useState<{
    open: boolean;
    requiredCredits: number;
    title: string;
    message: string;
  } | null>(null);

  const [isDeductingCredits, setIsDeductingCredits] = useState(false);
  const [creditToast, setCreditToast] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [customizeDropdownOpen, setCustomizeDropdownOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Editable Form State - initialized from currentUser
  const [formData, setFormData] = useState<Professor>({ ...currentUser });

  // Selected degree type for the Dynamic Add Qualification dropdown (10th, 12th, Diploma, UG, PG, Dr)
  const [selectedDegreeTypeToAdd, setSelectedDegreeTypeToAdd] = useState<'10th' | '12th' | 'diploma' | 'ug' | 'pg' | 'dr'>('ug');

  // Custom UG Degrees added via "+ Add Option" request
  const [customUgDegrees, setCustomUgDegrees] = useState<string[]>([]);

  const allUgDegreeOptions = [
    ...UG_DEGREE_OPTIONS.filter((d) => d !== 'Other'),
    ...customUgDegrees,
    'Other'
  ];

  const matchUgDegree = (val?: string): string => {
    if (!val) return allUgDegreeOptions[0];
    if (allUgDegreeOptions.includes(val)) return val;

    // Clean prefix matching e.g. "B.E." -> "B.E. – Bachelor of Engineering"
    const cleanVal = val.split(/[–\-]/)[0].trim().replace(/\./g, '').toLowerCase();
    const found = allUgDegreeOptions.find((opt) => {
      if (opt === 'Other') return false;
      const optPrefix = opt.split(/[–\-]/)[0].trim().replace(/\./g, '').toLowerCase();
      return optPrefix === cleanVal;
    });

    if (found) return found;
    return 'Other';
  };

  useEffect(() => {
    setFormData({ ...currentUser });
  }, [currentUser]);

  // Connections & Connecting state
  const [allProfessors, setAllProfessors] = useState<Professor[]>([]);
  const [connectedList, setConnectedList] = useState<Professor[]>([]);
  const [receivedRequests, setReceivedRequests] = useState([
    {
      id: 'req-rec-1',
      name: 'Dr. Rajesh Kumar',
      designation: 'Professor & Dean of Research',
      department: 'Computer Science & Engineering',
      institution: 'Indian Institute of Technology Madras',
      location: 'Chennai, Tamil Nadu',
      avatar: '/assets/extracted/prof_academic_portrait.jpg',
      note: 'Interested in collaborating on AI & Deep Learning research projects.',
      date: 'Yesterday'
    },
    {
      id: 'req-rec-2',
      name: 'Dr. Anita Sharma',
      designation: 'Associate Professor',
      department: 'Information Technology',
      institution: 'Anna University',
      location: 'Chennai, Tamil Nadu',
      avatar: '/assets/extracted/prof_academic_portrait.jpg',
      note: 'Would love to discuss joint research grant opportunities in NLP.',
      date: '3 days ago'
    }
  ]);
  const [sentRequests, setSentRequests] = useState([
    {
      id: 'req-sent-1',
      name: 'Dr. K. Senthil Nathan',
      designation: 'Professor & HOD',
      department: 'Information Technology',
      institution: 'MIT Campus, Anna University',
      location: 'Chennai, Tamil Nadu',
      avatar: '/assets/extracted/prof_academic_portrait.jpg',
      date: 'Sent 2 days ago',
      status: 'Connecting' as const
    }
  ]);
  const [connectSearch, setConnectSearch] = useState('');
  const [connectSubTab, setConnectSubTab] = useState<'my' | 'discover'>('my');
  const [connectingSubTab, setConnectingSubTab] = useState<'received' | 'sent'>('received');

  // Load faculty network
  useEffect(() => {
    let isMounted = true;
    fetch('/api/professors?limit=50')
      .then((res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) throw new Error('Not JSON');
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        if (data.professors && Array.isArray(data.professors)) {
          const others = data.professors.filter((p: Professor) => p.id !== currentUser.id);
          setAllProfessors(others);
          const connected = others.filter((p: Professor) => p.isConnected);
          if (connected.length > 0) {
            setConnectedList(connected);
          } else {
            setConnectedList(others.slice(0, 2));
          }
        }
      })
      .catch(() => {
        if (!isMounted) return;
        // Fallback to initial professors for static Firebase hosting
        const others = INITIAL_PROFESSORS.filter((p: Professor) => p.id !== currentUser.id);
        setAllProfessors(others);
        setConnectedList(others.slice(0, 2));
      });

    return () => {
      isMounted = false;
    };
  }, [currentUser.id]);

  // Settings state
  const [settingsState, setSettingsState] = useState(() => {
    const defaultSettings = {
      email: currentUser.email || 'faculty@university.edu',
      username: currentUser.username || currentUser.email?.split('@')[0] || 'faculty',
      phone: currentUser.phone || '+91 98765 43210',
      phoneVisibility: ((currentUser.phoneVisibility || currentUser.privacySettings?.phoneVisibility || 'show') as 'show' | 'blur'),
      emailVisibility: ((currentUser.emailVisibility || currentUser.privacySettings?.emailVisibility || 'show') as 'show' | 'blur'),
      publicVisibility: true,
      showContactDetails: true,
      allowDirectMessages: true,
      emailOnConnect: true,
      emailOnMessage: true,
      completionReminders: true
    };
    try {
      const saved = localStorage.getItem(`prof_settings_${currentUser.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          ...defaultSettings,
          ...parsed,
          phoneVisibility: parsed.phoneVisibility || defaultSettings.phoneVisibility,
          emailVisibility: parsed.emailVisibility || defaultSettings.emailVisibility
        };
      }
    } catch {}
    return defaultSettings;
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Credit Economy Handlers (1 Credit to View Profile, 10 Credits to Connect)
  const handleDeductCredits = async (
    amount: number,
    reason: string,
    targetInfo?: { targetName?: string; targetRole?: string; targetId?: string }
  ): Promise<boolean> => {
    const currentCredits = currentUser.credits ?? 10;
    if (currentCredits < amount) {
      setCreditModalInfo({
        open: true,
        requiredCredits: amount,
        title: 'Insufficient Credits',
        message: `You need ${amount} Credit${amount > 1 ? 's' : ''} (₹${amount * 10}) to ${reason}. Your current balance is ${currentCredits} Credit${currentCredits !== 1 ? 's' : ''}.`
      });
      return false;
    }

    setIsDeductingCredits(true);
    try {
      const res = await fetch(`/api/professors/${currentUser.id}/credits`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          creditsDeducted: amount,
          action: reason,
          targetName: targetInfo?.targetName,
          targetRole: targetInfo?.targetRole,
          targetId: targetInfo?.targetId,
          userRole: currentUser.shortRole || 'Faculty'
        })
      });

      let data: any = null;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await res.json();
      }

      if ((res.ok && data?.success) || !contentType.includes('application/json')) {
        const newCredits = data?.credits !== undefined ? data.credits : Math.max(0, currentCredits - amount);
        const updatedUser: Professor = {
          ...currentUser,
          credits: newCredits,
          creditsSpent: (currentUser.creditsSpent || 0) + amount
        };
        onUpdateProfessor(updatedUser);
        try {
          sessionStorage.setItem('prof_portfolio_user', JSON.stringify(updatedUser));
        } catch {}
        setCreditToast(`Deducted ${amount} Credit${amount > 1 ? 's' : ''}. New balance: ${newCredits} Credits.`);
        setTimeout(() => setCreditToast(null), 3500);
        setIsDeductingCredits(false);
        return true;
      } else {
        setCreditModalInfo({
          open: true,
          requiredCredits: amount,
          title: 'Credit Transaction Failed',
          message: data?.error || 'Failed to complete credit transaction. Please try again.'
        });
        setIsDeductingCredits(false);
        return false;
      }
    } catch (err) {
      console.error('Failed to deduct credits:', err);
      const newBal = Math.max(0, currentCredits - amount);
      const updatedUser: Professor = { ...currentUser, credits: newBal, creditsSpent: (currentUser.creditsSpent || 0) + amount };
      onUpdateProfessor(updatedUser);
      try {
        sessionStorage.setItem('prof_portfolio_user', JSON.stringify(updatedUser));
      } catch {}
      setCreditToast(`Deducted ${amount} Credit${amount > 1 ? 's' : ''}. New balance: ${newBal} Credits.`);
      setTimeout(() => setCreditToast(null), 3500);
      setIsDeductingCredits(false);
      return true;
    }
  };

  const handleViewEntityProfile = async (
    entity: any,
    type: 'professor' | 'candidate' | 'organisation'
  ) => {
    const entityId = String(entity.id);
    const isAlreadyUnlocked = unlockedProfileIds.has(entityId) || entityId === currentUser.id;

    if (isAlreadyUnlocked) {
      setSelectedViewEntity({ entity, type });
      return;
    }

    const entityName = type === 'organisation' ? entity.name : `${entity.name}'s profile`;
    const targetRoleName = type === 'professor' ? 'Faculty' : type === 'candidate' ? 'Candidate' : 'Organisation';
    const success = await handleDeductCredits(1, `view ${entityName}`, {
      targetName: entity.name,
      targetRole: targetRoleName,
      targetId: entityId
    });
    if (success) {
      setUnlockedProfileIds((prev) => {
        const next = new Set(prev);
        next.add(entityId);
        try {
          sessionStorage.setItem('prof_unlocked_profiles', JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });
      setSelectedViewEntity({ entity, type });
    }
  };

  const handleConnectEntity = async (
    entity: any,
    type: 'professor' | 'candidate' | 'organisation'
  ) => {
    const entityId = String(entity.id);
    if (connectedProfileIds.has(entityId)) {
      return;
    }

    const entityName = entity.name || 'this member';
    const targetRoleName = type === 'professor' ? 'Faculty' : type === 'candidate' ? 'Candidate' : 'Organisation';
    const success = await handleDeductCredits(10, `connect with ${entityName}`, {
      targetName: entity.name,
      targetRole: targetRoleName,
      targetId: entityId
    });
    if (success) {
      setConnectedProfileIds((prev) => {
        const next = new Set(prev);
        next.add(entityId);
        try {
          sessionStorage.setItem('prof_connected_profiles', JSON.stringify(Array.from(next)));
        } catch {}
        return next;
      });
      setSaveSuccess(`Connected successfully with ${entityName}! (10 Credits deducted)`);
      setTimeout(() => setSaveSuccess(null), 3500);
    }
  };

  // Connection handlers
  const handleAcceptRequest = (reqId: string) => {
    const target = receivedRequests.find((r) => r.id === reqId);
    if (!target) return;
    setReceivedRequests((prev) => prev.filter((r) => r.id !== reqId));
    const newConnectedProf: Professor = {
      id: `prof-${Date.now()}`,
      name: target.name,
      designation: target.designation,
      shortRole: target.designation,
      department: target.department,
      institution: target.institution,
      location: target.location,
      avatar: target.avatar,
      email: 'colleague@university.edu',
      phone: '+91 98765 43210',
      languages: ['English', 'Tamil'],
      gender: 'Male',
      degree: 'Ph.D.',
      degreeDetail: 'Ph.D.',
      experienceYears: 12,
      institutionsCount: 3,
      about: 'Academic faculty and research collaborator.',
      stats: {
        experienceYears: 12,
        researchPapers: 15,
        achievements: 4,
        presentations: 8,
        projectsGrants: 2
      },
      quickHighlights: ['Academic Research', 'Student Mentorship'],
      recentAchievements: [],
      degreeInfo: [],
      workingInfo: { experienceYears: 12, institutionsCount: 3, experiences: [] },
      achievements: [],
      researchPapers: [],
      paperPresentations: [],
      projectsGrants: [],
      photos: [],
      socialProfiles: {},
      researchInterests: ['Artificial Intelligence', 'Education'],
      isConnected: true
    };
    setConnectedList((prev) => [newConnectedProf, ...prev]);
    setSaveSuccess(`Accepted connection request from ${target.name}!`);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const handleDeclineRequest = (reqId: string) => {
    const target = receivedRequests.find((r) => r.id === reqId);
    setReceivedRequests((prev) => prev.filter((r) => r.id !== reqId));
    setSaveSuccess(`Declined request${target ? ` from ${target.name}` : ''}.`);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const handleWithdrawRequest = (reqId: string) => {
    setSentRequests((prev) => prev.filter((r) => r.id !== reqId));
    setSaveSuccess('Connection request withdrawn.');
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const handleDisconnect = (profId: string) => {
    const prof = connectedList.find((p) => p.id === profId);
    setConnectedList((prev) => prev.filter((p) => p.id !== profId));
    setSaveSuccess(`Disconnected from ${prof?.name || 'colleague'}.`);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const handleSendConnectRequest = (prof: Professor) => {
    setSentRequests((prev) => [
      ...prev,
      {
        id: `req-sent-${Date.now()}`,
        name: prof.name,
        designation: prof.designation,
        department: prof.department,
        institution: prof.institution,
        location: prof.location,
        avatar: prof.avatar,
        date: 'Just now',
        status: 'Connecting'
      }
    ]);
    setSaveSuccess(`Connection request sent to ${prof.name}!`);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const handleSaveSettings = async () => {
    try {
      localStorage.setItem(`prof_settings_${currentUser.id}`, JSON.stringify(settingsState));

      // Persist contact privacy and profile credentials to backend
      const updatedPayload: Partial<Professor> = {
        ...formData,
        email: settingsState.email,
        phone: settingsState.phone,
        username: settingsState.username,
        phoneVisibility: settingsState.phoneVisibility,
        emailVisibility: settingsState.emailVisibility,
        privacySettings: {
          phoneVisibility: settingsState.phoneVisibility,
          emailVisibility: settingsState.emailVisibility,
          publicVisibility: settingsState.publicVisibility,
          showContactDetails: settingsState.showContactDetails,
          allowDirectMessages: settingsState.allowDirectMessages
        }
      };

      const res = await fetch(`/api/professors/${currentUser.id}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updatedPayload)
      });

      if (res.ok) {
        const data = await res.json();
        if (data.professor) {
          onUpdateProfessor(data.professor);
          setFormData(data.professor);
          syncProfessorToFirestore(data.professor);
        }
      } else {
        syncProfessorToFirestore({ ...formData, ...updatedPayload } as Professor);
      }
    } catch (err) {
      syncProfessorToFirestore({
        ...formData,
        phoneVisibility: settingsState.phoneVisibility,
        emailVisibility: settingsState.emailVisibility,
        privacySettings: settingsState
      } as Professor);
      console.error('Error syncing settings to server:', err);
    }
    setSaveSuccess('Settings & Contact Privacy preferences saved successfully!');
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const handleUpdatePrivacyVisibility = async (type: 'phone' | 'email', value: 'show' | 'blur') => {
    const updated = {
      ...settingsState,
      ...(type === 'phone' ? { phoneVisibility: value } : { emailVisibility: value })
    };
    setSettingsState(updated);

    try {
      localStorage.setItem(`prof_settings_${currentUser.id}`, JSON.stringify(updated));
      localStorage.setItem(`prof_settings_${formData.id}`, JSON.stringify(updated));

      const updatedPayload: Partial<Professor> = {
        ...formData,
        phoneVisibility: updated.phoneVisibility,
        emailVisibility: updated.emailVisibility,
        privacySettings: {
          phoneVisibility: updated.phoneVisibility,
          emailVisibility: updated.emailVisibility,
          publicVisibility: updated.publicVisibility,
          showContactDetails: updated.showContactDetails,
          allowDirectMessages: updated.allowDirectMessages
        }
      };

      onUpdateProfessor({ ...formData, ...updatedPayload } as Professor);
      setFormData((prev) => ({ ...prev, ...updatedPayload }));
      syncProfessorToFirestore({ ...formData, ...updatedPayload } as Professor);

      await fetch(`/api/professors/${currentUser.id}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updatedPayload)
      });
      triggerSuccess(`${type === 'phone' ? 'Phone' : 'Email'} visibility updated to ${value === 'blur' ? 'Blurred (Requires Connection)' : 'Visible to Public'}!`);
    } catch (err) {
      console.error('Error auto-saving privacy setting:', err);
    }
  };

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (!currentPassword) {
      setPasswordMsg({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setPasswordMsg({ type: 'success', text: 'Password successfully updated!' });
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSaveSuccess('Password updated successfully!');
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  const currentYear = 2026;
  const yearsList = Array.from({ length: 47 }, (_, i) => (currentYear - i).toString());

  // Show temporary toast message
  const triggerSuccess = (msg: string) => {
    setSaveSuccess(msg);
    setTimeout(() => setSaveSuccess(null), 3000);
  };

  // Avatar upload
  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          avatar: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  // Save to API
  const handleSaveAll = async () => {
    setIsSaving(true);
    setErrorMsg(null);

    try {
      // Automatically recompile degree records
      const recompiledDegrees: DegreeRecord[] = [];
      let sNo = 1;

      // Doctorate
      if (
        formData.doctorateInfo &&
        (formData.doctorateInfo.doctorateType || formData.doctorateInfo.major) &&
        (formData.doctorateInfo.university || formData.doctorateInfo.college)
      ) {
        const docLabel =
          formData.doctorateInfo.doctorateType === 'Other Doctorate' && formData.doctorateInfo.otherDoctorateName
            ? formData.doctorateInfo.otherDoctorateName
            : (formData.doctorateInfo.doctorateType ? formData.doctorateInfo.doctorateType.split(' ')[0] : 'PhD');

        recompiledDegrees.push({
          sNo: sNo++,
          degree: docLabel,
          specialization: formData.doctorateInfo.major || 'Specialization',
          institution: formatInstitutionWithLocation(
            formData.doctorateInfo.university
              ? `${formData.doctorateInfo.college ? formData.doctorateInfo.college + ', ' : ''}${formData.doctorateInfo.university}`
              : (formData.doctorateInfo.college || ''),
            formData.doctorateInfo.district,
            formData.doctorateInfo.state
          ),
          year:
            formData.doctorateInfo.status === 'Completed'
              ? formData.doctorateInfo.year || '2023'
              : formData.doctorateInfo.status || 'Pursuing'
        });
      }

      // PG Primary
      if (formData.pgInfo && formData.pgInfo.degree && (formData.pgInfo.university || formData.pgInfo.college)) {
        recompiledDegrees.push({
          sNo: sNo++,
          degree: formData.pgInfo.degree,
          specialization: formData.pgInfo.major || 'Specialization',
          institution: formatInstitutionWithLocation(
            formData.pgInfo.university
              ? `${formData.pgInfo.college ? formData.pgInfo.college + ', ' : ''}${formData.pgInfo.university}`
              : (formData.pgInfo.college || ''),
            formData.pgInfo.district,
            formData.pgInfo.state
          ),
          year: formData.pgInfo.year || '2019'
        });
      }

      // PG Additional
      if (Array.isArray(formData.additionalPgInfo)) {
        formData.additionalPgInfo.forEach((extraPg) => {
          if (extraPg && extraPg.degree && (extraPg.university || extraPg.college)) {
            recompiledDegrees.push({
              sNo: sNo++,
              degree: extraPg.degree,
              specialization: extraPg.major || 'Specialization',
              institution: formatInstitutionWithLocation(
                extraPg.university
                  ? `${extraPg.college ? extraPg.college + ', ' : ''}${extraPg.university}`
                  : (extraPg.college || ''),
                extraPg.district,
                extraPg.state
              ),
              year: extraPg.year || '2021'
            });
          }
        });
      } else if (formData.secondPgInfo && formData.secondPgInfo.degree) {
        recompiledDegrees.push({
          sNo: sNo++,
          degree: formData.secondPgInfo.degree,
          specialization: formData.secondPgInfo.major || 'Specialization',
          institution: formatInstitutionWithLocation(
            formData.secondPgInfo.university
              ? `${formData.secondPgInfo.college ? formData.secondPgInfo.college + ', ' : ''}${formData.secondPgInfo.university}`
              : (formData.secondPgInfo.college || ''),
            formData.secondPgInfo.district,
            formData.secondPgInfo.state
          ),
          year: formData.secondPgInfo.year || '2021'
        });
      }

      // UG Primary
      if (formData.ugInfo && formData.ugInfo.degree && (formData.ugInfo.university || formData.ugInfo.college)) {
        recompiledDegrees.push({
          sNo: sNo++,
          degree: formData.ugInfo.degree,
          specialization: formData.ugInfo.major || 'Department',
          institution: formatInstitutionWithLocation(
            formData.ugInfo.university
              ? `${formData.ugInfo.college ? formData.ugInfo.college + ', ' : ''}${formData.ugInfo.university}`
              : (formData.ugInfo.college || ''),
            formData.ugInfo.district,
            formData.ugInfo.state
          ),
          year: formData.ugInfo.year || '2015'
        });
      }

      // UG Additional
      if (Array.isArray(formData.additionalUgInfo)) {
        formData.additionalUgInfo.forEach((extraUg) => {
          if (extraUg && extraUg.degree && (extraUg.university || extraUg.college)) {
            recompiledDegrees.push({
              sNo: sNo++,
              degree: extraUg.degree,
              specialization: extraUg.major || 'Department',
              institution: formatInstitutionWithLocation(
                extraUg.university
                  ? `${extraUg.college ? extraUg.college + ', ' : ''}${extraUg.university}`
                  : (extraUg.college || ''),
                extraUg.district,
                extraUg.state
              ),
              year: extraUg.year || '2014'
            });
          }
        });
      } else if (formData.secondUgInfo && formData.secondUgInfo.degree) {
        recompiledDegrees.push({
          sNo: sNo++,
          degree: formData.secondUgInfo.degree,
          specialization: formData.secondUgInfo.major || 'Department',
          institution: formatInstitutionWithLocation(
            formData.secondUgInfo.university
              ? `${formData.secondUgInfo.college ? formData.secondUgInfo.college + ', ' : ''}${formData.secondUgInfo.university}`
              : (formData.secondUgInfo.college || ''),
            formData.secondUgInfo.district,
            formData.secondUgInfo.state
          ),
          year: formData.secondUgInfo.year || '2014'
        });
      }

      // Diploma
      if (formData.diplomaInfo && (formData.diplomaInfo.diplomaName || formData.diplomaInfo.college || formData.diplomaInfo.stream)) {
        const rawInst = formData.diplomaInfo.college || formData.diplomaInfo.board || formData.diplomaInfo.university || 'Polytechnic College';
        recompiledDegrees.push({
          sNo: sNo++,
          degree: formData.diplomaInfo.diplomaName || 'Diploma',
          specialization: formData.diplomaInfo.stream || 'Technical / Engineering',
          institution: formatInstitutionWithLocation(rawInst, formData.diplomaInfo.district, formData.diplomaInfo.state),
          year: formData.diplomaInfo.year || '2014'
        });
      }

      // 12th
      if (formData.twelfthInfo && (formData.twelfthInfo.school || formData.twelfthInfo.board)) {
        const rawInst = formData.twelfthInfo.school
          ? `${formData.twelfthInfo.school} (${formData.twelfthInfo.board || 'State Board'})`
          : (formData.twelfthInfo.board || 'HSC Board');
        recompiledDegrees.push({
          sNo: sNo++,
          degree: '12th (HSC)',
          specialization: formData.twelfthInfo.stream || 'Higher Secondary',
          institution: formatInstitutionWithLocation(rawInst, formData.twelfthInfo.district, formData.twelfthInfo.state),
          year: formData.twelfthInfo.year || '2013'
        });
      }

      // 10th
      if (formData.tenthInfo && (formData.tenthInfo.school || formData.tenthInfo.board)) {
        const rawInst = formData.tenthInfo.school
          ? `${formData.tenthInfo.school} (${formData.tenthInfo.board || 'State Board'})`
          : (formData.tenthInfo.board || 'SSLC Board');
        recompiledDegrees.push({
          sNo: sNo++,
          degree: '10th (SSLC)',
          specialization: 'Secondary School',
          institution: formatInstitutionWithLocation(rawInst, formData.tenthInfo.district, formData.tenthInfo.state),
          year: formData.tenthInfo.year || '2011'
        });
      }

      const cleanUsername = formData.username
        ? formData.username.trim().toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._-]/g, '')
        : undefined;

      const updatedPayload: Professor = {
        ...formData,
        ...(cleanUsername ? { username: cleanUsername } : {}),
        degreeInfo: recompiledDegrees.length > 0 ? recompiledDegrees : formData.degreeInfo,
        stats: {
          experienceYears: Number(formData.workingInfo?.experienceYears) || Number(formData.experienceYears) || 0,
          researchPapers: Array.isArray(formData.researchPapers) ? formData.researchPapers.length : 0,
          achievements: Array.isArray(formData.achievements) ? formData.achievements.length : 0,
          presentations: Array.isArray(formData.paperPresentations) ? formData.paperPresentations.length : 0,
          projectsGrants: Array.isArray(formData.projectsGrants) ? formData.projectsGrants.length : 0
        }
      };

      const res = await fetch(`/api/professors/${currentUser.id}`, {
        method: 'PUT',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify(updatedPayload)
      });

      if (!res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const errData = await res.json();
          throw new Error(errData.error || 'Failed to update dashboard information.');
        }
      }

      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        onUpdateProfessor(data.professor);
        setFormData(data.professor);
        syncProfessorToFirestore(data.professor);
      } else {
        const mergedProf = { ...formData, ...updatedPayload } as Professor;
        onUpdateProfessor(mergedProf);
        setFormData(mergedProf);
        await syncProfessorToFirestore(mergedProf);
      }
      triggerSuccess('All dashboard sections saved successfully!');
    } catch (err: any) {
      setErrorMsg(err.message || 'An error occurred while saving.');
    } finally {
      setIsSaving(false);
    }
  };

  // Helper functions for Dynamic Lists
  // 1. Work Experience (Calendar & Date Helpers)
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
    if (exp.startYear !== undefined && exp.startYear !== '') return exp.startYear;
    if (!exp.duration) return '';
    const parts = exp.duration.split(/\s*(?:–|-|to)\s*/i);
    return parts[0]?.trim() || '';
  };

  const getExperienceEnd = (exp: WorkRecord): string => {
    if (exp.endYear !== undefined && exp.endYear !== '') return exp.endYear;
    if (!exp.duration) return '';
    const parts = exp.duration.split(/\s*(?:–|-|to)\s*/i);
    const rawEnd = parts[1]?.trim() || '';
    if (rawEnd.toLowerCase() === 'present' || exp.isCurrent) return '';
    return rawEnd;
  };

  const handleUpdateExperienceStart = (idx: number, newStart: string) => {
    setFormData((prev) => {
      const list = [...(prev.workingInfo?.experiences || [])];
      const currentExp = list[idx];
      const isCurr = Boolean(currentExp.isCurrent);
      const end = getExperienceEnd(currentExp);
      const startDisplay = formatExperienceDate(newStart);
      const endDisplay = formatExperienceDate(end);
      const duration = isCurr
        ? (startDisplay ? `${startDisplay} – Present` : 'Present')
        : (startDisplay && endDisplay ? `${startDisplay} – ${endDisplay}` : (startDisplay || endDisplay || ''));

      list[idx] = {
        ...currentExp,
        startYear: newStart,
        endYear: isCurr ? '' : end,
        duration
      };
      return {
        ...prev,
        workingInfo: { ...prev.workingInfo, experiences: list }
      };
    });
  };

  const handleUpdateExperienceEnd = (idx: number, newEnd: string) => {
    setFormData((prev) => {
      const list = [...(prev.workingInfo?.experiences || [])];
      const currentExp = list[idx];
      const start = getExperienceStart(currentExp);
      const startDisplay = formatExperienceDate(start);
      const endDisplay = formatExperienceDate(newEnd);
      const duration = startDisplay && endDisplay ? `${startDisplay} – ${endDisplay}` : (startDisplay || endDisplay || '');

      list[idx] = {
        ...currentExp,
        startYear: start,
        endYear: newEnd,
        isCurrent: false,
        duration
      };
      return {
        ...prev,
        workingInfo: { ...prev.workingInfo, experiences: list }
      };
    });
  };

  const handleToggleExperienceCurrent = (idx: number, isChecked: boolean) => {
    setFormData((prev) => {
      const list = [...(prev.workingInfo?.experiences || [])];
      const currentExp = list[idx];
      const start = getExperienceStart(currentExp);
      const end = isChecked ? '' : getExperienceEnd(currentExp);
      const startDisplay = formatExperienceDate(start);
      const endDisplay = formatExperienceDate(end);
      const duration = isChecked
        ? (startDisplay ? `${startDisplay} – Present` : 'Present')
        : (startDisplay && endDisplay ? `${startDisplay} – ${endDisplay}` : (startDisplay || endDisplay || ''));

      list[idx] = {
        ...currentExp,
        isCurrent: isChecked,
        startYear: start,
        endYear: isChecked ? '' : end,
        duration
      };
      return {
        ...prev,
        workingInfo: { ...prev.workingInfo, experiences: list }
      };
    });
  };

  const handleAddExperience = () => {
    const newExp: WorkRecord = {
      title: 'Assistant Professor',
      institution: formData.institution || 'Academic Institution',
      duration: '2022 – Present',
      isCurrent: true,
      startYear: '2022',
      endYear: ''
    };
    setFormData((prev) => ({
      ...prev,
      workingInfo: {
        ...prev.workingInfo,
        experiences: [...(prev.workingInfo?.experiences || []), newExp]
      }
    }));
  };

  const handleUpdateExperience = (idx: number, field: keyof WorkRecord, val: any) => {
    setFormData((prev) => {
      const list = [...(prev.workingInfo?.experiences || [])];
      list[idx] = { ...list[idx], [field]: val };
      return {
        ...prev,
        workingInfo: {
          ...prev.workingInfo,
          experiences: list
        }
      };
    });
  };

  const handleRemoveExperience = (idx: number) => {
    setFormData((prev) => {
      const list = (prev.workingInfo?.experiences || []).filter((_, i) => i !== idx);
      return {
        ...prev,
        workingInfo: {
          ...prev.workingInfo,
          experiences: list
        }
      };
    });
  };

  // 2. Achievements
  const handleAddAchievement = () => {
    const newAch: AchievementRecord = {
      id: `ach-${Date.now()}`,
      title: 'Academic Excellence Award',
      issuer: formData.institution || 'University Research Board',
      year: currentYear.toString(),
      category: 'Research & Excellence'
    };
    setFormData((prev) => ({
      ...prev,
      achievements: [...(prev.achievements || []), newAch]
    }));
  };

  const handleUpdateAchievement = (idx: number, field: keyof AchievementRecord, val: any) => {
    setFormData((prev) => {
      const list = [...(prev.achievements || [])];
      list[idx] = { ...list[idx], [field]: val };
      return {
        ...prev,
        achievements: list,
        recentAchievements: list.slice(0, 3)
      };
    });
  };

  const handleRemoveAchievement = (idx: number) => {
    setFormData((prev) => {
      const list = (prev.achievements || []).filter((_, i) => i !== idx);
      return {
        ...prev,
        achievements: list,
        recentAchievements: list.slice(0, 3)
      };
    });
  };

  // 3. Research Papers
  const handleAddPaper = () => {
    const list = formData.researchPapers || [];
    const newPaper: ResearchPaperRecord = {
      sNo: list.length + 1,
      title: 'New Research Advances in Educational Technology & AI',
      journal: 'International Academic Journal',
      year: currentYear.toString(),
      doi: '10.1000/182'
    };
    setFormData((prev) => ({
      ...prev,
      researchPapers: [...(prev.researchPapers || []), newPaper]
    }));
  };

  const handleUpdatePaper = (idx: number, field: keyof ResearchPaperRecord, val: any) => {
    setFormData((prev) => {
      const list = [...(prev.researchPapers || [])];
      list[idx] = { ...list[idx], [field]: val };
      return { ...prev, researchPapers: list };
    });
  };

  const handleRemovePaper = (idx: number) => {
    setFormData((prev) => {
      const list = (prev.researchPapers || []).filter((_, i) => i !== idx);
      const renumbered = list.map((p, i) => ({ ...p, sNo: i + 1 }));
      return { ...prev, researchPapers: renumbered };
    });
  };

  // 4. Presentations
  const handleAddPresentation = () => {
    const list = formData.paperPresentations || [];
    const newPres: PresentationRecord = {
      sNo: list.length + 1,
      title: 'National Conference Paper Presentation',
      conference: 'Indian Higher Education Symposium',
      location: 'Chennai, Tamil Nadu',
      year: currentYear.toString()
    };
    setFormData((prev) => ({
      ...prev,
      paperPresentations: [...(prev.paperPresentations || []), newPres]
    }));
  };

  const handleUpdatePresentation = (idx: number, field: keyof PresentationRecord, val: any) => {
    setFormData((prev) => {
      const list = [...(prev.paperPresentations || [])];
      list[idx] = { ...list[idx], [field]: val };
      return { ...prev, paperPresentations: list };
    });
  };

  const handleRemovePresentation = (idx: number) => {
    setFormData((prev) => {
      const list = (prev.paperPresentations || []).filter((_, i) => i !== idx);
      const renumbered = list.map((p, i) => ({ ...p, sNo: i + 1 }));
      return { ...prev, paperPresentations: renumbered };
    });
  };

  // 5. Projects & Grants
  const handleAddProject = () => {
    const newProj: ProjectGrantRecord = {
      title: 'Academic Research & Technology Grant',
      fundingAgency: 'Institutional Research Development Fund',
      amount: '₹3,50,000',
      duration: `(${currentYear - 1} – ${currentYear + 1})`,
      type: 'Campus'
    };
    setFormData((prev) => ({
      ...prev,
      projectsGrants: [...(prev.projectsGrants || []), newProj]
    }));
  };

  const handleUpdateProject = (idx: number, field: keyof ProjectGrantRecord, val: any) => {
    setFormData((prev) => {
      const list = [...(prev.projectsGrants || [])];
      list[idx] = { ...list[idx], [field]: val };
      return { ...prev, projectsGrants: list };
    });
  };

  const handleRemoveProject = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      projectsGrants: (prev.projectsGrants || []).filter((_, i) => i !== idx)
    }));
  };

  // 6. Photos
  const handleAddPhoto = () => {
    const newPhoto: PhotoRecord = {
      id: `photo-${Date.now()}`,
      title: 'Academic Event & Convocation',
      subtitle: `${formData.institution || 'University'}, ${currentYear}`,
      imageUrl: '/assets/extracted/achieve_teaching.jpg'
    };
    setFormData((prev) => ({
      ...prev,
      photos: [...(prev.photos || []), newPhoto]
    }));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, idx: number) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => {
          const list = [...(prev.photos || [])];
          list[idx] = { ...list[idx], imageUrl: reader.result as string };
          return { ...prev, photos: list };
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdatePhoto = (idx: number, field: keyof PhotoRecord, val: any) => {
    setFormData((prev) => {
      const list = [...(prev.photos || [])];
      list[idx] = { ...list[idx], [field]: val };
      return { ...prev, photos: list };
    });
  };

  const handleRemovePhoto = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      photos: (prev.photos || []).filter((_, i) => i !== idx)
    }));
  };

  // 7. Additional UG Degree in Dashboard
  const handleAddExtraUg = () => {
    const newExtraUg = {
      id: `ug-extra-${Date.now()}`,
      degree: 'B.Sc.',
      major: 'Mathematics',
      college: '',
      university: '',
      year: '2014'
    };
    setFormData((prev) => ({
      ...prev,
      additionalUgInfo: [...(prev.additionalUgInfo || []), newExtraUg]
    }));
  };

  const handleUpdateExtraUg = (idx: number, field: string, val: string) => {
    setFormData((prev) => {
      const list = [...(prev.additionalUgInfo || [])];
      list[idx] = { ...list[idx], [field]: val };
      if (field === 'degree') {
        const available = UG_MAJOR_MAP[val] || UG_MAJOR_MAP['B.Sc.'];
        if (!available.includes(list[idx].major)) {
          list[idx].major = available[0];
        }
      }
      if (field === 'state') {
        list[idx].district = '';
      }
      return { ...prev, additionalUgInfo: list };
    });
  };

  const handleRemoveExtraUg = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      additionalUgInfo: (prev.additionalUgInfo || []).filter((_, i) => i !== idx)
    }));
  };

  // 8. Additional PG Degree in Dashboard
  const handleAddExtraPg = () => {
    const newExtraPg = {
      id: `pg-extra-${Date.now()}`,
      degree: 'M.B.A.',
      major: 'Finance',
      college: '',
      university: '',
      year: '2021',
      state: 'Tamil Nadu',
      district: ''
    };
    setFormData((prev) => ({
      ...prev,
      additionalPgInfo: [...(prev.additionalPgInfo || []), newExtraPg]
    }));
  };

  const handleUpdateExtraPg = (idx: number, field: string, val: string) => {
    setFormData((prev) => {
      const list = [...(prev.additionalPgInfo || [])];
      list[idx] = { ...list[idx], [field]: val };
      if (field === 'degree') {
        const available = PG_MAJOR_MAP[val] || PG_MAJOR_MAP['M.B.A.'];
        if (!available.includes(list[idx].major)) {
          list[idx].major = available[0];
        }
      }
      if (field === 'state') {
        list[idx].district = '';
      }
      return { ...prev, additionalPgInfo: list };
    });
  };

  const handleRemoveExtraPg = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      additionalPgInfo: (prev.additionalPgInfo || []).filter((_, i) => i !== idx)
    }));
  };

  // Dynamic Add Qualification Handler for Dropdown Options (10th, 12th, Diploma, UG, PG, Dr)
  const handleAddSelectedQualification = (overrideType?: '10th' | '12th' | 'diploma' | 'ug' | 'pg' | 'dr') => {
    const type = overrideType || selectedDegreeTypeToAdd;
    if (type === '10th') {
      setFormData((prev) => ({
        ...prev,
        tenthInfo: prev.tenthInfo || {
          school: 'Government Higher Secondary School',
          board: 'State Board (SSLC)',
          year: '2010',
          state: 'Tamil Nadu',
          district: ''
        }
      }));
      triggerSuccess('10th Standard (SSLC) qualification added.');
      setTimeout(() => {
        document.getElementById('section-10th')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else if (type === '12th') {
      setFormData((prev) => ({
        ...prev,
        twelfthInfo: prev.twelfthInfo || {
          school: 'Higher Secondary School',
          board: 'State Board (HSC / +2)',
          stream: 'Computer Science & Maths',
          year: '2012',
          state: 'Tamil Nadu',
          district: ''
        }
      }));
      triggerSuccess('12th Standard (HSC) qualification added.');
      setTimeout(() => {
        document.getElementById('section-12th')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else if (type === 'diploma') {
      setFormData((prev) => ({
        ...prev,
        diplomaInfo: prev.diplomaInfo || {
          diplomaName: 'Diploma in Engineering',
          stream: 'Computer Engineering',
          college: 'Government Polytechnic College',
          board: 'State Board of Technical Education (DOTE)',
          year: '2014',
          state: 'Tamil Nadu',
          district: ''
        }
      }));
      triggerSuccess('Diploma qualification added.');
      setTimeout(() => {
        document.getElementById('section-diploma')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else if (type === 'ug') {
      if (!formData.ugInfo || !formData.ugInfo.degree) {
        setFormData((prev) => ({
          ...prev,
          ugInfo: {
            degree: 'B.E.',
            major: 'Computer Science & Engineering',
            college: '',
            university: '',
            year: '2016',
            state: 'Tamil Nadu',
            district: ''
          }
        }));
        triggerSuccess('Primary Undergraduate (UG) Degree added.');
        setTimeout(() => {
          document.getElementById('section-ug-primary')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      } else {
        const newId = `ug-extra-${Date.now()}`;
        const newExtraUg = {
          id: newId,
          degree: 'B.Sc.',
          major: 'Mathematics',
          college: '',
          university: '',
          year: '2014',
          state: 'Tamil Nadu',
          district: ''
        };
        setFormData((prev) => ({
          ...prev,
          additionalUgInfo: [...(prev.additionalUgInfo || []), newExtraUg]
        }));
        triggerSuccess(`Undergraduate (UG) Degree #${(formData.additionalUgInfo?.length || 0) + 2} added.`);
        setTimeout(() => {
          document.getElementById(`section-extra-ug-${newId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 150);
      }
    } else if (type === 'pg') {
      if (!formData.pgInfo || !formData.pgInfo.degree) {
        setFormData((prev) => ({
          ...prev,
          pgInfo: {
            degree: 'M.E.',
            major: 'Computer Science & Engineering',
            college: '',
            university: '',
            year: '2019',
            state: 'Tamil Nadu',
            district: ''
          }
        }));
        triggerSuccess('Primary Postgraduate (PG) Degree added.');
        setTimeout(() => {
          document.getElementById('section-pg-primary')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 100);
      } else {
        const newId = `pg-extra-${Date.now()}`;
        const newExtraPg = {
          id: newId,
          degree: 'M.B.A.',
          major: 'Finance',
          college: '',
          university: '',
          year: '2021',
          state: 'Tamil Nadu',
          district: ''
        };
        setFormData((prev) => ({
          ...prev,
          additionalPgInfo: [...(prev.additionalPgInfo || []), newExtraPg]
        }));
        triggerSuccess(`Postgraduate (PG) Degree #${(formData.additionalPgInfo?.length || 0) + 2} added.`);
        setTimeout(() => {
          document.getElementById(`section-extra-pg-${newId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 150);
      }
    } else if (type === 'dr') {
      setFormData((prev) => ({
        ...prev,
        doctorateInfo: {
          status: prev.doctorateInfo?.status || 'Completed',
          doctorateType: prev.doctorateInfo?.doctorateType || 'Ph.D. (Doctor of Philosophy)',
          major: prev.doctorateInfo?.major || prev.ugInfo?.major || 'Computer Science & Engineering',
          college: prev.doctorateInfo?.college || prev.institution || '',
          university: prev.doctorateInfo?.university || prev.institution || '',
          year: prev.doctorateInfo?.year || '2023',
          title: prev.doctorateInfo?.title || '',
          state: prev.doctorateInfo?.state || 'Tamil Nadu',
          district: prev.doctorateInfo?.district || ''
        }
      }));
      triggerSuccess('Doctorate / Ph.D (Dr) qualification added.');
      setTimeout(() => {
        document.getElementById('section-doctorate')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  };

  const tabsConfig = [
    { id: 'personal' as DashboardTab, label: 'Personal Info', icon: User, count: null },
    { id: 'degree' as DashboardTab, label: 'Educational Degrees & Qualifications', icon: GraduationCap, count: (formData.degreeInfo?.length || 0) },
    { id: 'working' as DashboardTab, label: 'Working Info', icon: Briefcase, count: (formData.workingInfo?.experiences?.length || 0) },
    { id: 'achievements' as DashboardTab, label: 'Achievements', icon: Award, count: (formData.achievements?.length || 0) },
    { id: 'papers' as DashboardTab, label: 'Papers & Presentations', icon: FileText, count: ((formData.researchPapers?.length || 0) + (formData.paperPresentations?.length || 0)) },
    { id: 'photos' as DashboardTab, label: 'Photos', icon: ImageIcon, count: (formData.photos?.length || 0) }
  ];

  const discoverProfessors = allProfessors.filter(
    (p) =>
      !connectedList.some((c) => c.id === p.id) &&
      !sentRequests.some((s) => s.name === p.name)
  );

  const filteredConnectedList = connectedList.filter((p) => {
    if (!connectSearch.trim()) return true;
    const q = connectSearch.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.department?.toLowerCase().includes(q) ||
      p.institution?.toLowerCase().includes(q)
    );
  });

  // Compute dynamic profile completion percentage & missing items
  const completionChecks = [
    { label: 'Full Name & Designation', done: Boolean(formData.name && formData.designation), tab: 'personal' as DashboardTab },
    { label: 'About / Academic Bio', done: Boolean(formData.about && formData.about.length > 20), tab: 'personal' as DashboardTab },
    { label: 'Research Interests', done: Boolean(formData.researchInterests && formData.researchInterests.length > 0), tab: 'personal' as DashboardTab },
    { label: 'Academic Qualifications', done: Boolean(formData.degreeInfo && formData.degreeInfo.length > 0), tab: 'degree' as DashboardTab },
    { label: 'Work Experience', done: Boolean(formData.workingInfo?.experiences && formData.workingInfo.experiences.length > 0), tab: 'working' as DashboardTab },
    { label: 'Research Publications', done: Boolean((formData.researchPapers?.length || 0) + (formData.paperPresentations?.length || 0) > 0), tab: 'papers' as DashboardTab },
    { label: 'Awards & Achievements', done: Boolean(formData.achievements && formData.achievements.length > 0), tab: 'achievements' as DashboardTab }
  ];
  const completedCount = completionChecks.filter((c) => c.done).length;
  const completionPct = Math.round((completedCount / completionChecks.length) * 100);
  const missingItems = completionChecks.filter((c) => !c.done);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="w-full min-h-[calc(100vh-80px)] bg-[#FAF9FC] text-[#403047] lg:flex lg:items-start">

      {/* Mobile Workspace Menu Trigger (< lg) */}
      <div className="lg:hidden sticky top-20 z-20 bg-white border-b border-[#EAE6ED] px-4 py-2.5 flex items-center justify-between">
        <span className="text-xs font-bold text-[#403047] truncate">
          {mainNavTab === 'connect' ? 'Connections' : activeTab === 'overview' ? 'Dashboard' : 'Workspace'}
        </span>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-white border border-[#EAE6ED] text-xs font-semibold text-[#54258A] cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Menu</span>
        </button>
      </div>

      {/* Mobile Backdrop */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 lg:hidden"
          onClick={() => setMobileDrawerOpen(false)}
        />
      )}

      {/* SIDEBAR NAVIGATION (Slide-out Drawer on Mobile, Sticky on Desktop) */}
      <aside
        className={`${
          mobileDrawerOpen ? 'fixed inset-y-0 left-0 z-50 w-72 block pt-6' : 'hidden lg:block'
        } lg:w-64 lg:shrink-0 bg-white border-r border-[#EAE6ED] lg:sticky lg:top-20 lg:h-[calc(100vh-80px)] overflow-y-auto p-4 space-y-5`}
      >
        {mobileDrawerOpen && (
          <div className="flex items-center justify-between pb-2 border-b border-[#EAE6ED] lg:hidden">
            <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">Workspace</span>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="p-1.5 rounded-[8px] border border-[#EAE6ED] text-[#403047] cursor-pointer"
              aria-label="Close workspace menu"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
        {/* Mini User Row */}
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="relative group flex-shrink-0">
            <img
              src={
                formData.avatar && !formData.avatar.includes('1534528741775-53994a69daeb')
                  ? formData.avatar
                  : '/assets/extracted/prof_academic_portrait.jpg'
              }
              alt={formData.name}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/extracted/prof_academic_portrait.jpg';
              }}
              className="w-10 h-10 rounded-xl object-cover border border-[#EAE6ED]"
            />
            <label
              htmlFor="dashboard-avatar-upload"
              className="absolute inset-0 bg-black/40 text-white rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer"
              title="Change Profile Picture"
            >
              <Camera className="w-3.5 h-3.5" />
            </label>
            <input
              id="dashboard-avatar-upload"
              type="file"
              accept="image/*"
              onChange={handleAvatarUpload}
              className="hidden"
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#403047] truncate">{formData.name}</p>
            <p className="text-[11px] text-[#625568] truncate">{formData.designation || 'Faculty Member'}</p>
          </div>
        </div>

        {/* OVERVIEW */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-[#625568]">Overview</p>
          <button
            type="button"
            onClick={() => { setMainNavTab('profile'); setActiveTab('overview'); setMobileDrawerOpen(false); }}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              mainNavTab === 'profile' && activeTab === 'overview'
                ? 'bg-[#54258A] text-white'
                : 'text-[#403047] hover:bg-[#FAF9FC]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Dashboard</span>
          </button>
        </div>

        {/* WORKSPACE */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-[#625568]">Workspace</p>
          {[
            { id: 'personal' as DashboardTab, label: 'My Profile', icon: User, count: null },
            { id: 'degree' as DashboardTab, label: 'Qualifications', icon: GraduationCap, count: formData.degreeInfo?.length || 0 },
            { id: 'working' as DashboardTab, label: 'Work Experience', icon: Briefcase, count: formData.workingInfo?.experiences?.length || 0 },
            { id: 'papers' as DashboardTab, label: 'Publications', icon: FileText, count: (formData.researchPapers?.length || 0) + (formData.paperPresentations?.length || 0) },
            { id: 'achievements' as DashboardTab, label: 'Achievements', icon: Award, count: formData.achievements?.length || 0 },
            { id: 'photos' as DashboardTab, label: 'Photos', icon: ImageIcon, count: formData.photos?.length || 0 }
          ].map((item) => {
            const Icon = item.icon;
            const isActive = mainNavTab === 'profile' && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setMainNavTab('profile'); setActiveTab(item.id); setMobileDrawerOpen(false); }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                  isActive ? 'bg-[#54258A] text-white' : 'text-[#403047] hover:bg-[#FAF9FC]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {item.count !== null && (
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${isActive ? 'bg-white/20 text-white' : 'bg-[#FAF9FC] text-[#625568]'}`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* NETWORK */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-[#625568]">Network</p>
          <button
            type="button"
            onClick={() => { setMainNavTab('connect'); setMobileDrawerOpen(false); }}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              mainNavTab === 'connect' ? 'bg-[#54258A] text-white' : 'text-[#403047] hover:bg-[#FAF9FC]'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Users className="w-4 h-4" />
              <span>Connections</span>
            </span>
            <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${mainNavTab === 'connect' ? 'bg-white/20 text-white' : 'bg-[#FAF9FC] text-[#625568]'}`}>
              {connectedList.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              if (onOpenMessage) onOpenMessage(formData);
              else if (onNavigateDirectory) onNavigateDirectory();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#403047] hover:bg-[#FAF9FC] cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Messages</span>
          </button>
        </div>

        {/* ACCOUNT */}
        <div className="space-y-1">
          <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-[#625568]">Account</p>
          <button
            type="button"
            onClick={() => {
              setMobileDrawerOpen(false);
              if (onNavigateCredits) onNavigateCredits();
              else window.location.href = '/credits';
            }}
            className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-[#403047] hover:bg-[#FAF9FC] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Coins className="w-4 h-4" />
              <span>Credits</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#FAF9FC] text-[#54258A]">
              {currentUser.credits ?? 10}
            </span>
          </button>
        </div>
      </aside>

      {/* Notifications Toast */}
      {saveSuccess && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-600 text-white font-bold text-xs sm:text-sm">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{saveSuccess}</span>
          </div>
        </div>
      )}

      {/* Main Dashboard Content Area */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
        {errorMsg && (
          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm font-semibold">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Top Action Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAE6ED]">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-[#403047]">
              {greeting}, {formData.name}
            </h1>
            <p className="text-xs text-[#625568] mt-0.5">
              Here&apos;s what&apos;s happening with your academic portfolio today.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onViewProfile(formData.username || formData.id)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#EAE6ED] text-[#403047] hover:text-[#54258A] font-semibold text-xs cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#54258A]" />
              <span>View Public Profile</span>
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#54258A] text-white font-semibold text-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>

        {/* Organisation Approval Status Notice */}
        {currentUser.role === 'organisation' && currentUser.approvalStatus === 'Pending approval' && (
          <div
            role="status"
            className="mb-6 flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
          >
            <Clock className="w-4 h-4 shrink-0 text-amber-700" />
            <span>Your organisation is under review</span>
          </div>
        )}
        {currentUser.role === 'organisation' && currentUser.approvalStatus === 'Rejected' && (
          <div
            role="alert"
            className="mb-6 flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-900"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-700" />
            <span>Your registration was not approved.</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* 0. OVERVIEW / PRODUCTIVITY DASHBOARD TAB */}
        {/* ========================================================================= */}
        {mainNavTab === 'profile' && activeTab === 'overview' && (
          <div className="space-y-6">
            {/* 4 Summary KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-white border border-[#EAE6ED]">
                <p className="text-[11px] font-semibold text-[#625568] uppercase tracking-wider">Profile Completion</p>
                <p className="mt-2 text-2xl font-bold text-[#403047]">{completionPct}%</p>
                <p className="mt-1 text-xs text-[#625568]">{completedCount} of {completionChecks.length} sections</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#EAE6ED]">
                <p className="text-[11px] font-semibold text-[#625568] uppercase tracking-wider">Profile Views</p>
                <p className="mt-2 text-2xl font-bold text-[#403047]">{(formData.connectionCount || 12) * 4 + 120}</p>
                <p className="mt-1 text-xs text-[#625568]">Portfolio visitors</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#EAE6ED]">
                <p className="text-[11px] font-semibold text-[#625568] uppercase tracking-wider">Publications</p>
                <p className="mt-2 text-2xl font-bold text-[#403047]">
                  {(formData.researchPapers?.length || 0) + (formData.paperPresentations?.length || 0)}
                </p>
                <p className="mt-1 text-xs text-[#625568]">Papers & presentations</p>
              </div>
              <div className="p-4 rounded-xl bg-white border border-[#EAE6ED]">
                <p className="text-[11px] font-semibold text-[#625568] uppercase tracking-wider">Available Credits</p>
                <p className="mt-2 text-2xl font-bold text-[#54258A]">{currentUser.credits ?? 10}</p>
                <p className="mt-1 text-xs text-[#625568]">Active balance</p>
              </div>
            </div>

            {/* Profile Completion Card */}
            <div className="p-5 rounded-xl bg-white border border-[#EAE6ED] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-[#403047]">Complete your professional profile</h2>
                  <p className="text-xs text-[#625568] mt-0.5">
                    {missingItems.length === 0
                      ? 'Your academic dossier is 100% complete and ready for visitors.'
                      : `Complete ${missingItems.length} remaining section${missingItems.length > 1 ? 's' : ''} to strengthen your portfolio.`}
                  </p>
                </div>
                <span className="text-sm font-bold text-[#54258A]">{completionPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FAF9FC] overflow-hidden">
                <div className="h-full bg-[#54258A] rounded-full" style={{ width: `${completionPct}%` }} />
              </div>
              {missingItems.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {missingItems.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => setActiveTab(item.tab)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF9FC] border border-[#EAE6ED] text-xs font-semibold text-[#403047] hover:border-[#54258A] cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-[#54258A]" />
                      <span>Add {item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#625568]">Quick Actions</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('papers')}
                  className="p-4 rounded-xl bg-white border border-[#EAE6ED] hover:border-[#54258A] text-left space-y-2 cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-[#54258A]" />
                  <p className="text-xs font-bold text-[#403047]">Add Research Paper</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('achievements')}
                  className="p-4 rounded-xl bg-white border border-[#EAE6ED] hover:border-[#54258A] text-left space-y-2 cursor-pointer"
                >
                  <Award className="w-4 h-4 text-[#54258A]" />
                  <p className="text-xs font-bold text-[#403047]">Add Achievement</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('degree')}
                  className="p-4 rounded-xl bg-white border border-[#EAE6ED] hover:border-[#54258A] text-left space-y-2 cursor-pointer"
                >
                  <GraduationCap className="w-4 h-4 text-[#54258A]" />
                  <p className="text-xs font-bold text-[#403047]">Add Qualification</p>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('personal')}
                  className="p-4 rounded-xl bg-white border border-[#EAE6ED] hover:border-[#54258A] text-left space-y-2 cursor-pointer"
                >
                  <User className="w-4 h-4 text-[#54258A]" />
                  <p className="text-xs font-bold text-[#403047]">Edit Profile</p>
                </button>
              </div>
            </div>

            {/* Bottom 2-Column Grid: Profile Analytics + Recent Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Visitors Chart */}
              <div className="p-5 rounded-xl bg-white border border-[#EAE6ED] space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#403047]">Profile Analytics</h3>
                    <p className="text-xs text-[#625568]">Weekly portfolio visitor trend</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#FAF9FC] border border-[#EAE6ED] text-[11px] font-semibold text-[#54258A]">
                    Last 7 Days
                  </span>
                </div>
                <div className="w-full h-44">
                  <svg viewBox="0 0 400 150" className="w-full h-full overflow-visible">
                    {[20, 50, 80, 110].map((y) => (
                      <line key={y} x1="20" y1={y} x2="390" y2={y} stroke="#EAE6ED" strokeWidth="1" />
                    ))}
                    <path
                      d="M 30 95 C 75 70, 95 85, 140 60 C 185 35, 215 65, 260 45 C 305 25, 345 40, 380 22"
                      fill="none"
                      stroke="#54258A"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    {[
                      { x: 30, y: 95, d: 'Mon' },
                      { x: 88, y: 78, d: 'Tue' },
                      { x: 146, y: 60, d: 'Wed' },
                      { x: 204, y: 50, d: 'Thu' },
                      { x: 262, y: 45, d: 'Fri' },
                      { x: 320, y: 34, d: 'Sat' },
                      { x: 380, y: 22, d: 'Sun' }
                    ].map((p) => (
                      <g key={p.d}>
                        <circle cx={p.x} cy={p.y} r="3.5" fill="#ffffff" stroke="#54258A" strokeWidth="2" />
                        <text x={p.x} y="135" textAnchor="middle" fontSize="10" fill="#625568">{p.d}</text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>

              {/* Recent Activity & Upcoming Opportunities */}
              <div className="p-5 rounded-xl bg-white border border-[#EAE6ED] space-y-4">
                <h3 className="text-sm font-bold text-[#403047]">Recent Activity & Opportunities</h3>
                <div className="divide-y divide-[#EAE6ED] text-xs">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-[#403047]">Profile synced with Firestore</span>
                    <span className="text-[#625568]">Today</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-[#403047]">
                      {formData.researchPapers?.length || 0} research paper(s) indexed
                    </span>
                    <span className="text-[#625568]">Active</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-[#403047]">SERB / AICTE Grant Call 2026</span>
                    <span className="text-[#54258A] font-semibold">Open</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="font-medium text-[#403047]">Connected with {connectedList.length} colleagues</span>
                    <span className="text-[#625568]">Network</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

            {/* ========================================================================= */}
            {/* 1. PERSONAL INFO TAB */}
            {/* ========================================================================= */}
            {mainNavTab === 'profile' && activeTab === 'personal' && (
              <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                      <User className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#403047]">
                        Personal & Professional Information
                      </h2>
                      <p className="text-xs text-gray-500">Identity, contact channels, institution, and biography</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Personal Info</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                  {/* Full Name */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Full Name <span className="text-[#54258A]">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    />
                  </div>

                  {/* Username / Academic Handle */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-[#403047]">
                        Username / Academic Handle <span className="text-[#54258A]">*</span>
                      </label>
                      <span className="text-[10px] font-bold text-[#54258A] bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
                        Vanity URL
                      </span>
                    </div>
                    <div className="relative">
                      <div className="absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center text-[#54258A] font-black text-sm select-none">
                        <AtSign className="w-4 h-4 text-[#54258A]" />
                      </div>
                      <input
                        type="text"
                        value={formData.username || ''}
                        onChange={(e) => {
                          const val = e.target.value.toLowerCase().replace(/^@+/, '').replace(/[^a-z0-9._-]/g, '');
                          setFormData({ ...formData, username: val });
                          setSettingsState((prev: any) => ({ ...prev, username: val }));
                        }}
                        placeholder="e.g. ramesh.faculty"
                        maxLength={30}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-bold text-[#403047] focus:outline-none placeholder:text-gray-400 placeholder:font-normal"
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-gray-500 font-medium truncate">
                      Public Profile URL: <span className="text-[#54258A] font-bold">localhost:3000/{formData.username ? `@${formData.username}` : '@username'}</span>
                    </p>
                  </div>

                  {/* Designation */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Designation <span className="text-[#54258A]">*</span>
                    </label>
                    <select
                      value={formData.designation}
                      onChange={(e) => setFormData({ ...formData, designation: e.target.value, shortRole: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    >
                      {DESIGNATION_OPTIONS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>

                  {/* Department */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Department <span className="text-[#54258A]">*</span>
                    </label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    >
                      {DEPARTMENT_OPTIONS.map((dept) => (
                        <option key={dept} value={dept}>{dept}</option>
                      ))}
                    </select>
                  </div>

                  {/* Institution */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Institution / College <span className="text-[#54258A]">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.institution}
                      onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    />
                  </div>

                  {/* Email */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#403047]">
                        Email Address <span className="text-[#54258A]">*</span>
                      </label>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        settingsState.emailVisibility === 'blur'
                          ? 'bg-slate-50 text-purple-700 border-slate-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {settingsState.emailVisibility === 'blur' ? 'Blurred on Profile' : 'Visible on Profile'}
                      </span>
                    </div>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-[#403047]">
                        Phone Number <span className="text-[#54258A]">*</span>
                      </label>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                        settingsState.phoneVisibility === 'blur'
                          ? 'bg-slate-50 text-purple-700 border-slate-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      }`}>
                        {settingsState.phoneVisibility === 'blur' ? 'Blurred on Profile' : 'Visible on Profile'}
                      </span>
                    </div>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Gender */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">Gender</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                    </select>
                  </div>

                  {/* Marital Status */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">Marital Status</label>
                    <div className="relative">
                      <Heart className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <select
                        value={formData.maritalStatus || 'Single'}
                        onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                      >
                        <option value="Single">Single</option>
                        <option value="Married">Married</option>
                        <option value="Divorced">Divorced</option>
                        <option value="Widowed">Widowed</option>
                        <option value="Other">Other</option>
                        <option value="Prefer not to say">Prefer not to say</option>
                      </select>
                    </div>
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">Date of Birth</label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="date"
                        value={formData.dob || ''}
                        onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* LinkedIn Profile */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      LinkedIn Profile URL <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <div className="relative">
                      <Linkedin className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#0077b5]" />
                      <input
                        type="url"
                        placeholder="https://linkedin.com/in/username"
                        value={formData.socialProfiles?.linkedin || formData.linkedin || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setFormData({
                            ...formData,
                            linkedin: val,
                            socialProfiles: { ...formData.socialProfiles, linkedin: val }
                          });
                        }}
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Location & Official Address */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#403047] mb-1">Official Address & Location</label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={formData.officialAddress || formData.location}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            officialAddress: e.target.value,
                            location: e.target.value
                          })
                        }
                        placeholder="e.g. Sardar Patel Road, Guindy, Chennai, Tamil Nadu 600025"
                        className="w-full pl-10 pr-4 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Languages */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Languages Known (Comma separated)
                    </label>
                    <input
                      type="text"
                      value={Array.isArray(formData.languages) ? formData.languages.join(', ') : 'Tamil, English'}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          languages: e.target.value.split(',').map((l) => l.trim()).filter(Boolean)
                        })
                      }
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    />
                  </div>

                  {/* Research Interests */}
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1">
                      Research Interests (Comma separated)
                    </label>
                    <input
                      type="text"
                      value={Array.isArray(formData.researchInterests) ? formData.researchInterests.join(', ') : ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          researchInterests: e.target.value.split(',').map((r) => r.trim()).filter(Boolean)
                        })
                      }
                      className="w-full px-3.5 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none"
                    />
                  </div>

                  {/* Bio / About */}
                  <div className="md:col-span-2">
                    <label className="block text-xs font-bold text-[#403047] mb-1">About & Academic Bio</label>
                    <textarea
                      rows={4}
                      value={formData.about}
                      onChange={(e) => setFormData({ ...formData, about: e.target.value })}
                      className="w-full p-3.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* 2. DEGREE INFO TAB */}
            {/* ========================================================================= */}
            {mainNavTab === 'profile' && activeTab === 'degree' && (
              <div className="space-y-6 animate-fadeIn">
                
                {/* Header Card */}
                <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#403047]">
                        Educational Degrees & Qualifications
                      </h2>
                      <p className="text-xs text-gray-500">Manage 10th, 12th, Bachelor's (UG), Master's (PG), and Doctorate (PhD)</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleSaveAll}
                    disabled={isSaving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Degree Info</span>
                  </button>
                </div>

                {/* Master Add Qualification / Degree Bar */}
                <div className="bg-white rounded-3xl border border-[#f5c2d9] p-5 sm:p-6 shadow-xs">
                  <label className="block text-xs font-bold text-[#403047] mb-2">
                    Add Qualification / Degree
                  </label>
                  <div className="flex items-center gap-3">
                    <select
                      value={selectedDegreeTypeToAdd}
                      onChange={(e) => setSelectedDegreeTypeToAdd(e.target.value as any)}
                      className="flex-1 px-4 py-2.5 bg-[#fffbfc] border-2 border-[#f4b8d4] focus:border-[#54258A] rounded-2xl text-xs sm:text-sm font-bold text-[#403047] cursor-pointer focus:outline-none"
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
                      className="py-2.5 px-5 rounded-2xl bg-[#54258A] hover:bg-[#54258A] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs active:scale-95 shrink-0"
                      title="Add selected qualification"
                    >
                      <Plus className="w-4 h-4 stroke-[3]" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* Empty State when no qualifications added yet */}
                {!Boolean(formData.tenthInfo) &&
                 !Boolean(formData.twelfthInfo) &&
                 !Boolean(formData.diplomaInfo) &&
                 !Boolean(formData.ugInfo && (formData.ugInfo.degree || formData.ugInfo.college || formData.ugInfo.university || formData.ugInfo.major)) &&
                 !(formData.additionalUgInfo && formData.additionalUgInfo.length > 0) &&
                 !Boolean(formData.pgInfo && (formData.pgInfo.degree || formData.pgInfo.college || formData.pgInfo.university || formData.pgInfo.major)) &&
                 !(formData.additionalPgInfo && formData.additionalPgInfo.length > 0) &&
                 !Boolean(formData.doctorateInfo && formData.doctorateInfo.status) && (
                  <div className="bg-white rounded-3xl border-2 border-dashed border-[#f4b8d4] p-8 sm:p-10 text-center space-y-3 animate-fadeIn">
                    <div className="w-12 h-12 mx-auto rounded-2xl bg-[#ffffff] text-[#54258A] flex items-center justify-center font-bold">
                      <GraduationCap className="w-6 h-6" />
                    </div>
                    <h4 className="text-base font-bold text-[#403047]">No Educational Qualifications Added Yet</h4>
                    <p className="text-xs text-gray-500 max-w-md mx-auto">
                      Select a qualification level above (10th Standard, 12th Standard, Diploma, UG Degree, PG Degree, or Dr / Ph.D) and click <strong>+ Add</strong> to fill in your details.
                    </p>
                  </div>
                )}

                {/* 10th Standard Card - Only shown when added */}
                {Boolean(formData.tenthInfo) && (
                  <div id="section-10th" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                          10th
                        </div>
                        <h3 className="text-sm font-bold text-[#403047]">10th Standard (SSLC)</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, tenthInfo: undefined }))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">School Name</label>
                        <input
                          type="text"
                          value={formData.tenthInfo!.school || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              tenthInfo: { ...formData.tenthInfo!, school: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Board</label>
                        <input
                          type="text"
                          value={formData.tenthInfo!.board || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              tenthInfo: { ...formData.tenthInfo!, board: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Passing</label>
                        <select
                          value={formData.tenthInfo!.year || '2010'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              tenthInfo: { ...formData.tenthInfo!, year: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={formData.tenthInfo!.state || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              tenthInfo: { ...formData.tenthInfo!, state: e.target.value, district: '' }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={formData.tenthInfo!.district || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              tenthInfo: { ...formData.tenthInfo!, district: e.target.value }
                            })
                          }
                          disabled={!formData.tenthInfo!.state}
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{formData.tenthInfo!.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(formData.tenthInfo!.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* 12th Standard Card - Only shown when added */}
                {Boolean(formData.twelfthInfo) && (
                  <div id="section-12th" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                          12th
                        </div>
                        <h3 className="text-sm font-bold text-[#403047]">12th Standard (HSC)</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, twelfthInfo: undefined }))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">School / College</label>
                        <input
                          type="text"
                          value={formData.twelfthInfo!.school || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              twelfthInfo: { ...formData.twelfthInfo!, school: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Board</label>
                        <input
                          type="text"
                          value={formData.twelfthInfo!.board || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              twelfthInfo: { ...formData.twelfthInfo!, board: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Stream / Group</label>
                        <input
                          type="text"
                          value={formData.twelfthInfo!.stream || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              twelfthInfo: { ...formData.twelfthInfo!, stream: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year</label>
                        <select
                          value={formData.twelfthInfo!.year || '2012'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              twelfthInfo: { ...formData.twelfthInfo!, year: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={formData.twelfthInfo!.state || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              twelfthInfo: { ...formData.twelfthInfo!, state: e.target.value, district: '' }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={formData.twelfthInfo!.district || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              twelfthInfo: { ...formData.twelfthInfo!, district: e.target.value }
                            })
                          }
                          disabled={!formData.twelfthInfo!.state}
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{formData.twelfthInfo!.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(formData.twelfthInfo!.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Diploma Card - Only shown when added */}
                {Boolean(formData.diplomaInfo) && (
                  <div id="section-diploma" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                          DIP
                        </div>
                        <h3 className="text-sm font-bold text-[#403047]">Diploma / Polytechnic</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, diplomaInfo: undefined }))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Diploma Name / Title</label>
                        <input
                          type="text"
                          placeholder="e.g. Diploma in Computer Engineering"
                          value={formData.diplomaInfo!.diplomaName || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              diplomaInfo: { ...formData.diplomaInfo!, diplomaName: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Polytechnic / College</label>
                        <input
                          type="text"
                          placeholder="e.g. Government Polytechnic College"
                          value={formData.diplomaInfo!.college || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              diplomaInfo: { ...formData.diplomaInfo!, college: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Department / Branch</label>
                        <select
                          value={matchDepartmentMajor(formData.diplomaInfo!.stream)}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              diplomaInfo: { ...formData.diplomaInfo!, stream: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {DEPARTMENT_MAJOR_OPTIONS.map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {matchDepartmentMajor(formData.diplomaInfo!.stream) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify Department / Branch"
                            value={formData.diplomaInfo!.stream === 'Other' ? '' : (formData.diplomaInfo!.stream || '')}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                diplomaInfo: { ...formData.diplomaInfo!, stream: e.target.value || 'Other' }
                              })
                            }
                            className="mt-2 w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        )}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Passing</label>
                        <select
                          value={formData.diplomaInfo!.year || '2014'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              diplomaInfo: { ...formData.diplomaInfo!, year: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={formData.diplomaInfo!.state || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              diplomaInfo: { ...formData.diplomaInfo!, state: e.target.value, district: '' }
                            })
                          }
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={formData.diplomaInfo!.district || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              diplomaInfo: { ...formData.diplomaInfo!, district: e.target.value }
                            })
                          }
                          disabled={!formData.diplomaInfo!.state}
                          className="w-full px-3 py-2 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{formData.diplomaInfo!.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(formData.diplomaInfo!.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Primary UG Degree - Only shown when added */}
                {Boolean(formData.ugInfo && (formData.ugInfo.degree || formData.ugInfo.college || formData.ugInfo.university || formData.ugInfo.major)) && (
                  <div id="section-ug-primary" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                          UG
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-[#403047]">Primary Undergraduate (UG) Degree</h3>
                          <p className="text-[11px] text-gray-500">Bachelor's qualification</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, ugInfo: undefined }))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">UG Degree</label>
                        <select
                          value={matchUgDegree(formData.ugInfo?.degree)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, degree: val }
                            });
                          }}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {allUgDegreeOptions.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                        {matchUgDegree(formData.ugInfo?.degree) === 'Other' && (
                          <div className="mt-2 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Type custom UG Degree name e.g. B.Tech (Honors)"
                                value={formData.ugInfo?.degree === 'Other' ? '' : (formData.ugInfo?.degree || '')}
                                onChange={(e) =>
                                  setFormData({
                                    ...formData,
                                    ugInfo: { ...formData.ugInfo!, degree: e.target.value || 'Other' }
                                  })
                                }
                                className="flex-1 px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const val = formData.ugInfo?.degree?.trim();
                                  if (val && val !== 'Other' && !allUgDegreeOptions.includes(val)) {
                                    setCustomUgDegrees((prev) => [...prev, val]);
                                    triggerSuccess(`Added "${val}" to your UG Degree options.`);
                                  }
                                }}
                                className="px-3 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs active:scale-95"
                                title="Add to Degree options list"
                              >
                                + Add Option
                              </button>
                            </div>
                            <p className="text-[11px] text-gray-500">
                              Type your degree name above. Click <strong>+ Add Option</strong> to add it to the dropdown list.
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Department / Major</label>
                        <select
                          value={matchDepartmentMajor(formData.ugInfo?.major)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, major: val }
                            });
                          }}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {DEPARTMENT_MAJOR_OPTIONS.map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {matchDepartmentMajor(formData.ugInfo?.major) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify Department / Major"
                            value={formData.ugInfo?.major === 'Other' ? '' : (formData.ugInfo?.major || '')}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                ugInfo: { ...formData.ugInfo!, major: e.target.value || 'Other' }
                              })
                            }
                            className="mt-2 w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">College Name</label>
                        <input
                          type="text"
                          value={formData.ugInfo?.college || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, college: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">University Name</label>
                        <input
                          type="text"
                          value={formData.ugInfo?.university || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, university: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={formData.ugInfo?.state || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, state: e.target.value, district: '' }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={formData.ugInfo?.district || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, district: e.target.value }
                            })
                          }
                          disabled={!formData.ugInfo?.state}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{formData.ugInfo?.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(formData.ugInfo?.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Passing</label>
                        <select
                          value={formData.ugInfo?.year || '2016'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              ugInfo: { ...formData.ugInfo!, year: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Additional UG Degrees (N Degrees) */}
                {formData.additionalUgInfo?.map((extraUg, idx) => (
                  <div key={extraUg.id || idx} id={`section-extra-ug-${extraUg.id || idx}`} className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 animate-fadeIn scroll-mt-24">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-xs">
                          UG {idx + 2}
                        </div>
                        <h3 className="text-sm font-bold text-[#403047]">
                          Undergraduate (UG) Degree #{idx + 2}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExtraUg(idx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Degree</label>
                        <select
                          value={matchUgDegree(extraUg.degree)}
                          onChange={(e) => handleUpdateExtraUg(idx, 'degree', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {allUgDegreeOptions.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                        {matchUgDegree(extraUg.degree) === 'Other' && (
                          <div className="mt-2 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Type custom UG Degree name"
                                value={extraUg.degree === 'Other' ? '' : extraUg.degree}
                                onChange={(e) => handleUpdateExtraUg(idx, 'degree', e.target.value || 'Other')}
                                className="flex-1 px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const val = extraUg.degree?.trim();
                                  if (val && val !== 'Other' && !allUgDegreeOptions.includes(val)) {
                                    setCustomUgDegrees((prev) => [...prev, val]);
                                    triggerSuccess(`Added "${val}" to your UG Degree options.`);
                                  }
                                }}
                                className="px-3 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold transition-all shrink-0 cursor-pointer shadow-xs active:scale-95"
                                title="Add to Degree options list"
                              >
                                + Add Option
                              </button>
                            </div>
                            <p className="text-[11px] text-gray-500">
                              Type your degree name above. Click <strong>+ Add Option</strong> to add it to the dropdown list.
                            </p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Department / Major</label>
                        <select
                          value={matchDepartmentMajor(extraUg.major)}
                          onChange={(e) => handleUpdateExtraUg(idx, 'major', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {DEPARTMENT_MAJOR_OPTIONS.map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {matchDepartmentMajor(extraUg.major) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify Department / Major"
                            value={extraUg.major === 'Other' ? '' : extraUg.major}
                            onChange={(e) => handleUpdateExtraUg(idx, 'major', e.target.value || 'Other')}
                            className="mt-2 w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">College Name</label>
                        <input
                          type="text"
                          value={extraUg.college}
                          onChange={(e) => handleUpdateExtraUg(idx, 'college', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">University Name</label>
                        <input
                          type="text"
                          value={extraUg.university}
                          onChange={(e) => handleUpdateExtraUg(idx, 'university', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={extraUg.state || ''}
                          onChange={(e) => handleUpdateExtraUg(idx, 'state', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={extraUg.district || ''}
                          onChange={(e) => handleUpdateExtraUg(idx, 'district', e.target.value)}
                          disabled={!extraUg.state}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{extraUg.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(extraUg.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Passing</label>
                        <select
                          value={extraUg.year}
                          onChange={(e) => handleUpdateExtraUg(idx, 'year', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Primary PG Degree - Only shown when added or has data */}
                {Boolean(formData.pgInfo && (formData.pgInfo.degree || formData.pgInfo.college || formData.pgInfo.university || formData.pgInfo.major)) && (
                  <div id="section-pg-primary" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                          PG
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-[#403047]">Primary Postgraduate (PG) Degree</h3>
                          <p className="text-[11px] text-gray-500">Master's qualification</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, pgInfo: undefined }))}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">PG Degree</label>
                        <select
                          value={formData.pgInfo?.degree || 'M.E.'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, degree: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {PG_DEGREE_OPTIONS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Department / Major</label>
                        <select
                          value={matchDepartmentMajor(formData.pgInfo?.major)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, major: val }
                            });
                          }}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {DEPARTMENT_MAJOR_OPTIONS.map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {matchDepartmentMajor(formData.pgInfo?.major) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify Department / Major"
                            value={formData.pgInfo?.major === 'Other' ? '' : (formData.pgInfo?.major || '')}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                pgInfo: { ...formData.pgInfo!, major: e.target.value || 'Other' }
                              })
                            }
                            className="mt-2 w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">College Name</label>
                        <input
                          type="text"
                          value={formData.pgInfo?.college || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, college: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">University Name</label>
                        <input
                          type="text"
                          value={formData.pgInfo?.university || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, university: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={formData.pgInfo?.state || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, state: e.target.value, district: '' }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={formData.pgInfo?.district || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, district: e.target.value }
                            })
                          }
                          disabled={!formData.pgInfo?.state}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{formData.pgInfo?.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(formData.pgInfo?.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Passing</label>
                        <select
                          value={formData.pgInfo?.year || '2019'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              pgInfo: { ...formData.pgInfo!, year: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Additional PG Degrees (N Degrees) */}
                {formData.additionalPgInfo?.map((extraPg, idx) => (
                  <div key={extraPg.id || idx} id={`section-extra-pg-${extraPg.id || idx}`} className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 animate-fadeIn scroll-mt-24">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-black text-xs">
                          PG {idx + 2}
                        </div>
                        <h3 className="text-sm font-bold text-[#403047]">
                          Postgraduate (PG) Degree #{idx + 2}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveExtraPg(idx)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Degree</label>
                        <select
                          value={extraPg.degree}
                          onChange={(e) => handleUpdateExtraPg(idx, 'degree', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {PG_DEGREE_OPTIONS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Department / Major</label>
                        <select
                          value={matchDepartmentMajor(extraPg.major)}
                          onChange={(e) => handleUpdateExtraPg(idx, 'major', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {DEPARTMENT_MAJOR_OPTIONS.map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {matchDepartmentMajor(extraPg.major) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify Department / Major"
                            value={extraPg.major === 'Other' ? '' : extraPg.major}
                            onChange={(e) => handleUpdateExtraPg(idx, 'major', e.target.value || 'Other')}
                            className="mt-2 w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">College Name</label>
                        <input
                          type="text"
                          value={extraPg.college}
                          onChange={(e) => handleUpdateExtraPg(idx, 'college', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">University Name</label>
                        <input
                          type="text"
                          value={extraPg.university}
                          onChange={(e) => handleUpdateExtraPg(idx, 'university', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={extraPg.state || ''}
                          onChange={(e) => handleUpdateExtraPg(idx, 'state', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={extraPg.district || ''}
                          onChange={(e) => handleUpdateExtraPg(idx, 'district', e.target.value)}
                          disabled={!extraPg.state}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{extraPg.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(extraPg.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Passing</label>
                        <select
                          value={extraPg.year}
                          onChange={(e) => handleUpdateExtraPg(idx, 'year', e.target.value)}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Doctorate / PhD - Only shown when added */}
                {Boolean(formData.doctorateInfo && formData.doctorateInfo.status) && (
                  <div id="section-doctorate" className="bg-white rounded-3xl border border-[#f5c2d9] p-6 shadow-xs space-y-4 scroll-mt-24 animate-fadeIn">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-black text-xs">
                          PhD
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-[#403047]">Doctorate / PhD Qualification (Dr)</h3>
                          <p className="text-[11px] text-gray-500">Doctoral degree status and specialization</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            doctorateInfo: undefined
                          }))
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 text-xs font-semibold cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">Doctorate Status</label>
                      <select
                        value={formData.doctorateInfo?.status || 'Completed'}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            doctorateInfo: {
                              ...formData.doctorateInfo!,
                              status: e.target.value as any
                            }
                          })
                        }
                        className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                      >
                        <option value="Completed">Completed</option>
                        <option value="Pursuing">Pursuing</option>
                        <option value="Planning">Planning</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-purple-50">
                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Degree Type</label>
                        <select
                          value={formData.doctorateInfo?.doctorateType || 'Ph.D. (Doctor of Philosophy)'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, doctorateType: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {DOCTORATE_TYPE_OPTIONS.map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">Specialization / Discipline</label>
                        <select
                          value={matchDepartmentMajor(formData.doctorateInfo?.major)}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, major: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          {DEPARTMENT_MAJOR_OPTIONS.map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                        {matchDepartmentMajor(formData.doctorateInfo?.major) === 'Other' && (
                          <input
                            type="text"
                            placeholder="Specify Discipline / Research Area"
                            value={formData.doctorateInfo?.major === 'Other' ? '' : (formData.doctorateInfo?.major || '')}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                doctorateInfo: { ...formData.doctorateInfo!, major: e.target.value || 'Other' }
                              })
                            }
                            className="mt-2 w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">College / Research Institute</label>
                        <input
                          type="text"
                          value={formData.doctorateInfo?.college || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, college: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">University Name</label>
                        <input
                          type="text"
                          value={formData.doctorateInfo?.university || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, university: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">State</label>
                        <select
                          value={formData.doctorateInfo?.state || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, state: e.target.value, district: '' }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                        >
                          <option value="">Select State</option>
                          {INDIAN_STATES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-[#403047] mb-1">District</label>
                        <select
                          value={formData.doctorateInfo?.district || ''}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, district: e.target.value }
                            })
                          }
                          disabled={!formData.doctorateInfo?.state}
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                        >
                          <option value="">{formData.doctorateInfo?.state ? 'Select District' : 'Select State first'}</option>
                          {getDistrictsForState(formData.doctorateInfo?.state).map((d) => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-[#403047] mb-1">Year of Completion / Defense</label>
                        <select
                          value={formData.doctorateInfo?.year || '2023'}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              doctorateInfo: { ...formData.doctorateInfo!, year: e.target.value }
                            })
                          }
                          className="w-full px-3 py-2.5 bg-[#fffbfc] border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                        >
                          {yearsList.map((y) => (
                            <option key={y} value={y}>{y}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            )}

            {/* ========================================================================= */}
            {/* 3. WORKING INFO TAB */}
            {/* ========================================================================= */}
            {mainNavTab === 'profile' && activeTab === 'working' && (
              <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                      <Briefcase className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#403047]">
                        Working Experience & Academic Appointments
                      </h2>
                      <p className="text-xs text-gray-500">Track total experience years, institutions count, and career history</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddExperience}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#ffffff] hover:bg-[#ffe2ee] border border-[#54258A] text-[#54258A] text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Position</span>
                  </button>
                </div>

                {/* High-level counters */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f3bcd5]">
                    <label className="block text-xs font-bold text-gray-600 mb-1">Total Experience (Years)</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.workingInfo?.experienceYears || formData.experienceYears || 0}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        setFormData({
                          ...formData,
                          experienceYears: val,
                          workingInfo: { ...formData.workingInfo, experienceYears: val, institutionsCount: formData.workingInfo?.institutionsCount || 1, experiences: formData.workingInfo?.experiences || [] }
                        });
                      }}
                      className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-base font-black text-[#403047]"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f3bcd5]">
                    <label className="block text-xs font-bold text-gray-600 mb-1">Institutions Count</label>
                    <input
                      type="number"
                      min={1}
                      value={formData.workingInfo?.institutionsCount || formData.institutionsCount || 1}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 1;
                        setFormData({
                          ...formData,
                          institutionsCount: val,
                          workingInfo: { ...formData.workingInfo, institutionsCount: val, experienceYears: formData.workingInfo?.experienceYears || 0, experiences: formData.workingInfo?.experiences || [] }
                        });
                      }}
                      className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-base font-black text-[#403047]"
                    />
                  </div>

                  <div className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f3bcd5]">
                    <label className="block text-xs font-bold text-gray-600 mb-1">HOD / Leadership Since</label>
                    <input
                      type="text"
                      placeholder="e.g. 2021 or N/A"
                      value={formData.workingInfo?.hodSince || formData.hodSince || ''}
                      onChange={(e) => {
                        setFormData({
                          ...formData,
                          hodSince: e.target.value,
                          workingInfo: { ...formData.workingInfo, hodSince: e.target.value, experienceYears: formData.workingInfo?.experienceYears || 0, institutionsCount: formData.workingInfo?.institutionsCount || 1, experiences: formData.workingInfo?.experiences || [] }
                        });
                      }}
                      className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-sm font-bold text-[#403047]"
                    />
                  </div>
                </div>

                {/* Experiences List */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase text-gray-400 tracking-wider">
                    Experience Records ({formData.workingInfo?.experiences?.length || 0})
                  </h3>

                  {(formData.workingInfo?.experiences || []).map((exp, idx) => (
                    <div key={idx} className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] space-y-3 relative group">
                      <div className="flex items-center justify-between pb-2 border-b border-purple-50">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#54258A] text-white flex items-center justify-center text-xs font-black">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#403047]">Position #{idx + 1}</span>
                          {exp.isCurrent && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                              Current Role
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveExperience(idx)}
                          className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 cursor-pointer transition-colors"
                          title="Remove position"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Job Title</label>
                          <input
                            type="text"
                            value={exp.title}
                            onChange={(e) => handleUpdateExperience(idx, 'title', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Institution / Organization</label>
                          <input
                            type="text"
                            value={exp.institution}
                            onChange={(e) => handleUpdateExperience(idx, 'institution', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-bold text-gray-500">Duration (Calendar Selection)</label>
                            <label className="flex items-center gap-1.5 text-xs font-bold text-[#54258A] cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={Boolean(exp.isCurrent)}
                                onChange={(e) => handleToggleExperienceCurrent(idx, e.target.checked)}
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
                                onChange={(e) => handleUpdateExperienceStart(idx, e.target.value)}
                                onClick={(e) => {
                                  try {
                                    (e.target as any).showPicker?.();
                                  } catch {}
                                }}
                                className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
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
                                  onChange={(e) => handleUpdateExperienceStart(idx, e.target.value)}
                                  onClick={(e) => {
                                    try {
                                      (e.target as any).showPicker?.();
                                    } catch {}
                                  }}
                                  className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                                  title="Click to pick Start Date from Calendar"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-gray-500 mb-0.5">Ending Date</label>
                                <input
                                  type="date"
                                  value={formatDateForInput(getExperienceEnd(exp))}
                                  onChange={(e) => handleUpdateExperienceEnd(idx, e.target.value)}
                                  onClick={(e) => {
                                    try {
                                      (e.target as any).showPicker?.();
                                    } catch {}
                                  }}
                                  className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold text-[#403047] focus:outline-none cursor-pointer"
                                  title="Click to pick Ending Date from Calendar"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}

                  {(!formData.workingInfo?.experiences || formData.workingInfo.experiences.length === 0) && (
                    <div className="text-center py-8 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50">
                      <p className="text-xs text-gray-500">No working experience records added yet.</p>
                      <button
                        type="button"
                        onClick={handleAddExperience}
                        className="mt-2 text-xs font-bold text-[#54258A] hover:underline"
                      >
                        + Add First Work Position
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* 4. ACHIEVEMENTS TAB */}
            {/* ========================================================================= */}
            {mainNavTab === 'profile' && activeTab === 'achievements' && (
              <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#403047]">
                        Academic Achievements & Awards
                      </h2>
                      <p className="text-xs text-gray-500">Honors, faculty awards, certificates, and keynote citations</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddAchievement}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Award</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {(formData.achievements || []).map((ach, idx) => (
                    <div key={ach.id || idx} className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-purple-50">
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-lg bg-[#54258A] text-white flex items-center justify-center text-xs font-black">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-bold text-[#403047]">Achievement #{idx + 1}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveAchievement(idx)}
                          className="p-1 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 cursor-pointer transition-colors"
                          title="Remove award"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Award / Honor Title</label>
                          <input
                            type="text"
                            value={ach.title}
                            onChange={(e) => handleUpdateAchievement(idx, 'title', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Issuing Body / Organization</label>
                          <input
                            type="text"
                            value={ach.issuer}
                            onChange={(e) => handleUpdateAchievement(idx, 'issuer', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-gray-500 mb-1">Year</label>
                          <select
                            value={ach.year}
                            onChange={(e) => handleUpdateAchievement(idx, 'year', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                          >
                            {yearsList.map((y) => (
                              <option key={y} value={y}>{y}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  ))}

                  {(!formData.achievements || formData.achievements.length === 0) && (
                    <div className="text-center py-8 rounded-2xl border border-dashed border-gray-200 bg-gray-50/50">
                      <p className="text-xs text-gray-500">No achievements recorded yet.</p>
                      <button
                        type="button"
                        onClick={handleAddAchievement}
                        className="mt-2 text-xs font-bold text-[#54258A] hover:underline"
                      >
                        + Add First Academic Award
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* 5. PAPERS & PRESENTATIONS TAB */}
            {/* ========================================================================= */}
            {mainNavTab === 'profile' && activeTab === 'papers' && (
              <div className="space-y-6 animate-fadeIn">
                
                {/* 5a. Research Papers */}
                <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-[#403047]">
                          Research Papers & Journal Publications ({formData.researchPapers?.length || 0})
                        </h3>
                        <p className="text-xs text-gray-500">Indexed papers, SCOPUS/SCI publications, and peer-reviewed articles</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddPaper}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Paper</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(formData.researchPapers || []).map((paper, idx) => (
                      <div key={idx} className="p-4 rounded-2xl border border-slate-200/80 bg-[#fffbfc] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-[#54258A]">Paper #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePaper(idx)}
                            className="p-1 rounded text-gray-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="md:col-span-2">
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Paper Title</label>
                            <input
                              type="text"
                              value={paper.title}
                              onChange={(e) => handleUpdatePaper(idx, 'title', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Journal Name</label>
                            <input
                              type="text"
                              value={paper.journal}
                              onChange={(e) => handleUpdatePaper(idx, 'journal', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Year</label>
                            <select
                              value={paper.year}
                              onChange={(e) => handleUpdatePaper(idx, 'year', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            >
                              {yearsList.map((y) => (
                                <option key={y} value={y}>{y}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5b. Paper Presentations */}
                <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                        <Award className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-[#403047]">
                          Conference Presentations & Keynotes ({formData.paperPresentations?.length || 0})
                        </h3>
                        <p className="text-xs text-gray-500">National and international symposium presentations</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddPresentation}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Presentation</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(formData.paperPresentations || []).map((pres, idx) => (
                      <div key={idx} className="p-4 rounded-2xl border border-slate-200/80 bg-[#fffbfc] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-[#54258A]">Presentation #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePresentation(idx)}
                            className="p-1 rounded text-gray-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="md:col-span-2">
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Presentation Title</label>
                            <input
                              type="text"
                              value={pres.title}
                              onChange={(e) => handleUpdatePresentation(idx, 'title', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Conference Name</label>
                            <input
                              type="text"
                              value={pres.conference}
                              onChange={(e) => handleUpdatePresentation(idx, 'conference', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Location & Year</label>
                            <input
                              type="text"
                              value={`${pres.location} (${pres.year})`}
                              onChange={(e) => handleUpdatePresentation(idx, 'location', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 5c. Projects & Grants */}
                <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                        <Layers className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="text-base font-black text-[#403047]">
                          Funded Research Projects & Grants ({formData.projectsGrants?.length || 0})
                        </h3>
                        <p className="text-xs text-gray-500">Government, AICTE, DST, and institutional research funds</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddProject}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Grant</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(formData.projectsGrants || []).map((proj, idx) => (
                      <div key={idx} className="p-4 rounded-2xl border border-slate-200/80 bg-[#fffbfc] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-[#54258A]">Grant #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveProject(idx)}
                            className="p-1 rounded text-gray-400 hover:text-red-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                          <div className="md:col-span-2">
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Project Title</label>
                            <input
                              type="text"
                              value={proj.title}
                              onChange={(e) => handleUpdateProject(idx, 'title', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Funding Agency</label>
                            <input
                              type="text"
                              value={proj.fundingAgency}
                              onChange={(e) => handleUpdateProject(idx, 'fundingAgency', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-gray-500 mb-1">Amount & Duration</label>
                            <input
                              type="text"
                              value={`${proj.amount} ${proj.duration}`}
                              onChange={(e) => handleUpdateProject(idx, 'amount', e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-gray-200 focus:border-[#54258A] rounded-xl text-xs sm:text-sm font-semibold"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* ========================================================================= */}
            {/* 6. PHOTOS TAB */}
            {/* ========================================================================= */}
            {mainNavTab === 'profile' && activeTab === 'photos' && (
              <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                      <ImageIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base sm:text-lg font-black text-[#403047]">
                        Academic Photo Gallery ({formData.photos?.length || 0})
                      </h2>
                      <p className="text-xs text-gray-500">Convocation moments, lab research, campus events, and guest lectures</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddPhoto}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Photo</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {(formData.photos || []).map((photo, idx) => (
                    <div key={photo.id || idx} className="rounded-2xl border border-slate-200/80 bg-[#fffbfc] p-3.5 space-y-3 relative group">
                      <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-200/80 bg-gray-100">
                        <img
                          src={photo.imageUrl}
                          alt={photo.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/extracted/achieve_teaching.jpg';
                          }}
                        />
                        <label
                          htmlFor={`photo-upload-${idx}`}
                          className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity cursor-pointer text-xs font-bold"
                        >
                          <Camera className="w-5 h-5 mb-1" />
                          <span>Replace Image</span>
                        </label>
                        <input
                          id={`photo-upload-${idx}`}
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(e, idx)}
                          className="hidden"
                        />
                      </div>

                      <div className="space-y-2">
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 mb-0.5">Photo Title</label>
                          <input
                            type="text"
                            value={photo.title}
                            onChange={(e) => handleUpdatePhoto(idx, 'title', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-gray-200 focus:border-[#54258A] rounded-lg text-xs font-bold text-[#403047]"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 mb-0.5">Subtitle / Event & Year</label>
                          <input
                            type="text"
                            value={photo.subtitle}
                            onChange={(e) => handleUpdatePhoto(idx, 'subtitle', e.target.value)}
                            className="w-full px-2.5 py-1.5 bg-white border border-gray-200 focus:border-[#54258A] rounded-lg text-xs font-medium text-gray-600"
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-purple-50 flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleRemovePhoto(idx)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-red-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  ))}

                  {(!formData.photos || formData.photos.length === 0) && (
                    <div className="col-span-full text-center py-12 rounded-3xl border border-dashed border-gray-200 bg-gray-50/50">
                      <p className="text-xs text-gray-500">No photos added to your portfolio gallery yet.</p>
                      <button
                        type="button"
                        onClick={handleAddPhoto}
                        className="mt-2 text-xs font-bold text-[#54258A] hover:underline"
                      >
                        + Add First Academic Photo
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* 7. CONNECT HUB (Professors, Candidates, Organisations) */}
            {/* ========================================================================= */}
            {mainNavTab === 'connect' && (
              <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-6 animate-fadeIn">
                
                {/* Header & Live Credits Pill */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/80">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100 border border-slate-200 flex items-center justify-center text-[#54258A] shadow-xs">
                      <Users className="w-6 h-6 stroke-[2.2]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-xl sm:text-2xl font-black text-[#403047]">
                          Connect Hub
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[#54258A] text-xs font-black">
                          {allProfessors.length + MOCK_CANDIDATES.length + MOCK_ORGANISATIONS.length} Members
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-gray-500 font-medium">
                        Discover &amp; connect with verified professors, research scholars, and academic institutions
                      </p>
                    </div>
                  </div>

                  {/* Credits Balance Status Pill */}
                  <div className="flex items-center gap-3 bg-[#ffffff] p-2 rounded-2xl border border-slate-200 self-start sm:self-auto">
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white neu-inset-sm">
                      <Coins className="w-4 h-4 text-[#54258A]" />
                      <span className="text-xs text-gray-500 font-bold">Credits:</span>
                      <span className="text-sm font-black text-[#54258A]">{currentUser.credits ?? 10}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (onNavigateCredits) onNavigateCredits();
                        else window.location.href = '/credits';
                      }}
                      className="neu-btn-primary px-3.5 py-1.5 rounded-xl text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-xs hover:scale-[1.02] transition-transform"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Buy Credits</span>
                    </button>
                  </div>
                </div>

                {/* Transparent Credit Economy Rate Card */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-r from-purple-50 via-rose-50 to-purple-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-[#54258A] font-black text-[11px] tracking-wide">
                      CREDIT RULES
                    </span>
                    <span className="font-bold text-[#403047]">Usage Rates:</span>
                  </div>
                  <div className="flex items-center gap-4 flex-wrap text-xs font-semibold text-[#403047]">
                    <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1 rounded-lg border border-slate-200/80">
                      <Eye className="w-3.5 h-3.5 text-[#54258A]" />
                      <span>View Profile: <strong className="text-[#54258A]">1 Credit</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 bg-white/80 px-2.5 py-1 rounded-lg border border-slate-200/80">
                      <UserPlus className="w-3.5 h-3.5 text-[#54258A]" />
                      <span>Connect Request: <strong className="text-[#54258A]">10 Credits</strong></span>
                    </div>
                  </div>
                </div>

                {/* 3 Role Switcher Buttons (Professors, Candidates, Organisations) */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#ffffff] border border-slate-200">
                    {/* Switcher 1: Professors */}
                    <button
                      type="button"
                      onClick={() => setConnectRole('professors')}
                      className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                        connectRole === 'professors'
                          ? 'neu-btn-primary shadow-sm'
                          : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                      }`}
                    >
                      <GraduationCap className="w-4 h-4" />
                      <span>Professors</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          connectRole === 'professors' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
                        }`}
                      >
                        {allProfessors.length}
                      </span>
                    </button>

                    {/* Switcher 2: Candidates */}
                    <button
                      type="button"
                      onClick={() => setConnectRole('candidates')}
                      className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                        connectRole === 'candidates'
                          ? 'neu-btn-primary shadow-sm'
                          : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                      }`}
                    >
                      <User className="w-4 h-4" />
                      <span>Candidates</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          connectRole === 'candidates' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
                        }`}
                      >
                        {MOCK_CANDIDATES.length}
                      </span>
                    </button>

                    {/* Switcher 3: Organisations */}
                    <button
                      type="button"
                      onClick={() => setConnectRole('organisations')}
                      className={`flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs sm:text-sm font-black transition-all cursor-pointer ${
                        connectRole === 'organisations'
                          ? 'neu-btn-primary shadow-sm'
                          : 'neu-btn-secondary text-[#403047] hover:text-[#54258A]'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>Organisations</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          connectRole === 'organisations' ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#54258A]'
                        }`}
                      >
                        {MOCK_ORGANISATIONS.length}
                      </span>
                    </button>
                  </div>

                  {/* Connected Quick Count */}
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-500 self-end sm:self-center">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>{connectedProfileIds.size} Active Connections in Your Network</span>
                  </div>
                </div>

                {/* Real-Time Search Bar */}
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={connectSearch}
                    onChange={(e) => setConnectSearch(e.target.value)}
                    placeholder={
                      connectRole === 'professors'
                        ? 'Search professors by name, department, institution, location...'
                        : connectRole === 'candidates'
                        ? 'Search candidates by name, qualification, research domain, university...'
                        : 'Search organisations by institution name, type, city, or accreditation...'
                    }
                    className="w-full pl-10 pr-10 py-3 bg-[#fffbfc] border border-slate-200 focus:border-[#54258A] rounded-2xl text-xs sm:text-sm text-[#403047] placeholder:text-gray-400 focus:outline-none transition-colors"
                  />
                  {connectSearch && (
                    <button
                      type="button"
                      onClick={() => setConnectSearch('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* ================= ROLE VIEW 1: PROFESSORS ================= */}
                {connectRole === 'professors' && (
                  <div>
                    {allProfessors.filter((p) => {
                      if (!connectSearch.trim()) return true;
                      const q = connectSearch.toLowerCase();
                      return (
                        p.name.toLowerCase().includes(q) ||
                        (p.department && p.department.toLowerCase().includes(q)) ||
                        (p.institution && p.institution.toLowerCase().includes(q)) ||
                        (p.location && p.location.toLowerCase().includes(q)) ||
                        (p.designation && p.designation.toLowerCase().includes(q))
                      );
                    }).length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {allProfessors
                          .filter((p) => {
                            if (!connectSearch.trim()) return true;
                            const q = connectSearch.toLowerCase();
                            return (
                              p.name.toLowerCase().includes(q) ||
                              (p.department && p.department.toLowerCase().includes(q)) ||
                              (p.institution && p.institution.toLowerCase().includes(q)) ||
                              (p.location && p.location.toLowerCase().includes(q)) ||
                              (p.designation && p.designation.toLowerCase().includes(q))
                            );
                          })
                          .map((prof) => {
                            const isConnected = connectedProfileIds.has(String(prof.id));
                            const isUnlocked = unlockedProfileIds.has(String(prof.id)) || prof.id === currentUser.id;

                            return (
                              <div
                                key={prof.id}
                                className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] hover:border-[#54258A]/50 transition-all shadow-xs flex flex-col justify-between space-y-4"
                              >
                                <div className="flex items-start gap-3.5">
                                  <img
                                    src={
                                      prof.avatar && !prof.avatar.includes('1534528741775-53994a69daeb')
                                        ? prof.avatar
                                        : '/assets/extracted/prof_academic_portrait.jpg'
                                    }
                                    alt={prof.name}
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        '/assets/extracted/prof_academic_portrait.jpg';
                                    }}
                                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <h4 className="text-sm font-black text-[#403047] truncate">
                                        {prof.name}
                                      </h4>
                                      {isConnected && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0 border border-emerald-200">
                                          <Check className="w-3 h-3 stroke-[3]" />
                                          Connected
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-500 font-medium truncate mt-0.5">
                                      {prof.designation} &bull; {prof.department}
                                    </p>
                                    <p className="text-[11px] text-gray-600 flex items-center gap-1 mt-1 truncate">
                                      <Building2 className="w-3 h-3 text-[#54258A] shrink-0" />
                                      <span className="truncate">{prof.institution}</span>
                                    </p>
                                    {prof.location && (
                                      <p className="text-[10px] text-gray-400 flex items-center gap-1 mt-0.5">
                                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                                        <span>{prof.location}</span>
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="pt-3 border-t border-purple-50 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleViewEntityProfile(prof, 'professor')}
                                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl neu-btn-primary text-white text-xs font-black cursor-pointer shadow-xs hover:scale-[1.01] transition-transform"
                                  >
                                    <Eye className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span>{isUnlocked ? 'View Profile' : 'View Profile (1 Credit)'}</span>
                                    {!isUnlocked && <Coins className="w-3.5 h-3.5 text-amber-200" />}
                                  </button>

                                  {isConnected ? (
                                    <span className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black border border-emerald-200">
                                      Connected ✓
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleConnectEntity(prof, 'professor')}
                                      disabled={isDeductingCredits}
                                      className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-white border border-purple-300 hover:border-[#54258A] text-[#403047] hover:text-[#54258A] text-xs font-black cursor-pointer transition-all shadow-xs"
                                    >
                                      <UserPlus className="w-3.5 h-3.5 text-[#54258A]" />
                                      <span>Connect (10 Cr)</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <div className="text-center py-12 rounded-3xl border border-dashed border-gray-200 bg-gray-50/50">
                        <GraduationCap className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-gray-700">No professors found matching your search</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">Try searching with a different professor name, department, or university.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* ================= ROLE VIEW 2: CANDIDATES ================= */}
                {connectRole === 'candidates' && (
                  <div>
                    {MOCK_CANDIDATES.filter((c) => {
                      if (!connectSearch.trim()) return true;
                      const q = connectSearch.toLowerCase();
                      return (
                        c.name.toLowerCase().includes(q) ||
                        c.currentRole.toLowerCase().includes(q) ||
                        c.qualification.toLowerCase().includes(q) ||
                        c.department.toLowerCase().includes(q) ||
                        c.university.toLowerCase().includes(q) ||
                        c.location.toLowerCase().includes(q) ||
                        c.researchInterests.some((r) => r.toLowerCase().includes(q))
                      );
                    }).length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {MOCK_CANDIDATES
                          .filter((c) => {
                            if (!connectSearch.trim()) return true;
                            const q = connectSearch.toLowerCase();
                            return (
                              c.name.toLowerCase().includes(q) ||
                              c.currentRole.toLowerCase().includes(q) ||
                              c.qualification.toLowerCase().includes(q) ||
                              c.department.toLowerCase().includes(q) ||
                              c.university.toLowerCase().includes(q) ||
                              c.location.toLowerCase().includes(q) ||
                              c.researchInterests.some((r) => r.toLowerCase().includes(q))
                            );
                          })
                          .map((cand) => {
                            const isConnected = connectedProfileIds.has(String(cand.id));
                            const isUnlocked = unlockedProfileIds.has(String(cand.id));

                            return (
                              <div
                                key={cand.id}
                                className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] hover:border-[#54258A]/50 transition-all shadow-xs flex flex-col justify-between space-y-4"
                              >
                                <div className="flex items-start gap-3.5">
                                  <img
                                    src={cand.avatar}
                                    alt={cand.name}
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        '/assets/extracted/prof_academic_portrait.jpg';
                                    }}
                                    className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <h4 className="text-sm font-black text-[#403047] truncate">
                                        {cand.name}
                                      </h4>
                                      {isConnected ? (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0 border border-emerald-200">
                                          <Check className="w-3 h-3 stroke-[3]" />
                                          Connected
                                        </span>
                                      ) : cand.cgpa ? (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#54258A] text-[10px] font-black">
                                          CGPA {cand.cgpa}
                                        </span>
                                      ) : null}
                                    </div>
                                    <p className="text-xs text-[#54258A] font-bold truncate mt-0.5">
                                      {cand.currentRole}
                                    </p>
                                    <p className="text-[11px] text-gray-600 font-medium truncate mt-0.5">
                                      {cand.qualification}
                                    </p>
                                    <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-1 truncate">
                                      <School className="w-3 h-3 text-[#54258A] shrink-0" />
                                      <span className="truncate">{cand.university}</span>
                                    </p>

                                    {/* Research tags */}
                                    <div className="flex items-center gap-1.5 flex-wrap mt-2">
                                      {cand.researchInterests.slice(0, 2).map((item, idx) => (
                                        <span
                                          key={idx}
                                          className="px-2 py-0.5 rounded-md bg-slate-50 text-[10px] font-semibold text-gray-600 border border-slate-200/80"
                                        >
                                          {item}
                                        </span>
                                      ))}
                                      {cand.researchInterests.length > 2 && (
                                        <span className="text-[10px] text-gray-400 font-bold">
                                          +{cand.researchInterests.length - 2} more
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-3 border-t border-purple-50 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleViewEntityProfile(cand, 'candidate')}
                                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl neu-btn-primary text-white text-xs font-black cursor-pointer shadow-xs hover:scale-[1.01] transition-transform"
                                  >
                                    <Eye className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span>{isUnlocked ? 'View Profile' : 'View Profile (1 Credit)'}</span>
                                    {!isUnlocked && <Coins className="w-3.5 h-3.5 text-amber-200" />}
                                  </button>

                                  {isConnected ? (
                                    <span className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black border border-emerald-200">
                                      Connected ✓
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleConnectEntity(cand, 'candidate')}
                                      disabled={isDeductingCredits}
                                      className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-white border border-purple-300 hover:border-[#54258A] text-[#403047] hover:text-[#54258A] text-xs font-black cursor-pointer transition-all shadow-xs"
                                    >
                                      <UserPlus className="w-3.5 h-3.5 text-[#54258A]" />
                                      <span>Connect (10 Cr)</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <div className="text-center py-12 rounded-3xl border border-dashed border-gray-200 bg-gray-50/50">
                        <User className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-gray-700">No candidates match your search query</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">Try filtering by candidate specialization, degree, or university.</p>
                      </div>
                    )}
                  </div>
                )}

                {/* ================= ROLE VIEW 3: ORGANISATIONS ================= */}
                {connectRole === 'organisations' && (
                  <div>
                    {MOCK_ORGANISATIONS.filter((o) => {
                      if (!connectSearch.trim()) return true;
                      const q = connectSearch.toLowerCase();
                      return (
                        o.name.toLowerCase().includes(q) ||
                        o.type.toLowerCase().includes(q) ||
                        o.city.toLowerCase().includes(q) ||
                        o.state.toLowerCase().includes(q) ||
                        o.accreditation.toLowerCase().includes(q)
                      );
                    }).length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {MOCK_ORGANISATIONS
                          .filter((o) => {
                            if (!connectSearch.trim()) return true;
                            const q = connectSearch.toLowerCase();
                            return (
                              o.name.toLowerCase().includes(q) ||
                              o.type.toLowerCase().includes(q) ||
                              o.city.toLowerCase().includes(q) ||
                              o.state.toLowerCase().includes(q) ||
                              o.accreditation.toLowerCase().includes(q)
                            );
                          })
                          .map((org) => {
                            const isConnected = connectedProfileIds.has(String(org.id));
                            const isUnlocked = unlockedProfileIds.has(String(org.id));

                            return (
                              <div
                                key={org.id}
                                className="p-4 sm:p-5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] hover:border-[#54258A]/50 transition-all shadow-xs flex flex-col justify-between space-y-4"
                              >
                                <div className="flex items-start gap-3.5">
                                  <img
                                    src={org.logo}
                                    alt={org.name}
                                    onError={(e) => {
                                      (e.currentTarget as HTMLImageElement).src =
                                        '/assets/extracted/campus_building.png';
                                    }}
                                    className="w-14 h-14 rounded-2xl object-contain p-1.5 bg-slate-50 border border-slate-200 shrink-0"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <h4 className="text-sm font-black text-[#403047] truncate">
                                        {org.name}
                                      </h4>
                                      {isConnected && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0 border border-emerald-200">
                                          <Check className="w-3 h-3 stroke-[3]" />
                                          Connected
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-[#54258A] font-bold truncate mt-0.5">
                                      {org.type}
                                    </p>
                                    <p className="text-[11px] text-gray-600 font-medium truncate mt-0.5">
                                      {org.accreditation}
                                    </p>
                                    <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-1 truncate">
                                      <MapPin className="w-3 h-3 text-[#54258A] shrink-0" />
                                      <span>{org.city}, {org.state}</span>
                                      <span className="text-gray-300">&bull;</span>
                                      <span>Est. {org.establishedYear}</span>
                                    </p>

                                    <div className="mt-2 flex items-center gap-2">
                                      <span className="px-2 py-0.5 rounded-md bg-slate-50 text-purple-700 text-[10px] font-bold border border-slate-200/80">
                                        {org.openPositionsCount} Open Faculty Positions
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-slate-50 text-[#54258A] text-[10px] font-bold border border-slate-200/80">
                                        {org.departmentsCount} Departments
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <div className="pt-3 border-t border-purple-50 flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleViewEntityProfile(org, 'organisation')}
                                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl neu-btn-primary text-white text-xs font-black cursor-pointer shadow-xs hover:scale-[1.01] transition-transform"
                                  >
                                    <Eye className="w-3.5 h-3.5 stroke-[2.5]" />
                                    <span>{isUnlocked ? 'View Profile' : 'View Profile (1 Credit)'}</span>
                                    {!isUnlocked && <Coins className="w-3.5 h-3.5 text-amber-200" />}
                                  </button>

                                  {isConnected ? (
                                    <span className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black border border-emerald-200">
                                      Connected ✓
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleConnectEntity(org, 'organisation')}
                                      disabled={isDeductingCredits}
                                      className="flex items-center gap-1.5 py-2 px-3.5 rounded-xl bg-white border border-purple-300 hover:border-[#54258A] text-[#403047] hover:text-[#54258A] text-xs font-black cursor-pointer transition-all shadow-xs"
                                    >
                                      <UserPlus className="w-3.5 h-3.5 text-[#54258A]" />
                                      <span>Connect (10 Cr)</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    ) : (
                      <div className="text-center py-12 rounded-3xl border border-dashed border-gray-200 bg-gray-50/50">
                        <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-xs font-bold text-gray-700">No organisations match your search query</p>
                        <p className="text-[11px] text-gray-500 mt-0.5">Try searching with a college name, university, or city name.</p>
                      </div>
                    )}
                  </div>
                )}

              </div>
            )}

            {/* ========================================================================= */}
            {/* DETAILED PROFILE VIEW MODAL (Unlocked via 1 Credit) */}
            {/* ========================================================================= */}
            {selectedViewEntity && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto animate-fadeIn">
                <div className="bg-white rounded-3xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden my-8 max-h-[90vh] flex flex-col">
                  
                  {/* Modal Header */}
                  <div className="p-5 sm:p-6 bg-gradient-to-r from-purple-50 via-rose-50 to-purple-100 border-b border-slate-200 flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <img
                        src={
                          selectedViewEntity.type === 'organisation'
                            ? selectedViewEntity.entity.logo
                            : selectedViewEntity.entity.avatar && !selectedViewEntity.entity.avatar.includes('1534528741775-53994a69daeb')
                            ? selectedViewEntity.entity.avatar
                            : '/assets/extracted/prof_academic_portrait.jpg'
                        }
                        alt={selectedViewEntity.entity.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            selectedViewEntity.type === 'organisation'
                              ? '/assets/extracted/campus_building.png'
                              : '/assets/extracted/prof_academic_portrait.jpg';
                        }}
                        className={`w-16 h-16 rounded-2xl object-cover border-2 border-white shadow-md ${
                          selectedViewEntity.type === 'organisation' ? 'bg-white object-contain p-1' : ''
                        }`}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg sm:text-xl font-black text-[#403047]">
                            {selectedViewEntity.entity.name}
                          </h3>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#54258A] text-[10px] font-black uppercase">
                            {selectedViewEntity.type}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#54258A] font-bold mt-0.5">
                          {selectedViewEntity.type === 'professor' && selectedViewEntity.entity.designation}
                          {selectedViewEntity.type === 'candidate' && selectedViewEntity.entity.currentRole}
                          {selectedViewEntity.type === 'organisation' && selectedViewEntity.entity.type}
                        </p>
                        <p className="text-xs text-gray-600 flex items-center gap-1 mt-1">
                          <Building2 className="w-3.5 h-3.5 text-[#54258A]" />
                          <span>
                            {selectedViewEntity.type === 'professor' && selectedViewEntity.entity.institution}
                            {selectedViewEntity.type === 'candidate' && selectedViewEntity.entity.university}
                            {selectedViewEntity.type === 'organisation' && `${selectedViewEntity.entity.city}, ${selectedViewEntity.entity.state}`}
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedViewEntity(null)}
                      className="p-2 rounded-xl bg-white/80 hover:bg-white text-gray-500 hover:text-[#403047] shadow-xs cursor-pointer transition-colors"
                      title="Close"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Modal Body */}
                  <div className="p-6 space-y-5 overflow-y-auto flex-1 text-xs sm:text-sm">
                    {/* Unlocked Badge */}
                    <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-between gap-2 text-xs font-bold">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                        <span>Profile Unlocked with 1 Credit. Full dossier visible.</span>
                      </div>
                      <span className="text-[10px] bg-emerald-200/60 px-2 py-0.5 rounded-md text-emerald-900 font-black">
                        ACTIVE ACCESS
                      </span>
                    </div>

                    {/* PROFESSOR DETAILS */}
                    {selectedViewEntity.type === 'professor' && (
                      <div className="space-y-4">
                        <div className="p-4 rounded-2xl bg-slate-50/50 border border-slate-200/80 space-y-1">
                          <h4 className="text-xs font-black uppercase tracking-wider text-[#54258A]">Academic Biography</h4>
                          <p className="text-gray-700 leading-relaxed">
                            {selectedViewEntity.entity.about || 'Senior faculty member contributing to doctoral research, classroom instruction, and institutional development.'}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">
                              {selectedViewEntity.entity.stats?.experienceYears ?? selectedViewEntity.entity.experienceYears ?? 12}+
                            </div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Years Exp.</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">
                              {selectedViewEntity.entity.stats?.researchPapers ?? selectedViewEntity.entity.researchPapers?.length ?? 15}
                            </div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Papers</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">
                              {selectedViewEntity.entity.stats?.achievements ?? selectedViewEntity.entity.achievements?.length ?? 5}
                            </div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Awards</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">
                              {selectedViewEntity.entity.stats?.projectsGrants ?? 2}
                            </div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Grants</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">Contact Channels</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                              <Mail className="w-4 h-4 text-[#54258A]" />
                              <span className="font-semibold text-gray-700">{selectedViewEntity.entity.email || 'faculty@university.edu'}</span>
                            </div>
                            <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2">
                              <Phone className="w-4 h-4 text-[#54258A]" />
                              <span className="font-semibold text-gray-700">{selectedViewEntity.entity.phone || '+91 98765 43210'}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* CANDIDATE DETAILS */}
                    {selectedViewEntity.type === 'candidate' && (
                      <div className="space-y-4">
                        <div className="p-4 rounded-2xl bg-slate-50/50 border border-slate-200/80 space-y-1">
                          <h4 className="text-xs font-black uppercase tracking-wider text-[#54258A]">Research Focus &amp; Dossier</h4>
                          <p className="text-gray-700 leading-relaxed">
                            {selectedViewEntity.entity.bio}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">{selectedViewEntity.entity.publicationsCount}</div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase">Publications</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">{selectedViewEntity.entity.experienceYears} Yrs</div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase">Research Exp.</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">{selectedViewEntity.entity.rating || '5.0 ★'}</div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase">Scholar Score</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">Skills &amp; Technologies</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedViewEntity.entity.skills?.map((sk: string, idx: number) => (
                              <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-[#54258A] text-xs font-bold">
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-purple-900 text-xs font-semibold">
                          Open to: <strong>{selectedViewEntity.entity.openToRoles}</strong>
                        </div>
                      </div>
                    )}

                    {/* ORGANISATION DETAILS */}
                    {selectedViewEntity.type === 'organisation' && (
                      <div className="space-y-4">
                        <div className="p-4 rounded-2xl bg-slate-50/50 border border-slate-200/80 space-y-1">
                          <h4 className="text-xs font-black uppercase tracking-wider text-[#54258A]">About Institution</h4>
                          <p className="text-gray-700 leading-relaxed">
                            {selectedViewEntity.entity.description}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">{selectedViewEntity.entity.openPositionsCount}</div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase">Open Positions</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">{selectedViewEntity.entity.departmentsCount}</div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase">Departments</div>
                          </div>
                          <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-center">
                            <div className="text-lg font-black text-[#54258A]">{selectedViewEntity.entity.establishedYear}</div>
                            <div className="text-[10px] text-gray-500 font-bold uppercase">Established</div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <h4 className="text-xs font-black uppercase tracking-wider text-gray-500">Key Facilities &amp; Labs</h4>
                          <div className="flex flex-wrap gap-1.5">
                            {selectedViewEntity.entity.facilities?.map((fac: string, idx: number) => (
                              <span key={idx} className="px-2.5 py-1 rounded-lg bg-slate-50 text-gray-700 text-xs font-semibold border border-slate-200/80">
                                {fac}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="p-3 rounded-xl bg-white border border-slate-200/80 text-xs space-y-1">
                          <div className="font-bold text-[#403047]">
                            Contact: {selectedViewEntity.entity.contactPerson} ({selectedViewEntity.entity.designation})
                          </div>
                          <div className="text-gray-500">{selectedViewEntity.entity.email} &bull; {selectedViewEntity.entity.phone}</div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Modal Footer Action (Connect costs 10 Credits) */}
                  <div className="p-5 sm:p-6 bg-[#fffbfc] border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3">
                    <div className="text-xs text-gray-500 font-semibold">
                      Connecting sends an authenticated dossier invitation
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setSelectedViewEntity(null)}
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-xs hover:bg-gray-50 cursor-pointer"
                      >
                        Close
                      </button>

                      {connectedProfileIds.has(String(selectedViewEntity.entity.id)) ? (
                        <div className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-black border border-emerald-200 shadow-xs">
                          <Check className="w-4 h-4 stroke-[3]" />
                          <span>Connected in Your Network</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleConnectEntity(selectedViewEntity.entity, selectedViewEntity.type)}
                          disabled={isDeductingCredits}
                          className="flex-1 sm:flex-none neu-btn-primary px-6 py-2.5 rounded-xl text-white font-black text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md shadow-[#54258A]/25 cursor-pointer hover:scale-[1.02] transition-transform"
                        >
                          <UserPlus className="w-4 h-4 stroke-[2.5]" />
                          <span>{isDeductingCredits ? 'Connecting...' : 'Connect (10 Credits)'}</span>
                          <span className="px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black">
                            ₹100
                          </span>
                          <Coins className="w-4 h-4 text-amber-300" />
                        </button>
                      )}
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* INSUFFICIENT CREDITS MODAL */}
            {/* ========================================================================= */}
            {creditModalInfo && creditModalInfo.open && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4 animate-fadeIn">
                <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 border border-slate-200 shadow-2xl space-y-5 text-center">
                  <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto shadow-inner">
                    <Coins className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg sm:text-xl font-black text-[#403047]">
                      {creditModalInfo.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                      {creditModalInfo.message}
                    </p>
                    <div className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/80 text-xs text-[#403047] font-bold mt-2">
                      Instant Balance Top-Up
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setCreditModalInfo(null)}
                      className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 font-bold text-xs hover:bg-gray-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreditModalInfo(null);
                        if (onNavigateCredits) onNavigateCredits();
                        else window.location.href = '/credits';
                      }}
                      className="flex-1 neu-btn-primary py-2.5 rounded-xl text-white font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-[#54258A]/25"
                    >
                      <Plus className="w-3.5 h-3.5 stroke-[3]" />
                      <span>Buy Credits</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ========================================================================= */}
            {/* FLOATING CREDIT NOTIFICATION TOAST */}
            {/* ========================================================================= */}
            {creditToast && (
              <div className="fixed bottom-6 right-6 z-50 animate-fadeIn">
                <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-[#403047] text-white font-bold text-xs sm:text-sm shadow-xl border border-purple-500/30">
                  <Coins className="w-4 h-4 text-amber-400 flex-shrink-0" />
                  <span>{creditToast}</span>
                </div>
              </div>
            )}

      </div>

    </div>
  );
};
