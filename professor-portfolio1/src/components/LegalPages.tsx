import React, { useEffect } from 'react';
import { SITE_CONTACT } from '../config/siteContact';
import { CREDITS_PER_CONNECTION } from '../config/creditPacks';

interface LegalPageProps {
  onNavigateHelp: () => void;
  scrollToGrievance?: boolean;
}

export const TermsPage: React.FC = () => (
  <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-5">
    <h1 className="text-2xl sm:text-3xl font-extrabold text-[#403047]">Terms of Service</h1>
    <p className="text-xs font-medium text-[#5B5570]">Last updated: December 2026</p>
    <p className="text-sm text-[#4A4560] leading-relaxed">
      Professor Portfolio provides academic portfolio hosting, verified faculty discovery, and institutional connection tools for faculty, candidates, and organisations.
    </p>
    <p className="text-sm text-[#4A4560] leading-relaxed">
      By registering an account, you agree to provide accurate academic and institutional credentials and to use platform messaging and connection credits solely for legitimate academic and hiring communication.
    </p>
  </section>
);

export const PrivacyPage: React.FC<{ scrollToGrievance?: boolean }> = ({ scrollToGrievance }) => {
  useEffect(() => {
    if (scrollToGrievance) {
      const el = document.getElementById('grievance-officer');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [scrollToGrievance]);

  const g = SITE_CONTACT.grievanceOfficer;

  return (
    <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#403047]">Privacy Policy</h1>
        <p className="text-xs font-medium text-[#5B5570]">Last updated: December 2026</p>
      </div>

      <div className="space-y-3 text-sm text-[#4A4560] leading-relaxed">
        <p>
          We collect only the profile, contact, and academic credential details you submit to build your Professor Portfolio dossier and facilitate verified academic connections.
        </p>
        <p>
          Passwords are stored as cryptographic hashes on the server. Candidate date of birth, phone numbers, email addresses, and resumes remain hidden on directory cards until access is unlocked.
        </p>
      </div>

      <div
        id="grievance-officer"
        className="rounded-2xl bg-[#F7F3FC] border border-[#E4DAF2] p-6 space-y-2"
      >
        <h2 className="text-lg font-extrabold text-[#3B1A6B]">Grievance Officer</h2>
        <p className="text-sm text-[#4A4560]">
          For privacy concerns, content takedown requests, or data grievances, please contact:
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 text-sm text-[#403047]">
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#5B5570]">Name</dt>
            <dd className="font-semibold">{g.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#5B5570]">Designation</dt>
            <dd className="font-semibold">{g.designation}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#5B5570]">Email</dt>
            <dd>
              <a href={`mailto:${g.email}`} className="text-[#54258A] font-semibold hover:underline">
                {g.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase tracking-wider text-[#5B5570]">Response Time</dt>
            <dd className="font-medium">
              Acknowledge within {g.acknowledgeWithin}; resolve within {g.resolveWithin}.
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
};

export const RefundPolicyPage: React.FC<LegalPageProps> = ({ onNavigateHelp }) => (
  <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
    <div className="space-y-2">
      <h1 className="text-2xl sm:text-3xl font-extrabold text-[#403047]">
        Refund &amp; Cancellation Policy
      </h1>
      <p className="text-xs font-medium text-[#5B5570]">
        Last updated: December 2026 (TODO: Confirm final effective date before launch)
      </p>
    </div>

    <div className="space-y-5 text-sm text-[#4A4560] leading-relaxed">
      <div className="space-y-1.5">
        <h2 className="text-base font-bold text-[#3B1A6B]">1. How Credits Work</h2>
        <p>
          Academic credits in your Workspace Wallet are used to unlock full profile views (1 credit), send connection requests ({CREDITS_PER_CONNECTION} credits per request), and initiate direct messaging with verified members.
        </p>
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base font-bold text-[#3B1A6B]">2. When a Refund Is Given</h2>
        <p>
          Refunds or credit restorations are provided for failed payments where an amount was debited, duplicate charges for the same transaction, and connection requests that are declined or expire without acceptance.
        </p>
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base font-bold text-[#3B1A6B]">3. Non-Refundable Credits</h2>
        <p>
          Credits that have already been spent on completed profile views or accepted connections are non-refundable. (TODO: Confirm any jurisdiction-specific statutory exceptions.)
        </p>
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base font-bold text-[#3B1A6B]">4. How to Request a Refund</h2>
        <p>
          You can submit a refund or credit restoration request through our{' '}
          <button
            type="button"
            onClick={onNavigateHelp}
            className="text-[#54258A] font-semibold hover:underline cursor-pointer"
          >
            Help &amp; FAQs
          </button>{' '}
          page or by emailing{' '}
          <a href={`mailto:${SITE_CONTACT.email}`} className="text-[#54258A] font-semibold hover:underline">
            {SITE_CONTACT.email}
          </a>{' '}
          with your transaction reference.
        </p>
      </div>

      <div className="space-y-1.5">
        <h2 className="text-base font-bold text-[#3B1A6B]">5. Processing Time</h2>
        <p>
          Approved refunds are processed within 5–7 working days to the original payment method. (TODO: Confirm exact payment gateway settlement SLA.)
        </p>
      </div>
    </div>
  </section>
);
