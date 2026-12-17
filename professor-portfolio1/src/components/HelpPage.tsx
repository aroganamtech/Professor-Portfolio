import React, { useState } from 'react';
import { Search, ChevronDown, ChevronUp, Mail, Phone, HelpCircle } from 'lucide-react';
import { FAQ_SECTIONS } from '../data/faqData';
import { SITE_CONTACT } from '../config/siteContact';

interface HelpPageProps {
  onNavigateContact: () => void;
}

export const HelpPage: React.FC<HelpPageProps> = ({ onNavigateContact }) => {
  const [query, setQuery] = useState('');
  const [openSections, setOpenSections] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    FAQ_SECTIONS.forEach((s) => {
      init[s.id] = true;
    });
    return init;
  });
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});

  const q = query.trim().toLowerCase();

  const filteredSections = FAQ_SECTIONS.map((sec) => ({
    ...sec,
    items: q
      ? sec.items.filter(
          (item) =>
            item.question.toLowerCase().includes(q) ||
            item.answer.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q)
        )
      : sec.items
  })).filter((sec) => sec.items.length > 0);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* Header & Search */}
      <div className="space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4F0FA] text-[#54258A] text-xs font-bold">
          <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Help &amp; FAQs</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#403047]">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-[#4A4560]">
          Find answers about registration, credits, connections, privacy, and account access.
        </p>

        <div className="relative max-w-xl">
          <Search
            className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#595160]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help topics, credits, connections..."
            aria-label="Search FAQs"
            className="w-full h-[46px] pl-10 pr-4 bg-white border border-[#E4DAF2] focus:border-[#54258A] rounded-xl text-sm text-[#403047] placeholder-gray-500 focus:outline-none focus-visible:outline-2 focus-visible:outline-[#54258A]"
          />
        </div>
      </div>

      {/* Collapsible FAQ Sections */}
      {filteredSections.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E4DAF2] p-8 text-center text-sm text-[#4A4560]">
          No FAQ entries match &ldquo;{query}&rdquo;. Try a different keyword or contact us below.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSections.map((sec) => {
            const isSectionOpen = q ? true : Boolean(openSections[sec.id]);
            return (
              <div
                key={sec.id}
                className="bg-white rounded-2xl border border-[#E4DAF2] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setOpenSections((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                  }
                  aria-expanded={isSectionOpen}
                  className="w-full px-5 py-4 flex items-center justify-between text-left bg-[#FAF7FD] hover:bg-[#F4F0FA] transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-bold text-[#3B1A6B]">
                    {sec.title}
                  </span>
                  {isSectionOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#54258A]" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#54258A]" aria-hidden="true" />
                  )}
                </button>

                {isSectionOpen && (
                  <div className="divide-y divide-[#F1EDF7]">
                    {sec.items.map((item) => {
                      const isItemOpen = q ? true : Boolean(openItems[item.id]);
                      return (
                        <div key={item.id} className="px-5 py-3.5">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenItems((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            aria-expanded={isItemOpen}
                            className="w-full flex items-center justify-between gap-3 text-left text-sm font-semibold text-[#403047] hover:text-[#54258A] cursor-pointer py-1"
                          >
                            <span>{item.question}</span>
                            {isItemOpen ? (
                              <ChevronUp className="w-4 h-4 shrink-0 text-[#54258A]" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-4 h-4 shrink-0 text-[#595160]" aria-hidden="true" />
                            )}
                          </button>
                          {isItemOpen && (
                            <p className="mt-2 text-sm text-[#4A4560] leading-relaxed">
                              {item.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Still need help? */}
      <div className="bg-[#F7F3FC] rounded-2xl border border-[#E4DAF2] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="text-lg font-extrabold text-[#3B1A6B]">Still need help?</h2>
          <div className="flex flex-wrap items-center gap-4 text-sm text-[#4A4560]">
            <a
              href={`mailto:${SITE_CONTACT.email}`}
              className="inline-flex items-center gap-1.5 hover:text-[#54258A] hover:underline"
            >
              <Mail className="w-4 h-4 text-[#54258A]" aria-hidden="true" />
              <span>{SITE_CONTACT.email}</span>
            </a>
            <a
              href={`tel:${SITE_CONTACT.phone.replace(/[^+\d]/g, '')}`}
              className="inline-flex items-center gap-1.5 hover:text-[#54258A] hover:underline"
            >
              <Phone className="w-4 h-4 text-[#54258A]" aria-hidden="true" />
              <span>{SITE_CONTACT.phone}</span>
            </a>
          </div>
        </div>
        <button
          type="button"
          onClick={onNavigateContact}
          className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#54258A] hover:bg-[#431d70] text-white text-sm font-bold cursor-pointer transition-colors shrink-0"
        >
          Contact Us
        </button>
      </div>
    </section>
  );
};
