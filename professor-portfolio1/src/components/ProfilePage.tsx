import React, { useState, useEffect, useRef } from 'react';
import {
  Home,
  ChevronRight,
  Building2,
  MapPin,
  GraduationCap,
  BookOpen,
  Award,
  Users,
  Layers,
  User,
  Briefcase,
  FileText,
  Image as ImageIcon,
  Mail,
  Download,
  Share2,
  CheckCircle,
  ChevronLeft,
  Calendar,
  School,
  Cpu,
  HeartPulse,
  ExternalLink,
  LayoutDashboard,
  X,
  Phone,
  Eye,
  EyeOff,
  Lock,
  Network,
  Coins,
  ChevronDown,
  UserCog,
  Check,
  Shield,
  Clock,
  MoreHorizontal
} from 'lucide-react';
import { Professor } from '../types';
import { generateProfessorCV } from '../utils/pdfGenerator';
import { ConnectOneDashboard } from './ConnectOneDashboard';
import { authHeaders } from '../utils/authService';
import {
  fetchConnectionRequestStatusFromFirestore,
  saveConnectionRequestToFirestore,
  logCreditHistoryToFirestore
} from '../utils/firebase';

interface ProfilePageProps {
  professor: Professor;
  currentUser?: Professor | null;
  onUpdateCredits?: (newCredits: number) => Promise<void> | void;
  onNavigateHome: () => void;
  onNavigateDirectory: () => void;
  onNavigateDegreePage: () => void;
  onNavigateMessage: (prof: Professor) => void;
  onToggleConnect: (profId: string) => void;
  onNavigateDashboard?: () => void;
  onNavigateCredits?: () => void;
  isCurrentUser?: boolean;
  isViewingFromAdmin?: boolean;
  onNavigateAdmin?: () => void;
}

function maskEmailValue(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '••••@••••';
  return `${local[0]}****@${domain}`;
}

function maskPhoneValue(phone: string): string {
  const digits = phone.trim();
  if (digits.length < 6) return '••••••';
  return `${digits.slice(0, 6)}*** *****`;
}

