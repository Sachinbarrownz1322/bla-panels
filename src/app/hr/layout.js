'use client';

import React from 'react';
import { LayoutDashboard, Award, CreditCard, Settings, UserCheck, LifeBuoy, UserPlus, BookOpen, Layers, ClipboardCheck, BarChart3 } from 'lucide-react';
import PortalShell from '../../components/shared/PortalShell';

const HR_NAV = [
  { label: 'HR Dashboard', href: '/hr', icon: <LayoutDashboard className="w-4 h-4" /> },
  { label: 'Student Enrollment', href: '/hr/students', icon: <UserPlus className="w-4 h-4" /> },
  { label: 'OTR Verification', href: '/hr/otr', icon: <UserCheck className="w-4 h-4" /> },
  { label: 'Courses', href: '/hr/courses', icon: <BookOpen className="w-4 h-4" /> },
  { label: 'Batches & Enrollment', href: '/hr/batches', icon: <Layers className="w-4 h-4" /> },
  { label: 'Attendance', href: '/hr/attendance', icon: <ClipboardCheck className="w-4 h-4" /> },
  { label: 'Assessments', href: '/hr/assessments', icon: <Award className="w-4 h-4" /> },
  { label: 'Results', href: '/hr/results', icon: <BarChart3 className="w-4 h-4" /> },
  { label: 'Fees & Payments', href: '/hr/fees', icon: <CreditCard className="w-4 h-4" /> },
  { label: 'Support Tickets', href: '/hr/support-tickets', icon: <LifeBuoy className="w-4 h-4" /> },
  { label: 'Certificates', href: '/hr/certificates', icon: <Award className="w-4 h-4" /> },
  { label: 'Account Settings', href: '/hr/settings', icon: <Settings className="w-4 h-4" /> },
];

export default function HRLayout({ children }) {
  return (
    <PortalShell
      title="HR Control Hub"
      allowedRoles={['HR', 'ADMIN', 'SUPER_ADMIN']}
      navItems={HR_NAV}
    >
      {children}
    </PortalShell>
  );
}
