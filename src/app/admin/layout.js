'use client';

import React from 'react';
import {
  LayoutDashboard,
  UserCheck,
  BookOpen,
  Layers,
  Users,
  FileText,
  ClipboardCheck,
  Award,
  BarChart3,
  BadgeCheck,
  LineChart,
  Globe,
  MessageSquare,
  LifeBuoy,
  FileCheck2,
  Star,
  Settings,
  CreditCard,
  Archive,
} from 'lucide-react';
import PortalShell from '../../components/shared/PortalShell';

const ADMIN_NAV = [
  { group: 'Overview', label: 'Dashboard', href: '/admin', icon: <LayoutDashboard className="w-4 h-4" /> },
  { group: 'Overview', label: 'Analytics & Alerts', href: '/admin/analytics', icon: <LineChart className="w-4 h-4" /> },

  { group: 'Academic Management', label: 'Courses', href: '/admin/courses', icon: <BookOpen className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Batches & Enrollment', href: '/admin/batches', icon: <Layers className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Attendance', href: '/admin/attendance', icon: <ClipboardCheck className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Assessments', href: '/admin/assessments', icon: <Award className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Results', href: '/admin/results', icon: <BarChart3 className="w-4 h-4" /> },
  { group: 'Academic Management', label: 'Certificates', href: '/admin/certificates', icon: <BadgeCheck className="w-4 h-4" /> },

  {
    group: 'Finance',
    label: 'Fees & Payments',
    href: '/admin/fees',
    icon: <CreditCard className="w-4 h-4" />,
    children: [
      { label: 'Due, Paid & Registered', href: '/admin/fees' },
      { label: 'Installments', href: '/admin/fees/installments' },
      { label: 'Payment History', href: '/admin/fees/history' },
    ],
  },

  { group: 'People Management', label: 'Users & Trainers', href: '/admin/users', icon: <Users className="w-4 h-4" /> },
  { group: 'People Management', label: 'OTR Verification', href: '/admin/otr', icon: <UserCheck className="w-4 h-4" /> },
  { group: 'People Management', label: 'Student Documents', href: '/admin/documents', icon: <FileText className="w-4 h-4" /> },
  { group: 'People Management', label: 'HR Certificate Panel', href: '/admin/hr-certificates', icon: <FileCheck2 className="w-4 h-4" /> },

  { group: 'Communication', label: 'Inquiries & Leads', href: '/admin/inquiries', icon: <MessageSquare className="w-4 h-4" /> },
  { group: 'Communication', label: 'Support Tickets', href: '/admin/support-tickets', icon: <LifeBuoy className="w-4 h-4" /> },
  { group: 'Communication', label: 'Reviews & Ratings', href: '/admin/reviews', icon: <Star className="w-4 h-4" /> },

  {
    group: 'Website Management',
    label: 'Website CMS',
    href: '/admin/cms',
    icon: <Globe className="w-4 h-4" />,
    children: [
      { label: 'CMS Overview', href: '/admin/cms' },
      { label: 'Public Courses', href: '/admin/cms/courses' },
      { label: 'Jobs & Careers', href: '/admin/cms/jobs' },
      { label: 'Gallery', href: '/admin/cms/gallery' },
      { label: 'Page Sections', href: '/admin/cms/sections' },
      { label: 'Media Library', href: '/admin/cms/media' },
      { label: 'Site Settings', href: '/admin/cms/settings' },
    ],
  },

  { group: 'System', label: 'Legacy Archive', href: '/admin/legacy-archive', icon: <Archive className="w-4 h-4" /> },
  { group: 'System', label: 'Audit Logs', href: '/admin/audit-logs', icon: <FileText className="w-4 h-4" /> },
  { group: 'System', label: 'Account Settings', href: '/admin/settings', icon: <Settings className="w-4 h-4" /> },
];

export default function AdminLayout({ children }) {
  return (
    <PortalShell
      title="Admin Control Hub"
      allowedRoles={['SUPER_ADMIN', 'ADMIN']}
      navItems={ADMIN_NAV}
    >
      {children}
    </PortalShell>
  );
}
