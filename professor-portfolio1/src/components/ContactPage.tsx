import React, { useState } from 'react';
import { Mail, Send, Phone, MapPin, CheckCircle, AlertCircle, Home, ChevronRight, MessageSquare, Clock, ShieldCheck } from 'lucide-react';

interface ContactPageProps {
  onNavigateHome: () => void;
  onNavigateDirectory: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({
  onNavigateHome,
  onNavigateDirectory,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Academic Collaboration & Partnership');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !message) {
      setErrorMsg('Please complete all fields.');
      return;
    }

    setStatus('submitting');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, subject, message })
      });

      if (res.ok) {
        setStatus('success');
      } else {
        const data = await res.json();
        throw new Error(data.error || 'Failed to send message');
      }
    } catch (err: any) {
      setStatus('error');
      setErrorMsg(err.message || 'Something went wrong.');
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] bg-[#ffffff] text-[#403047] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Breadcrumb Navigation */}
      <div className="max-w-6xl mx-auto w-full">
        <nav className="flex items-center gap-2 text-xs font-semibold text-gray-500">
          <button
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1 hover:text-[#7928ca] transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5 text-[#7928ca]" />
            <span>Home</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6d28d9] to-[#54258A] font-bold">Contact Academic Support</span>
        </nav>
      </div>

      {/* Hero Section */}
      <div className="max-w-6xl mx-auto w-full">
        <div className="neu-raised rounded-3xl p-6 sm:p-10 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#e9d5ff]/50 via-[#ffd8e7]/40 to-transparent rounded-full blur-3xl pointer-events-none -z-0" />
          
          <div className="max-w-2xl space-y-3 relative z-10">
            <span className="text-xs font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#403047] to-[#403047] uppercase tracking-wider neu-pill px-3 py-1 bg-gradient-to-r from-[#f5ebff] to-[#fdecf4] border border-slate-200/80 inline-block">
              Institutional & Faculty Support
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-[#403047] tracking-tight">
              Get in Touch with <span className="bg-gradient-to-r from-[#54258A] via-[#54258A] to-[#54258A] bg-clip-text text-transparent">Professor Portfolio</span>
            </h1>
            <p className="text-sm sm:text-base text-gray-600 leading-relaxed font-normal">
              Have inquiries regarding institutional onboarding, academic profile verification, research collaboration, or technical assistance? Our academic support desk is ready to help.
            </p>
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="max-w-6xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Direct Contact Info & Support Highlights */}
        <div className="lg:col-span-5 space-y-5">
          <div className="neu-raised rounded-3xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#403047] flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#54258A]" />
              <span>Contact Channels</span>
            </h2>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl neu-inset">
                <Mail className="w-5 h-5 text-[#54258A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#403047]">Official Support Email</div>
                  <div className="text-gray-600 mt-0.5">support@profportfolio.in</div>
                  <div className="text-[11px] text-[#54258A] font-semibold mt-1">Response within 24 business hours</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl neu-inset">
                <Phone className="w-5 h-5 text-[#54258A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#403047]">Academic Helpline</div>
                  <div className="text-gray-600 mt-0.5">+91 (044) 2235-7004 / 7005</div>
                  <div className="text-[11px] text-gray-500 mt-1">Mon – Fri, 9:30 AM to 5:30 PM IST</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl neu-inset">
                <MapPin className="w-5 h-5 text-[#54258A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#403047]">Research & Technology Center</div>
                  <div className="text-gray-600 mt-0.5">
                    Academic Technology Hub, Guindy Institutional Area,<br />
                    Chennai, Tamil Nadu 600025, India
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="neu-raised rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2 font-bold text-sm text-[#403047]">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Verified Institutional Assurance</span>
            </div>
            <p className="text-xs text-gray-600 leading-relaxed">
              We uphold strict privacy protocols for faculty data. Requests regarding email or phone visibility adjustments can also be configured directly inside your personal Dashboard settings.
            </p>
          </div>
        </div>

        {/* Right Column: Contact Form */}
        <div className="lg:col-span-7">
          <div className="neu-raised rounded-3xl p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-black text-[#403047]">Send Us a Message</h2>
              <p className="text-xs text-gray-500 mt-1">Fill out the details below and our team will get in touch promptly.</p>
            </div>

            {status === 'success' ? (
              <div className="p-8 text-center space-y-3 neu-inset rounded-2xl">
                <div className="w-14 h-14 rounded-full neu-icon flex items-center justify-center text-emerald-600 mx-auto">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#403047]">Message Received</h3>
                <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
                  Thank you, <strong>{name}</strong>! Your inquiry regarding "{subject}" has been transmitted to our support desk. We will respond to <strong>{email}</strong> shortly.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStatus('idle');
                      setMessage('');
                    }}
                    className="btn-secondary btn-md cursor-pointer"
                  >
                    Send Another Inquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMsg && (
                  <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1.5">
                      Your Full Name <span className="text-[#54258A]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Dr. Ramesh Kumar"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#403047] mb-1.5">
                      Email Address <span className="text-[#54258A]">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="email@university.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#403047] mb-1.5">
                    Subject / Inquiry Category <span className="text-[#54258A]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#403047] mb-1.5">
                    Your Message <span className="text-[#54258A]">*</span>
                  </label>
                  <textarea
                    rows={5}
                    required
                    placeholder="Detail your inquiry, faculty verification request, or university partnership proposal..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl text-xs sm:text-sm text-[#403047] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="w-full btn-primary btn-lg cursor-pointer"
                >
                  <span>{status === 'submitting' ? 'Transmitting Message...' : 'Send Message to Support'}</span>
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

