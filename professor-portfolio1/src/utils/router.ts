export type AppView =
  | 'home'
  | 'directory'
  | 'profile'
  | 'degree-info'
  | 'dashboard'
  | 'login'
  | 'contact'
  | 'message'
  | 'register'
  | 'register-candidate'
  | 'register-faculty'
  | 'register-organisation'
  | 'education-qualification'
  | 'working-info'
  | 'achievements'
  | 'papers-presentations'
  | 'photos'
  | 'reg-complete'
  | 'about'
  | 'admin-pp'
  | 'credits'
  | 'terms'
  | 'privacy'
  | 'refund-policy'
  | 'help'
  | 'grievance';

export interface RouteMatch {
  view: AppView;
  professorId?: string;
  searchQuery?: string;
  loginRole?: 'faculty' | 'candidate' | 'organisation';
}

/**
 * Parses browser pathname and search query into application view and parameters.
 */
export function parseRouteFromLocation(pathname: string, search: string = ''): RouteMatch {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(search);
  const searchQuery = searchParams.get('q') || '';

  if (cleanPath === '/' || cleanPath === '') {
    return { view: 'home' };
  }

  // Admin Portal: /admin or /admin-pp
  if (
    cleanPath === '/admin' ||
    cleanPath === '/admin-pp' ||
    cleanPath.startsWith('/admin/') ||
    cleanPath.startsWith('/admin-pp/')
  ) {
    return { view: 'admin-pp' };
  }

  // Login Page: /login or /signin or /login/candidate or /login/organisation or /login/faculty
  if (
    cleanPath === '/login' ||
    cleanPath === '/signin' ||
    cleanPath.startsWith('/login/') ||
    cleanPath.startsWith('/signin/')
  ) {
    const roleParam = searchParams.get('role');
    let loginRole: 'faculty' | 'candidate' | 'organisation' = 'faculty';
    if (roleParam === 'candidate' || cleanPath.includes('/candidate')) {
      loginRole = 'candidate';
    } else if (
      roleParam === 'organisation' ||
      roleParam === 'organization' ||
      cleanPath.includes('/organisation') ||
      cleanPath.includes('/organization') ||
      cleanPath.includes('/institution')
    ) {
      loginRole = 'organisation';
    }
    return { view: 'login', loginRole };
  }

  // Directory (redirect old /directory/faculty, /directory/candidates, /directory/organisations to /directory)
  if (
    cleanPath === '/directory' ||
    cleanPath === '/professors' ||
    cleanPath === '/directory/faculty' ||
    cleanPath === '/directory/candidates' ||
    cleanPath === '/directory/organisations' ||
    cleanPath === '/directory/organizations'
  ) {
    return { view: 'directory', searchQuery };
  }

  // Contact Page: /contact or /contact-us
  if (cleanPath === '/contact' || cleanPath === '/contact-us') {
    return { view: 'contact' };
  }

  // Degree info: /profile/:id/degree-info or /professors/:id/degree-info or /:username/degree-info or /@:username/degree-info
  const degreeMatch = cleanPath.match(/^\/(?:(?:profile|professors)\/|@?)([^/]+)\/degree-info$/i);
  if (degreeMatch) {
    const raw = decodeURIComponent(degreeMatch[1]);
    const reserved = ['admin', 'login', 'signin', 'contact', 'about', 'credits', 'dashboard', 'directory', 'professors', 'register'];
    if (!reserved.includes(raw.toLowerCase())) {
      return { view: 'degree-info', professorId: raw.startsWith('@') ? raw.slice(1) : raw };
    }
  }

  // Message Page: /message or /professors/:id/message or /profile/:id/message or /:username/message or /@:username/message
  const messageMatch = cleanPath.match(/^\/(?:(?:profile|professors)\/|@?)([^/]+)\/message$/i);
  if (messageMatch) {
    const raw = decodeURIComponent(messageMatch[1]);
    const reserved = ['admin', 'login', 'signin', 'contact', 'about', 'credits', 'dashboard', 'directory', 'professors', 'register'];
    if (!reserved.includes(raw.toLowerCase())) {
      return { view: 'message', professorId: raw.startsWith('@') ? raw.slice(1) : raw };
    }
  }
  if (cleanPath === '/message') {
    return { view: 'message' };
  }

  // Profile: /profile/:id or /professors/:id
  const profileMatch = cleanPath.match(/^\/(?:profile|professors)\/([^/]+)$/i);
  if (profileMatch) {
    const raw = decodeURIComponent(profileMatch[1]);
    return { view: 'profile', professorId: raw.startsWith('@') ? raw.slice(1) : raw };
  }

  // Registration role chooser & role-specific routes
  if (
    cleanPath === '/register' ||
    cleanPath === '/register/personal-info' ||
    cleanPath === '/register/step-1'
  ) {
    return { view: 'register' };
  }
  if (cleanPath === '/register/candidate') {
    return { view: 'register-candidate' };
  }
  if (cleanPath === '/register/faculty') {
    return { view: 'register-faculty' };
  }
  if (cleanPath === '/register/organisation' || cleanPath === '/register/organization') {
    return { view: 'register-organisation' };
  }

  // Registration step 2: Degree Info
  if (
    cleanPath === '/register/degree-info' ||
    cleanPath === '/register/education' ||
    cleanPath === '/register/step-2' ||
    cleanPath === '/education-qualification'
  ) {
    return { view: 'education-qualification' };
  }

  // Registration step 3: Working Info
  if (
    cleanPath === '/register/working-info' ||
    cleanPath === '/register/working' ||
    cleanPath === '/register/step-3'
  ) {
    return { view: 'working-info' };
  }

  // Registration step 4: Achievements
  if (
    cleanPath === '/register/achievements' ||
    cleanPath === '/register/step-4'
  ) {
    return { view: 'achievements' };
  }

  // Registration step 5: Papers & Presentations
  if (
    cleanPath === '/register/papers-presentations' ||
    cleanPath === '/register/papers' ||
    cleanPath === '/register/step-5'
  ) {
    return { view: 'papers-presentations' };
  }

  // Registration step 6: Photos
  if (
    cleanPath === '/register/photos' ||
    cleanPath === '/register/step-6'
  ) {
    return { view: 'photos' };
  }

  // Registration complete
  if (cleanPath === '/register/complete' || cleanPath === '/reg-complete') {
    return { view: 'reg-complete' };
  }

  // Legal & Help Pages
  if (cleanPath === '/terms' || cleanPath === '/terms-of-service') {
    return { view: 'terms' };
  }
  if (cleanPath === '/privacy' || cleanPath === '/privacy-policy') {
    return { view: 'privacy' };
  }
  if (cleanPath === '/refund-policy' || cleanPath === '/refund-cancellation') {
    return { view: 'refund-policy' };
  }
  if (cleanPath === '/help' || cleanPath === '/faq' || cleanPath === '/faqs') {
    return { view: 'help' };
  }
  if (cleanPath === '/grievance' || cleanPath === '/grievance-officer') {
    return { view: 'grievance' };
  }

  // Direct root username vanity route: /:username or /@:username (e.g. /rahul-sharma, /@adrin, /adrwinjr)
  const rootUserMatch = cleanPath.match(/^\/@?([^/]+)$/i);
  if (rootUserMatch) {
    const raw = decodeURIComponent(rootUserMatch[1]);
    const reservedSlugs = [
      'admin', 'admin-pp', 'login', 'signin', 'contact', 'contact-us',
      'about', 'about-us', 'credits', 'buy-credits', 'dashboard',
      'directory', 'professors', 'profile', 'register', 'education-qualification',
      'working-info', 'achievements', 'papers-presentations', 'photos',
      'reg-complete', 'api', 'assets', 'home', 'terms', 'terms-of-service', 'privacy', 'privacy-policy',
      'refund-policy', 'refund-cancellation', 'help', 'faq', 'faqs', 'grievance', 'grievance-officer'
    ];
    if (!reservedSlugs.includes(raw.toLowerCase())) {
      return { view: 'profile', professorId: raw.startsWith('@') ? raw.slice(1) : raw };
    }
  }

  // Default fallback
  return { view: 'home' };
}

