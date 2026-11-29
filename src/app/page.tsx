'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '@/lib/context/AppContext';
import HeroShield from '@/components/3d/HeroShield';
import StudentDashboard from '@/components/dashboards/StudentDashboard';
import TeacherDashboard from '@/components/dashboards/TeacherDashboard';
import TPODashboard from '@/components/dashboards/TPODashboard';
import HRDashboard from '@/components/dashboards/HRDashboard';
import AdminDashboard from '@/components/dashboards/AdminDashboard';
import type { UserRole } from '@/lib/types';

const dashboards: Record<UserRole, React.FC> = {
  STUDENT: StudentDashboard,
  TEACHER: TeacherDashboard,
  STAFF_TPO: TPODashboard,
  HR_COMPANY: HRDashboard,
  ADMIN: AdminDashboard,
};

export default function HomePage() {
  const { currentRole } = useApp();
  const DashboardComponent = dashboards[currentRole] ?? StudentDashboard;

  return (
    <div className="space-y-6">
      <HeroShield />

      <AnimatePresence mode="wait">
        <motion.div
          key={currentRole}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
        >
          <DashboardComponent />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
