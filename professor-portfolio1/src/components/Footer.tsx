import React, { useState, useEffect } from 'react';
import { Logo } from './Logo';
import { Mail, Phone, MapPin, ArrowUp, Linkedin, Instagram, Youtube, Facebook, Twitter, ShieldAlert, HelpCircle } from 'lucide-react';
import { AppView } from '../utils/router';
import { Professor } from '../types';
import { SITE_CONTACT } from '../config/siteContact';

interface FooterProps {
  currentView?: AppView;
  onNavigate: (view: AppView, professorId?: string) => void;
  currentUser?: Professor | null;
  isAdmin?: boolean;
  onLogout?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  currentUser,
  isAdmin = false,
  onLogout
}) => {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSocialIcon = (id: 'linkedin' | 'instagram' | 'youtube' | 'facebook' | 'twitter') => {
    if (id === 'linkedin') return <Linkedin className="w-5 h-5" aria-hidden="true" />;
    if (id === 'instagram') return <Instagram className="w-5 h-5" aria-hidden="true" />;
    if (id === 'facebook') return <Facebook className="w-5 h-5" aria-hidden="true" />;
    if (id === 'twitter') return <Twitter className="w-5 h-5" aria-hidden="true" />;
    return <Youtube className="w-5 h-5" aria-hidden="true" />;
  };

  const activeSocialLinks = SITE_CONTACT.socialLinks.filter((s) => s.href && s.href.trim().length > 0);

  const linkClass =
    'inline-flex items-center min-h-[44px] md:min-h-0 text-[14px] text-[#4A4560] leading-[1.9] hover:text-[#52268A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded cursor-pointer transition-colors';

  const legalLinkClass =
    'min-h-[44px] md:min-h-0 inline-flex items-center text-[13px] text-[#5B5570] hover:text-[#52268A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded cursor-pointer transition-colors';

  const renderAccountLinks = () => {
    if (isAdmin) {
      return (
        <>
          <li>
            <button type="button" onClick={() => onNavigate('admin-pp')} className={linkClass}>
              Admin Panel
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onLogout?.()} className={linkClass}>
              Logout
            </button>
          </li>
        </>
      );
    }

    if (!currentUser) {
      return (
        <>
          <li>
            <button type="button" onClick={() => onNavigate('login')} className={linkClass}>
              Login
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('register')} className={linkClass}>
              Register
            </button>
          </li>
          <li>
            <button type="button" onClick={() => onNavigate('login')} className={linkClass}>
              Credits &amp; Wallet
            </button>
          </li>
        </>
      );
    }

    const profileLabel =
      currentUser.role === 'organisation' ? 'Organisation Profile' : 'My Profile';

    return (
      <>
        <li>
          <button type="button" onClick={() => onNavigate('dashboard')} className={linkClass}>
            Dashboard
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => onNavigate('profile', currentUser.id)}
            className={linkClass}
          >
            {profileLabel}
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onNavigate('directory')} className={linkClass}>
            Directory
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onNavigate('credits')} className={linkClass}>
            Credits &amp; Wallet
          </button>
        </li>
        <li>
          <button type="button" onClick={() => onLogout?.()} className={linkClass}>
            Logout
          </button>
        </li>
      </>
    );
  };

  return (
    <>
      <footer className="w-full bg-[#F7F3FC] border-t border-[#E4DAF2] shadow-[0_-6px_20px_rgba(60,20,110,0.05)] mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Top Multi-Column Area */}
          <div className="pt-[56px] pb-[32px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] gap-6 md:gap-10 lg:gap-12">
            {/* Column 1: Brand */}
            <div className="md:col-span-2 lg:col-span-1 flex flex-col items-center text-center md:items-start md:text-left space-y-3">
              <Logo onClick={() => onNavigate('home')} size="md" />
              <p className="text-[14px] text-[#4A4560] leading-relaxed max-w-sm">
                A trusted network for faculty, candidates and institutions.
              </p>
              {activeSocialLinks.length > 0 && (
                <div className="flex items-center gap-2.5 pt-1">
                  {activeSocialLinks.map((social) => (
                    <a
                      key={social.id}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="w-11 h-11 md:w-9 md:h-9 rounded-full bg-[#EDE5F8] text-[#54258A] hover:bg-[#54258A] hover:text-white flex items-center justify-center transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
                    >
                      {renderSocialIcon(social.id)}
                    </a>
                  ))}
                </div>
              )}
            </div>

            {/* Column 2: Quick Links */}
            <div className="text-center md:text-left">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#3B1A6B] mb-3">
                Quick Links
              </h3>
              <ul className="flex flex-col items-center md:items-start">
                <li>
                  <button type="button" onClick={() => onNavigate('home')} className={linkClass}>
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('about')} className={linkClass}>
                    About Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('directory')} className={linkClass}>
                    Professors
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('contact')} className={linkClass}>
                    Contact Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onNavigate('help')} className={linkClass}>
                    Help &amp; FAQs
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Account (Login-aware) */}
            <div className="text-center md:text-left">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#3B1A6B] mb-3">
                Account
              </h3>
              <ul className="flex flex-col items-center md:items-start">{renderAccountLinks()}</ul>
            </div>

            {/* Column 4: Contact */}
            <div className="w-full text-center md:text-left">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[#3B1A6B] mb-3">
                Contact
              </h3>
              <ul className="space-y-2 text-[14px] text-[#4A4560]">
                <li className="flex items-center justify-center md:justify-start gap-2.5">
                  <Mail className="w-4 h-4 text-[#3B1A6B] shrink-0" aria-hidden="true" />
                  <a
                    href={`mailto:${SITE_CONTACT.email}`}
                    className="min-h-[44px] md:min-h-0 inline-flex items-center hover:text-[#52268A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded break-all"
                  >
                    {SITE_CONTACT.email}
                  </a>
                </li>
                <li className="flex items-center justify-center md:justify-start gap-2.5">
                  <Phone className="w-4 h-4 text-[#3B1A6B] shrink-0" aria-hidden="true" />
                  <a
                    href={`tel:${SITE_CONTACT.phone.replace(/[^+\d]/g, '')}`}
                    className="min-h-[44px] md:min-h-0 inline-flex items-center hover:text-[#52268A] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] rounded"
                  >
                    {SITE_CONTACT.phone}
                  </a>
                </li>
                <li className="flex items-start justify-center md:justify-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#3B1A6B] shrink-0 mt-1" aria-hidden="true" />
                  <span className="leading-relaxed">{SITE_CONTACT.address}</span>
                </li>
                <li className="flex items-center justify-center md:justify-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-[#3B1A6B] shrink-0" aria-hidden="true" />
                  <button type="button" onClick={() => onNavigate('grievance')} className={linkClass}>
                    Grievance Officer
                  </button>
                </li>
                <li className="flex items-center justify-center md:justify-start gap-2.5">
                  <HelpCircle className="w-4 h-4 text-[#3B1A6B] shrink-0" aria-hidden="true" />
                  <button type="button" onClick={() => onNavigate('help')} className={linkClass}>
                    Help &amp; FAQs
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip (#F1EAFA) */}
        <div className="w-full bg-[#F1EAFA] border-t border-[#E4DAF2]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
            <p className="text-[13px] text-[#5B5570]">
              &copy; 2026 Professor Portfolio. All rights reserved.
            </p>
            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-1 sm:gap-5">
              <button type="button" onClick={() => onNavigate('terms')} className={legalLinkClass}>
                Terms of Service
              </button>
              <button type="button" onClick={() => onNavigate('privacy')} className={legalLinkClass}>
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => onNavigate('refund-policy')}
                className={legalLinkClass}
              >
                Refund &amp; Cancellation Policy
              </button>
            </div>
          </div>
        </div>
      </footer>

      {showBackToTop && (
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full bg-[#54258A] hover:bg-[#431d70] text-white shadow-lg flex items-center justify-center cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A]"
        >
          <ArrowUp className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </>
  );
};