/**
 * Builds standard clean URL path for a given application view.
 */
export function buildRouteUrl(
  view: AppView,
  professorId?: string,
  searchQuery?: string,
  loginRole?: 'faculty' | 'candidate' | 'organisation'
): string {
  switch (view) {
    case 'home':
      return '/';
    case 'directory':
      return searchQuery ? `/directory?q=${encodeURIComponent(searchQuery)}` : '/directory';
    case 'profile': {
      if (!professorId) return '/directory';
      const clean = professorId.startsWith('@') ? professorId.slice(1) : professorId;
      return `/${encodeURIComponent(clean)}`;
    }
    case 'degree-info': {
      if (!professorId) return '/directory';
      const clean = professorId.startsWith('@') ? professorId.slice(1) : professorId;
      return `/${encodeURIComponent(clean)}/degree-info`;
    }
    case 'dashboard':
      return '/dashboard';
    case 'login':
      return loginRole && loginRole !== 'faculty' ? `/login?role=${loginRole}` : '/login';
    case 'contact':
      return '/contact';
    case 'message': {
      if (!professorId) return '/message';
      const clean = professorId.startsWith('@') ? professorId.slice(1) : professorId;
      return `/${encodeURIComponent(clean)}/message`;
    }
    case 'register':
      return '/register';
    case 'register-candidate':
      return '/register/candidate';
    case 'register-faculty':
      return '/register/faculty';
    case 'register-organisation':
      return '/register/organisation';
    case 'education-qualification':
      return '/register/degree-info';
    case 'working-info':
      return '/register/working-info';
    case 'achievements':
      return '/register/achievements';
    case 'papers-presentations':
      return '/register/papers-presentations';
    case 'photos':
      return '/register/photos';
    case 'reg-complete':
      return '/register/complete';
    case 'about':
      return '/about';
    case 'admin-pp':
      return '/admin';
    case 'credits':
      return '/credits';
    case 'terms':
      return '/terms';
    case 'privacy':
      return '/privacy';
    case 'refund-policy':
      return '/refund-policy';
    case 'help':
      return '/help';
    case 'grievance':
      return '/grievance';
    default:
      return '/';
  }
}
