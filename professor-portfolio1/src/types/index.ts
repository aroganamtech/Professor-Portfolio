export interface DegreeRecord {
  id?: string;
  sNo?: number;
  degree: string;
  specialization?: string;
  field?: string;
  score?: string;
  institution: string;
  year: string | number;
  verified?: boolean;
}

export interface WorkRecord {
  id?: string;
  title?: string;
  designation?: string;
  department?: string;
  institution: string;
  duration?: string;
  isCurrent?: boolean;
  startYear?: string;
  endYear?: string;
  fromYear?: string | number;
  toYear?: string | number;
  current?: boolean;
  description?: string;
}

export interface AchievementRecord {
  id?: string;
  title: string;
  issuer: string;
  year: string | number;
  category?: string;
  description?: string;
  image?: string;
}

export interface ResearchPaperRecord {
  id?: string;
  sNo?: number;
  title: string;
  journal: string;
  year: string | number;
  doi?: string;
  link?: string;
  authors?: string;
  citations?: number;
  conference?: string;
}

export interface PresentationRecord {
  id?: string;
  sNo?: number;
  title: string;
  conference?: string;
  event?: string;
  location: string;
  year: string | number;
}

export interface ProjectGrantRecord {
  id?: string;
  sNo?: number;
  title: string;
  fundingAgency: string;
  amount: string;
  duration: string;
  type?: 'AI' | 'Health' | 'Campus' | 'General';
}

export interface PhotoRecord {
  id: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  url?: string;
  caption?: string;
}

export interface SocialLinks {
  linkedin?: string;
  googleScholar?: string;
  orcid?: string;
  researchGate?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'professor';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface DocumentUpload {
  id: string;
  name: string;
  size: string;
  type: string;
  uploadDate: string;
  url?: string;
}

export interface PrivacySettings {
  phoneVisibility?: 'show' | 'blur';
  emailVisibility?: 'show' | 'blur';
  publicVisibility?: boolean;
  showContactDetails?: boolean;
  allowDirectMessages?: boolean;
}

export interface Professor {
  id: string;
  userId?: string;
  username?: string;
  role?: 'faculty' | 'candidate' | 'organisation';
  approvalStatus?: 'Pending approval' | 'Approved' | 'Rejected';
  isDemo?: boolean;
  photo?: string;
  highestQualification?: string;
  fieldOfStudy?: string;
  skills?: string[];
  preferredLocation?: string;
  organisationType?: string;
  city?: string;
  state?: string;
  yearEstablished?: string;
  name: string;
  designation: string;
  shortRole: string;
  department: string;
  institution: string;
  location: string;
  avatar: string;
  bannerImage?: string;
  email: string;
  phone: string;
  languages: string[];
  gender: 'Male' | 'Female' | 'Other';
  degree: string;
  degreeDetail: string; // e.g. "PhD (CSE)"
  major?: 'CSE' | 'ECE' | 'EEE' | 'Mechanical' | 'Civil' | 'Other' | string;
  experienceYears: number;
  institutionsCount: number;
  hodSince?: string;
  researchInterests: string[];
  about: string;
  stats: {
    experienceYears: number;
    researchPapers: number;
    achievements: number;
    presentations: number;
    projectsGrants: number;
  };
  quickHighlights: string[];
  recentAchievements: AchievementRecord[];
  degreeInfo: DegreeRecord[];
  workingInfo: {
    experienceYears: number;
    institutionsCount: number;
    hodSince?: string;
    experiences: WorkRecord[];
  };
  achievements: AchievementRecord[];
  researchPapers: ResearchPaperRecord[];
  paperPresentations: PresentationRecord[];
  projectsGrants: ProjectGrantRecord[];
  photos: PhotoRecord[];
  socialProfiles: SocialLinks;
  isConnected?: boolean;
  connectionCount?: number;
  messages?: ChatMessage[];
  uploadedDocuments?: DocumentUpload[];
  password?: string;
  passwordHash?: string;
  countryCode?: string;
  maritalStatus?: string;
  linkedin?: string;
  isVerified?: boolean;
  credits?: number;
  creditsSpent?: number;
  plan?: 'Free Plan' | 'Beginner Plan' | 'Pro Plan';
  status?: 'Active' | 'Suspended';
  dob?: string;
  officialAddress?: string;
  yearsInCurrentRole?: string | number;
  coursesTaught?: number;
  studentsGuided?: number;
  ongoingProjects?: number;
  connectionStatus?: 'none' | 'pending' | 'accepted' | 'declined' | 'expired';
  phoneVisibility?: 'show' | 'blur';
  emailVisibility?: 'show' | 'blur';
  privacySettings?: PrivacySettings;
  tenthInfo?: {
    school: string;
    board: string;
    year: string;
    percentage?: string;
    state?: string;
    district?: string;
  };
  twelfthInfo?: {
    school: string;
    board: string;
    stream: string;
    year: string;
    percentage?: string;
    state?: string;
    district?: string;
  };
  diplomaInfo?: {
    diplomaName?: string;
    stream?: string;
    college?: string;
    board?: string;
    university?: string;
    year?: string;
    percentage?: string;
    state?: string;
    district?: string;
  };
  ugInfo?: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  secondUgInfo?: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  additionalUgInfo?: Array<{
    id?: string;
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  }>;
  pgInfo?: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  secondPgInfo?: {
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  };
  additionalPgInfo?: Array<{
    id?: string;
    degree: string;
    major: string;
    college: string;
    university: string;
    year: string;
    state?: string;
    district?: string;
  }>;
  doctorateInfo?: {
    status: 'Completed' | 'Pursuing' | 'Planning' | '';
    doctorateType?: string;
    otherDoctorateName?: string;
    major: string;
    college: string;
    university: string;
    year?: string;
    title?: string;
    state?: string;
    district?: string;
  };
}

export interface FilterState {
  searchQuery: string;
  degree: string[];
  major: string[];
  language: string[];
  gender: string[];
  sortBy: 'relevance' | 'experience' | 'papers' | 'name';
}

export type UserPlan = 'Free Plan' | 'Beginner Plan' | 'Pro Plan';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  timeFormatted: string;
  category: 'auth' | 'connection' | 'credit' | 'profile' | 'admin';
  eventType: 'LOGIN' | 'LOGOUT' | 'CONNECTED' | 'CREDIT_SPENT' | 'CREDIT_ADDED' | 'PROFILE_CUSTOMIZED' | 'PLAN_CHANGED' | 'SYSTEM';
  userName: string;
  userRole?: string;
  userId?: string;
  targetName?: string;
  targetRole?: string;
  targetId?: string;
  creditsSpent?: number;
  creditsBalance?: number;
  plan?: UserPlan | string;
  details: string;
}

export interface CustomPageButton {
  id: string;
  label: string;
  url?: string;
  actionType: 'link' | 'alert' | 'modal' | 'copy';
  actionValue?: string;
  style: 'pink' | 'white' | 'purple' | 'emerald' | 'amber' | 'secondary' | 'outline';
  icon?: string;
  badge?: string;
}

export interface CustomAdminPage {
  id: string;
  title: string;
  slug: string;
  icon: string;
  badge?: string;
  headline: string;
  description: string;
  contentMarkdown?: string;
  cards?: Array<{
    id: string;
    title: string;
    subtitle?: string;
    description: string;
    icon?: string;
    badge?: string;
    content?: string;
  }>;
  buttons: CustomPageButton[];
  createdAt: string;
}
