'use client';

import React from 'react';
import { LayoutDashboard, Layers, Users, ClipboardCheck, Award, BarChart3, Settings, BookOpen, FileText, CreditCard } from 'lucide-react';
import PortalShell from '../../components/shared/PortalShell';

const TRAINER_NAV = [
  { label: 'Dashboard', href: '/trainer', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Courses', href: '/trainer/courses', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'Assigned Batches', href: '/trainer/batches', icon: <Layers className="w-4 h-4" /> },
  { label: 'Batch Students', href: '/trainer/students', icon: <Users className="w-4 h-4" /> },
  { label: 'Learning Materials', href: '/trainer/materials', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'Assignments', href: '/trainer/assignments', icon: <FileText className="w-4 h-4" /> },
  { label: 'Mark Attendance', href: '/trainer/attendance', icon: <ClipboardCheck className="w-4 h-4" /> },
  { label: 'Assessments', href: '/trainer/assessments', icon: <Award className="w-4 h-4" /> },
  { label: 'Results', href: '/trainer/results', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Certificates', href: '/trainer/certificates', icon: <Award className="w-4 h-4" /> },
  { label: 'Fees & Payments', href: '/trainer/fees', icon: <CreditCard className="w-4 h-4" /> },
  { label: 'Account Settings', href: '/trainer/settings', icon: <Settings className="w-4 h-4" /> },
];

export default function TrainerLayout({ children }) {
  return (
    <PortalShell
      title="Trainer Academic Console"
      allowedRoles={['TRAINER']}
      navItems={TRAINER_NAV}
    >
      {children}
    </PortalShell>
  );
}
