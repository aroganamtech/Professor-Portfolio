import { Professor } from '../types';
import { AccountRoleType } from './directoryAccess';

export interface DemoAccountClientSpec {
  id: string;
  role: AccountRoleType;
  displayName: string;
  username: string;
  password: string;
  initials: string;
  designation: string;
  shortRole: string;
  department: string;
  institution: string;
  location: string;
  email: string;
  about: string;
  plan: 'Free Plan' | 'Beginner Plan' | 'Pro Plan';
  credits: number;
  researchInterests: string[];
  quickHighlights: string[];
  experienceYears: number;
  degree?: string;
  degreeDetail?: string;
  major?: string;
  languages?: string[];
  gender?: 'Male' | 'Female' | 'Other';
  highestQualification?: string;
  fieldOfStudy?: string;
  skills?: string[];
  preferredLocation?: string;
  organisationType?: string;
  city?: string;
  state?: string;
  yearEstablished?: string;
}

export const DEMO_ACCOUNTS_DATA: DemoAccountClientSpec[] = [
  {
    id: 'demo-candidate-arun',
    role: 'candidate',
    displayName: 'Arun Kumar',
    username: 'arun.candidate',
    password: '111111',
    initials: 'AK',
    designation: 'PhD Research Scholar (CSE)',
    shortRole: 'Doctoral Candidate',
    department: 'Department of Computer Science and Engineering',
    institution: 'Anna University, Chennai',
    location: 'Chennai, Tamil Nadu',
    email: 'arun.kumar@research.edu',
    about: 'PhD candidate researching interpretable machine learning and healthcare diagnostics.',
    plan: 'Beginner Plan',
    credits: 30,
    researchInterests: ['Machine Learning', 'Healthcare AI', 'Explainable AI'],
    quickHighlights: ['GATE Qualified (99.1 percentile)', '4 IEEE Conference Papers'],
    experienceYears: 3,
    gender: 'Male',
    highestQualification: 'PhD',
    fieldOfStudy: 'Computer Science',
    skills: ['Machine Learning', 'Healthcare AI', 'Python'],
    preferredLocation: 'Chennai, Tamil Nadu'
  },
  {
    id: 'demo-candidate-priya',
    role: 'candidate',
    displayName: 'Priya Lakshmi',
    username: 'priya.candidate',
    password: '222222',
    initials: 'PL',
    designation: 'M.Tech AI & Data Science Graduate',
    shortRole: 'Research Candidate',
    department: 'School of Computing & Data Science',
    institution: 'PSG College of Technology',
    location: 'Coimbatore, Tamil Nadu',
    email: 'priya.lakshmi@research.edu',
    about: 'Postgraduate researcher seeking faculty mentorship and funded JRF positions in NLP.',
    plan: 'Free Plan',
    credits: 15,
    researchInterests: ['Natural Language Processing', 'Tamil LLM', 'Data Mining'],
    quickHighlights: ['University Gold Medalist', '2 Scopus Indexed Publications'],
    experienceYears: 2,
    gender: 'Female',
    highestQualification: 'M.Tech',
    fieldOfStudy: 'Data Science & NLP',
    skills: ['NLP', 'Tamil LLM', 'Data Mining'],
    preferredLocation: 'Coimbatore, Tamil Nadu'
  },
  {
    id: 'demo-candidate-vignesh',
    role: 'candidate',
    displayName: 'Vignesh S',
    username: 'vignesh.candidate',
    password: '333333',
    initials: 'VS',
    designation: 'Postdoctoral Fellow (Bioinformatics)',
    shortRole: 'Postdoctoral Candidate',
    department: 'Department of Biotechnology',
    institution: 'IIT Madras',
    location: 'Chennai, Tamil Nadu',
    email: 'vignesh.s@research.edu',
    about: 'Computational biologist focused on protein folding models and genomic pipelines.',
    plan: 'Beginner Plan',
    credits: 25,
    researchInterests: ['Bioinformatics', 'Computational Genomics', 'Deep Learning'],
    quickHighlights: ['SERB National Post-Doc Fellow', '7 Journal Publications'],
    experienceYears: 5,
    gender: 'Male',
    highestQualification: 'Postdoc',
    fieldOfStudy: 'Bioinformatics',
    skills: ['Bioinformatics', 'Genomics', 'Deep Learning'],
    preferredLocation: 'Chennai, Tamil Nadu'
  },
  {
    id: 'demo-faculty-ramesh',
    role: 'faculty',
    displayName: 'Dr. Ramesh Kumar',
    username: 'ramesh.faculty',
    password: '111111',
    initials: 'RK',
    designation: 'Professor & Head of Department',
    shortRole: 'Professor & HOD',
    department: 'Department of Computer Science and Engineering',
    institution: 'Anna University Chennai',
    location: 'Chennai, Tamil Nadu',
    email: 'ramesh.kumar@annauniv.edu',
    about: 'Professor and HOD with 15+ years of experience in teaching, research, and academic leadership in AI & Healthcare.',
    plan: 'Pro Plan',
    credits: 50,
    researchInterests: ['Artificial Intelligence', 'Machine Learning', 'Healthcare AI'],
    quickHighlights: ['15+ Years Academic Leadership', '45+ Peer-Reviewed Publications'],
    experienceYears: 15,
    degree: 'PhD',
    degreeDetail: 'PhD (Computer Science & Engineering)',
    major: 'CSE',
    languages: ['Tamil', 'English', 'Hindi'],
    gender: 'Male'
  },
  {
    id: 'demo-faculty-selvi',
    role: 'faculty',
    displayName: 'Dr. Selvi Murugan',
    username: 'selvi.faculty',
    password: '222222',
    initials: 'SM',
    designation: 'Associate Professor',
    shortRole: 'Associate Professor',
    department: 'Department of Electronics & Communication',
    institution: 'NIT Tiruchirappalli',
    location: 'Tiruchirappalli, Tamil Nadu',
    email: 'selvi.murugan@nitt.edu',
    about: 'Associate Professor specializing in VLSI Design, Low-Power Embedded Systems, and IoT architectures.',
    plan: 'Beginner Plan',
    credits: 40,
    researchInterests: ['VLSI Design', 'Embedded Systems', 'Edge IoT'],
    quickHighlights: ['DST Funded Principal Investigator', '28 SCI Journal Papers'],
    experienceYears: 11,
    degree: 'PhD',
    degreeDetail: 'PhD (VLSI & Embedded Systems)',
    major: 'ECE',
    languages: ['Tamil', 'English'],
    gender: 'Female'
  },
  {
    id: 'demo-faculty-karthikeyan',
    role: 'faculty',
    displayName: 'Dr. Karthikeyan R',
    username: 'karthikeyan.faculty',
    password: '333333',
    initials: 'KR',
    designation: 'Professor of Data Science',
    shortRole: 'Professor',
    department: 'School of Computer Science & Engineering',
    institution: 'VIT Vellore',
    location: 'Vellore, Tamil Nadu',
    email: 'karthikeyan.r@vit.ac.in',
    about: 'Professor leading distributed systems and cloud-native big data analytics research.',
    plan: 'Pro Plan',
    credits: 60,
    researchInterests: ['Distributed Systems', 'Big Data Analytics', 'Cloud Security'],
    quickHighlights: ['3 Granted Patents', '18 PhD Scholars Guided'],
    experienceYears: 16,
    degree: 'M.E.',
    degreeDetail: 'M.E. (Computer Science & Data Engineering)',
    major: 'CSE',
    languages: ['Tamil', 'English'],
    gender: 'Male'
  },
  {
    id: 'demo-org-srimurugan',
    role: 'organisation',
    displayName: 'Sri Murugan Engineering College',
    username: 'srimurugan.org',
    password: '111111',
    initials: 'SM',
    designation: 'Dean of Faculty Recruitment & Academic Affairs',
    shortRole: 'NAAC A+ Accredited Engineering College',
    department: 'Institutional Recruitment Cell',
    institution: 'Sri Murugan Engineering College',
    location: 'Chennai, Tamil Nadu',
    email: 'recruitment@srimurugan.edu.in',
    about: 'Autonomous engineering institution hiring Professors, Associate Professors, and Research Fellows across CSE, ECE, and AI.',
    plan: 'Pro Plan',
    credits: 80,
    researchInterests: ['Faculty Recruitment', 'NAAC Accreditation', 'Industry R&D'],
    quickHighlights: ['NAAC Grade A+', 'NBA Accredited Programs'],
    experienceYears: 25,
    organisationType: 'College',
    city: 'Chennai',
    state: 'Tamil Nadu',
    yearEstablished: '1999'
  },
  {
    id: 'demo-org-annai',
    role: 'organisation',
    displayName: 'Annai Arts and Science College',
    username: 'annai.org',
    password: '222222',
    initials: 'AA',
    designation: 'Principal & Academic Hiring Desk',
    shortRole: 'Autonomous Arts & Science Institution',
    department: 'Academic Administration',
    institution: 'Annai Arts and Science College',
    location: 'Madurai, Tamil Nadu',
    email: 'hr@annaicollege.edu.in',
    about: 'Premier autonomous college connecting with qualified faculty and doctoral candidates in sciences and humanities.',
    plan: 'Beginner Plan',
    credits: 50,
    researchInterests: ['Higher Education', 'Research Grants', 'Faculty Development'],
    quickHighlights: ['NIRF Ranked College', 'UGC Autonomous Status'],
    experienceYears: 30,
    organisationType: 'College',
    city: 'Madurai',
    state: 'Tamil Nadu',
    yearEstablished: '1994'
  },
  {
    id: 'demo-org-chennaitech',
    role: 'organisation',
    displayName: 'Chennai Tech Solutions',
    username: 'chennaitech.org',
    password: '333333',
    initials: 'CT',
    designation: 'Director of Academic Partnerships & R&D',
    shortRole: 'Enterprise R&D Partner',
    department: 'Research & University Relations',
    institution: 'Chennai Tech Solutions',
    location: 'Chennai, Tamil Nadu',
    email: 'campus@chennaitech.in',
    about: 'Deep-tech R&D organisation sponsoring university research labs and hiring postdoctoral AI researchers.',
    plan: 'Pro Plan',
    credits: 100,
    researchInterests: ['Sponsored Research', 'AI Engineering', 'Joint Patents'],
    quickHighlights: ['12 University MoUs', 'Applied AI Research Lab'],
    experienceYears: 14,
    organisationType: 'Company',
    city: 'Chennai',
    state: 'Tamil Nadu',
    yearEstablished: '2010'
  }
];

