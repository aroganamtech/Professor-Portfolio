import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  User,
  Users,
  Briefcase,
  TrendingUp
} from 'lucide-react';
import { fetchSiteSettingFromFirestore } from '../utils/firebase';

interface HomePageProps {
  onNavigateToDirectory?: (searchQuery?: string) => void;
  onNavigateRegister?: () => void;
  onNavigateLogin?: () => void;
}

const DEFAULT_HERO_IMAGE = '/assets/extracted/home_hero_wide.jpg';

export const HomePage: React.FC<HomePageProps> = () => {
  const [heroSrc, setHeroSrc] = useState<string>(DEFAULT_HERO_IMAGE);

  useEffect(() => {
    let mounted = true;
    let pollTimer: number | null = null;
    let eventSource: EventSource | null = null;

    const loadHeroFromApi = async () => {
      try {
        const res = await fetch('/api/site/hero', { cache: 'no-store' });
        const ct = res.headers.get('content-type') || '';
        if (res.ok && ct.includes('application/json')) {
          const data = await res.json();
          if (mounted && (data.cacheBustedUrl || data.heroImage)) {
            setHeroSrc(data.cacheBustedUrl || data.heroImage);
            return true;
          }
        }
      } catch {
        // fallback below
      }
      return false;
    };

    loadHeroFromApi().then((loaded) => {
      if (!loaded) {
        fetchSiteSettingFromFirestore('home_hero_image').then((remoteUrl) => {
          if (mounted && remoteUrl) {
            setHeroSrc(remoteUrl);
          }
        });
      }
    });

    const startPolling = () => {
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        if (mounted) loadHeroFromApi();
      }, 30000);
    };

    if (typeof EventSource !== 'undefined') {
      eventSource = new EventSource('/api/site/events');
      eventSource.addEventListener('hero-updated', (ev: MessageEvent) => {
        if (!mounted) return;
        try {
          const data = JSON.parse(ev.data);
          if (data.cacheBustedUrl || data.heroImage) {
            setHeroSrc(data.cacheBustedUrl || data.heroImage);
          }
        } catch {}
      });
      eventSource.onerror = () => {
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }
        startPolling();
      };
    } else {
      startPolling();
    }

    return () => {
      mounted = false;
      if (eventSource) eventSource.close();
      if (pollTimer !== null) window.clearInterval(pollTimer);
    };
  }, []);

  return (
    <div className="relative min-h-[calc(100vh-80px)] flex flex-col justify-between overflow-hidden bg-white">
      {/* Full-Screen Hero Background Image */}
      <img
        src={heroSrc}
        alt="Professor Portfolio Academic Showcase"
        className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
      />
      {/* Subtle White Gradient Overlay for Text Readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-white/95 via-white/80 to-white/20 pointer-events-none" />

      {/* Main Single-Viewport Hero Container */}
      <div className="relative z-10 w-full px-4 sm:px-6 lg:px-8 py-8 lg:py-12 flex-1 flex items-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center w-full">

          {/* Left Column: Heading, 4 Icons */}
          <div className="lg:col-span-7 xl:col-span-6 space-y-6 lg:space-y-7 text-left z-10">

            {/* Main Headline */}
            <div className="space-y-0.5">
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-[#403047] tracking-tight leading-[1.12]">
                Create Your
              </h1>
              <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-black bg-gradient-to-r from-[#6b21a8] via-[#7e22ce] to-[#7e22ce] bg-clip-text text-transparent tracking-tight leading-[1.12]">
                Professor Portfolio
              </h1>
            </div>

            {/* 4 Feature Highlights Row (Matching Image 1 with Neumorphic Pedestals) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-1 max-w-2xl">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full neu-icon-pink flex items-center justify-center flex-shrink-0 text-[#7e22ce]">
                  <User className="w-4 h-4 fill-[#7e22ce]" />
                </div>
                <span className="text-xs font-bold text-[#403047] leading-tight">
                  Showcase<br />Your Profile
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full neu-icon-pink flex items-center justify-center flex-shrink-0 text-[#7e22ce]">
                  <Users className="w-4 h-4 fill-[#7e22ce]" />
                </div>
                <span className="text-xs font-bold text-[#403047] leading-tight">
                  Connect with<br />Professors
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full neu-icon-pink flex items-center justify-center flex-shrink-0 text-[#7e22ce]">
                  <Briefcase className="w-4 h-4 fill-[#7e22ce]" />
                </div>
                <span className="text-xs font-bold text-[#403047] leading-tight">
                  Get Academic<br />Opportunities
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full neu-icon-pink flex items-center justify-center flex-shrink-0 text-[#7e22ce]">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-[#403047] leading-tight">
                  Increase<br />Your Visibility
                </span>
              </div>
            </div>

          </div>

        </div>
      </div>
    </div>
  );
};
