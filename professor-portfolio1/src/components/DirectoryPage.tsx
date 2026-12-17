import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Search,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Building2,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  Check,
  Layers,
  Languages,
  Users,
  MapPin,
  Briefcase,
  Calendar,
  AlertCircle,
  X,
  UserCheck
} from 'lucide-react';
import { Professor } from '../types';
import { INITIAL_PROFESSORS } from '../data/seedData';
import { UserAvatar } from './UserAvatar';
import {
  AccountRoleType,
  ViewerRole,
  getAllowedAccountTypes,
  normalizeAccountType
} from '../config/directoryAccess';
import { DEMO_ACCOUNTS_DATA, toDemoProfessorProfile } from '../config/demoAccounts';
import { authHeaders } from '../utils/authService';

interface DirectoryPageProps {
  viewerRole?: ViewerRole;
  currentUser?: Professor | null;
  accessToast?: string | null;
  onClearAccessToast?: () => void;
  onSelectProfessor: (id: string) => void;
  initialSearchQuery?: string;
}

const ACCOUNT_TYPE_LABELS: Record<AccountRoleType, string> = {
  faculty: 'Faculty',
  candidate: 'Candidate',
  organisation: 'Organisation'
};

const ROLE_BADGE_CLASSES: Record<AccountRoleType, string> = {
  faculty: 'bg-[#F3EDFB] text-[#54258A] border border-[#E4DAF2]',
  candidate: 'bg-[#EFF6FF] text-[#1E40AF] border border-[#BFDBFE]',
  organisation: 'bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0]'
};

