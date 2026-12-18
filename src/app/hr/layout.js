'use client';

import React from 'react';
import { LayoutDashboard, Award, CreditCard, Settings, UserCheck, LifeBuoy, UserPlus, BookOpen, Layers, ClipboardCheck, BarChart3 } from 'lucide-react';
import PortalShell from '../../components/shared/PortalShell';

const HR_NAV = [
  { group: 'Overview', label: 'HR Dashboard', href: '/hr', icon: <LayoutDashboard className="w-4 h-4" /> },

  { group: 'Academic Management', label: 'Courses', href: '/hr/courses', icon: <BookOpen className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Batches & Enrollment', href: '/hr/batches', icon: <Layers className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Attendance', href: '/hr/attendance', icon: <ClipboardCheck className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Assessments', href: '/hr/assessments', icon: <Award className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Results', href: '/hr/results', icon: <BarChart3 className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Certificates', href: '/hr/certificates', icon: <Award className="w-4 h-4" /> },

  {
    group: 'Finance',
    label: 'Fees & Payments',
    href: '/hr/fees',
    icon: <CreditCard className="w-4 h-4" />,
    children: [
      { label: 'Due, Paid & Registered', href: '/hr/fees' },
      { label: 'Installments', href: '/hr/fees/installments' },
      { label: 'Payment History', href: '/hr/fees/history' },
    ],
  },

  { group: 'People & Support', label: 'Student Enrollment', href: '/hr/students', icon: <UserPlus className="w-4 h-4" /> },
  { group: 'People & Support', label: 'Career Applications', href: '/hr/career-applications', icon: <UserPlus className="w-4 h-4" /> },
  { group: 'People & Support', label: 'Student Documents', href: '/hr/documents', icon: <UserCheck className="w-4 h-4" /> },
  { group: 'People & Support', label: 'OTR Verification', href: '/hr/otr', icon: <UserCheck className="w-4 h-4" /> },
  { group: 'People & Support', label: 'Support Tickets', href: '/hr/support-tickets', icon: <LifeBuoy className="w-4 h-4" /> },

  { group: 'System', label: 'Account Settings', href: '/hr/settings', icon: <Settings className="w-4 h-4" /> },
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