export const ProfilePage: React.FC<ProfilePageProps> = ({
  professor,
  currentUser,
  onUpdateCredits,
  onNavigateHome,
  onNavigateDirectory,
  onNavigateDegreePage,
  onNavigateMessage,
  onToggleConnect,
  onNavigateDashboard,
  onNavigateCredits,
  isCurrentUser,
  isViewingFromAdmin,
  onNavigateAdmin
}) => {
  const [activeTab, setActiveTab] = useState<string>('personal-info');
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [ownerPreviewReveal, setOwnerPreviewReveal] = useState(false);
  const [showConnectOneDashboard, setShowConnectOneDashboard] = useState(false);
  const [customizeDropdownOpen, setCustomizeDropdownOpen] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'none' | 'pending' | 'accepted' | 'declined' | 'expired'>(
    professor.isConnected ? 'accepted' : professor.connectionStatus || 'none'
  );
  const [showConnectConfirmModal, setShowConnectConfirmModal] = useState(false);
  const [showInsufficientCreditsModal, setShowInsufficientCreditsModal] = useState(false);
  const [isSubmittingConnect, setIsSubmittingConnect] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const customizeDropdownRef = useRef<HTMLDivElement>(null);
  const mobileMoreRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (customizeDropdownRef.current && !customizeDropdownRef.current.contains(e.target as Node)) {
        setCustomizeDropdownOpen(false);
      }
      if (mobileMoreRef.current && !mobileMoreRef.current.contains(e.target as Node)) {
        setMobileMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  // Load persisted connection status (backend -> Firestore) & handle refunds if declined/expired
  useEffect(() => {
    if (professor.isConnected) {
      setConnectionStatus('accepted');
      return;
    }
    if (!currentUser?.id || isCurrentUser) return;
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(`/api/professors/${encodeURIComponent(professor.id)}/connection-status`, {
          headers: authHeaders()
        });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (mounted && data.status) {
            setConnectionStatus(data.status);
            if (data.status === 'declined' || data.status === 'expired') {
              showToast('Connection request was declined or expired. 10 credits refunded.');
            }
            return;
          }
        }
      } catch {}
      const fsStatus = await fetchConnectionRequestStatusFromFirestore(currentUser.id, professor.id);
      if (mounted) {
        setConnectionStatus(fsStatus);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [professor.id, professor.isConnected, currentUser?.id, isCurrentUser]);

  // Scroll active tab into view horizontally on smaller screens
  useEffect(() => {
    tabRefs.current[activeTab]?.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
  }, [activeTab]);

  // Check if contact info should be blurred based on professor privacy settings
  const isEmailBlurred = (() => {
    if (professor.emailVisibility === 'blur') return true;
    if (professor.privacySettings?.emailVisibility === 'blur') return true;
    if (professor.emailVisibility === 'show') return false;
    if (professor.privacySettings?.emailVisibility === 'show') return false;
    try {
      const saved = localStorage.getItem(`prof_settings_${professor.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.emailVisibility === 'blur') return true;
        if (parsed.emailVisibility === 'show') return false;
      }
    } catch {}
    if (isCurrentUser) {
      try {
        const savedUser = sessionStorage.getItem('prof_portfolio_user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed.emailVisibility === 'blur') return true;
          if (parsed.emailVisibility === 'show') return false;
        }
      } catch {}
    }
    return false;
  })();

  const isPhoneBlurred = (() => {
    if (professor.phoneVisibility === 'blur') return true;
    if (professor.privacySettings?.phoneVisibility === 'blur') return true;
    if (professor.phoneVisibility === 'show') return false;
    if (professor.privacySettings?.phoneVisibility === 'show') return false;
    try {
      const saved = localStorage.getItem(`prof_settings_${professor.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.phoneVisibility === 'blur') return true;
        if (parsed.phoneVisibility === 'show') return false;
      }
    } catch {}
    if (isCurrentUser) {
      try {
        const savedUser = sessionStorage.getItem('prof_portfolio_user');
        if (savedUser) {
          const parsed = JSON.parse(savedUser);
          if (parsed.phoneVisibility === 'blur') return true;
          if (parsed.phoneVisibility === 'show') return false;
        }
      } catch {}
    }
    return false;
  })();

  const isConnectionAccepted = Boolean(professor.isConnected) || connectionStatus === 'accepted';
  const isConnectionPending = connectionStatus === 'pending';

  // Owner always sees full details; connected visitors see full details; others see masked values
  const canViewEmail = Boolean(isCurrentUser) || isConnectionAccepted || ownerPreviewReveal;
  const canViewPhone = Boolean(isCurrentUser) || isConnectionAccepted || ownerPreviewReveal;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: `${professor.name} - Professor Portfolio`,
          text: `Explore the academic portfolio of ${professor.name}, ${professor.designation} at ${professor.institution}.`,
          url: window.location.href
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('Profile URL copied to clipboard!');
    }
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

  const userCredits = currentUser?.credits ?? 0;

  const handleConnectClick = () => {
    onToggleConnect(professor.id);
    showToast(professor.isConnected ? 'Connection removed' : 'Connected with professor successfully!');
    if (isSubmittingConnect || isConnectionPending || isConnectionAccepted) return;
    if (!currentUser) {
      setShowInsufficientCreditsModal(true);
      return;
    }
    if (userCredits < 10) {
      setShowInsufficientCreditsModal(true);
      return;
    }
    setShowConnectConfirmModal(true);
  };

  const handleConfirmConnect = async () => {
    if (isSubmittingConnect || isConnectionPending || isConnectionAccepted || !currentUser) return;
    if (userCredits < 10) {
      setShowConnectConfirmModal(false);
      setShowInsufficientCreditsModal(true);
      return;
    }

    setIsSubmittingConnect(true);
    try {
      let nextBalance = userCredits - 10;
      let handledByApi = false;

      try {
        const res = await fetch(`/api/professors/${encodeURIComponent(professor.id)}/connect-request`, {
          method: 'POST',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ currentCredits: userCredits })
        });
        const ct = res.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          const data = await res.json();
          if (!res.ok) {
            if (res.status === 409) {
              setConnectionStatus(data.status || 'pending');
              setShowConnectConfirmModal(false);
              showToast(data.error || 'Connection request already sent.');
              return;
            }
            if (res.status === 400) {
              setShowConnectConfirmModal(false);
              setShowInsufficientCreditsModal(true);
              return;
            }
            throw new Error(data.error || 'Failed to send connection request.');
          }
          nextBalance = data.credits ?? nextBalance;
          handledByApi = true;
        }
      } catch (err: any) {
        if (err?.message && !err.message.includes('fetch') && !err.message.includes('JSON')) {
          throw err;
        }
      }

      if (!handledByApi) {
        await saveConnectionRequestToFirestore(currentUser.id, professor.id, 'pending');
        await logCreditHistoryToFirestore({
          user_id: currentUser.id,
          professor_id: professor.id,
          amount: -10,
          reason: 'Connection request',
          timestamp: new Date().toISOString()
        });
      }

      if (onUpdateCredits) {
        await onUpdateCredits(nextBalance);
      }
      setConnectionStatus('pending');
      setShowConnectConfirmModal(false);
      showToast('Connection request sent. 10 credits deducted.');
    } catch (err: any) {
      showToast(err?.message || 'Unable to send connection request.');
    } finally {
      setIsSubmittingConnect(false);
    }
  };

  // Smooth scroll helper
  const scrollToSection = (sectionId: string, tabName: string) => {
    setActiveTab(tabName);
    const element = document.getElementById(sectionId);
    if (element) {
      const yOffset = -315; // offset for sticky navbar + frozen hero banner & tab bar
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Track active section on scroll without layout shift
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const sections = [
            { id: 'section-personal-info', tab: 'personal-info' },
            { id: 'section-degree-info', tab: 'degree-info' },
            { id: 'section-working-info', tab: 'working-info' },
            { id: 'section-achievements', tab: 'achievements' },
            { id: 'section-papers', tab: 'papers' },
            { id: 'section-photos', tab: 'photos' }
          ];

          const scrollPosition = window.scrollY + 325;

          for (let i = sections.length - 1; i >= 0; i--) {
            const el = document.getElementById(sections[i].id);
            if (el) {
              const rect = el.getBoundingClientRect();
              const elTop = rect.top + window.scrollY;
              if (elTop <= scrollPosition) {
                setActiveTab((prev) => (prev !== sections[i].tab ? sections[i].tab : prev));
                break;
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isMeena = professor.id === 'dr-meena-r';
  const safeAvatar = isMeena
    ? '/assets/extracted/meena_circle_avatar.png'
    : professor.avatar && !professor.avatar.includes('1534528741775-53994a69daeb')
    ? professor.avatar
    : '/assets/extracted/prof_academic_portrait.jpg';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-5 space-y-5">
      
      {/* Toast Notification (Light Neumorphic) */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 neu-raised bg-white text-[#403047] px-5 py-3 rounded-2xl shadow-xl flex items-center gap-3 border border-slate-200 animate-fadeIn">
          <CheckCircle className="w-5 h-5 text-emerald-600" />
          <span className="text-xs font-bold">{toastMessage}</span>
        </div>
      )}

      {/* 1. BREADCRUMB */}
      <nav className="flex items-center justify-between gap-2 text-xs font-medium text-gray-500">
        <div className="flex items-center gap-2">
          <button
            onClick={onNavigateHome}
            className="flex items-center gap-1.5 text-gray-600 hover:text-[#54258A] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#54258A]" />
            <span>Home</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <button
            onClick={onNavigateDirectory}
            className="hover:text-[#54258A] transition-colors cursor-pointer"
          >
            Professors
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <span className="font-bold text-[#403047]">{professor.name}</span>
        </div>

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
      </nav>

      {/* 2 & 3. COMPACT HERO BANNER & TAB NAVIGATION */}
      <div className="md:sticky md:top-20 z-30 space-y-2 bg-white/95 backdrop-blur-md">
        
        {/* COMPACT HERO BANNER CARD (~125-140px) */}
        <div className="relative bg-white border border-[#EAE6ED] px-4 py-3 rounded-xl overflow-hidden">
          
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 pb-2.5 border-b border-[#EAE6ED]">
            {/* Avatar (52px) and Compact Info */}
            <div className="flex flex-row items-center gap-3">
              <div className="relative flex-shrink-0 w-[52px] h-[52px]">
                <div className="w-full h-full rounded-full overflow-hidden border border-[#EAE6ED]">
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
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[22px] font-bold text-[#403047] tracking-tight leading-tight">
                    {professor.name}
                  </h1>
                  <span className="inline-flex px-2 py-0.5 rounded-md text-[12px] font-semibold bg-[#FAF9FC] text-[#54258A] border border-[#EAE6ED]">
                    {professor.designation}
                  </span>
                </div>
                {professor.department && (
                  <p className="text-[13px] font-medium text-[#54258A]">
                    {professor.department}
                  </p>
                )}
                {(professor.institution || professor.location) && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#625568]">
                    {professor.institution && (
                      <span className="flex items-center gap-1 font-medium text-[#403047]">
                        <Building2 className="w-3.5 h-3.5 text-[#54258A]" />
                        {professor.institution}
                      </span>
                    )}
                    {professor.institution && professor.location && (
                      <span className="text-[#EAE6ED]">|</span>
                    )}
                    {professor.location && (
                      <span className="flex items-center gap-1 text-[#625568]">
                        <MapPin className="w-3.5 h-3.5 text-[#54258A]" />
                        {professor.location}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons: Context-Aware, Consistent 34px Height, 8px Radius */}
            {/* Action Buttons: Context-Aware, Desktop Row Unchanged, Mobile Responsive */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto relative z-20">
              {isCurrentUser ? (
                <>
                  {/* Own Profile: Edit Profile */}
                  {onNavigateDashboard && (
                    <button
                      type="button"
                      onClick={onNavigateDashboard}
                      className="btn-secondary btn-sm w-full md:w-auto cursor-pointer focus-visible:outline-2 focus-visible:outline-[#54258A] focus-visible:outline-offset-2"
                    >
                      <User className="w-3.5 h-3.5 text-[#54258A]" />
                      <span>Edit Profile</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  {/* Connect / Request Sent / Connected Button */}
                  <button
                    type="button"
                    onClick={handleConnectClick}
                    disabled={isConnectionPending || isSubmittingConnect}
                    className={`${
                      isConnectionAccepted
                        ? 'btn-tertiary'
                        : isConnectionPending
                        ? 'bg-slate-100 border border-[#D8D4DF] text-[#524959] rounded-[8px] px-3 h-[34px] inline-flex items-center justify-center gap-1.5 text-xs font-semibold cursor-not-allowed'
                        : 'btn-primary'
                    } ${!isConnectionPending ? 'btn-sm cursor-pointer' : ''} w-full md:w-auto focus-visible:outline-2 focus-visible:outline-[#54258A] focus-visible:outline-offset-2`}
                  >
                    {isConnectionAccepted ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Connected</span>
                      </>
                    ) : isConnectionPending ? (
                      <>
                        <Clock className="w-3.5 h-3.5 text-[#524959]" />
                        <span>Request Sent</span>
                      </>
                    ) : (
                      <>
                        <Users className="w-3.5 h-3.5" />
                        <span>Connect</span>
                      </>
                    )}
                  </button>

                  {/* Message Button (Locked until connection is accepted) */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isConnectionAccepted) {
                        onNavigateMessage(professor);
                      } else {
                        showToast('Connect with this professor to send a message.');
                      }
                    }}
                    disabled={!isConnectionAccepted}
                    title={isConnectionAccepted ? 'Send a message' : 'Connect to send a message'}
                    className={`btn-tertiary btn-sm w-full md:w-auto focus-visible:outline-2 focus-visible:outline-[#54258A] focus-visible:outline-offset-2 ${
                      isConnectionAccepted
                        ? 'cursor-pointer'
                        : 'opacity-70 cursor-not-allowed text-[#524959]'
                    }`}
                  >
                    {isConnectionAccepted ? (
                      <Mail className="w-3.5 h-3.5 text-[#54258A]" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-[#524959]" />
                    )}
                    <span>Message</span>
                  </button>

                  {/* Download CV Button (Desktop) */}
                  <button
                    type="button"
                    onClick={handleDownloadCV}
                    className="hidden md:inline-flex btn-secondary btn-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#54258A] focus-visible:outline-offset-2"
                  >
                    <Download className="w-3.5 h-3.5 text-[#54258A]" />
                    <span>Download CV</span>
                  </button>
                </>
              )}

              {/* Share Icon-Only Button (Desktop) */}
              <button
                type="button"
                onClick={handleShare}
                className="hidden md:flex w-8 h-8 rounded-[8px] btn-tertiary items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-[#54258A] focus-visible:outline-offset-2"
                title="Share Profile"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>

              {/* Refined Social Profile Icons (28px, rounded-[8px], subtle brand colors) */}
              {/* Mobile "..." Overflow Menu for Download CV & Share */}
              <div className="relative md:hidden" ref={mobileMoreRef}>
                <button
                  type="button"
                  onClick={() => setMobileMoreOpen((v) => !v)}
                  className="btn-tertiary btn-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-[#54258A] focus-visible:outline-offset-2"
                  aria-label="More profile actions"
                  title="More actions"
                >
                  <MoreHorizontal className="w-4 h-4 text-[#54258A]" />
                  <span>More</span>
                </button>
                {mobileMoreOpen && (
                  <div className="absolute left-0 mt-1.5 w-44 rounded-xl bg-white border border-[#EAE6ED] p-1.5 z-40 space-y-1">
                    {!isCurrentUser && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMoreOpen(false);
                          handleDownloadCV();
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#403047] hover:bg-[#F2EDF8] hover:text-[#54258A] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#54258A]" />
                        <span>Download CV</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        handleShare();
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#403047] hover:bg-[#F2EDF8] hover:text-[#54258A] cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#54258A]" />
                      <span>Share Profile</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Refined Social Profile Brand Icons (28px, rounded-[8px], tooltips, target _blank) */}
              {professor.socialProfiles && (
                <div className="flex items-center gap-1.5 pl-1.5 border-l border-[#E5E7EB]">
                  {(professor.socialProfiles.linkedin || professor.linkedin) && (
                    <a
                      href={professor.socialProfiles.linkedin || professor.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-7 h-7 rounded-[8px] bg-[#FAF9FC] border border-[#E5E7EB] text-[#0A66C2] flex items-center justify-center hover:border-[#0A66C2] hover:bg-[#EEF6FD] transition-colors focus-visible:outline-2 focus-visible:outline-[#54258A]"
                      title="LinkedIn"
                      aria-label="LinkedIn"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                    </a>
                  )}
                  {professor.socialProfiles.googleScholar && (
                    <a
                      href={professor.socialProfiles.googleScholar}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-7 h-7 rounded-[8px] bg-[#FAF9FC] border border-[#E5E7EB] text-[#4285F4] flex items-center justify-center hover:border-[#4285F4] hover:bg-[#EEF4FE] transition-colors focus-visible:outline-2 focus-visible:outline-[#54258A]"
                      title="Google Scholar"
                      aria-label="Google Scholar"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 24a7 7 0 1 1 0-14 7 7 0 0 1 0 14zm0-24L0 9.5l4.838 3.94A8 8 0 0 1 12 9a8 8 0 0 1 7.162 4.44L24 9.5z" />
                      </svg>
                    </a>
                  )}
                  {professor.socialProfiles.orcid && (
                    <a
                      href={professor.socialProfiles.orcid}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-7 h-7 rounded-[8px] bg-[#FAF9FC] border border-[#E5E7EB] text-[#A6CE39] flex items-center justify-center hover:border-[#7EA61D] hover:bg-[#F5FAE8] transition-colors focus-visible:outline-2 focus-visible:outline-[#54258A]"
                      title="ORCID"
                      aria-label="ORCID"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="12" cy="12" r="10" fill="#A6CE39" />
                        <path fill="#FFFFFF" d="M8.6 9.9H7.2V17h1.4V9.9zm-.7-3.1a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8zm5.3 3.1h-2.5V17h2.5c2.4 0 3.9-1.4 3.9-3.55C17.1 11.3 15.6 9.9 13.2 9.9zm-.1 5.9h-1v-4.7h1c1.7 0 2.6.9 2.6 2.35s-.9 2.35-2.6 2.35z" />
                      </svg>
                    </a>
                  )}
                  {professor.socialProfiles.researchGate && (
                    <a
                      href={professor.socialProfiles.researchGate}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-7 h-7 rounded-[8px] bg-[#FAF9FC] border border-[#E5E7EB] text-[#00CCBB] flex items-center justify-center hover:border-[#00998C] hover:bg-[#EAFBF9] transition-colors focus-visible:outline-2 focus-visible:outline-[#54258A]"
                      title="ResearchGate"
                      aria-label="ResearchGate"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19.586 0H4.414A4.414 4.414 0 0 0 0 4.414v15.172A4.414 4.414 0 0 0 4.414 24h15.172A4.414 4.414 0 0 0 24 19.586V4.414A4.414 4.414 0 0 0 19.586 0zM10.7 16.9c-.4 0-.7-.1-.9-.3l-1.9-2.8H6.8v2.5c0 .3-.2.5-.5.5H5.5c-.3 0-.5-.2-.5-.5V7.6c0-.3.2-.5.5-.5h2.9c1.9 0 3.1 1 3.1 2.7 0 1.3-.7 2.2-1.9 2.6l2 2.9c.3.4.1.9-.4.9h-.5zm5.8 0c-1.8 0-3-1.2-3-3.1v-1.2c0-1.9 1.2-3.1 3-3.1 1.4 0 2.4.7 2.7 1.8.1.3-.1.6-.4.6h-.7c-.3 0-.5-.1-.6-.4-.2-.5-.6-.8-1.1-.8-1 0-1.6.7-1.6 1.8v1.4c0 1.1.6 1.8 1.6 1.8.8 0 1.4-.5 1.4-1.3v-.3h-1.1c-.3 0-.5-.2-.5-.5v-.4c0-.3.2-.5.5-.5h2.1c.3 0 .5.2.5.5v1.1c0 1.7-1.1 2.7-2.8 2.7z" />
                      </svg>
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Slim Horizontal Statistics Strip (WCAG AA contrast, +1-2px readability) */}
          <div className="relative z-10 flex flex-wrap items-center gap-4 sm:gap-6 pt-2 text-[13px] sm:text-sm">
            <div className="flex items-center gap-2 pr-4 sm:pr-6 border-r border-[#EAE6ED]">
              <GraduationCap className="w-4 h-4 text-[#54258A]" />
              <span className="font-bold text-[#403047]">{professor.stats.experienceYears}+</span>
              <span className="text-[#4B4352] font-medium">Years Experience</span>
            </div>

            <div className="flex items-center gap-2 pr-4 sm:pr-6 border-r border-[#EAE6ED]">
              <BookOpen className="w-4 h-4 text-[#54258A]" />
              <span className="font-bold text-[#403047]">{professor.stats.researchPapers}+</span>
              <span className="text-[#4B4352] font-medium">Research Papers</span>
            </div>

            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#54258A]" />
              <span className="font-bold text-[#403047]">{professor.stats.achievements}</span>
              <span className="text-[#4B4352] font-medium">Achievements</span>
            </div>
          </div>

        </div>

        {/* COMPACT TAB NAVIGATION BAR (Non-wrapping, horizontally scrollable on mobile, auto-scroll active tab into view) */}
        <div className="sticky top-20 md:static z-20 bg-white border border-[#EAE6ED] rounded-xl px-2 overflow-x-auto no-scrollbar scrollbar-none flex items-center h-[44px]">
          <div className="flex items-center flex-nowrap min-w-max gap-1 h-full">
            {[
              { id: 'personal-info', label: 'Personal Info', icon: User },
              { id: 'degree-info', label: 'Degree Info', icon: GraduationCap },
              { id: 'working-info', label: 'Working Info', icon: Briefcase },
              { id: 'achievements', label: 'Achievements', icon: Award },
              { id: 'papers', label: 'Papers & Presentations', icon: FileText },
              { id: 'photos', label: 'Photos', icon: ImageIcon }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 h-full text-[13px] sm:text-sm font-semibold whitespace-nowrap shrink-0 border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#54258A] ${
                    isActive
                      ? 'border-[#54258A] text-[#54258A]'
                      : 'border-transparent text-[#4B4352] hover:text-[#403047]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3.5 CONNECT ONE COMMON DASHBOARD (Toggled via Top Credits Button) */}
      {showConnectOneDashboard && (
        <div className="w-full mb-6">
          <ConnectOneDashboard
            professor={professor}
            onClose={() => setShowConnectOneDashboard(false)}
            onNavigateCredits={onNavigateCredits}
          />
        </div>
      )}

      {/* 4. MAIN CONTENT (FULL-WIDTH 11 SECTIONS) */}
      <div className="w-full space-y-6">

          {/* ================= SECTION 1, 2, 3: PERSONAL INFORMATION, ABOUT ME, PROFILE PHOTOS ================= */}
          {activeTab === 'personal-info' && (<>
          <div id="section-personal-info" className="scroll-mt-28 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-4 items-stretch">
              
              {/* 1. Personal Information Card */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-[#EAE6ED] p-5 sm:p-6 flex flex-col justify-between">
                <div className="flex items-center justify-between pb-3.5 mb-2 border-b border-[#EAE6ED]">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-[#54258A]" />
                    <span className="text-sm font-bold text-[#54258A]">Personal Information</span>
                  </div>
                  {isCurrentUser && (isEmailBlurred || isPhoneBlurred) && (
                    <button
                      type="button"
                      onClick={() => setOwnerPreviewReveal(!ownerPreviewReveal)}
                      className="text-[11px] font-bold text-[#54258A] bg-[#F2EDF8] hover:bg-[#E9DFF3] border border-[#D8C7E8] px-2.5 py-1 rounded-full transition-colors cursor-pointer"
                      title="Toggle between public view and owner view"
                    >
                      {ownerPreviewReveal ? 'Public View (Masked)' : 'Owner: Reveal'}
                    </button>
                  )}
                </div>

                <div className="flex-1 flex flex-col justify-between divide-y divide-[#F2EDF8] text-xs sm:text-sm text-[#403047]">
                  <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                    <span className="col-span-4 text-xs font-bold text-[#4B4352]">Full Name</span>
                    <span className="col-span-8 font-bold text-sm text-[#403047] tracking-tight">{professor.name}</span>
                  </div>

                  <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                    <span className="col-span-4 text-xs font-bold text-gray-500">Designation</span>
                    <span className="col-span-8 font-bold text-xs sm:text-sm text-[#403047]">{professor.designation}</span>
                    <span className="col-span-4 text-xs font-bold text-[#4B4352]">Designation</span>
                    <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.designation}</span>
                  </div>

                  <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                    <span className="col-span-4 text-xs font-bold text-gray-500">Department</span>
                    <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">
                      {(professor.department || 'Not specified').replace('Department of ', '')}
                    </span>
                  </div>
                  {professor.department && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Department</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">
                        {professor.department.replace('Department of ', '')}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                    <span className="col-span-4 text-xs font-bold text-gray-500">Institution</span>
                    <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.institution || 'Not specified'}</span>
                  </div>
                  {professor.institution && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Institution</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.institution}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                    <span className="col-span-4 text-xs font-bold text-gray-500">Location</span>
                    <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.location || 'Not specified'}</span>
                  </div>
                  {professor.location && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Location</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.location}</span>
                    </div>
                  )}

                  {professor.dob && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Date of Birth</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.dob}</span>
                    </div>
                  )}

                  {professor.languages && professor.languages.length > 0 && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Languages Known</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">
                        {professor.languages.join(', ')}
                      </span>
                    </div>
                  )}

                  {professor.officialAddress && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-start">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Office Address</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047] leading-snug">
                        {professor.officialAddress}
                      </span>
                    </div>
                  )}

                  {professor.yearsInCurrentRole && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Years in Current Role</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">
                        {professor.yearsInCurrentRole} {Number(professor.yearsInCurrentRole) === 1 ? 'Year' : 'Years'}
                      </span>
                    </div>
                  )}

                  {professor.maritalStatus && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Marital Status</span>
                      <span className="col-span-8 font-semibold text-xs sm:text-sm text-[#403047]">{professor.maritalStatus}</span>
                    </div>
                  )}

                  {/* Email */}
                  {professor.email && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Email</span>
                      <div className="col-span-8 flex items-center gap-2 min-w-0 flex-wrap">
                        {canViewEmail ? (
                          <span className="font-bold text-xs sm:text-sm text-[#54258A] truncate">{professor.email}</span>
                        ) : (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-xs text-[#4B4352]">
                              {maskEmailValue(professor.email)}
                            </span>
                            {!isConnectionPending && (
                              <button
                                type="button"
                                onClick={handleConnectClick}
                                className="text-xs font-semibold text-[#54258A] underline hover:text-[#403047] cursor-pointer"
                              >
                                Request contact details
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Phone */}
                  {professor.phone && (
                    <div className="grid grid-cols-12 gap-2 py-2.5 items-center">
                      <span className="col-span-4 text-xs font-bold text-[#4B4352]">Phone</span>
                      <div className="col-span-8 flex items-center gap-2 min-w-0 flex-wrap">
                        {canViewPhone ? (
                          <span className="font-bold text-xs sm:text-sm text-[#403047] truncate">{professor.phone}</span>
                        ) : (
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-xs text-[#4B4352]">
                              {maskPhoneValue(professor.phone)}
                            </span>
                            {!isConnectionPending && (
                              <button
                                type="button"
                                onClick={handleConnectClick}
                                className="text-xs font-semibold text-[#54258A] underline hover:text-[#403047] cursor-pointer"
                              >
                                Request contact details
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 2. About Me Card (Research Interests Pills + Quick Facts Row) */}
              <div id="section-about-me" className="lg:col-span-4 bg-white rounded-2xl border border-[#EAE6ED] p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-3.5 border-b border-[#EAE6ED]">
                    <span className="w-4 h-4 rounded-full border-2 border-[#54258A] flex items-center justify-center text-[10px] font-bold text-[#54258A]">
                      i
                    </span>
                    <span className="text-sm font-bold text-[#54258A]">About Me</span>
                  </div>

                  <p className="text-xs sm:text-sm text-[#403047] leading-relaxed font-normal">
                    {professor.about || 'Welcome to my academic profile. My detailed academic information is currently being updated in the dashboard.'}
                  </p>

                  {professor.researchInterests && professor.researchInterests.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#54258A]">
                        Research Interests
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {professor.researchInterests.map((interest, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-[#F2EDF8] text-[#54258A] border border-[#D8C7E8]"
                          >
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {(professor.coursesTaught !== undefined || professor.studentsGuided !== undefined || professor.ongoingProjects !== undefined || professor.stats?.projectsGrants !== undefined) && (
                  <div className="pt-3 border-t border-[#EAE6ED] space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#54258A]">
                      Quick Facts
                    </h4>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-2.5 rounded-xl bg-[#FAF9FC] border border-[#EAE6ED] text-center">
                        <p className="text-sm font-bold text-[#403047]">
                          {professor.coursesTaught ?? 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#4B4352]">Courses Taught</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF9FC] border border-[#EAE6ED] text-center">
                        <p className="text-sm font-bold text-[#403047]">
                          {professor.studentsGuided ?? 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#4B4352]">Students Guided</p>
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#FAF9FC] border border-[#EAE6ED] text-center">
                        <p className="text-sm font-bold text-[#403047]">
                          {professor.ongoingProjects ?? professor.stats?.projectsGrants ?? 0}
                        </p>
                        <p className="text-[11px] font-medium text-[#4B4352]">Ongoing Projects</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 3. Profile Photos Carousel (4:5 aspect ratio, object-top, always-visible arrows & dots) */}
              <div id="section-profile-photos" className="md:col-span-2 lg:col-span-3 bg-white rounded-2xl border border-[#EAE6ED] p-5 sm:p-6 flex flex-col justify-between">
                <div className="flex items-center gap-2 pb-3.5 mb-3 border-b border-[#EAE6ED]">
                  <ImageIcon className="w-4 h-4 text-[#54258A]" />
                  <span className="text-sm font-bold text-[#54258A]">Profile Photos</span>
                </div>

                <div className="relative aspect-[4/5] w-full rounded-xl overflow-hidden bg-[#FAF9FC] border border-[#EAE6ED] flex items-center justify-center">
                  {(!professor.photos || professor.photos.length === 0) ? (
                    <div className="flex flex-col items-center justify-center p-4 text-center">
                      <ImageIcon className="w-8 h-8 text-purple-300 mb-1" />
                      <p className="text-xs font-bold text-[#403047]">No Photos Added</p>
                      <p className="text-[11px] text-[#4B4352] mt-0.5">Upload photos in Dashboard</p>
                    </div>
                  ) : (
                    <>
                      <img
                        src={
                          isMeena && activePhotoIndex === 0
                            ? '/assets/extracted/meena_carousel_1.jpg'
                            : (professor.photos[activePhotoIndex]?.imageUrl && !professor.photos[activePhotoIndex]?.imageUrl.includes('1534528741775-53994a69daeb'))
                            ? professor.photos[activePhotoIndex]?.imageUrl
                            : safeAvatar
                        }
                        alt={professor.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src = '/assets/extracted/prof_academic_portrait.jpg';
                        }}
                        className="w-full h-full object-cover object-top"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIndex((prev) =>
                            prev === 0 ? (professor.photos.length || 1) - 1 : prev - 1
                          )
                        }
                        aria-label="Previous photo"
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/95 border border-[#EAE6ED] text-[#403047] hover:text-[#54258A] flex items-center justify-center cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setActivePhotoIndex((prev) =>
                            prev === (professor.photos.length || 1) - 1 ? 0 : prev + 1
                          )
                        }
                        aria-label="Next photo"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/95 border border-[#EAE6ED] text-[#403047] hover:text-[#54258A] flex items-center justify-center cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>

                {/* Carousel Dots */}
                {professor.photos && professor.photos.length > 0 && (
                  <div className="flex items-center justify-center gap-1.5 pt-3">
                    {professor.photos.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setActivePhotoIndex(idx)}
                        aria-label={`View photo ${idx + 1}`}
                        className={`h-2 rounded-full cursor-pointer transition-all ${
                          activePhotoIndex === idx
                            ? 'bg-[#54258A] w-4'
                            : 'bg-[#D8C7E8] hover:bg-[#7650A8] w-2'
                        }`}
                      />
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* ================= SECTION 4: QUICK HIGHLIGHTS & RECENT ACHIEVEMENTS ================= */}
          <div id="section-quick-highlights" className="scroll-mt-28 grid grid-cols-1 md:grid-cols-12 gap-4">
            {/* Quick Highlights Card */}
            <div className="md:col-span-4 bg-white rounded-2xl border border-[#f5c2d9] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#54258A] mb-3">
                <Award className="w-3.5 h-3.5" />
                <span>Quick Highlights</span>
              </div>

              <div className="space-y-2.5">
                {(!professor.quickHighlights || professor.quickHighlights.length === 0) ? (
                  <p className="text-[11px] text-gray-400 italic">No quick highlights added yet.</p>
                ) : (
                  professor.quickHighlights.map((highlight, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <div className="w-3.5 h-3.5 rounded-full bg-[#54258A] text-white flex items-center justify-center text-[9px] font-bold flex-shrink-0 mt-0.5">
                        ✓
                      </div>
                      <span className="text-[11px] font-semibold text-[#403047] leading-snug">
                        {highlight}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Highlights / Achievements */}
            <div className="md:col-span-8 bg-white rounded-2xl border border-[#f5c2d9] p-4 sm:p-5 shadow-xs">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#54258A] mb-3">
                <Award className="w-3.5 h-3.5" />
                <span>Recent Highlights</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(!professor.recentAchievements || professor.recentAchievements.length === 0) ? (
                  <div className="col-span-full py-6 text-center">
                    <p className="text-[11px] text-gray-400 italic">No recent highlights or awards uploaded yet.</p>
                  </div>
                ) : (
                  professor.recentAchievements.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl overflow-hidden border border-slate-200/80 bg-[#fffbfc] text-center shadow-xs transition-all"
                    >
                      <div className="h-24 overflow-hidden bg-slate-100">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform"
                        />
                      </div>
                      <div className="p-2.5">
                        <h5 className="text-[11px] font-bold text-[#403047] leading-tight line-clamp-1">
                          {item.title}
                        </h5>
                        <p className="text-[10px] text-gray-500 font-medium mt-0.5 line-clamp-1">
                          {item.issuer}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          </>)}

          {/* ================= SECTION 5: DEGREE INFORMATION (OPTION A: VISIBLE IN SCROLLING PROFILE) ================= */}
          {activeTab === 'degree-info' && (
          <div id="section-degree-info" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-1 border-b border-slate-200/80">
              <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
                <GraduationCap className="w-4 h-4" />
                <span>Degree Information</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              <div className="lg:col-span-9">
                {(!professor.degreeInfo || professor.degreeInfo.length === 0) ? (
                  <div className="text-center py-8 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                    <GraduationCap className="w-8 h-8 text-purple-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-[#403047]">No Degree Records Added Yet</p>
                    <p className="text-[11px] text-gray-500 mt-1">
                      Add your 10th, 12th, UG, PG, and Doctorate degrees in your Faculty Dashboard.
                    </p>
                    {isCurrentUser && onNavigateDashboard && (
                      <button
                        onClick={onNavigateDashboard}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer"
                      >
                        <LayoutDashboard className="w-3.5 h-3.5" />
                        <span>Add Degree Info in Dashboard</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-[#54258A] font-bold">
                          <th className="py-2 px-3">S.No.</th>
                          <th className="py-2 px-3">Degree</th>
                          <th className="py-2 px-3">Specialization</th>
                          <th className="py-2 px-3">Institution / University</th>
                          <th className="py-2 px-3">Year of Passing</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-100 font-medium text-gray-700">
                        {professor.degreeInfo.map((deg) => (
                          <tr key={deg.sNo} className="hover:bg-slate-50/40">
                            <td className="py-2.5 px-3 font-bold text-[#403047]">{deg.sNo}</td>
                            <td className="py-2.5 px-3 font-bold text-[#403047]">
                              <span className="px-2 py-0.5 rounded bg-slate-50 text-[#54258A] border border-slate-200 font-bold">
                                {deg.degree}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">{deg.specialization}</td>
                            <td className="py-2.5 px-3">{deg.institution}</td>
                            <td className="py-2.5 px-3 font-semibold text-[#54258A]">{deg.year}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Exact Mortarboard cap on books illustration from Image 3 */}
              <div className="lg:col-span-3 flex flex-col items-center justify-center p-3 bg-[#fff7fa] rounded-xl border border-slate-200/80">
                <img
                  src="/assets/extracted/degree_cap_books.png"
                  alt="Degree Mortarboard and Books"
                  className="h-20 w-auto object-contain select-none"
                />
                <span className="mt-1.5 text-xs font-bold text-[#403047]">
                  Verified Academic Credentials
                </span>
              </div>
            </div>
          </div>
          )}

          {/* ================= SECTION 6: WORKING INFORMATION ================= */}
          {activeTab === 'working-info' && (
          <div id="section-working-info" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
              <Briefcase className="w-4 h-4" />
              <span>Working Information</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* 3 Stat Badges */}
              <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
                <div className="bg-[#fff7fa] p-2.5 rounded-2xl border border-slate-200/80 text-center">
                  <Calendar className="w-4 h-4 text-[#54258A] mx-auto mb-1" />
                  <div className="text-sm font-black text-[#403047]">
                    {professor.workingInfo.experienceYears}+
                  </div>
                  <div className="text-[9px] text-gray-500 font-medium">Years Experience</div>
                </div>

                <div className="bg-[#fff7fa] p-2.5 rounded-2xl border border-slate-200/80 text-center">
                  <School className="w-4 h-4 text-[#54258A] mx-auto mb-1" />
                  <div className="text-sm font-black text-[#403047]">
                    {professor.workingInfo.institutionsCount}+
                  </div>
                  <div className="text-[9px] text-gray-500 font-medium">Institutions</div>
                </div>

                <div className="bg-[#fff7fa] p-2.5 rounded-2xl border border-slate-200/80 text-center">
                  <Award className="w-4 h-4 text-[#54258A] mx-auto mb-1" />
                  <div className="text-sm font-black text-[#54258A]">HOD</div>
                  <div className="text-[9px] text-gray-500 font-medium">Since 2020</div>
                </div>
              </div>

              {/* Timeline */}
              <div className="lg:col-span-7 space-y-2">
                <h4 className="text-[11px] font-bold text-[#54258A] uppercase tracking-wider">
                  Work Experience (Recent First)
                </h4>
                <div className="space-y-2 pl-2">
                  {(!professor.workingInfo?.experiences || professor.workingInfo.experiences.length === 0) ? (
                    <div className="text-center py-6 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                      <Briefcase className="w-6 h-6 text-purple-300 mx-auto mb-1.5" />
                      <p className="text-xs font-bold text-[#403047]">No Working Experience Added Yet</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">Add career history in your Faculty Dashboard.</p>
                      {isCurrentUser && onNavigateDashboard && (
                        <button
                          onClick={onNavigateDashboard}
                          className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5" />
                          <span>Add Experience in Dashboard</span>
                        </button>
                      )}
                    </div>
                  ) : (
                    professor.workingInfo.experiences.map((exp, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <span className="w-2 h-2 rounded-full bg-[#54258A] mt-1.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-[#403047]">
                            <span className="underline decoration-[#54258A]">{exp.title}</span> –{' '}
                            <span className="font-semibold text-gray-700">{exp.institution}</span>{' '}
                            <span className="text-[#54258A] font-bold">({exp.duration})</span>
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
          )}

          {/* ================= SECTION 7: ACHIEVEMENTS AND AWARDS ================= */}
          {activeTab === 'achievements' && (
          <div id="section-achievements" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
              <Award className="w-4 h-4" />
              <span>Achievements & Awards</span>
            </div>

            {(!professor.achievements || professor.achievements.length === 0) ? (
              <div className="text-center py-6 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                <Award className="w-6 h-6 text-purple-300 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#403047]">No Achievements & Awards Added Yet</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Add honors, recognitions, and awards in your Faculty Dashboard.</p>
                {isCurrentUser && onNavigateDashboard && (
                  <button
                    onClick={onNavigateDashboard}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Add Achievements in Dashboard</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {professor.achievements.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] text-center shadow-xs flex flex-col items-center justify-center hover:border-[#54258A] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-full bg-[#fde3ee] flex items-center justify-center text-[#54258A] mb-2">
                      <Award className="w-4 h-4" />
                    </div>
                    <h5 className="text-[11px] font-bold text-[#403047] leading-snug">
                      {item.title}
                    </h5>
                    <p className="text-[10px] text-gray-500 font-medium mt-1">
                      {item.issuer}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* ================= SECTION 8: RESEARCH PAPERS ================= */}
          {activeTab === 'papers' && (<>
          <div id="section-papers" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
                <FileText className="w-4 h-4" />
                <span>Research Papers</span>
              </div>
              <button
                onClick={() => showToast('Displaying indexed research publications')}
                className="text-xs font-bold text-[#54258A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All Papers</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {(!professor.researchPapers || professor.researchPapers.length === 0) ? (
              <div className="text-center py-6 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                <FileText className="w-6 h-6 text-purple-300 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#403047]">No Research Papers Added Yet</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Add journal papers and publications in your Faculty Dashboard.</p>
                {isCurrentUser && onNavigateDashboard && (
                  <button
                    onClick={onNavigateDashboard}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Add Papers in Dashboard</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#54258A] font-bold">
                      <th className="py-2 px-3">S.No.</th>
                      <th className="py-2 px-3">Paper Title</th>
                      <th className="py-2 px-3">Journal / Conference</th>
                      <th className="py-2 px-3">Year</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-100 font-medium text-gray-700">
                    {professor.researchPapers.map((paper) => (
                      <tr key={paper.sNo} className="hover:bg-slate-50/40">
                        <td className="py-2.5 px-3 font-bold text-[#403047]">{paper.sNo}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#403047]">{paper.title}</td>
                        <td className="py-2.5 px-3">{paper.journal}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#54258A]">{paper.year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ================= SECTION 9: PAPER PRESENTATIONS ================= */}
          <div id="section-presentations" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
                <Users className="w-4 h-4" />
                <span>Paper Presentations</span>
              </div>
              <button
                onClick={() => showToast('Displaying conference presentations')}
                className="text-xs font-bold text-[#54258A] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>View All Presentations</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {(!professor.paperPresentations || professor.paperPresentations.length === 0) ? (
              <div className="text-center py-6 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                <Users className="w-6 h-6 text-purple-300 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#403047]">No Paper Presentations Added Yet</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Add conference presentations in your Faculty Dashboard.</p>
                {isCurrentUser && onNavigateDashboard && (
                  <button
                    onClick={onNavigateDashboard}
                    className="mt-2.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Add Presentations in Dashboard</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[#54258A] font-bold">
                      <th className="py-2 px-3">S.No.</th>
                      <th className="py-2 px-3">Presentation Title</th>
                      <th className="py-2 px-3">Conference / Event</th>
                      <th className="py-2 px-3">Location</th>
                      <th className="py-2 px-3">Year</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-100 font-medium text-gray-700">
                    {professor.paperPresentations.map((pres) => (
                      <tr key={pres.sNo} className="hover:bg-slate-50/40">
                        <td className="py-2.5 px-3 font-bold text-[#403047]">{pres.sNo}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#403047]">{pres.title}</td>
                        <td className="py-2.5 px-3">{pres.conference}</td>
                        <td className="py-2.5 px-3">{pres.location}</td>
                        <td className="py-2.5 px-3 font-semibold text-[#54258A]">{pres.year}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* ================= SECTION 10: PROJECTS / GRANTS ================= */}
          <div id="section-projects" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
              <Layers className="w-4 h-4" />
              <span>Projects / Grants</span>
            </div>

            {(!professor.projectsGrants || professor.projectsGrants.length === 0) ? (
              <div className="text-center py-6 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                <Layers className="w-6 h-6 text-purple-300 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#403047]">No Projects or Grants Added Yet</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Add sponsored research projects and grants in your Faculty Dashboard.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {professor.projectsGrants.map((proj, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl border border-slate-200/80 bg-[#fffbfc] shadow-xs flex items-start gap-3 hover:border-[#54258A] transition-colors"
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#fde3ee] flex items-center justify-center text-[#54258A] flex-shrink-0">
                      {proj.type === 'AI' ? (
                        <Cpu className="w-4 h-4" />
                      ) : proj.type === 'Health' ? (
                        <HeartPulse className="w-4 h-4" />
                      ) : (
                        <School className="w-4 h-4" />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <h5 className="text-xs font-bold text-[#403047] leading-snug">
                        {proj.title}
                      </h5>
                      <p className="text-[11px] text-gray-600 font-medium">
                        {proj.fundingAgency}
                      </p>
                      <p className="text-[10px] text-[#54258A] font-bold">{proj.duration}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </>)}

          {/* ================= SECTION 11: PHOTOS – ACHIEVEMENTS & EVENTS ================= */}
          {activeTab === 'photos' && (
          <div id="section-photos" className="scroll-mt-28 bg-white rounded-2xl border border-[#f5c2d9] p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-[#54258A]">
              <ImageIcon className="w-4 h-4" />
              <span>Photos – Achievements & Events</span>
            </div>

            {(!professor.photos || professor.photos.length === 0) ? (
              <div className="text-center py-8 bg-[#fffbfc] rounded-xl border border-dashed border-slate-200">
                <ImageIcon className="w-7 h-7 text-purple-300 mx-auto mb-1.5" />
                <p className="text-xs font-bold text-[#403047]">No Event Photos Uploaded Yet</p>
                <p className="text-[11px] text-gray-500 mt-0.5">Upload conference, seminar, and campus event photos in your Faculty Dashboard.</p>
                {isCurrentUser && onNavigateDashboard && (
                  <button
                    onClick={onNavigateDashboard}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#54258A] hover:bg-[#54258A] text-white text-xs font-bold rounded-full shadow-xs transition-colors cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Upload Photos in Dashboard</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {professor.photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="rounded-2xl overflow-hidden border border-slate-200/80 bg-[#fffbfc] text-center shadow-xs transition-all group"
                  >
                    <div className="h-32 overflow-hidden bg-slate-100">
                      <img
                        src={photo.imageUrl}
                        alt={photo.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </div>
                    <div className="p-2.5">
                      <h5 className="text-xs font-bold text-[#403047] leading-tight line-clamp-1">
                        {photo.title}
                      </h5>
                      <p className="text-[10px] text-gray-500 font-medium mt-0.5 line-clamp-1">
                        {photo.subtitle}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

        </div>

        {/* Connect Confirmation Modal (10 Credits) */}
        {showConnectConfirmModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md bg-white rounded-2xl border border-[#EAE6ED] p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#403047]">Confirm Connection Request</h3>
                <p className="text-sm text-[#4B4352]">
                  Sending a connection request will use <span className="font-semibold text-[#54258A]">10 credits</span>. Your balance: <span className="font-semibold text-[#403047]">{userCredits}</span>. Continue?
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowConnectConfirmModal(false)}
                  disabled={isSubmittingConnect}
                  className="btn-tertiary btn-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmConnect}
                  disabled={isSubmittingConnect}
                  className="btn-primary btn-sm cursor-pointer"
                >
                  {isSubmittingConnect ? 'Sending...' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Insufficient Credits Modal (< 10 Credits) */}
        {showInsufficientCreditsModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md bg-white rounded-2xl border border-[#EAE6ED] p-6 space-y-4">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[#403047]">Insufficient Credits</h3>
                <p className="text-sm text-[#4B4352]">
                  You need <span className="font-semibold text-[#54258A]">10 credits</span> to connect. You have <span className="font-semibold text-[#403047]">{userCredits}</span>.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInsufficientCreditsModal(false)}
                  className="btn-tertiary btn-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowInsufficientCreditsModal(false);
                    if (onNavigateCredits) onNavigateCredits();
                  }}
                  className="btn-primary btn-sm cursor-pointer"
                >
                  Buy Credits
                </button>
              </div>
            </div>
          </div>
        )}

    </div>
  );
};
