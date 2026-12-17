import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { DirectoryPage } from './components/DirectoryPage';
import { ProfilePage } from './components/ProfilePage';
import { DegreeInfoPage } from './components/DegreeInfoPage';
import { LoginPage } from './components/LoginPage';
import { ContactPage } from './components/ContactPage';
import { MessagePage } from './components/MessagePage';
import { AboutPage } from './components/AboutPage';
import { RegistrationPage, RegistrationStep1Data } from './components/RegistrationPage';
import { RoleChooserPage } from './components/RoleChooserPage';
import { CandidateRegistrationPage } from './components/CandidateRegistrationPage';
import { OrganisationRegistrationPage } from './components/OrganisationRegistrationPage';
import { EducationQualificationPage, EducationData } from './components/EducationQualificationPage';
import { WorkingInfoStep, WorkingInfoData } from './components/WorkingInfoStep';
import { AchievementsStep, AchievementsData } from './components/AchievementsStep';
import { PapersPresentationsStep, PapersPresentationsData } from './components/PapersPresentationsStep';
import { PhotosStep, PhotosData } from './components/PhotosStep';
import { RegistrationCompletionPage } from './components/RegistrationCompletionPage';
import { DashboardPage } from './components/DashboardPage';
import { AdminPage } from './components/AdminPage';
import { CreditsPage } from './components/CreditsPage';
import { HelpPage } from './components/HelpPage';
import { TermsPage, PrivacyPage, RefundPolicyPage } from './components/LegalPages';
import { Professor } from './types';
import { normalizeViewerRole } from './config/directoryAccess';
import {
  updateProfessorCreditsInFirestore,
  fetchProfessorByIdFromFirestore,
  fetchConnectionsFromFirestore,
  saveConnectionsToFirestore
} from './utils/firebase';
import { authHeaders, setAuthToken } from './utils/authService';
import { AppView, parseRouteFromLocation, buildRouteUrl } from './utils/router';
import { INITIAL_PROFESSORS } from './data/seedData';
import { CreditsProvider } from './context/CreditsContext';

interface RegDraftState {
  step1?: RegistrationStep1Data;
  step2?: EducationData;
  step3?: WorkingInfoData;
  step4?: AchievementsData;
  step5?: PapersPresentationsData;
  step6?: PhotosData;
}

