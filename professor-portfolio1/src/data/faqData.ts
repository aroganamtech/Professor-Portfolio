import {
  CREDIT_PACKS,
  CREDITS_PER_CONNECTION,
  CUSTOM_MIN_INR,
  CUSTOM_MAX_INR,
  CUSTOM_CREDIT_RATE_INR
} from '../config/creditPacks';
import { SITE_CONTACT } from '../config/siteContact';

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqSection {
  id: string;
  title: string;
  items: FaqItem[];
}

const packSummary = CREDIT_PACKS.map(
  (p) => `${p.name} (${p.credits} credits for ₹${p.priceInr})`
).join(', ');

export const FAQ_SECTIONS: FaqSection[] = [
  {
    id: 'getting-started',
    title: 'Getting Started',
    items: [
      {
        id: 'gs-1',
        question: 'Who can register on Professor Portfolio?',
        answer:
          'Professor Portfolio supports three account types: Candidates (students, researchers, and job seekers), Faculty (professors and academic staff), and Organisations (colleges, universities, schools, and R&D companies).'
      },
      {
        id: 'gs-2',
        question: 'How do I create an account?',
        answer:
          'Click Login in the top navigation bar and choose "Create new account", or go directly to /register to select Candidate, Faculty, or Organisation and complete the step-by-step registration form.'
      },
      {
        id: 'gs-3',
        question: 'Why are some Organisation accounts marked Pending approval?',
        answer:
          'Every newly registered Organisation is reviewed by our admin team before it can appear in the Directory or send connection requests. You can still log in and check your approval status on your dashboard.'
      }
    ]
  },
  {
    id: 'credits-payments',
    title: 'Credits & Payments',
    items: [
      {
        id: 'cp-1',
        question: 'How many credits does a connection request or profile view cost?',
        answer: `Sending a connection request costs ${CREDITS_PER_CONNECTION} credits, and unlocking a full academic profile view costs 1 credit.`
      },
      {
        id: 'cp-2',
        question: 'What credit packages are available?',
        answer: `We offer three packages (inclusive of 18% GST): ${packSummary}. You can also enter a custom amount between ₹${CUSTOM_MIN_INR} and ₹${CUSTOM_MAX_INR.toLocaleString('en-IN')} at ₹${CUSTOM_CREDIT_RATE_INR.toFixed(2)} per credit.`
      },
      {
        id: 'cp-3',
        question: 'Are failed or duplicate payments refunded?',
        answer:
          'Yes. Duplicate charges, failed payment deductions, and declined or expired connection requests are eligible for refund or credit restoration. See our Refund & Cancellation Policy for full details.'
      },
      {
        id: 'cp-4',
        question: 'Do unused credits expire?',
        answer:
          'Purchased credits remain in your Workspace Wallet until used for profile views, connection requests, or direct messaging.'
      }
    ]
  },
  {
    id: 'connections-messages',
    title: 'Connections & Messages',
    items: [
      {
        id: 'cm-1',
        question: 'Who can I view and connect with in the Directory?',
        answer:
          'Access depends on your role: Candidates can view Faculty and Candidates; Faculty can view Faculty and Organisations; Organisations can view Faculty, Candidates, and Organisations.'
      },
      {
        id: 'cm-2',
        question: 'When can I see another member’s email or phone number?',
        answer:
          'Contact details stay hidden by default for privacy and become visible once you unlock the profile or your connection request is accepted.'
      },
      {
        id: 'cm-3',
        question: 'What happens if a connection request is declined?',
        answer:
          'If a connection request is declined or expires without acceptance, the credits deducted for that request are eligible for restoration.'
      }
    ]
  },
  {
    id: 'profiles-privacy',
    title: 'Profiles & Privacy',
    items: [
      {
        id: 'pp-1',
        question: 'Is my date of birth, phone, or email shown publicly on Candidate cards?',
        answer:
          'No. Candidate directory cards never show date of birth, phone numbers, or email addresses. Resumes are also hidden until a profile is unlocked.'
      },
      {
        id: 'pp-2',
        question: 'How do I update my academic dossier or profile photo?',
        answer:
          'Log in and open your Dashboard to update your personal details, qualifications, publications, and profile image at any time.'
      },
      {
        id: 'pp-3',
        question: 'Who do I contact for privacy concerns or data grievances?',
        answer: `You can write to our Grievance Officer (${SITE_CONTACT.grievanceOfficer.email}). We acknowledge complaints within ${SITE_CONTACT.grievanceOfficer.acknowledgeWithin} and resolve them within ${SITE_CONTACT.grievanceOfficer.resolveWithin}.`
      }
    ]
  },
  {
    id: 'account-login',
    title: 'Account & Login',
    items: [
      {
        id: 'al-1',
        question: 'Why must I select my role before logging in?',
        answer:
          'Selecting Candidate, Faculty, or Organisation ensures your session is verified against your registered account role and takes you directly to the right workspace.'
      },
      {
        id: 'al-2',
        question: 'What happens after multiple failed login attempts?',
        answer:
          'To protect accounts, 5 consecutive failed login attempts temporarily lock login for 15 minutes.'
      },
      {
        id: 'al-3',
        question: 'How do I reset a forgotten password?',
        answer: `Click "Forgot password?" on the Login page or contact our academic support team at ${SITE_CONTACT.email}.`
      }
    ]
  }
];
