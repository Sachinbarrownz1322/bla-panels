'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, ShieldCheck, Menu, X, Bell, CheckCheck, ChevronDown, ChevronRight } from 'lucide-react';
import { apiRequest, resolveCmsMediaUrl, WEBSITE_BASE_URL } from '../../lib/api';
import BrandLoader from './BrandLoader';
import { motion, AnimatePresence } from 'framer-motion';
import { pageTransition, modalTransition, fadeDown } from '../motion/variants';
import useModalBehavior from './useModalBehavior';

export default function PortalShell({
  title,
  allowedRoles,
  navItems,
  children,
}) {
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authError, setAuthError] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState({});
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const loadNotifications = () => {
    apiRequest('/notifications')
      .then((res) => {
        setNotifications(res.notifications || []);
        setUnreadCount(res.unreadCount || 0);
      })
      .catch(() => { });
  };

  const loginMode =
    Array.isArray(allowedRoles) && allowedRoles.length === 1 && allowedRoles[0] === 'STUDENT'
      ? 'student'
      : 'portal';

  const redirectingRef = useRef(false);
  const notifRef = useRef(null);
  const logoutDialogRef = useRef(null);
  useModalBehavior({
    open: logoutConfirmOpen,
    onClose: () => setLogoutConfirmOpen(false),
    containerRef: logoutDialogRef,
  });

  useEffect(() => {
    if (!notifOpen) return;
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [notifOpen]);

  const clearLocalAuth = () => {
    try {
      window.localStorage.removeItem('bla_auth_token');
      window.localStorage.removeItem('bla_active_session');
    } catch {
      // ignore storage errors
    }
  };

  const checkSession = async () => {
    setChecking(true);
    setAuthError('');
    try {
      const res = await apiRequest('/auth/me');
      const u = res.user;
      if (allowedRoles && !allowedRoles.includes(u.roleName)) {
        window.location.href = `${WEBSITE_BASE_URL}/login?mode=${loginMode}`;
        return;
      }
      setUser(u);
      setChecking(false);
      loadNotifications();
    } catch (error) {
      if (error.status === 401) {
        if (redirectingRef.current) return;
        redirectingRef.current = true;
        clearLocalAuth();
        window.location.replace(`${WEBSITE_BASE_URL}/login?mode=${loginMode}&logged_out=1`);
        return;
      }
      setAuthError(error.message || 'Unable to verify your session. Please try again.');
      setChecking(false);
    }
  };

  useEffect(() => {
    let active = true;
    apiRequest('/auth/me')
      .then((res) => {
        if (!active) return;
        const u = res.user;
        if (allowedRoles && !allowedRoles.includes(u.roleName)) {
          window.location.href = `${WEBSITE_BASE_URL}/login?mode=${loginMode}`;
          return;
        }
        setUser(u);
        setChecking(false);
        loadNotifications();
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          if (redirectingRef.current) return;
          redirectingRef.current = true;
          clearLocalAuth();
          window.location.replace(`${WEBSITE_BASE_URL}/login?mode=${loginMode}&logged_out=1`);
          return;
        }
        setAuthError(error.message || 'Unable to verify your session. Please try again.');
        setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [allowedRoles, loginMode]);

  useEffect(() => {
    const updateAccountSummary = (event) => {
      setUser((current) => ({ ...current, ...(event.detail || {}) }));
    };
    window.addEventListener('bla:account-profile-updated', updateAccountSummary);
    return () => window.removeEventListener('bla:account-profile-updated', updateAccountSummary);
  }, []);

  const handleLogout = async () => {
    if (redirectingRef.current) return;
    redirectingRef.current = true;
    setLogoutConfirmOpen(false);
    setToastMsg('Signed out successfully! Redirecting to login...');
    clearLocalAuth();
    setUser(null);
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setTimeout(() => {
      window.location.replace(`${WEBSITE_BASE_URL}/login?mode=${loginMode}&logged_out=1`);
    }, 900);
  };

  if (checking) {
    return (
      <BrandLoader
        fullScreen
        size="lg"
        label="Barrownz Learning Academy"
        sublabel="Preparing your workspace..."
      />
    );
  }

  if (authError) {
    return (
      <main className="min-h-screen bg-[#E9EFF8] flex items-center justify-center p-6">
        <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm" role="alert">
          <h1 className="text-lg font-bold text-[#2E3192]">Unable to open your portal</h1>
          <p className="mt-2 text-sm text-slate-600">{authError}</p>
          <button
            type="button"
            onClick={checkSession}
            className="mt-5 rounded-xl bg-[#0071BC] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#005a96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071BC] focus-visible:ring-offset-2"
          >
            Try again
          </button>
        </section>
      </main>
    );
  }

  const avatarUrl = user?.profilePhotoUrl ? resolveCmsMediaUrl(user.profilePhotoUrl) : '';
  const avatarNeedsCredentials = avatarUrl.includes('/uploads/profile-photos/');

  return (
    <div className="h-screen overflow-hidden flex bg-slate-50 text-slate-900">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"
        />
      )}
      {/* Sidebar */}
      <aside
        aria-label="Portal navigation"
        className={`fixed inset-y-0 left-0 z-40 w-64 h-screen bg-gradient-to-b from-[#2E3192] via-[#26297d] to-[#1b1d5e] text-white flex flex-col shrink-0 shadow-xl transition-transform lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-xl px-2.5 py-1.5 shadow-sm inline-flex items-center">
              <img
                src="/images/logo/logo.png"
                alt="Barrownz Learning Academy"
                className="h-8 w-auto object-contain"
              />
            </div>
            <p className="text-[11px] text-sky-200 font-semibold mt-1.5 truncate">{title}</p>
          </div>
          <button type="button" aria-label="Close navigation menu" onClick={() => setSidebarOpen(false)} className="lg:hidden text-white/80 shrink-0 rounded-lg p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]" aria-label="Portal navigation">
          {navItems.map((item, idx) => {
            const isRootPortal = ['/admin', '/hr', '/student', '/trainer'].includes(item.href);
            const hasChildren = Array.isArray(item.children) && item.children.length > 0;
            const childActive = hasChildren && item.children.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`));
            const active =
              pathname === item.href ||
              (!item.exact && !isRootPortal && item.href !== '/' && pathname.startsWith(`${item.href}/`));
            const isExpanded = expandedGroups[item.href] ?? childActive;
            const prevGroup = idx > 0 ? navItems[idx - 1].group : null;
            const showGroupHeader = item.group && item.group !== prevGroup;
            return (
              <React.Fragment key={item.href}>
                {showGroupHeader && (
                  <p className={`px-3.5 text-[10px] font-bold uppercase tracking-wider text-sky-200/75 ${idx === 0 ? 'pt-0.5 pb-1' : 'pt-3.5 pb-1'}`}>
                    {item.group}
                  </p>
                )}
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1">
                    <Link
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      aria-current={active && !childActive ? 'page' : undefined}
                      className={`flex-1 flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${active || childActive
                        ? 'bg-[#0071BC] text-white shadow-sm'
                        : 'text-slate-200 hover:bg-white/10'
                        }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </Link>
                    {hasChildren && (
                      <button
                        type="button"
                        aria-label={`Toggle ${item.label} submenu`}
                        aria-expanded={isExpanded}
                        onClick={() => setExpandedGroups((prev) => ({ ...prev, [item.href]: !isExpanded }))}
                        className="p-2 rounded-lg text-slate-200 hover:bg-white/10 transition shrink-0"
                      >
                        {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      </button>
                    )}
                  </div>
                  {hasChildren && isExpanded && (
                    <div className="ml-5 pl-3 border-l border-white/15 space-y-0.5 py-0.5">
                      {item.children.map((child) => {
                        const isChildActive = pathname === child.href;
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setSidebarOpen(false)}
                            aria-current={isChildActive ? 'page' : undefined}
                            className={`block px-3 py-1.5 rounded-lg text-[11px] font-medium transition ${isChildActive
                              ? 'bg-white/20 text-white font-semibold'
                              : 'text-sky-100/80 hover:text-white hover:bg-white/10'
                              }`}
                          >
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            {/* <p className="font-bold truncate">{user?.name}</p>
            <p className="text-sky-200 text-[11px] truncate">{user?.email}</p> */}
            {/* <span className="inline-block mt-1 px-2 py-0.5 rounded bg-white/15 text-[10px] font-bold">
              {user?.roleName}
            </span> */}
          </div>
          <button
            onClick={() => setLogoutConfirmOpen(true)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-red-500/80 text-xs font-semibold transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Open navigation menu" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(true)} className="lg:hidden text-slate-700 rounded-lg p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071BC]">
              <Menu className="w-5 h-5" />
            </button>
            <h2 className="truncate text-xs sm:text-sm font-bold text-[#2E3192]">
              Welcome{' '}
              {user?.roleName === 'SUPER_ADMIN'
                ? 'Super Admin'
                : user?.roleName === 'ADMIN'
                  ? 'Admin'
                  : user?.roleName === 'TRAINER'
                    ? 'Trainer'
                    : user?.roleName === 'HR'
                      ? 'HR'
                    : 'Student'}
              {user?.name ? `, ${user.name}` : ''}
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <div className="hidden h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-[#2E3192] text-xs font-bold text-white sm:flex">
              {user?.profilePhotoUrl ? (
                  <img src={avatarUrl} crossOrigin={avatarNeedsCredentials ? 'use-credentials' : undefined} alt="" className="h-full w-full object-cover" />
              ) : (
                  user?.name?.trim()?.[0]?.toUpperCase() || 'U'
              )}
            </div>
            <div ref={notifRef} className="relative">
              <button
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  if (!notifOpen) loadNotifications();
                }}
                className="relative rounded-xl bg-slate-100 p-2 hover:bg-slate-200 text-slate-700 transition"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-[min(20rem,calc(100vw-2rem))] bg-white rounded-2xl border border-slate-200 shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#2E3192]">Notifications</span>
                    {unreadCount > 0 && (
                      <button
                        onClick={async () => {
                          await apiRequest('/notifications/read-all', { method: 'PATCH' });
                          loadNotifications();
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0071BC] hover:underline"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>Mark all read</span>
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-400">No notifications yet</p>
                    ) : (
                      notifications.map((n) => (
                        <button
                          key={n._id}
                          onClick={async () => {
                            if (!n.isRead) {
                              await apiRequest(`/notifications/${n._id}/read`, { method: 'PATCH' });
                              loadNotifications();
                            }
                          }}
                          className={`w-full text-left px-4 py-3 text-xs hover:bg-slate-50 transition ${n.isRead ? 'opacity-65' : 'bg-sky-50/40'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900">{n.title}</span>
                            {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#0071BC] shrink-0" />}
                          </div>
                          <p className="text-slate-600 mt-0.5 line-clamp-2">{n.message}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">
                            {new Date(n.createdAt).toLocaleString()}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <a
              href={WEBSITE_BASE_URL}
              className="hidden text-xs font-semibold text-[#0071BC] hover:underline sm:inline"
            >
              ← Back to Public Website
            </a>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          <motion.div
            key={pathname}
            variants={pageTransition}
            initial="initial"
            animate="animate"
          >
            {children}
          </motion.div>
        </main>
      </div>

      {/* SweetAlert-style Logout Confirmation Modal */}
      <AnimatePresence>
        {logoutConfirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setLogoutConfirmOpen(false);
            }}
          >
            <motion.div
              variants={modalTransition}
              initial="initial"
              animate="animate"
              exit="exit"
              ref={logoutDialogRef}
              tabIndex={-1}
              className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl border border-slate-200"
            >
              <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-100">
                <LogOut className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#2E3192]">Sign Out?</h3>
                <p className="text-xs text-slate-500 mt-1">
                  Are you sure you want to sign out of your BLA Portal session?
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition"
                >
                  Yes, Sign Out
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toastify-style Floating Notification */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            variants={fadeDown}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="fixed top-5 right-5 z-[60] bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-bold flex items-center gap-2"
          >
            <span>{toastMsg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