export default function App() {
  // Parse initial route from browser URL
  const initialRoute = parseRouteFromLocation(
    typeof window !== 'undefined' ? window.location.pathname : '/',
    typeof window !== 'undefined' ? window.location.search : ''
  );

  const [currentView, setCurrentView] = useState<AppView>(initialRoute.view);
  const [selectedProfessorId, setSelectedProfessorId] = useState<string>(
    initialRoute.professorId || 'demo-faculty-ramesh'
  );
  const [selectedProfessor, setSelectedProfessor] = useState<Professor | null>(null);
  const [directoryInitialSearch, setDirectoryInitialSearch] = useState<string>(
    initialRoute.searchQuery || ''
  );
  const [activeLoginRole, setActiveLoginRole] = useState<'faculty' | 'candidate' | 'organisation'>(
    initialRoute.loginRole || 'faculty'
  );
  const [directoryToast, setDirectoryToast] = useState<string | null>(null);

  // Registration Draft Data (Preserved in sessionStorage across navigation & refresh per tab)
  const [regDraft, setRegDraft] = useState<RegDraftState>(() => {
    try {
      const saved = sessionStorage.getItem('prof_reg_draft');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Newly registered professor for completion view
  const [registeredProfessor, setRegisteredProfessor] = useState<Professor | null>(null);
  const [isSavingRegistration, setIsSavingRegistration] = useState(false);

  // Authenticated User (Scoped strictly to this tab via sessionStorage)
  const [currentUser, setCurrentUser] = useState<Professor | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const savedUser = sessionStorage.getItem('prof_portfolio_user');
      if (savedUser) {
        const parsed = JSON.parse(savedUser);
        if (
          parsed.name === '' ||
          parsed.id === '' ||
          parsed.email === ''
        ) {
          sessionStorage.removeItem('prof_portfolio_user');
          return null;
        }
        if (parsed.avatar && parsed.avatar.includes('1534528741775-53994a69daeb')) {
          parsed.avatar = '';
        }
        return parsed;
      }
    } catch {
      sessionStorage.removeItem('prof_portfolio_user');
    }
    return null;
  });

  // Track whether viewing public pages from the Admin Portal
  const [isViewingFromAdmin, setIsViewingFromAdmin] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      sessionStorage.getItem('viewing_from_admin') === 'true' ||
      sessionStorage.getItem('admin_pp_auth') === 'true'
    );
  });

  // Clear any legacy shared localStorage that locked all tabs to the same account
  useEffect(() => {
    try {
      localStorage.removeItem('prof_portfolio_user');
      localStorage.removeItem('prof_reg_draft');
    } catch { }
  }, []);

  // Sync draft to sessionStorage
  const updateRegDraft = (updater: (prev: RegDraftState) => RegDraftState) => {
    setRegDraft((prev) => {
      const next = updater(prev);
      try {
        sessionStorage.setItem('prof_reg_draft', JSON.stringify(next));
      } catch { }
      return next;
    });
  };

  // Fetch full details for selected professor
  useEffect(() => {
    if (!selectedProfessorId) return;

    // If currently logged-in user matches selected, use currentUser directly
    const isCurrent = currentUser && (
      currentUser.id === selectedProfessorId ||
      currentUser.username === selectedProfessorId ||
      currentUser.userId === selectedProfessorId
    );
    if (isCurrent && currentUser) {
      setSelectedProfessor(currentUser);
      if (currentView === 'profile') {
        const canonicalUsername = currentUser.username || currentUser.userId || currentUser.id;
        if (canonicalUsername && typeof window !== 'undefined') {
          const canonicalUrl = buildRouteUrl('profile', canonicalUsername);
          if (window.location.pathname !== canonicalUrl && !window.location.pathname.includes('/degree-info') && !window.location.pathname.includes('/message')) {
            window.history.replaceState({ view: 'profile', professorId: canonicalUsername }, '', canonicalUrl);
          }
        }
      }
      return;
    }

    if (currentView !== 'profile' && currentView !== 'degree-info' && currentView !== 'message') {
      return;
    }
    let isMounted = true;
    fetch(`/api/professors/${encodeURIComponent(selectedProfessorId)}`, {
      headers: { ...authHeaders() }
    })
      .then((res) => {
        if (res.status === 403 && isMounted) {
          setDirectoryToast('That section is not available for your account type.');
          setCurrentView('directory');
          if (typeof window !== 'undefined') {
            window.history.replaceState({ view: 'directory' }, '', '/directory');
          }
          throw new Error('Forbidden');
        }
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) throw new Error('Not found');
        return res.json();
      })
      .then((data) => {
        const prof = data.professor || data;
        if (isMounted && prof && (prof.id || prof.username)) {
          if (prof.avatar && prof.avatar.includes('1534528741775-53994a69daeb')) {
            prof.avatar = '';
          }
          setSelectedProfessor(prof);

          // Update URL in browser to clean root username URL only when actively viewing profile
          if (currentView === 'profile') {
            const canonicalUsername = prof.username || prof.userId || prof.id;
            if (canonicalUsername && typeof window !== 'undefined') {
              const canonicalUrl = buildRouteUrl('profile', canonicalUsername);
              if (window.location.pathname !== canonicalUrl && !window.location.pathname.includes('/degree-info') && !window.location.pathname.includes('/message')) {
                window.history.replaceState({ view: 'profile', professorId: canonicalUsername }, '', canonicalUrl);
              }
            }
          }
        }
      })
      .catch(async () => {
        if (!isMounted) return;
        const firestoreProf = await fetchProfessorByIdFromFirestore(selectedProfessorId);
        if (isMounted && firestoreProf) {
          setSelectedProfessor(firestoreProf);
          return;
        }
        // Fallback: look up in INITIAL_PROFESSORS (for static Firebase Hosting deployment)
        if (isMounted) {
          const match = INITIAL_PROFESSORS.find(
            (p) =>
              p.id === selectedProfessorId ||
              p.username === selectedProfessorId ||
              p.userId === selectedProfessorId ||
              p.name?.toLowerCase().replace(/[^a-z0-9]+/g, '-') === selectedProfessorId.toLowerCase()
          );
          if (match) {
            setSelectedProfessor(match);
          } else {
            setSelectedProfessor((prev) => prev || ({
              id: selectedProfessorId,
              name: selectedProfessorId === 'demo-faculty-ramesh' ? 'Dr. Ramesh Kumar' : 'Faculty Member',
              shortRole: 'Academic Faculty',
              designation: 'Professor',
              department: 'Department of Computer Science & Engineering',
              institution: 'Anna University, Guindy Campus',
              location: 'Chennai, Tamil Nadu, India',
              avatar: '/assets/extracted/prof_academic_portrait.jpg',
              email: 'faculty@university.edu',
              phone: '+91 9876543210',
              languages: ['English', 'Tamil'],
              gender: 'Female',
              degree: 'PhD',
              degreeDetail: 'PhD in Computer Science',
              experienceYears: 18,
              institutionsCount: 3,
              researchInterests: ['Computer Vision', 'Pattern Recognition'],
              about: 'Academic faculty and research collaborator.',
              stats: {
                experienceYears: 18,
                researchPapers: 34,
                achievements: 8,
                presentations: 22,
                projectsGrants: 5
              },
              quickHighlights: ['Pattern Recognition', 'Computer Vision'],
              recentAchievements: [],
              degreeInfo: [],
              workingInfo: { experienceYears: 18, institutionsCount: 3, experiences: [] },
              achievements: [],
              researchPapers: [],
              paperPresentations: [],
              projectsGrants: [],
              photos: [],
              socialProfiles: {}
            } as Professor));
          }
        }
      });

    return () => {
      isMounted = false;
    };
  }, [selectedProfessorId, currentUser, currentView]);

  // Ensure that when on the admin page, the browser URL is always /admin
  useEffect(() => {
    if (currentView === 'directory' && typeof window !== 'undefined') {
      if (window.location.pathname !== '/directory') {
        window.history.replaceState({ view: 'directory' }, '', '/directory');
      }
    }
    if (currentView === 'admin-pp' && typeof window !== 'undefined') {
      if (window.location.pathname !== '/admin') {
        window.history.replaceState({ view: 'admin-pp' }, '', '/admin');
      }
    }
  }, [currentView]);

  // Redirect already logged-in users away from /login and /register to their dashboard
  useEffect(() => {
    if (
      currentUser &&
      (currentView === 'login' ||
        currentView === 'register' ||
        currentView === 'register-candidate' ||
        currentView === 'register-faculty' ||
        currentView === 'register-organisation')
    ) {
      navigateRoute('dashboard', { replace: true });
    }
  }, [currentUser, currentView]);

  // Central Router & Navigation State Handler
  const navigateRoute = (
    view: AppView,
    options?: {
      professorId?: string;
      searchQuery?: string;
      replace?: boolean;
      skipHistory?: boolean;
      needed?: number;
    }
  ) => {
    let url = buildRouteUrl(view, options?.professorId, options?.searchQuery);
    if (view === 'credits' && options?.needed && options.needed > 0) {
      url = `${url}?needed=${options.needed}`;
    }
    if (!options?.skipHistory && typeof window !== 'undefined') {
      if (options?.replace) {
        window.history.replaceState({ view, professorId: options?.professorId }, '', url);
      } else {
        window.history.pushState({ view, professorId: options?.professorId }, '', url);
      }
    }

    if (options?.professorId) {
      setSelectedProfessorId(options.professorId);
    }
    if (options?.searchQuery !== undefined) {
      setDirectoryInitialSearch(options.searchQuery);
    }
    setCurrentView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Browser Back/Forward navigation listener
  useEffect(() => {
    const handlePopState = () => {
      const route = parseRouteFromLocation(window.location.pathname, window.location.search);
      navigateRoute(route.view, {
        professorId: route.professorId,
        searchQuery: route.searchQuery,
        skipHistory: true
      });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [currentUser]);

  // Initial URL check and canonical path normalization
  useEffect(() => {
    const savedUser = sessionStorage.getItem('prof_portfolio_user');
    const route = parseRouteFromLocation(window.location.pathname, window.location.search);

    if (route.view === 'dashboard' && !savedUser) {
      navigateRoute('login', { replace: true });
    } else {
      const canonical = buildRouteUrl(route.view, route.professorId, route.searchQuery);
      if (typeof window !== 'undefined' && window.location.pathname + window.location.search !== canonical) {
        window.history.replaceState({ view: route.view, professorId: route.professorId }, '', canonical);
      }
    }
  }, []);

  // Protected navigation handler
  const handleNavigate = (view: AppView, professorId?: string) => {
    if (view === 'profile') {
      const targetId = professorId || currentUser?.username || currentUser?.userId || currentUser?.id;
      if (targetId) {
        navigateRoute('profile', { professorId: targetId });
        return;
      }
    }

    if (view === 'directory') {
      if (professorId) {
        navigateRoute('profile', { professorId });
        return;
      }
      navigateRoute('directory');
      return;
    }

    if (view === 'dashboard') {
      if (!currentUser) {
        navigateRoute('login');
        return;
      }
      navigateRoute('dashboard');
      return;
    }

    if (view === 'login') {
      if (professorId === 'candidate' || professorId === 'organisation' || professorId === 'faculty') {
        setActiveLoginRole(professorId);
      }
      navigateRoute('login');
      return;
    }

    navigateRoute(view, { professorId });
  };

  // Step 1 -> Step 2 (Education)
  const handleProceedToEducation = (data: RegistrationStep1Data) => {
    updateRegDraft((prev) => ({ ...prev, step1: data }));
    navigateRoute('education-qualification');
  };

  // Step 2 -> Step 3 (Working Info)
  const handleProceedToWorking = (data: EducationData) => {
    updateRegDraft((prev) => ({ ...prev, step2: data }));
    navigateRoute('working-info');
  };

  const handleSkipEducation = () => {
    navigateRoute('working-info');
  };

  // Step 3 -> Step 4 (Achievements)
  const handleProceedToAchievements = (data: WorkingInfoData) => {
    updateRegDraft((prev) => ({ ...prev, step3: data }));
    navigateRoute('achievements');
  };

  const handleSkipWorking = () => {
    navigateRoute('achievements');
  };

  // Step 4 -> Step 5 (Papers)
  const handleProceedToPapers = (data: AchievementsData) => {
    updateRegDraft((prev) => ({ ...prev, step4: data }));
    navigateRoute('papers-presentations');
  };

  const handleSkipAchievements = () => {
    navigateRoute('papers-presentations');
  };

  // Step 5 -> Step 6 (Photos)
  const handleProceedToPhotos = (data: PapersPresentationsData) => {
    updateRegDraft((prev) => ({ ...prev, step5: data }));
    navigateRoute('photos');
  };

  const handleSkipPapers = () => {
    navigateRoute('photos');
  };

  // Assemble full professor record from draft steps and save
  const assembleAndSaveProfessor = async (step6Photos?: PhotosData) => {
    setIsSavingRegistration(true);
    const s1 = regDraft.step1;
    const s2 = regDraft.step2;
    const s3 = regDraft.step3;
    const s4 = regDraft.step4;
    const s5 = regDraft.step5;
    const s6 = step6Photos || regDraft.step6;

    const baseName = s1 ? `${s1.firstName} ${s1.lastName}`.trim() : 'Professor';
    const fullName = baseName.startsWith('Dr.') ? baseName : `Dr. ${baseName}`;
    const idSlug = (s1?.firstName ? `${s1.firstName}-${s1.lastName}` : `prof-${Date.now()}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const newProfRecord: Professor = {
      id: idSlug,
      userId: s1?.userId || `usr-${Date.now()}`,
      name: fullName,
      gender: s1?.gender || 'Female',
      dob: s1?.dob || '',
      email: s1?.email || 'professor@university.edu',
      phone: s1 ? `${s1.countryCode} ${s1.phone}` : '+91 9876543210',
      password: s1?.password || '123456',
      shortRole: s3?.designation || 'Academic Faculty',
      designation: s3?.designation || 'Assistant Professor',
      department: s3?.department || (s2?.ug?.major ? `Department of ${s2.ug.major}` : 'Department of Academic Studies'),
      institution: s3?.institution || s2?.ug?.college || s2?.pg?.university || 'Academic Institution',
      location: 'Tamil Nadu, India',
      languages: ['English'],
      researchInterests: [s2?.ug?.major || 'Academic Research'],
      degree: s2?.doctorate?.status === 'Completed' || s2?.doctorate?.doctorateType ? 'PhD' : (s2?.pg?.degree || s2?.ug?.degree || 'Post Graduate'),
      degreeDetail: s2?.doctorate?.major
        ? `PhD in ${s2.doctorate.major}`
        : (s2?.pg?.degree ? `${s2.pg.degree} in ${s2.pg.major || 'Specialization'}` : 'Academic Qualification'),
      experienceYears: s3?.experiences?.length ? s3.experiences.length * 3 : (s3?.experienceYears || 5),
      institutionsCount: s3?.experiences?.length ? Math.max(1, s3.experiences.length) : (s3?.institutionsCount || 1),
      about: `${fullName} is an academician and researcher specializing in ${s2?.ug?.major || 'higher education'}.`,
      avatar: '/assets/extracted/prof_academic_portrait.jpg',
      isVerified: true,
      stats: {
        experienceYears: s3?.experiences?.length ? s3.experiences.length * 3 : (s3?.experienceYears || 5),
        researchPapers: (s5?.researchPapers?.length || 0) + 2,
        achievements: (s4?.achievements?.length || 0) + 1,
        presentations: (s5?.paperPresentations?.length || 0) + 1,
        projectsGrants: s5?.projectsGrants?.length || 0
      },
      quickHighlights: [
        s2?.ug?.major || 'Academic Studies',
        s3?.designation || 'Faculty Member'
      ],
      recentAchievements: s4?.achievements?.slice(0, 3).map((a) => ({
        title: a.title,
        issuer: a.issuer || 'Academic Body',
        year: a.year || '2024',
        image: a.image || '/assets/extracted/meena_award.png'
      })) || [],
      degreeInfo: [],
      tenthInfo: s2?.tenth,
      twelfthInfo: s2?.twelfth,
      diplomaInfo: s2?.diploma,
      ugInfo: s2?.ug,
      additionalUgInfo: s2?.additionalUg,
      pgInfo: s2?.pg,
      additionalPgInfo: s2?.additionalPg,
      doctorateInfo: s2?.doctorate,
      workingInfo: {
        experienceYears: s3?.experiences?.length ? s3.experiences.length * 3 : (s3?.experienceYears || 5),
        institutionsCount: s3?.experiences?.length ? Math.max(1, s3.experiences.length) : (s3?.institutionsCount || 1),
        experiences: s3?.experiences || []
      },
      achievements: s4?.achievements || [],
      researchPapers: s5?.researchPapers || [],
      paperPresentations: s5?.paperPresentations || [],
      projectsGrants: s5?.projectsGrants || [],
      photos: s6?.photos || [],
      socialProfiles: {}
    };

    try {
      const res = await fetch('/api/professors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newProfRecord)
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const saved = await res.json();
        setRegisteredProfessor(saved.professor || newProfRecord);
        setCurrentUser(saved.professor || newProfRecord);
        sessionStorage.setItem('prof_portfolio_user', JSON.stringify(saved.professor || newProfRecord));
        sessionStorage.removeItem('prof_reg_draft');
        setRegDraft({});
      } else {
        setRegisteredProfessor(newProfRecord);
        setCurrentUser(newProfRecord);
        sessionStorage.setItem('prof_portfolio_user', JSON.stringify(newProfRecord));
        sessionStorage.removeItem('prof_reg_draft');
        setRegDraft({});
      }
    } catch {
      setRegisteredProfessor(newProfRecord);
      setCurrentUser(newProfRecord);
      sessionStorage.setItem('prof_portfolio_user', JSON.stringify(newProfRecord));
    } finally {
      setIsSavingRegistration(false);
      navigateRoute('reg-complete');
    }
  };

  const handleFinishWithPhotos = async (data: PhotosData) => {
    updateRegDraft((prev) => ({ ...prev, step6: data }));
    await assembleAndSaveProfessor(data);
  };

  const handleSkipPhotos = async () => {
    await assembleAndSaveProfessor();
  };

  const handleSkipToFinish = async () => {
    await assembleAndSaveProfessor();
  };

  const [pendingProfileId, setPendingProfileId] = useState<string | null>(null);

  const handleSelectProfessor = (id: string) => {
    if (currentUser && currentUser.id === id) {
      setSelectedProfessorId(id);
      navigateRoute('profile', { professorId: id });
      return;
    }
    if (!currentUser || (currentUser.credits ?? 10) < 1) {
      setPendingProfileId(id);
      return;
    }
    handleUpdateCredits((currentUser.credits ?? 10) - 1);
    setSelectedProfessorId(id);
    navigateRoute('profile', { professorId: id });
  };

  const handleHeroSearchNavigate = (query?: string) => {
    if (!currentUser) {
      navigateRoute('login');
      return;
    }
    navigateRoute('directory', { searchQuery: query || '' });
  };

  const handleLoginSuccess = (user: Professor) => {
    if (user.avatar && user.avatar.includes('1534528741775-53994a69daeb')) {
      user.avatar = '';
    }
    setCurrentUser(user);
    sessionStorage.setItem('prof_portfolio_user', JSON.stringify(user));

    setSelectedProfessorId(user.id);
    setSelectedProfessor(user);
    navigateRoute('dashboard');
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { ...authHeaders() }
      });
    } catch {
      // ignore network errors on logout
    }
    setAuthToken(null);
    setCurrentUser(null);
    setSelectedProfessor(null);
    setSelectedProfessorId('demo-faculty-ramesh');
    sessionStorage.removeItem('prof_portfolio_user');
    sessionStorage.removeItem('admin_pp_auth');
    navigateRoute('home');
  };

  const handleToggleConnect = async (profId: string) => {
    if (currentUser?.id) {
      fetchConnectionsFromFirestore(currentUser.id).then((existing) => {
        const nextSet = new Set(existing);
        if (nextSet.has(profId)) nextSet.delete(profId);
        else nextSet.add(profId);
        saveConnectionsToFirestore(currentUser.id, Array.from(nextSet));
      });
    }
    try {
      const res = await fetch(`/api/professors/${profId}/connect`, {
        method: 'POST',
        headers: authHeaders()
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (selectedProfessor && selectedProfessor.id === profId) {
          setSelectedProfessor({
            ...selectedProfessor,
            isConnected: data.isConnected,
            connectionCount: data.connectionCount
          });
        }
      } else {
        // Fallback toggle for static hosting
        if (selectedProfessor && selectedProfessor.id === profId) {
          const nextConnected = !selectedProfessor.isConnected;
          setSelectedProfessor({
            ...selectedProfessor,
            isConnected: nextConnected,
            connectionCount: Math.max(0, (selectedProfessor.connectionCount || 0) + (nextConnected ? 1 : -1))
          });
        }
      }
    } catch (err) {
      if (selectedProfessor && selectedProfessor.id === profId) {
        const nextConnected = !selectedProfessor.isConnected;
        setSelectedProfessor({
          ...selectedProfessor,
          isConnected: nextConnected,
          connectionCount: Math.max(0, (selectedProfessor.connectionCount || 0) + (nextConnected ? 1 : -1))
        });
      }
    }
  };

  const handleProfileUpdated = (updatedProf: Professor) => {
    if (updatedProf.avatar && updatedProf.avatar.includes('1534528741775-53994a69daeb')) {
      updatedProf.avatar = '/assets/extracted/prof_academic_portrait.jpg';
    }
    setSelectedProfessor(updatedProf);
    if (currentUser && currentUser.id === updatedProf.id) {
      setCurrentUser(updatedProf);
      sessionStorage.setItem('prof_portfolio_user', JSON.stringify(updatedProf));
    }
  };

  const handleUpdateCredits = async (newCredits: number) => {
    if (currentUser) {
      const updatedUser: Professor = { ...currentUser, credits: newCredits };
      setCurrentUser(updatedUser);
      sessionStorage.setItem('prof_portfolio_user', JSON.stringify(updatedUser));

      if (selectedProfessor && selectedProfessor.id === currentUser.id) {
        setSelectedProfessor(updatedUser);
      }

      updateProfessorCreditsInFirestore(currentUser.id, newCredits);

      try {
        await fetch(`/api/professors/${currentUser.id}`, {
          method: 'PUT',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ credits: newCredits })
        });
      } catch (err) {
        console.error('Failed to sync credits to server:', err);
      }
    }
  };

  return (
    <CreditsProvider currentUser={currentUser} onSyncCredits={handleUpdateCredits}>
    <div className="min-h-screen bg-[#ffffff] text-[#403047] flex flex-col font-sans">

      {/* Navigation Header (Hidden in /admin-pp, /login, and /register) */}
      {currentView !== 'admin-pp' && currentView !== 'login' && currentView !== 'register' && (
        <Navbar
          currentView={currentView}
          onNavigate={(view, profId) => {
            if (view === 'admin-pp') {
              setIsViewingFromAdmin(true);
            }
            handleNavigate(view, profId);
          }}
          currentUser={currentUser}
          onLogout={handleLogout}
          isViewingFromAdmin={isViewingFromAdmin || (typeof window !== 'undefined' && sessionStorage.getItem('admin_pp_auth') === 'true')}
          onExitAdminView={() => {
            setIsViewingFromAdmin(false);
            if (typeof window !== 'undefined') {
              sessionStorage.removeItem('viewing_from_admin');
              sessionStorage.removeItem('admin_pp_auth');
            }
          }}
        />
      )}

      {/* Main Full-Page Content Router */}
      <main className={`flex-1 w-full ${currentView !== 'admin-pp' && currentView !== 'login' && currentView !== 'register' ? 'pt-20' : ''}`}>
        {/* FACULTY DASHBOARD */}
        {currentView === 'dashboard' && (
          currentUser ? (
            <DashboardPage
              currentUser={currentUser}
              onUpdateProfessor={handleProfileUpdated}
              onViewProfile={(id) => navigateRoute('profile', { professorId: id })}
              onNavigateHome={() => navigateRoute('home')}
              onOpenMessage={(prof) => {
                setSelectedProfessor(prof);
                setSelectedProfessorId(prof.id);
                navigateRoute('message', { professorId: prof.id });
              }}
              onNavigateDirectory={() => navigateRoute('directory')}
              onNavigateCredits={(needed?: number) => navigateRoute('credits', needed ? { needed } : undefined)}
              onLogout={handleLogout}
            />
          ) : (
            <div className="w-full py-20 px-4 text-center">
              <div className="max-w-md mx-auto p-8 rounded-3xl neu-raised space-y-4">
                <h2 className="text-xl font-black text-[#403047]">Faculty Dashboard</h2>
                <p className="text-sm text-gray-500">
                  Please sign in with your registered credentials to access and manage your faculty dashboard.
                </p>
                <button
                  type="button"
                  onClick={() => navigateRoute('login')}
                  className="px-6 py-2.5 rounded-full neu-btn-primary font-bold text-sm cursor-pointer"
                >
                  Sign In Now
                </button>
              </div>
            </div>
          )
        )}

        {/* HOME PAGE */}
        {currentView === 'home' && (
          <HomePage
            onNavigateToDirectory={handleHeroSearchNavigate}
            onNavigateRegister={() => navigateRoute('register')}
            onNavigateLogin={() => navigateRoute('login')}
          />
        )}

        {/* FULL PAGE: LOGIN */}
        {currentView === 'login' && (
          <LoginPage
            initialRole={activeLoginRole}
            onLoginSuccess={handleLoginSuccess}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateRegister={() => navigateRoute('register')}
            onNavigateContact={() => navigateRoute('contact')}
          />
        )}

        {/* FULL PAGE: CONTACT */}
        {currentView === 'contact' && (
          <ContactPage
            onNavigateHome={() => navigateRoute('home')}
            onNavigateDirectory={() => navigateRoute('directory')}
          />
        )}

        {/* FULL PAGE: MESSAGE */}
        {currentView === 'message' && (
          <MessagePage
            professor={
              selectedProfessor || {
                id: selectedProfessorId || 'demo-faculty-ramesh',
                name: 'Dr. Ramesh Kumar',
                designation: 'Professor & Head',
                department: 'Department of Computer Science & Engineering',
                institution: 'Anna University, Guindy Campus',
                avatar: '/assets/extracted/prof_academic_portrait.jpg'
              } as Professor
            }
            currentUser={currentUser}
            onBackToProfile={() => {
              if (selectedProfessorId) {
                navigateRoute('profile', { professorId: selectedProfessorId });
              } else {
                navigateRoute('directory');
              }
            }}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateDirectory={() => navigateRoute('directory')}
            onOpenLogin={() => navigateRoute('login')}
            onViewProfile={(id) => navigateRoute('profile', { professorId: id })}
          />
        )}

        {/* ABOUT PAGE */}
        {currentView === 'about' && (
          <AboutPage
            onNavigateHome={() => navigateRoute('home')}
            onNavigateDirectory={() => navigateRoute('directory')}
            onNavigateRegister={() => navigateRoute('register')}
            onNavigateLogin={() => navigateRoute('login')}
            currentUser={currentUser}
          />
        )}

        {/* DEDICATED ADMIN PORTAL */}
        {currentView === 'admin-pp' && (
          <AdminPage
            onNavigateHome={() => {
              setIsViewingFromAdmin(true);
              navigateRoute('home');
            }}
            onNavigateProfile={(profId) => {
              setIsViewingFromAdmin(true);
              if (typeof window !== 'undefined') {
                sessionStorage.setItem('viewing_from_admin', 'true');
              }
              setSelectedProfessorId(profId);
              navigateRoute('profile', { professorId: profId });
            }}
          />
        )}

        {/* CREDITS & WALLET FULL PAGE */}
        {currentView === 'credits' && (
          <CreditsPage
            currentUser={currentUser}
            onUpdateCredits={handleUpdateCredits}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateProfile={(id) => {
              const targetId = id || currentUser?.id;
              if (targetId) {
                setSelectedProfessorId(targetId);
                navigateRoute('profile', { professorId: targetId });
              } else {
                navigateRoute('directory');
              }
            }}
            onNavigateDashboard={() => navigateRoute('dashboard')}
            onNavigateLogin={() => navigateRoute('login')}
          />
        )}

        {/* DIRECTORY */}
        {currentView === 'directory' && (
          <DirectoryPage
            viewerRole={normalizeViewerRole(
              currentUser?.role,
              typeof window !== 'undefined' && sessionStorage.getItem('admin_pp_auth') === 'true'
            )}
            currentUser={currentUser}
            accessToast={directoryToast}
            onClearAccessToast={() => setDirectoryToast(null)}
            onSelectProfessor={handleSelectProfessor}
            initialSearchQuery={directoryInitialSearch}
          />
        )}

        {/* 3-CREDIT PROFILE UNLOCK MODAL */}
        {pendingProfileId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
            <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 space-y-4">
              <div className="space-y-1">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#54258A]">
                  Profile Access
                </span>
                <h3 className="text-lg font-black text-[#403047]">
                  Unlock Full Profile
                </h3>
                <p className="text-sm text-gray-600">
                  Viewing a professor&apos;s full academic profile requires <span className="font-bold text-[#54258A]">1 Credit</span>.
                </p>
              </div>

              {currentUser ? (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-bold">
                  <span className="text-gray-600">Your Current Balance:</span>
                  <span className="text-[#54258A] text-sm">{currentUser.credits ?? 10} Credits</span>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                  Please sign in to use your credits and view full profiles.
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setPendingProfileId(null)}
                  className="px-4 py-2 rounded-xl neu-btn-secondary text-xs font-bold text-[#403047] cursor-pointer"
                >
                  Cancel
                </button>

                {!currentUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingProfileId(null);
                      navigateRoute('login');
                    }}
                    className="px-4 py-2 rounded-xl neu-btn-primary text-xs font-bold cursor-pointer"
                  >
                    Sign In
                  </button>
                ) : (currentUser.credits ?? 10) < 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingProfileId(null);
                      navigateRoute('credits');
                    }}
                    className="px-4 py-2 rounded-xl neu-btn-primary text-xs font-bold cursor-pointer"
                  >
                    Buy Credits
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      const targetId = pendingProfileId;
                      setPendingProfileId(null);
                      await handleUpdateCredits((currentUser.credits ?? 10) - 1);
                      setSelectedProfessorId(targetId);
                      navigateRoute('profile', { professorId: targetId });
                    }}
                    className="px-4 py-2 rounded-xl neu-btn-primary text-xs font-bold cursor-pointer"
                  >
                    Confirm (1 Credit)
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PROFILE PAGE */}
        {currentView === 'profile' && selectedProfessor && (
          <ProfilePage
            professor={selectedProfessor}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateDirectory={() => navigateRoute('directory')}
            onNavigateDegreePage={() => {
              navigateRoute('degree-info', { professorId: selectedProfessor.id });
            }}
            onNavigateMessage={(prof: Professor) => {
              setSelectedProfessor(prof);
              setSelectedProfessorId(prof.id);
              navigateRoute('message', { professorId: prof.id });
            }}
            onToggleConnect={handleToggleConnect}
            currentUser={currentUser}
            onUpdateCredits={handleUpdateCredits}
            isCurrentUser={currentUser?.id === selectedProfessor.id}
            onNavigateDashboard={() => navigateRoute('dashboard')}
            onNavigateCredits={(needed?: number) => navigateRoute('credits', needed ? { needed } : undefined)}
            isViewingFromAdmin={isViewingFromAdmin || (typeof window !== 'undefined' && sessionStorage.getItem('admin_pp_auth') === 'true')}
            onNavigateAdmin={() => navigateRoute('admin-pp')}
          />
        )}

        {/* DEGREE INFO PAGE */}
        {currentView === 'degree-info' && selectedProfessor && (
          <DegreeInfoPage
            professor={selectedProfessor}
            onBackToProfile={() => {
              navigateRoute('profile', { professorId: selectedProfessor.id });
            }}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateDirectory={() => navigateRoute('directory')}
            onNavigateMessage={(prof: Professor) => {
              setSelectedProfessor(prof);
              setSelectedProfessorId(prof.id);
              navigateRoute('message', { professorId: prof.id });
            }}
            onToggleConnect={handleToggleConnect}
            isViewingFromAdmin={isViewingFromAdmin || (typeof window !== 'undefined' && sessionStorage.getItem('admin_pp_auth') === 'true')}
            onNavigateAdmin={() => navigateRoute('admin-pp')}
          />
        )}

        {/* ROLE CHOOSER: /register */}
        {currentView === 'register' && (
          <RoleChooserPage
            onSelectRole={(role) => {
              if (role === 'candidate') navigateRoute('register-candidate');
              else if (role === 'organisation') navigateRoute('register-organisation');
              else navigateRoute('register-faculty');
            }}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateLogin={() => navigateRoute('login')}
          />
        )}

        {/* CANDIDATE REGISTRATION: /register/candidate */}
        {currentView === 'register-candidate' && (
          <CandidateRegistrationPage
            onNavigateHome={() => navigateRoute('home')}
            onNavigateLogin={() => navigateRoute('login')}
            onChangeRole={() => navigateRoute('register')}
            onRegisterSuccess={(newUser) => {
              setCurrentUser(newUser);
              sessionStorage.setItem('prof_portfolio_user', JSON.stringify(newUser));
              navigateRoute('dashboard');
            }}
          />
        )}

        {/* ORGANISATION REGISTRATION: /register/organisation */}
        {currentView === 'register-organisation' && (
          <OrganisationRegistrationPage
            onNavigateHome={() => navigateRoute('home')}
            onNavigateLogin={() => navigateRoute('login')}
            onChangeRole={() => navigateRoute('register')}
            onRegisterSuccess={(newOrg) => {
              setCurrentUser(newOrg);
              sessionStorage.setItem('prof_portfolio_user', JSON.stringify(newOrg));
              navigateRoute('dashboard');
            }}
          />
        )}

        {/* FACULTY REGISTRATION STEP 1: /register/faculty */}
        {currentView === 'register-faculty' && (
          <RegistrationPage
            initialData={regDraft.step1}
            onNavigateHome={() => navigateRoute('home')}
            onNavigateLogin={() => navigateRoute('login')}
            onChangeRole={() => navigateRoute('register')}
            onRegisterSuccess={(newProf) => {
              setCurrentUser(newProf);
              sessionStorage.setItem('prof_portfolio_user', JSON.stringify(newProf));
              setSelectedProfessor(newProf);
              setSelectedProfessorId(newProf.id);
              navigateRoute('profile', { professorId: newProf.id });
            }}
          />
        )}

        {/* STEP 2: Education Qualification */}
        {currentView === 'education-qualification' && (
          <EducationQualificationPage
            registrationData={
              regDraft.step1 || {
                userId: 'prof-usr-draft',
                firstName: 'Faculty',
                lastName: 'Member',
                countryCode: '+91',
                phone: '9876543210',
                email: 'faculty.member@gmail.com',
                password: '123456'
              }
            }
            initialEducation={regDraft.step2}
            onNavigateHome={() => navigateRoute('home')}
            onBackToRegistration={() => navigateRoute('register')}
            onProceedToWorking={handleProceedToWorking}
            onSkip={handleSkipEducation}
            onSkipToFinish={handleSkipToFinish}
            isSaving={isSavingRegistration}
          />
        )}

        {/* STEP 3: Working Information */}
        {currentView === 'working-info' && (
          <WorkingInfoStep
            initialData={regDraft.step3}
            defaultInstitution={regDraft.step2?.ug?.college || regDraft.step2?.pg?.university || 'Academic Institution'}
            defaultDepartment={regDraft.step2?.ug?.major ? `Department of ${regDraft.step2.ug.major}` : undefined}
            onNavigateHome={() => navigateRoute('home')}
            onBack={() => navigateRoute('education-qualification')}
            onProceed={handleProceedToAchievements}
            onSkip={handleSkipWorking}
            onSkipToFinish={handleSkipToFinish}
            isSaving={isSavingRegistration}
          />
        )}

        {/* STEP 4: Achievements */}
        {currentView === 'achievements' && (
          <AchievementsStep
            initialData={regDraft.step4?.achievements}
            defaultInstitution={regDraft.step3?.institution || regDraft.step2?.ug?.college || 'Academic Institution'}
            onNavigateHome={() => navigateRoute('home')}
            onBack={() => navigateRoute('working-info')}
            onProceed={handleProceedToPapers}
            onSkip={handleSkipAchievements}
            onSkipToFinish={handleSkipToFinish}
            isSaving={isSavingRegistration}
          />
        )}

        {/* STEP 5: Papers & Presentations */}
        {currentView === 'papers-presentations' && (
          <PapersPresentationsStep
            initialData={regDraft.step5}
            defaultMajor={regDraft.step2?.ug?.major || 'Computer Science & Engineering'}
            defaultInstitution={regDraft.step3?.institution || regDraft.step2?.ug?.college || 'Academic Institution'}
            onNavigateHome={() => navigateRoute('home')}
            onBack={() => navigateRoute('achievements')}
            onProceed={handleProceedToPhotos}
            onSkip={handleSkipPapers}
            onSkipToFinish={handleSkipToFinish}
            isSaving={isSavingRegistration}
          />
        )}

        {/* STEP 6: Photos */}
        {currentView === 'photos' && (
          <PhotosStep
            initialData={regDraft.step6?.photos}
            defaultInstitution={regDraft.step3?.institution || regDraft.step2?.ug?.college || 'Academic Institution'}
            onNavigateHome={() => navigateRoute('home')}
            onBack={() => navigateRoute('papers-presentations')}
            onProceed={handleFinishWithPhotos}
            onSkip={handleSkipPhotos}
            isSaving={isSavingRegistration}
          />
        )}

        {/* REGISTRATION COMPLETION PAGE */}
        {currentView === 'reg-complete' && (registeredProfessor || currentUser) && (
          <RegistrationCompletionPage
            professor={registeredProfessor || currentUser!}
            onViewProfile={() => {
              const profId = (registeredProfessor || currentUser!).id;
              navigateRoute('profile', { professorId: profId });
            }}
            onOpenDashboard={() => navigateRoute('dashboard')}
            onExploreDirectory={() => navigateRoute('directory')}
            onNavigateHome={() => navigateRoute('home')}
          />
        )}

        {/* HELP & FAQS */}
        {currentView === 'help' && (
          <HelpPage onNavigateContact={() => navigateRoute('contact')} />
        )}

        {/* TERMS OF SERVICE */}
        {currentView === 'terms' && <TermsPage />}

        {/* PRIVACY POLICY & GRIEVANCE OFFICER */}
        {(currentView === 'privacy' || currentView === 'grievance') && (
          <PrivacyPage scrollToGrievance={currentView === 'grievance'} />
        )}

        {/* REFUND & CANCELLATION POLICY */}
        {currentView === 'refund-policy' && (
          <RefundPolicyPage onNavigateHelp={() => navigateRoute('help')} />
        )}
      </main>

      {/* Global Academic Footer (hidden on Admin, Messages, Login, and Register pages) */}
      {currentView !== 'admin-pp' &&
        currentView !== 'message' &&
        currentView !== 'login' &&
        ![
          'register',
          'register-candidate',
          'register-faculty',
          'register-organisation',
          'education-qualification',
          'working-info',
          'achievements',
          'papers-presentations',
          'photos',
          'reg-complete'
        ].includes(currentView) && (
        <Footer
          currentView={currentView}
          onNavigate={handleNavigate}
          currentUser={currentUser}
          isAdmin={typeof window !== 'undefined' && sessionStorage.getItem('admin_pp_auth') === 'true'}
          onLogout={handleLogout}
        />
      )}

    </div>
    </CreditsProvider>
  );
}
