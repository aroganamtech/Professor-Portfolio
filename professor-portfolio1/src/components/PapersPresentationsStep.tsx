import React, { useState } from 'react';
import {
  Home,
  ChevronRight,
  FileText,
  Presentation,
  DollarSign,
  Plus,
  Trash2,
  ArrowRight,
  ArrowLeft,
  Calendar,
  BookOpen,
  MapPin,
  FastForward
} from 'lucide-react';
import { RegistrationStepTracker } from './RegistrationStepTracker';
import { ResearchPaperRecord, PresentationRecord, ProjectGrantRecord } from '../types';

export interface PapersPresentationsData {
  researchPapers: ResearchPaperRecord[];
  paperPresentations: PresentationRecord[];
  projectsGrants: ProjectGrantRecord[];
}

interface PapersPresentationsStepProps {
  initialData?: Partial<PapersPresentationsData>;
  defaultMajor?: string;
  defaultInstitution?: string;
  onNavigateHome: () => void;
  onBack: () => void;
  onProceed: (data: PapersPresentationsData) => void;
  onSkip: () => void;
  onSkipToFinish: () => void;
  isSaving?: boolean;
}

export const PapersPresentationsStep: React.FC<PapersPresentationsStepProps> = ({
  initialData,
  defaultMajor = 'Computer Science & Engineering',
  defaultInstitution = 'Academic Institution',
  onNavigateHome,
  onBack,
  onProceed,
  onSkip,
  onSkipToFinish,
  isSaving = false
}) => {
  // 1. Research Papers
  const [researchPapers, setResearchPapers] = useState<ResearchPaperRecord[]>(
    initialData?.researchPapers && initialData.researchPapers.length > 0
      ? initialData.researchPapers
      : [
          {
            sNo: 1,
            title: `Recent Advancements and Methodologies in ${defaultMajor}`,
            journal: 'International Journal of Advanced Academic Research',
            year: new Date().getFullYear().toString(),
            doi: '10.1109/IJAAR.2024'
          }
        ]
  );

  // 2. Presentations
  const [paperPresentations, setPaperPresentations] = useState<PresentationRecord[]>(
    initialData?.paperPresentations && initialData.paperPresentations.length > 0
      ? initialData.paperPresentations
      : [
          {
            sNo: 1,
            title: `Next-Generation Frameworks in Modern ${defaultMajor}`,
            conference: 'National Conference on Computing & Higher Education',
            location: 'Chennai, India',
            year: new Date().getFullYear().toString()
          }
        ]
  );

  // 3. Grants
  const [projectsGrants, setProjectsGrants] = useState<ProjectGrantRecord[]>(
    initialData?.projectsGrants && initialData.projectsGrants.length > 0
      ? initialData.projectsGrants
      : [
          {
            title: 'Institutional Research & Faculty Development Grant',
            fundingAgency: 'Higher Education Research Council',
            amount: '₹5,00,000',
            duration: '(2023 – 2025)',
            type: 'Campus'
          }
        ]
  );

  // Paper Handlers
  const handleAddPaper = () => {
    setResearchPapers((prev) => [
      ...prev,
      {
        sNo: prev.length + 1,
        title: '',
        journal: '',
        year: new Date().getFullYear().toString()
      }
    ]);
  };

  const handleRemovePaper = (index: number) => {
    setResearchPapers((prev) =>
      prev.filter((_, i) => i !== index).map((p, i) => ({ ...p, sNo: i + 1 }))
    );
  };

  const handleUpdatePaper = (
    index: number,
    field: keyof ResearchPaperRecord,
    value: string
  ) => {
    setResearchPapers((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // Presentation Handlers
  const handleAddPresentation = () => {
    setPaperPresentations((prev) => [
      ...prev,
      {
        sNo: prev.length + 1,
        title: '',
        conference: '',
        location: 'Tamil Nadu, India',
        year: new Date().getFullYear().toString()
      }
    ]);
  };

  const handleRemovePresentation = (index: number) => {
    setPaperPresentations((prev) =>
      prev.filter((_, i) => i !== index).map((p, i) => ({ ...p, sNo: i + 1 }))
    );
  };

  const handleUpdatePresentation = (
    index: number,
    field: keyof PresentationRecord,
    value: string
  ) => {
    setPaperPresentations((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  // Grant Handlers
  const handleAddGrant = () => {
    setProjectsGrants((prev) => [
      ...prev,
      {
        title: '',
        fundingAgency: 'AICTE / DST',
        amount: '₹10,00,000',
        duration: '(2024 – 2026)',
        type: 'AI'
      }
    ]);
  };

  const handleRemoveGrant = (index: number) => {
    setProjectsGrants((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateGrant = (
    index: number,
    field: keyof ProjectGrantRecord,
    value: string
  ) => {
    setProjectsGrants((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPapers = researchPapers
      .filter((p) => p.title.trim())
      .map((p, i) => ({
        ...p,
        sNo: i + 1,
        title: p.title.trim(),
        journal: p.journal.trim() || 'Academic Journal',
        year: String(p.year || '').trim() || new Date().getFullYear().toString()
      }));

    const cleanPresentations = paperPresentations
      .filter((p) => p.title.trim())
      .map((p, i) => ({
        ...p,
        sNo: i + 1,
        title: p.title.trim(),
        conference: (p.conference || '').trim() || 'National Conference',
        location: p.location.trim() || 'India',
        year: String(p.year || '').trim() || new Date().getFullYear().toString()
      }));

    const cleanGrants = projectsGrants
      .filter((g) => g.title.trim())
      .map((g) => ({
        ...g,
        title: g.title.trim(),
        fundingAgency: g.fundingAgency.trim() || 'Research Agency',
        amount: g.amount.trim() || '₹5,00,000',
        duration: g.duration.trim() || '(2024 – 2026)'
      }));

    onProceed({
      researchPapers: cleanPapers.length > 0 ? cleanPapers : researchPapers,
      paperPresentations:
        cleanPresentations.length > 0 ? cleanPresentations : paperPresentations,
      projectsGrants: cleanGrants.length > 0 ? cleanGrants : projectsGrants
    });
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
        <span className="font-bold text-[#54258A]">Papers & Presentations</span>
      </nav>

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto space-y-6">
        {/* Step Tracker (Step 5 of 6) */}
        <RegistrationStepTracker currentStep={5} />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Header Card */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 text-center space-y-1 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center mx-auto mb-2 shadow-xs">
              <FileText className="w-6 h-6" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#403047]">
              Papers & <span className="text-[#54258A]">Presentations</span>
            </h1>
            <p className="text-xs text-gray-500 font-medium max-w-lg mx-auto">
              Add your peer-reviewed publications, keynote presentations, and research grants
            </p>
          </div>

          {/* SECTION 1: Research Publications */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#403047]">
                    1. Research Papers & Publications
                  </h2>
                  <p className="text-xs text-gray-500">
                    Peer-reviewed journal articles and published papers
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddPaper}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] font-bold text-xs border border-[#f3bcd5] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Paper</span>
              </button>
            </div>

            <div className="space-y-3">
              {researchPapers.map((paper, index) => (
                <div
                  key={index}
                  className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f5c2d9] space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">
                      Paper #{paper.sNo}
                    </span>
                    {researchPapers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePaper(index)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove paper"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Paper Title <span className="text-[#54258A]">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Enter full paper title"
                        value={paper.title}
                        onChange={(e) =>
                          handleUpdatePaper(index, 'title', e.target.value)
                        }
                        className="w-full px-3.5 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Journal / Publisher
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. IEEE Transactions / Springer"
                        value={paper.journal}
                        onChange={(e) =>
                          handleUpdatePaper(index, 'journal', e.target.value)
                        }
                        className="w-full px-3.5 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year / DOI
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Year (e.g. 2024)"
                          value={paper.year}
                          onChange={(e) =>
                            handleUpdatePaper(index, 'year', e.target.value)
                          }
                          className="w-1/3 px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                        />
                        <input
                          type="text"
                          placeholder="DOI (optional)"
                          value={paper.doi || ''}
                          onChange={(e) =>
                            handleUpdatePaper(index, 'doi', e.target.value)
                          }
                          className="w-2/3 px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 2: Conference Presentations */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                  <Presentation className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#403047]">
                    2. Conference Presentations
                  </h2>
                  <p className="text-xs text-gray-500">
                    Conference talks, invited sessions, and symposia
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddPresentation}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] font-bold text-xs border border-[#f3bcd5] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Presentation</span>
              </button>
            </div>

            <div className="space-y-3">
              {paperPresentations.map((pres, index) => (
                <div
                  key={index}
                  className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f5c2d9] space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">
                      Presentation #{pres.sNo}
                    </span>
                    {paperPresentations.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemovePresentation(index)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove presentation"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-3">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Presentation Title <span className="text-[#54258A]">*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Deep Learning in Computational Biology"
                        value={pres.title}
                        onChange={(e) =>
                          handleUpdatePresentation(index, 'title', e.target.value)
                        }
                        className="w-full px-3.5 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Conference Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. IEEE ICACCS"
                        value={pres.conference}
                        onChange={(e) =>
                          handleUpdatePresentation(index, 'conference', e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Coimbatore, India"
                        value={pres.location}
                        onChange={(e) =>
                          handleUpdatePresentation(index, 'location', e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Year
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 2024"
                        value={pres.year}
                        onChange={(e) =>
                          handleUpdatePresentation(index, 'year', e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* SECTION 3: Funded Projects & Grants */}
          <div className="bg-white rounded-3xl border border-[#f5c2d9] p-6 sm:p-8 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200/80 gap-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffffff] border border-slate-200 text-[#54258A] flex items-center justify-center font-bold">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-[#403047]">
                    3. Research Projects & Grants
                  </h2>
                  <p className="text-xs text-gray-500">
                    Sponsored research projects, AICTE grants, or industry funding
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAddGrant}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ffffff] hover:bg-[#ffe2ee] text-[#54258A] font-bold text-xs border border-[#f3bcd5] transition-colors cursor-pointer self-start sm:self-auto"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Grant</span>
              </button>
            </div>

            <div className="space-y-3">
              {projectsGrants.map((grant, index) => (
                <div
                  key={index}
                  className="p-4 rounded-2xl bg-[#fffbfc] border border-[#f5c2d9] space-y-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#54258A] uppercase tracking-wider">
                      Grant #{index + 1}
                    </span>
                    {projectsGrants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveGrant(index)}
                        className="text-gray-400 hover:text-red-500 p-1 rounded-lg transition-colors cursor-pointer"
                        title="Remove grant"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="md:col-span-3">
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Project / Grant Title
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. AI-Based Predictive Analytics for Rural Healthcare"
                        value={grant.title}
                        onChange={(e) =>
                          handleUpdateGrant(index, 'title', e.target.value)
                        }
                        className="w-full px-3.5 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Funding Agency
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. DST-SERB / AICTE"
                        value={grant.fundingAgency}
                        onChange={(e) =>
                          handleUpdateGrant(index, 'fundingAgency', e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Amount Sanctioned
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. ₹12,50,000"
                        value={grant.amount}
                        onChange={(e) =>
                          handleUpdateGrant(index, 'amount', e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#403047] mb-1">
                        Duration
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. (2023 – 2026)"
                        value={grant.duration}
                        onChange={(e) =>
                          handleUpdateGrant(index, 'duration', e.target.value)
                        }
                        className="w-full px-3 py-2 bg-white border border-[#f3bcd5] focus:border-[#54258A] rounded-xl text-xs text-[#403047] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Action Buttons with Clear Skip Options */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onBack}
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