export const DirectoryPage: React.FC<DirectoryPageProps> = ({
  viewerRole = 'guest',
  currentUser = null,
  accessToast = null,
  onClearAccessToast,
  onSelectProfessor,
  initialSearchQuery = ''
}) => {
  const allowedTypes = getAllowedAccountTypes(viewerRole);

  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  // Account type filter (none ticked = all allowed types)
  const [selectedTypes, setSelectedTypes] = useState<AccountRoleType[]>([]);

  // Shared filters (always visible when options exist)
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  const [selectedCities, setSelectedCities] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);

  // Type-specific filters (shown only when exactly one account type is ticked)
  const [selectedDegrees, setSelectedDegrees] = useState<string[]>([]);
  const [selectedMajors, setSelectedMajors] = useState<string[]>([]);
  const [selectedLanguages, setSelectedLanguages] = useState<string[]>([]);
  const [selectedQualifications, setSelectedQualifications] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const [selectedExpRanges, setSelectedExpRanges] = useState<string[]>([]);
  const [selectedOrgTypes, setSelectedOrgTypes] = useState<string[]>([]);

  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    accountType: true,
    state: true,
    city: true,
    gender: true,
    degree: false,
    major: false,
    language: false,
    qualification: false,
    skills: false,
    experience: false,
    orgType: false
  });
  const [expandedOptions, setExpandedOptions] = useState<Record<string, boolean>>({});
  const filterScrollRef = useRef<HTMLDivElement>(null);
  const [showBottomFade, setShowBottomFade] = useState(false);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(16);

  const [members, setMembers] = useState<Professor[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [availableFilters, setAvailableFilters] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!accessToast) return;
    const t = window.setTimeout(() => {
      onClearAccessToast?.();
    }, 4000);
    return () => window.clearTimeout(t);
  }, [accessToast, onClearAccessToast]);

  // Clear selected types that are no longer allowed if viewerRole changes
  useEffect(() => {
    setSelectedTypes((prev) => prev.filter((t) => allowedTypes.includes(t)));
  }, [viewerRole]);

  const resetAllFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedTypes([]);
    setSelectedStates([]);
    setSelectedCities([]);
    setSelectedGenders([]);
    setSelectedDegrees([]);
    setSelectedMajors([]);
    setSelectedLanguages([]);
    setSelectedQualifications([]);
    setSelectedSkills([]);
    setSelectedExpRanges([]);
    setSelectedOrgTypes([]);
    setCurrentPage(1);
  }, []);

  const fetchDirectory = useCallback(async (pageToLoad: number = currentPage) => {
    setLoading(true);
    let loadedFromApi = false;
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.append('q', searchQuery.trim());
      if (selectedTypes.length > 0) params.append('type', selectedTypes.join(','));
      if (selectedStates.length > 0) params.append('state', selectedStates.join(','));
      if (selectedCities.length > 0) params.append('city', selectedCities.join(','));
      if (selectedGenders.length > 0) params.append('gender', selectedGenders.join(','));

      if (selectedTypes.length === 1) {
        const onlyType = selectedTypes[0];
        if (onlyType === 'faculty') {
          if (selectedDegrees.length) params.append('degree', selectedDegrees.join(','));
          if (selectedMajors.length) params.append('major', selectedMajors.join(','));
          if (selectedLanguages.length) params.append('language', selectedLanguages.join(','));
        } else if (onlyType === 'candidate') {
          if (selectedQualifications.length) params.append('qualification', selectedQualifications.join(','));
          if (selectedSkills.length) params.append('skills', selectedSkills.join(','));
          if (selectedExpRanges.length) params.append('experience', selectedExpRanges.join(','));
        } else if (onlyType === 'organisation') {
          if (selectedOrgTypes.length) params.append('orgType', selectedOrgTypes.join(','));
        }
      }

      params.append('page', pageToLoad.toString());
      params.append('limit', itemsPerPage.toString());

      const res = await fetch(`/api/directory?${params.toString()}`, {
        headers: { ...authHeaders() }
      });
      if (res.ok) {
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const data = await res.json();
          setMembers(data.items || data.professors || []);
          setTotalCount(data.totalCount || 0);
          setTotalPages(data.totalPages || 1);
          setAvailableFilters(data.filterOptions || {});
          loadedFromApi = true;
        }
      }
    } catch {
      // fallback below
    }

    if (!loadedFromApi) {
      if (import.meta.env.VITE_DEMO_MODE === 'true') {
        const base = DEMO_ACCOUNTS_DATA.filter((a) => allowedTypes.includes(a.role)).map(
          toDemoProfessorProfile
        );
        const stateSet = new Set<string>();
        const citySet = new Set<string>();
        const genderSet = new Set<string>();
        const degreeSet = new Set<string>();
        const majorSet = new Set<string>();
        const langSet = new Set<string>();
        const qualSet = new Set<string>();
        const skillSet = new Set<string>();
        const expSet = new Set<string>();
        const orgTypeSet = new Set<string>();
        const typeSet = new Set<string>();
        for (const p of base) {
          const r = normalizeAccountType(p.role) || 'faculty';
          typeSet.add(r);
          const loc = (p.location || '').split(',').map((s) => s.trim());
          const c = p.city || loc[0] || '';
          const s = p.state || loc[1] || '';
          if (s) stateSet.add(s);
          if (c) citySet.add(c);
          if (r !== 'organisation' && p.gender) genderSet.add(p.gender);
          if (r === 'faculty') {
            if (p.degree) degreeSet.add(p.degree);
            if (p.major) majorSet.add(p.major);
            p.languages?.forEach((l) => langSet.add(l));
          } else if (r === 'candidate') {
            if (p.highestQualification) qualSet.add(p.highestQualification);
            p.skills?.forEach((sk) => skillSet.add(sk));
            const yrs = p.experienceYears || 0;
            expSet.add(yrs <= 2 ? '0-2 years' : yrs <= 5 ? '3-5 years' : '5+ years');
          } else if (r === 'organisation' && p.organisationType) {
            orgTypeSet.add(p.organisationType);
          }
        }
        setAvailableFilters({
          accountTypes: Array.from(typeSet),
          states: Array.from(stateSet),
          cities: Array.from(citySet),
          genders: Array.from(genderSet),
          degrees: Array.from(degreeSet),
          majors: Array.from(majorSet),
          languages: Array.from(langSet),
          qualifications: Array.from(qualSet),
          skills: Array.from(skillSet),
          experienceRanges: Array.from(expSet),
          orgTypes: Array.from(orgTypeSet)
        });

        let filtered = [...base];
        if (selectedTypes.length > 0) {
          filtered = filtered.filter((p) => selectedTypes.includes(normalizeAccountType(p.role) || 'faculty'));
        }
        const q = searchQuery.trim().toLowerCase();
        if (q) {
          filtered = filtered.filter(
            (p) =>
              p.name.toLowerCase().includes(q) ||
              (p.institution || '').toLowerCase().includes(q) ||
              (p.location || '').toLowerCase().includes(q) ||
              (p.skills || []).some((sk) => sk.toLowerCase().includes(q))
          );
        }
        if (selectedStates.length > 0) {
          filtered = filtered.filter((p) => selectedStates.includes(p.state || p.location?.split(',')[1]?.trim() || ''));
        }
        if (selectedCities.length > 0) {
          filtered = filtered.filter((p) => selectedCities.includes(p.city || p.location?.split(',')[0]?.trim() || ''));
        }
        if (selectedGenders.length > 0) {
          filtered = filtered.filter((p) => p.role !== 'organisation' && selectedGenders.includes(p.gender));
        }
        if (selectedTypes.length === 1) {
          const only = selectedTypes[0];
          if (only === 'faculty') {
            if (selectedDegrees.length) filtered = filtered.filter((p) => selectedDegrees.includes(p.degree));
            if (selectedMajors.length) filtered = filtered.filter((p) => selectedMajors.includes(p.major || ''));
            if (selectedLanguages.length) filtered = filtered.filter((p) => selectedLanguages.every((l) => p.languages?.includes(l)));
          } else if (only === 'candidate') {
            if (selectedQualifications.length) filtered = filtered.filter((p) => selectedQualifications.includes(p.highestQualification || ''));
            if (selectedSkills.length) filtered = filtered.filter((p) => selectedSkills.some((sk) => p.skills?.includes(sk)));
            if (selectedExpRanges.length) {
              filtered = filtered.filter((p) => {
                const yrs = p.experienceYears || 0;
                const b = yrs <= 2 ? '0-2 years' : yrs <= 5 ? '3-5 years' : '5+ years';
                return selectedExpRanges.includes(b);
              });
            }
          } else if (only === 'organisation' && selectedOrgTypes.length) {
            filtered = filtered.filter((p) => selectedOrgTypes.includes(p.organisationType || ''));
          }
        }
        setMembers(filtered.slice(0, itemsPerPage));
        setTotalCount(filtered.length);
        setTotalPages(Math.ceil(filtered.length / itemsPerPage) || 1);
      } else {
        const list = INITIAL_PROFESSORS.slice(0, itemsPerPage);
        setMembers(list);
        setTotalCount(INITIAL_PROFESSORS.length);
        setTotalPages(Math.ceil(INITIAL_PROFESSORS.length / itemsPerPage) || 1);
      }
    }
    setLoading(false);
  }, [
    searchQuery,
    selectedTypes,
    selectedStates,
    selectedCities,
    selectedGenders,
    selectedDegrees,
    selectedMajors,
    selectedLanguages,
    selectedQualifications,
    selectedSkills,
    selectedExpRanges,
    selectedOrgTypes,
    currentPage,
    itemsPerPage
  ]);

  useEffect(() => {
    fetchDirectory(currentPage);
  }, [fetchDirectory, currentPage]);

  const toggleFilter = <T extends string>(
    list: T[],
    setList: React.Dispatch<React.SetStateAction<T[]>>,
    value: T
  ) => {
    setCurrentPage(1);
    if (list.includes(value)) {
      setList(list.filter((item) => item !== value));
    } else {
      setList([...list, value]);
    }
  };

  const updateScrollFade = useCallback(() => {
    const el = filterScrollRef.current;
    if (!el) {
      setShowBottomFade(false);
      return;
    }
    const hasMoreBelow = el.scrollHeight - el.scrollTop - el.clientHeight > 6;
    setShowBottomFade(hasMoreBelow);
  }, []);

  useEffect(() => {
    updateScrollFade();
    window.addEventListener('resize', updateScrollFade);
    return () => window.removeEventListener('resize', updateScrollFade);
  }, [updateScrollFade, openSections, expandedOptions, availableFilters, selectedTypes]);

  const toggleSection = (section: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const renderFilterSection = (
    key: string,
    title: string,
    icon: React.ReactNode,
    options: string[] | undefined,
    selected: string[],
    setSelected: React.Dispatch<React.SetStateAction<string[]>>,
    labelMap?: Record<string, string>,
    isLast = false
  ) => {
    if (!options || options.length === 0) return null;
    const isExpandedAll = Boolean(expandedOptions[key]);
    const hasMoreThanFive = options.length > 5;
    const visibleOptions = hasMoreThanFive && !isExpandedAll ? options.slice(0, 5) : options;

    return (
      <div key={key} className={isLast ? 'py-3' : 'border-b border-slate-200/80 py-3'}>
        <button
          type="button"
          onClick={() => toggleSection(key)}
          aria-expanded={Boolean(openSections[key])}
          className="w-full flex items-center justify-between text-[14px] font-bold text-[#403047] hover:text-[#54258A] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
        >
          <span className="flex items-center gap-2">
            {icon}
            {title}
          </span>
          {openSections[key] ? (
            <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          )}
        </button>

        {openSections[key] && (
          <div className="mt-2 flex flex-col gap-1 pl-6 text-xs">
            {visibleOptions.map((opt) => {
              const isChecked = selected.includes(opt);
              return (
                <label
                  key={opt}
                  tabIndex={0}
                  role="checkbox"
                  aria-checked={isChecked}
                  onClick={() => toggleFilter(selected, setSelected, opt)}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      toggleFilter(selected, setSelected, opt);
                    }
                  }}
                  className="min-h-[36px] lg:min-h-[30px] lg:h-[30px] flex items-center gap-2.5 cursor-pointer text-[#40354a] hover:text-[#54258A] select-none rounded focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#54258A]"
                >
                  <div
                    className={`w-3.5 h-3.5 rounded border flex items-center justify-center transition-colors shrink-0 ${
                      isChecked
                        ? 'bg-[#54258A] border-[#54258A] text-white'
                        : 'border-gray-300 bg-white hover:border-[#54258A]'
                    }`}
                  >
                    {isChecked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                  </div>
                  <span className="truncate">{labelMap ? labelMap[opt] || opt : opt}</span>
                </label>
              );
            })}

            {hasMoreThanFive && (
              <button
                type="button"
                onClick={() =>
                  setExpandedOptions((prev) => ({ ...prev, [key]: !prev[key] }))
                }
                className="self-start mt-0.5 text-[12px] font-bold text-[#54258A] hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
              >
                {isExpandedAll ? 'Show less' : `Show more (${options.length - 5})`}
              </button>
            )}
          </div>
        )}
      </div>
    );
  };

  const activeFilterCount =
    selectedTypes.length +
    selectedStates.length +
    selectedCities.length +
    selectedGenders.length +
    selectedDegrees.length +
    selectedMajors.length +
    selectedLanguages.length +
    selectedQualifications.length +
    selectedSkills.length +
    selectedExpRanges.length +
    selectedOrgTypes.length;

  const currentGroupIndex = Math.floor((currentPage - 1) / 5);
  const startPage = currentGroupIndex * 5 + 1;
  const endPage = Math.min(totalPages, startPage + 4);
  const visiblePages: number[] = [];
  for (let p = startPage; p <= endPage; p++) {
    visiblePages.push(p);
  }

  const startIdx = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endIdx = Math.min((currentPage - 1) * itemsPerPage + members.length, totalCount);

  const accountTypeOptions = (availableFilters.accountTypes || []).filter((t) =>
    allowedTypes.includes(t as AccountRoleType)
  );
  const onlySelectedType = selectedTypes.length === 1 ? selectedTypes[0] : null;

  return (
    <div className="w-full flex-1 lg:flex lg:items-start">
      {/* Mobile Filter Toggle Button (< lg) */}
      <div className="lg:hidden col-span-1 px-4 pt-3">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((prev) => !prev)}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-2xl neu-btn-secondary flex items-center justify-between text-xs font-bold text-[#403047] cursor-pointer shadow-xs active:scale-98 transition-all"
        >
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[#54258A]" />
            <span>Filters &amp; Categories</span>
            {activeFilterCount > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#54258A] text-white">
                {activeFilterCount} Active
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold text-[#54258A]">
            {mobileFiltersOpen ? 'Hide Filters ▲' : 'Show Filters ▼'}
          </span>
        </button>
      </div>

      <style>{`
        .pp-no-scrollbar {
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .pp-no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>
      {/* Left Filter Sidebar */}
      <aside
        className={`w-full lg:w-72 lg:shrink-0 lg:sticky lg:top-20 lg:h-[calc(100vh-80px)] lg:flex lg:flex-col bg-white border-b lg:border-b-0 lg:border-r border-slate-200/80 ${
          mobileFiltersOpen ? 'block' : 'hidden lg:flex'
        }`}
      >
        <div className="shrink-0 bg-white border-b border-slate-200/80 text-[#403047] px-5 py-3.5 flex items-center gap-2 font-bold text-sm">
          <SlidersHorizontal className="w-4 h-4 text-[#54258A]" />
          <span>Filter Directory</span>
        </div>

        <div className="relative flex-1 min-h-0 flex flex-col">
          <div
            ref={filterScrollRef}
            onScroll={updateScrollFade}
            className="flex-1 min-h-0 overflow-y-auto pp-no-scrollbar px-4 sm:px-5"
          >
            {/* Top Group: Account type (only types allowed for logged-in role) */}
            {accountTypeOptions.length > 0 &&
              renderFilterSection(
                'accountType',
                'Account type',
                <UserCheck className="w-4 h-4 text-[#54258A]" />,
                accountTypeOptions,
                selectedTypes,
                setSelectedTypes as React.Dispatch<React.SetStateAction<string[]>>,
                ACCOUNT_TYPE_LABELS
              )}

            {/* Shared Filters: State, City, Gender */}
            {renderFilterSection('state', 'State', <MapPin className="w-4 h-4 text-[#54258A]" />, availableFilters.states, selectedStates, setSelectedStates)}
            {renderFilterSection('city', 'City', <MapPin className="w-4 h-4 text-[#54258A]" />, availableFilters.cities, selectedCities, setSelectedCities)}
            {renderFilterSection(
              'gender',
              'Gender',
              <Users className="w-4 h-4 text-[#54258A]" />,
              availableFilters.genders,
              selectedGenders,
              setSelectedGenders,
              undefined,
              !onlySelectedType
            )}

            {/* Type-specific Filters (shown ONLY when exactly one Account type is ticked; collapsed by default) */}
            {onlySelectedType === 'faculty' && (
              <>
                {renderFilterSection('degree', 'Degree', <GraduationCap className="w-4 h-4 text-[#54258A]" />, availableFilters.degrees, selectedDegrees, setSelectedDegrees)}
                {renderFilterSection('major', 'Major', <Layers className="w-4 h-4 text-[#54258A]" />, availableFilters.majors, selectedMajors, setSelectedMajors)}
                {renderFilterSection('language', 'Language', <Languages className="w-4 h-4 text-[#54258A]" />, availableFilters.languages, selectedLanguages, setSelectedLanguages, undefined, true)}
              </>
            )}

            {onlySelectedType === 'candidate' && (
              <>
                {renderFilterSection('qualification', 'Qualification', <GraduationCap className="w-4 h-4 text-[#54258A]" />, availableFilters.qualifications, selectedQualifications, setSelectedQualifications)}
                {renderFilterSection('skills', 'Skills', <Briefcase className="w-4 h-4 text-[#54258A]" />, availableFilters.skills, selectedSkills, setSelectedSkills)}
                {renderFilterSection('experience', 'Experience', <Calendar className="w-4 h-4 text-[#54258A]" />, availableFilters.experienceRanges, selectedExpRanges, setSelectedExpRanges, undefined, true)}
              </>
            )}

            {onlySelectedType === 'organisation' &&
              renderFilterSection('orgType', 'Organisation type', <Building2 className="w-4 h-4 text-[#54258A]" />, availableFilters.orgTypes, selectedOrgTypes, setSelectedOrgTypes, undefined, true)}
          </div>

          {/* Soft bottom fade when more filter options are below */}
          {showBottomFade && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white to-transparent"
            />
          )}
        </div>

        {/* Pinned Action Buttons */}
        <div className="shrink-0 bg-white border-t border-slate-200/80 px-4 sm:px-5 py-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setCurrentPage(1);
              fetchDirectory(1);
            }}
            className="w-full btn-primary btn-md cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span>Apply Filters</span>
          </button>

          <button
            type="button"
            onClick={resetAllFilters}
            className="w-full btn-tertiary btn-sm cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#54258A]" />
            <span>Clear filters</span>
          </button>
        </div>
      </aside>

      {/* Right Content Area */}
      <div className="flex-1 min-w-0 w-full">
        <div className="p-4 sm:p-6 lg:p-8 space-y-5">
          {/* Blocked access toast */}
          {accessToast && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm font-semibold text-amber-900"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>{accessToast}</span>
              </div>
              <button
                type="button"
                onClick={onClearAccessToast}
                aria-label="Dismiss notice"
                className="p-1 text-amber-800 hover:text-amber-950 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Heading + Search box */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <h1 className="text-2xl sm:text-[28px] font-black text-[#403047] tracking-tight">
              Directory
            </h1>

            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search names, institutions, skills, cities..."
                aria-label="Search directory"
                className="w-full h-[44px] pl-10 pr-3.5 bg-white border border-[#E4DAF2] focus:border-[#54258A] rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]"
              />
            </div>
          </div>

          {/* Header Count */}
          <div className="text-xs sm:text-sm font-semibold text-gray-700 whitespace-nowrap">
            Showing <span className="font-bold text-[#403047]">{startIdx} - {endIdx}</span> of{' '}
            <span className="font-bold text-[#403047]">{totalCount}</span> Directory Members
          </div>

          {/* Loading Indicator */}
          {loading && (
            <div className="py-20 text-center text-gray-400">
              <div className="w-9 h-9 border-3 border-[#54258A] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              <p className="text-xs font-medium">Updating directory...</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && members.length === 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
              <p className="text-sm font-bold text-[#403047]">
                No directory members match these filters
              </p>
              <p className="text-xs text-gray-500">
                Try selecting different options or click Clear filters to view all members.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#54258A] text-white text-xs font-bold rounded-full hover:bg-[#431d70] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Clear filters</span>
              </button>
            </div>
          )}

          {/* Combined Results Grid */}
          {!loading && members.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {members.map((member) => {
                const role: AccountRoleType = normalizeAccountType(member.role) || 'faculty';
                const isSelf = Boolean(currentUser && currentUser.id === member.id);
                const topSkills = (member.skills?.length ? member.skills : member.researchInterests || []).slice(0, 3);
                const orgCityState =
                  member.city && member.state ? `${member.city}, ${member.state}` : member.location;

                return (
                  <div
                    key={member.id}
                    className="relative rounded-2xl neu-raised neu-raised-hover p-3 flex flex-row items-center gap-3 group min-h-[154px]"
                  >
                    {/* Top-right role badge (+ "You" if self) */}
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                      {isSelf && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#54258A] text-white">
                          You
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${ROLE_BADGE_CLASSES[role]}`}
                      >
                        {ACCOUNT_TYPE_LABELS[role]}
                      </span>
                    </div>

                    <div className="w-[96px] h-[126px] sm:w-[100px] sm:h-[130px] rounded-xl overflow-hidden neu-inset-sm flex-shrink-0">
                      <UserAvatar
                        src={member.photo || member.avatar}
                        name={member.name}
                        alt={`Portrait of ${member.name}`}
                        className="w-full h-full group-hover:scale-105 transition-transform duration-300"
                        textClassName="text-xl"
                      />
                    </div>

                    <div className="flex flex-col justify-between flex-1 min-w-0 h-full py-0.5 text-left">
                      <div className="pr-16">
                        <h3 className="text-xs sm:text-[13px] font-black text-[#403047] group-hover:text-[#54258A] transition-colors truncate leading-tight">
                          {member.name}
                        </h3>

                        {role === 'faculty' && (
                          <>
                            <p className="text-[11px] text-gray-600 font-medium truncate mb-2">
                              {member.shortRole || member.designation}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-[#403047] font-semibold mb-1">
                              <Building2 className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                              <span className="truncate">{member.institution}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-gray-600 font-medium mb-2.5">
                              <GraduationCap className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                              <span className="truncate">{member.degreeDetail || member.degree}</span>
                            </div>
                          </>
                        )}

                        {role === 'candidate' && (
                          <>
                            <p className="text-[11px] text-gray-600 font-medium truncate mb-1">
                              {member.highestQualification || member.degree}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-[#403047] font-semibold mb-1.5">
                              <GraduationCap className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                              <span className="truncate">{member.fieldOfStudy || member.major}</span>
                            </div>
                            {topSkills.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-2">
                                {topSkills.map((sk) => (
                                  <span
                                    key={sk}
                                    className="px-1.5 py-0.5 rounded-md bg-[#F4F0FA] text-[#54258A] text-[10px] font-semibold truncate max-w-[110px]"
                                  >
                                    {sk}
                                  </span>
                                ))}
                              </div>
                            )}
                          </>
                        )}

                        {role === 'organisation' && (
                          <>
                            <p className="text-[11px] text-[#065F46] font-semibold truncate mb-1.5">
                              {member.organisationType || 'Institution'}
                            </p>
                            <div className="flex items-center gap-1 text-[11px] text-[#403047] font-semibold mb-1">
                              <MapPin className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                              <span className="truncate">{orgCityState}</span>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] text-gray-600 font-medium mb-2.5">
                              <Calendar className="w-3.5 h-3.5 text-[#54258A] flex-shrink-0" />
                              <span className="truncate">Est. {member.yearEstablished || '2000'}</span>
                            </div>
                          </>
                        )}
                      </div>

                      {!isSelf && (
                        <div>
                          <button
                            type="button"
                            onClick={() => onSelectProfessor(member.id)}
                            className="btn-secondary btn-sm whitespace-nowrap cursor-pointer"
                          >
                            <span>View Profile · 1 Credit</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pt-6 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (startPage > 1) {
                    setCurrentPage(Math.max(1, startPage - 5));
                  } else if (currentPage > 1) {
                    setCurrentPage((p) => Math.max(1, p - 1));
                  }
                }}
                disabled={currentPage === 1 && startPage === 1}
                className="w-9 h-9 rounded-full neu-btn-secondary flex items-center justify-center text-gray-600 hover:text-[#54258A] disabled:opacity-30 transition-all cursor-pointer"
                title="Previous Pages"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {visiblePages.map((pageNum) => (
                <button
                  key={pageNum}
                  type="button"
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-9 h-9 rounded-full font-bold text-xs transition-all cursor-pointer ${
                    currentPage === pageNum
                      ? 'neu-btn-primary'
                      : 'neu-btn-secondary text-gray-700 hover:text-[#54258A]'
                  }`}
                >
                  {pageNum}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  const nextGroupStart = startPage + 5;
                  if (nextGroupStart <= totalPages) {
                    setCurrentPage(nextGroupStart);
                  } else if (currentPage < totalPages) {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                  }
                }}
                disabled={currentPage === totalPages && endPage >= totalPages}
                className="w-9 h-9 rounded-full neu-btn-secondary flex items-center justify-center text-gray-600 hover:text-[#54258A] disabled:opacity-30 transition-all cursor-pointer"
                title="Next Pages"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
