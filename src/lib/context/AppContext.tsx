'use client';

import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import type { UserRole } from '@/lib/types';

export type StudentTab = 'offers' | 'scanner' | 'consent' | 'compare' | 'zkproof';

interface AppContextType {
  currentRole: UserRole;
  setCurrentRole: (role: UserRole) => void;
  isDarkMode: boolean;
  toggleDarkMode: () => void;
  chatOpen: boolean;
  setChatOpen: (open: boolean) => void;
  refreshKey: number;
  triggerRefresh: () => void;
  selectedStudentId: string;
  setSelectedStudentId: (id: string) => void;
  selectedBranch: string;
  setSelectedBranch: (branch: string) => void;
  studentTab: StudentTab;
  setStudentTab: (tab: StudentTab) => void;
  reportFakeOpen: boolean;
  setReportFakeOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentRole, setCurrentRole] = useState<UserRole>('STUDENT');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedStudentId, setSelectedStudentId] = useState('stu-001');
  const [selectedBranch, setSelectedBranch] = useState('CSE');
  const [studentTab, setStudentTab] = useState<StudentTab>('offers');
  const [reportFakeOpen, setReportFakeOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.remove('light');
      root.classList.add('dark');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleDarkMode = useCallback(() => {
    setIsDarkMode((prev) => !prev);
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
  }, []);

  return (
    <AppContext.Provider
      value={{
        currentRole,
        setCurrentRole,
        isDarkMode,
        toggleDarkMode,
        chatOpen,
        setChatOpen,
        refreshKey,
        triggerRefresh,
        selectedStudentId,
        setSelectedStudentId,
        selectedBranch,
        setSelectedBranch,
        studentTab,
        setStudentTab,
        reportFakeOpen,
        setReportFakeOpen,
      }}
    >
      <div className={isDarkMode ? 'min-h-screen' : 'light min-h-screen'}>{children}</div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
}
