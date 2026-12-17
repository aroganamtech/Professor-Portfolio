import React from 'react';
import { Coins } from 'lucide-react';
import { useCredits } from '../context/CreditsContext';

interface CreditsPillProps {
  onClick?: () => void;
  className?: string;
}

export const CreditsPill: React.FC<CreditsPillProps> = ({ onClick, className = '' }) => {
  const { credits } = useCredits();

  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-white border border-[#54258A]/40 text-[#403047] shadow-xs hover:border-[#54258A] hover:text-[#54258A] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${className}`}
      title="Available Workspace Credits - Click to Buy Credits"
      aria-label={`Credits: ${credits}`}
    >
      <Coins className="w-3.5 h-3.5 text-[#54258A] shrink-0" aria-hidden="true" />
      <span className="text-[#4B4352] font-medium">Credits:</span>
      <span className="text-[#54258A] font-black">{credits}</span>
    </button>
  );
};