export function toDemoProfessorProfile(spec: DemoAccountClientSpec): Professor {
  return {
    id: spec.id,
    userId: spec.id,
    username: spec.username,
    name: spec.displayName,
    role: spec.role,
    isDemo: true,
    approvalStatus: spec.role === 'organisation' ? 'Approved' : undefined,
    designation: spec.designation,
    shortRole: spec.shortRole,
    department: spec.department,
    institution: spec.institution,
    location: spec.location,
    avatar: '',
    photo: '',
    email: spec.email,
    phone: '',
    languages: spec.languages || ['English', 'Tamil'],
    gender: spec.gender || 'Male',
    degree: spec.degree || (spec.role === 'organisation' ? 'Accredited Institution' : 'PhD'),
    degreeDetail: spec.degreeDetail || spec.shortRole,
    major: spec.major || spec.department,
    highestQualification: spec.highestQualification,
    fieldOfStudy: spec.fieldOfStudy,
    skills: spec.skills,
    preferredLocation: spec.preferredLocation,
    organisationType: spec.organisationType,
    city: spec.city,
    state: spec.state,
    yearEstablished: spec.yearEstablished,
    experienceYears: spec.experienceYears,
    institutionsCount: 2,
    researchInterests: spec.researchInterests,
    about: spec.about,
    credits: spec.credits,
    creditsSpent: 5,
    plan: spec.plan,
    stats: {
      experienceYears: spec.experienceYears,
      researchPapers: spec.role === 'faculty' ? 32 : spec.role === 'candidate' ? 4 : 18,
      achievements: 6,
      presentations: 12,
      projectsGrants: 3
    },
    quickHighlights: spec.quickHighlights,
    recentAchievements: [],
    degreeInfo: [],
    workingInfo: { experienceYears: spec.experienceYears, institutionsCount: 2, experiences: [] },
    achievements: [],
    researchPapers: [],
    paperPresentations: [],
    projectsGrants: [],
    photos: [],
    socialProfiles: {}
  };
}
