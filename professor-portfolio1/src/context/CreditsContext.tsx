import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Professor } from '../types';

interface CreditsContextValue {
  credits: number;
  setCredits: (newCredits: number) => void;
  updateCredits: (newCredits: number) => Promise<void>;
}

const CreditsContext = createContext<CreditsContextValue | null>(null);

interface CreditsProviderProps {
  currentUser: Professor | null;
  onSyncCredits?: (newCredits: number) => Promise<void> | void;
  children: React.ReactNode;
}

export const CreditsProvider: React.FC<CreditsProviderProps> = ({
  currentUser,
  onSyncCredits,
  children
}) => {
  const [credits, setCreditsState] = useState<number>(() => currentUser?.credits ?? 10);

  useEffect(() => {
    setCreditsState(currentUser?.credits ?? 10);
  }, [currentUser?.id, currentUser?.credits]);

  const setCredits = useCallback((newCredits: number) => {
    setCreditsState(newCredits);
  }, []);

  const updateCredits = useCallback(
    async (newCredits: number) => {
      setCreditsState(newCredits);
      if (onSyncCredits) {
        await onSyncCredits(newCredits);
      }
    },
    [onSyncCredits]
  );

  return (
    <CreditsContext.Provider value={{ credits, setCredits, updateCredits }}>
      {children}
    </CreditsContext.Provider>
  );
};

export function useCredits(): CreditsContextValue {
  const ctx = useContext(CreditsContext);
  if (!ctx) {
    throw new Error('useCredits must be used within a CreditsProvider');
  }
  return ctx;
}
